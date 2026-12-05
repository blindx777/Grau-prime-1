const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, dpr = 1, playing = false;
let vehicle = 'moto', score = 0, road = 0, crash = 0;
let lean = 0, wheelie = 0;
const keys = {};

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function startGame() {
  score = 0;
  road = 0;
  crash = 0;
  lean = 0;
  wheelie = 0;
  playing = true;
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('gameover').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('mobileControls').classList.remove('hidden');
}

document.querySelectorAll('.car').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.car').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    vehicle = button.dataset.vehicle;
  });
});

document.getElementById('start').addEventListener('click', startGame);
document.getElementById('restart').addEventListener('click', startGame);

window.addEventListener('keydown', event => {
  keys[event.key.toLowerCase()] = true;
  if (['arrowleft', 'arrowright', 'arrowup', ' '].includes(event.key.toLowerCase())) event.preventDefault();
});
window.addEventListener('keyup', event => keys[event.key.toLowerCase()] = false);

function hold(id, key) {
  const button = document.getElementById(id);
  const down = event => { event.preventDefault(); keys[key] = true; };
  const up = event => { event.preventDefault(); keys[key] = false; };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('pointerleave', up);
}
hold('left', 'arrowleft');
hold('right', 'arrowright');
hold('wheelie', 'arrowup');

function roadPoint(y) {
  const horizon = H * 0.34;
  const t = Math.max(0, (y - horizon) / (H - horizon));
  return {
    x: W * 0.5 + Math.sin(road * 0.002 + t * 2) * W * 0.025,
    w: W * (0.13 + t * 0.78),
    t
  };
}

function draw() {
  const horizon = H * 0.34;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#72bdd8');
  sky.addColorStop(1, '#f2a66f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon);

  ctx.fillStyle = '#d89a63';
  ctx.fillRect(0, horizon - 8, W, 14);

  ctx.fillStyle = '#45484b';
  ctx.beginPath();
  ctx.moveTo(W * 0.38, horizon);
  ctx.lineTo(W * 0.62, horizon);
  ctx.lineTo(W * 0.96, H);
  ctx.lineTo(W * 0.04, H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#eeeeee';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.38, horizon); ctx.lineTo(W * 0.04, H); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W * 0.62, horizon); ctx.lineTo(W * 0.96, H); ctx.stroke();

  ctx.strokeStyle = '#ffe900';
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 24]);
  ctx.lineDashOffset = road;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, horizon); ctx.lineTo(W * 0.5, H); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#252525';
  for (let i = 0; i < 12; i++) {
    const y = horizon + ((i * 85 + road) % Math.max(100, H - horizon));
    const p = roadPoint(y);
    ctx.fillRect(p.x - p.w * 0.42, y, 8 * p.t + 2, 18 * p.t + 3);
  }

  const x = W * 0.5 + lean * W * 0.18;
  const y = H * 0.76;
  const scale = Math.max(0.7, Math.min(1.3, W / 900));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(lean * 0.12);

  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(0, 62, vehicle === 'moto' ? 75 : 115, 16, 0, 0, Math.PI * 2); ctx.fill();

  if (vehicle === 'moto') {
    ctx.rotate(-wheelie * 0.28);
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-55, 38, 29, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(55, 38, 29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e02d36'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(-55, 24); ctx.lineTo(-5, -30); ctx.lineTo(55, 24); ctx.stroke();
    ctx.fillStyle = '#ef342f';
    ctx.beginPath(); ctx.ellipse(-2, -31, 24, 30, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(18, -82, 17, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.rotate(-wheelie * 0.1);
    ctx.fillStyle = '#ef3b35';
    ctx.beginPath(); ctx.moveTo(-85, 35); ctx.lineTo(-55, -25); ctx.lineTo(55, -25); ctx.lineTo(85, 35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(-92, 30, 184, 48);
    ctx.fillStyle = '#bde4ef'; ctx.beginPath(); ctx.moveTo(-45, -20); ctx.lineTo(-25, -55); ctx.lineTo(30, -55); ctx.lineTo(48, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#050505';
    ctx.beginPath(); ctx.arc(-58, 62, 28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(58, 62, 28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  const shade = ctx.createRadialGradient(W / 2, H * 0.5, 30, W / 2, H * 0.5, H * 0.75);
  shade.addColorStop(0.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
}

function update() {
  if (!playing) return;

  if (keys.arrowleft || keys.a) lean -= 0.035;
  if (keys.arrowright || keys.d) lean += 0.035;
  lean *= 0.92;
  lean = Math.max(-1.15, Math.min(1.15, lean));

  const doingWheelie = keys.arrowup || keys.w || keys[' '];
  wheelie += ((doingWheelie ? 1 : 0) - wheelie) * 0.09;
  road += vehicle === 'moto' ? 8 : 6;

  if (doingWheelie) score += wheelie * (vehicle === 'moto' ? 2 : 1.3);
  document.getElementById('score').textContent = Math.floor(score).toLocaleString('pt-BR');

  if (Math.abs(lean) > 1.05 || (wheelie > 0.94 && vehicle === 'moto')) crash += 0.012;
  else crash = Math.max(0, crash - 0.008);

  if (crash > 0.7) {
    playing = false;
    document.getElementById('finalScore').textContent = Math.floor(score).toLocaleString('pt-BR');
    document.getElementById('gameover').classList.remove('hidden');
    document.getElementById('mobileControls').classList.add('hidden');
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}
loop();
