const CONFIG = {
  gameDuration: 30,
  magnet: {
    radius: 42,
    pullRadius: 170,
    pullForce: 0.45,
    color: '#00f0ff'
  },
  items: {
    spawnInterval: 550,
    fallSpeedMin: 2,
    fallSpeedMax: 4.5,
    types: [
      { type: 'STANDARD', label: '20% OFF', color: '#00f0ff', points: 100, radius: 22, weight: 0.65 },
      { type: 'VIP', label: '100% OFF', color: '#ffea00', points: 300, radius: 26, weight: 0.15 },
      { type: 'HAZARD', label: 'EXPIRED', color: '#ff007f', points: -150, radius: 20, weight: 0.20 }
    ]
  },
  fever: {
    threshold: 8,
    duration: 5000
  }
};