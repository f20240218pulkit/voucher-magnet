// Yellow Gradation Palette
const CONFIG = {
  duration: 30,
  magnet: { r: 28, pullR: 112, pullRSq: 12544, force: 0.5 },
  items: [
    { type: 'STD', label: '20% OFF', color: '#ffea00', pts: 100, r: 18, w: 0.65 }, // Bright Yellow
    { type: 'VIP', label: '100% OFF', color: '#ffd700', pts: 300, r: 22, w: 0.15 }, // Deep Gold
    { type: 'BAD', label: 'EXPIRED', color: '#ff0033', pts: -150, r: 18, w: 0.20 }  // Bomb Hazard
  ]
};

const cvs = document.getElementById('canvas'), ctx = cvs.getContext('2d');
const dom = {
  score: document.getElementById('score'),
  combo: document.getElementById('combo'),
  time: document.getElementById('time'),
  feverBar: document.getElementById('fever-bar'),
  overlay: document.getElementById('overlay'),
  title: document.getElementById('title'),
  desc: document.getElementById('desc'),
  btn: document.getElementById('btn')
};

let W = 0, H = 0, cvsLeft = 0, cvsTop = 0;
let isPlaying = false, score = 0, combo = 1, streak = 0, fever = false, time = 30;
let tInt = null, fTimer = null, lastSpawn = 0;
let mag = { x: 0, y: 0 };
let items = [], fx = [];
let uiScore = -1, uiCombo = -1, uiTime = -1, uiFeverPct = -1;

function removeFast(arr, i) {
  arr[i] = arr[arr.length - 1];
  arr.pop();
}

const resize = () => {
  W = cvs.width = cvs.clientWidth;
  H = cvs.height = cvs.clientHeight;
  const rect = cvs.getBoundingClientRect();
  cvsLeft = rect.left; cvsTop = rect.top;
};
addEventListener('resize', resize);
resize();

let actx = null;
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

const setPos = (clientX, clientY) => {
  mag.x = clientX - cvsLeft;
  mag.y = clientY - cvsTop;
};
addEventListener('mousemove', e => setPos(e.clientX, e.clientY));
addEventListener('touchmove', e => e.touches[0] && setPos(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

function spawn() {
  const rand = Math.random();
  let acc = 0, t = CONFIG.items[0];
  for (let i = 0; i < CONFIG.items.length; i++) {
    acc += CONFIG.items[i].w;
    if (rand <= acc) { t = CONFIG.items[i]; break; }
  }
  items.push({
    x: Math.random() * (W - 50) + 25,
    y: -20,
    vx: (Math.random() - 0.5) * 1.8,
    vy: Math.random() * 3 + 4,
    ...t
  });
}

function addFx(x, y, color, txt = '') {
  if (txt) fx.push({ x, y, vy: -1.5, txt, color, alpha: 1 });
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * 4 + 1;
    fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, alpha: 1 });
  }
}

function syncUI() {
  if (score !== uiScore) dom.score.innerText = uiScore = score;
  if (combo !== uiCombo) dom.combo.innerText = `x${uiCombo = combo}`;
  if (time !== uiTime) dom.time.innerText = `${uiTime = time}s`;
  const feverPct = fever ? 100 : (streak / 8) * 100;
  if (feverPct !== uiFeverPct) dom.feverBar.style.width = `${uiFeverPct = feverPct}%`;
}

function triggerFever() {
  fever = true; playAudio(523, 784, 'triangle', 0.25);
  syncUI();
  clearTimeout(fTimer);
  fTimer = setTimeout(() => { fever = false; streak = 0; syncUI(); }, 5000);
}

function startGame() {
  score = 0; combo = 1; streak = 0; fever = false; time = CONFIG.duration;
  items.length = 0; fx.length = 0; isPlaying = true;
  uiScore = -1; uiCombo = -1; uiTime = -1; uiFeverPct = -1;
  mag.x = W * 0.5; mag.y = H * 0.8;

  syncUI();
  dom.overlay.classList.remove('active');

  clearInterval(tInt);
  tInt = setInterval(() => {
    time--;
    syncUI();
    if (time <= 0) {
      isPlaying = false;
      clearInterval(tInt);
      dom.title.innerText = 'GAME OVER';
      dom.desc.innerHTML = `FINAL SCORE<br><b style="font-size:36px;color:#ffea00">${score}</b>`;
      dom.btn.innerText = 'PLAY AGAIN';
      dom.overlay.classList.add('active');
    }
  }, 1000);
}
dom.btn.onclick = startGame;

// Render Procedural Horseshoe Magnet Pointer
function drawHorseshoeMagnet(x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 26; ctx.scale(s, s);

  ctx.beginPath();
  ctx.arc(0, -6, 20, Math.PI, 0, false);
  ctx.lineTo(20, 14);
  ctx.lineTo(10, 14);
  ctx.lineTo(10, -6);
  ctx.arc(0, -6, 10, 0, Math.PI, true);
  ctx.lineTo(-10, 14);
  ctx.lineTo(-20, 14);
  ctx.closePath();
  ctx.fillStyle = '#ff2a2a';
  ctx.fill();

  ctx.fillStyle = '#e4e4e7';
  ctx.fillRect(-20, 14, 10, 10);
  ctx.fillRect(10, 14, 10, 10);

  ctx.restore();
}

// Render Procedural Bomb for Expired Items
function drawBomb(x, y, r, label) {
  ctx.save();
  ctx.translate(x, y);

  // 1. Curved Fuse
  const fuseTipX = r * 0.7;
  const fuseTipY = -r * 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -r + 2);
  ctx.quadraticCurveTo(r * 0.5, -r * 1.1, fuseTipX, fuseTipY);
  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 2. Firing Spark / Flame Effect (Flickers continuously)
  const sparkRadius = 3 + Math.random() * 2.5;
  ctx.beginPath();
  ctx.arc(fuseTipX, fuseTipY, sparkRadius, 0, Math.PI * 2);
  ctx.fillStyle = ctx.shadowColor = Math.random() > 0.4 ? '#ff0033' : '#ffaa00';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Flame Inner Core
  ctx.beginPath();
  ctx.arc(fuseTipX, fuseTipY, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffff55';
  ctx.fill();

  // 3. Bomb Metal Cap
  ctx.fillStyle = '#555566';
  ctx.fillRect(-r * 0.25, -r - 2, r * 0.5, 4);

  // 4. Bomb Body (Sphere)
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = ctx.shadowColor = '#1e1e24';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glossy Specular Highlight
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fill();

  // 5. Label ("EXPIRED")
  ctx.fillStyle = '#ff2a2a';
  ctx.font = '900 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 3);

  ctx.restore();
}

// Main Render & Physics Loop
(function loop(ts) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  if (isPlaying) {
    if (ts - lastSpawn > 420) { spawn(); lastSpawn = ts; }

    const curPullR = fever ? CONFIG.magnet.pullR * 1.5 : CONFIG.magnet.pullR;
    const curPullRSq = curPullR * curPullR;
    const curR = fever ? CONFIG.magnet.r * 1.3 : CONFIG.magnet.r;

    // Gradated White Radar Area
    const grad = ctx.createRadialGradient(mag.x, mag.y, 5, mag.x, mag.y, curPullR);
    grad.addColorStop(0, fever ? 'rgba(255, 234, 0, 0.35)' : 'rgba(255, 255, 255, 0.28)');
    grad.addColorStop(0.6, fever ? 'rgba(255, 234, 0, 0.12)' : 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.beginPath();
    ctx.arc(mag.x, mag.y, curPullR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Magnet Pointer
    drawHorseshoeMagnet(mag.x, mag.y, curR);

    // Items Logic
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const dx = mag.x - it.x, dy = mag.y - it.y;
      const distSq = dx * dx + dy * dy;

      it.vy += 0.12;

      if (distSq < curPullRSq) {
        const dist = Math.sqrt(distSq) || 0.001;
        const force = (1 - dist / curPullR) * CONFIG.magnet.force * 14;
        it.vx += (dx / dist) * force;
        it.vy += (dy / dist) * force;
      }

      it.x += it.vx; it.y += it.vy;

      // Render Bomb or Yellow Voucher
      if (it.type === 'BAD') {
        drawBomb(it.x, it.y, it.r, it.label);
      } else {
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fillStyle = ctx.shadowColor = it.color;
        ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;

        ctx.fillStyle = '#000000'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(it.label, it.x, it.y + 3);
      }

      // Collisions
      const touchDist = curR + it.r;
      if (distSq < touchDist * touchDist) {
        if (it.type === 'BAD' && !fever) {
          playAudio(180, 70, 'sawtooth', 0.15);
          combo = 1; streak = 0;
          score = Math.max(0, score + it.pts);
          addFx(it.x, it.y, '#ff0033', `${it.pts}`);
        } else {
          playAudio(440, 880, 'sine', 0.08);
          const pts = (it.type === 'BAD' ? 100 : it.pts) * combo;
          score += pts; streak++;
          if (streak % 5 === 0) combo++;
          if (streak >= 8 && !fever) triggerFever();
          addFx(it.x, it.y, it.color, `+${pts}`);
        }
        syncUI();
        removeFast(items, i);
        continue;
      }

      if (it.y > H + 50) removeFast(items, i);
    }

    // Unified Particle Pass
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.alpha -= 0.025;
      if (p.alpha <= 0) { removeFast(fx, i); continue; }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.txt) {
        p.y += p.vy;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(p.txt, p.x, p.y);
      } else {
        p.x += p.vx; p.y += p.vy;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  requestAnimationFrame(loop);
})(0);