// Game Configuration
const CONFIG = {
  duration: 30,
  magnet: { r: 40, pullR: 160, force: 0.45, color: '#00f0ff' },
  items: [
    { type: 'STD', label: '20% OFF', color: '#00f0ff', pts: 100, r: 20, w: 0.65 },
    { type: 'VIP', label: '100% OFF', color: '#ffea00', pts: 300, r: 24, w: 0.15 },
    { type: 'BAD', label: 'EXPIRED', color: '#ff007f', pts: -150, r: 18, w: 0.20 }
  ]
};

// Canvas Setup & State
const cvs = document.getElementById('canvas'), ctx = cvs.getContext('2d');
const $ = id => document.getElementById(id);
let W, H, isPlaying = false, score = 0, combo = 1, streak = 0, fever = false, time = 30, tInt, fTimer, lastSpawn = 0;
let mag = { x: 0, y: 0 }, items = [], fx = [];

const resize = () => { W = cvs.width = innerWidth; H = cvs.height = innerHeight; };
addEventListener('resize', resize); resize();

// Web Audio API Synthesizer (Zero External Sound Files)
let actx;
function playAudio(f1, f2, type = 'sine', dur = 0.1) {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, actx.currentTime);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, actx.currentTime + dur);
  g.gain.setValueAtTime(0.1, actx.currentTime);
  g.gain.linearRampToValueAtTime(0.01, actx.currentTime + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur);
}

// Controls
const setPos = (x, y) => { mag.x = x; mag.y = y; };
addEventListener('mousemove', e => setPos(e.clientX, e.clientY));
addEventListener('touchmove', e => e.touches[0] && setPos(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

// Entity & Particle Spawners
function spawn() {
  const rand = Math.random(); let acc = 0, t = CONFIG.items[0];
  for (let item of CONFIG.items) { acc += item.w; if (rand <= acc) { t = item; break; } }
  items.push({ x: Math.random() * (W - 60) + 30, y: -20, vx: (Math.random() - 0.5) * 1.5, vy: Math.random() * 2.5 + 2, ...t });
}

function addFx(x, y, color, txt = '') {
  if (txt) fx.push({ x, y, vy: -1.5, txt, color, alpha: 1 });
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * 4 + 1;
    fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, alpha: 1 });
  }
}

// Game Loop Controls
function triggerFever() {
  fever = true; playAudio(523, 784, 'triangle', 0.25);
  $('fever-bar').style.width = '100%';
  clearTimeout(fTimer);
  fTimer = setTimeout(() => { fever = false; streak = 0; $('fever-bar').style.width = '0%'; }, 5000);
}

function startGame() {
  score = 0; combo = 1; streak = 0; fever = false; time = CONFIG.duration; items = []; fx = []; isPlaying = true;
  mag = { x: W / 2, y: H * 0.8 };
  $('score').innerText = '0'; $('combo').innerText = 'x1'; $('time').innerText = `${time}s`;
  $('fever-bar').style.width = '0%'; $('overlay').classList.remove('active');
  
  clearInterval(tInt);
  tInt = setInterval(() => {
    time--; $('time').innerText = `${time}s`;
    if (time <= 0) {
      isPlaying = false; clearInterval(tInt);
      $('title').innerText = 'GAME OVER'; $('desc').innerHTML = `FINAL SCORE<br><b style="font-size:36px;color:#ffea00">${score}</b>`;
      $('btn').innerText = 'PLAY AGAIN'; $('overlay').classList.add('active');
    }
  }, 1000);
}
$('btn').onclick = startGame;

// Render & Physics Loop
(function loop(ts) {
  ctx.clearRect(0, 0, W, H);
  if (isPlaying) {
    if (ts - lastSpawn > 500) { spawn(); lastSpawn = ts; }
    const curPull = fever ? CONFIG.magnet.pullR * 1.6 : CONFIG.magnet.pullR;
    const curR = fever ? CONFIG.magnet.r * 1.3 : CONFIG.magnet.r;

    // Draw Vortex
    ctx.beginPath(); ctx.arc(mag.x, mag.y, curPull, 0, Math.PI * 2);
    ctx.fillStyle = fever ? 'rgba(255,0,127,0.08)' : 'rgba(0,240,255,0.06)'; ctx.fill();
    ctx.beginPath(); ctx.arc(mag.x, mag.y, curR, 0, Math.PI * 2);
    ctx.fillStyle = ctx.shadowColor = fever ? '#ff007f' : CONFIG.magnet.color;
    ctx.shadowBlur = 15; ctx.fill(); ctx.shadowBlur = 0;

    // Item Mechanics & Trajectory Math
    for (let i = items.length - 1; i >= 0; i--) {
      let it = items[i], dist = Math.hypot(mag.x - it.x, mag.y - it.y);

      if (dist < curPull) {
        const f = (1 - dist / curPull) * CONFIG.magnet.force * 12;
        it.vx += ((mag.x - it.x) / dist) * f; it.vy += ((mag.y - it.y) / dist) * f;
      }
      it.x += it.vx; it.y += it.vy;

      ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      ctx.fillStyle = ctx.shadowColor = it.color; ctx.shadowBlur = 8; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#070b19'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(it.label, it.x, it.y + 3);

      // Collisions
      if (dist < curR + it.r) {
        if (it.type === 'BAD' && !fever) {
          playAudio(180, 70, 'sawtooth', 0.15); combo = 1; streak = 0;
          score = Math.max(0, score + it.pts);
          addFx(it.x, it.y, '#ff007f', `${it.pts}`);
        } else {
          playAudio(440, 880, 'sine', 0.08);
          const pts = (it.type === 'BAD' ? 100 : it.pts) * combo;
          score += pts; streak++;
          if (streak % 5 === 0) combo++;
          if (streak >= 8 && !fever) triggerFever();
          addFx(it.x, it.y, it.color, `+${pts}`);
        }
        $('score').innerText = score; $('combo').innerText = `x${combo}`;
        if (!fever) $('fever-bar').style.width = `${(streak / 8) * 100}%`;
        items.splice(i, 1); continue;
      }
      if (it.y > H + 50) items.splice(i, 1);
    }

    // Unified FX Pass
    for (let i = fx.length - 1; i >= 0; i--) {
      let p = fx[i]; p.alpha -= 0.025;
      if (p.alpha <= 0) { fx.splice(i, 1); continue; }
      ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color;
      if (p.txt) { p.y += p.vy; ctx.font = 'bold 16px sans-serif'; ctx.fillText(p.txt, p.x, p.y); }
      else { p.x += p.vx; p.y += p.vy; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
  requestAnimationFrame(loop);
})(0);