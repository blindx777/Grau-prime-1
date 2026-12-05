const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');
const gameover = document.getElementById('gameover');
const hud = document.getElementById('hud');
const mobileControls = document.getElementById('mobileControls');

let W = 0, H = 0, dpr = 1;
let playing = false, vehicle = 'moto', score = 0, combo = 1, speed = 0;
let roadOffset = 0, time = 0, crashTimer = 0;
let player = { x: 0, wheelie: 0, tilt: 0, lean: 0 };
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

function roadPoint(y) {
  const horizon = H * 0.36;
  const t = Math.max(0, (y - horizon) / (H - horizon));
  const curve = Math.sin(roadOffset * 0.0012 + t * 2.2) * W * 0.035;
  const roadW = W * (0.12 + t * 0.82);
  return { x: W * 0.5 + curve - player.lean * t * 48, w: roadW, t };
}

function startGame() {
  score = 0; combo = 1; speed = 0.5; roadOffset = 0; crashTimer = 0;
  player = { x: 0, wheelie: 0, tilt: 0, lean: 0 };
  playing = true;
  menu.classList.add('hidden');
  gameover.classList.add('hidden');
  hud.classList.remove('hidden');
  mobileControls.classList.remove('hidden');
  document.getElementById('score').textContent = '0';
  document.getElementById('combo').textContent = 'x1.0';
}

document.querySelectorAll('.vehicle').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.vehicle').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  vehicle = button.dataset.vehicle;
}));
document.getElementById('start').addEventListener('click', startGame);
document.getElementById('restart').addEventListener('click', startGame);

window.addEventListener('keydown', event => {
  keys[event.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(event.key.toLowerCase())) event.preventDefault();
});
window.addEventListener('keyup', event => {
  keys[event.key.toLowerCase()] = false;
});

function bindHold(id, key) {
  const element = document.getElementById(id);
  const on = event => {
    event.preventDefault();
    keys[key] = true;
  };
  const off = event => {
    event.preventDefault();
    keys[key] = false;
  };
  element.addEventListener('pointerdown', on);
  element.addEventListener('pointerup', off);
  element.addEventListener('pointercancel', off);
  element.addEventListener('pointerleave', off);
}
bindHold('leftBtn', 'arrowleft');
bindHold('rightBtn', 'arrowright');
bindHold('wheelieBtn', 'arrowup');

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#f5a77d');
  sky.addColorStop(0.32, '#8ac1cf');
  sky.addColorStop(0.36, '#bd8d65');
  sky.addColorStop(1, '#181818');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,210,100,.75)';
  ctx.beginPath();
  ctx.arc(W * 0.78, H * 0.19, Math.min(W, H) * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#30251f';
  ctx.fillRect(0, H * 0.34, W, H * 0.02);
  for (let i = 0; i < 18; i++) {
    const x = (i * W / 17) % W;
    const buildingHeight = 35 + (i * 37 % 110);
    ctx.fillRect(x, H * 0.36 - buildingHeight, W / 24, buildingHeight);
  }
}

function drawRoad() {
  const horizon = H * 0.36;
  ctx.fillStyle = '#26282a';
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - W * 0.12, horizon);
  ctx.lineTo(W * 0.5 + W * 0.12, horizon);
  ctx.lineTo(W * 0.5 + W * 0.95, H);
  ctx.lineTo(W * 0.5 - W * 0.95, H);
  ctx.fill();

  for (let y = horizon; y < H; y += 8) {
    const point = roadPoint(y);
    ctx.strokeStyle = Math.floor((y + roadOffset * 0.5) / 30) % 2 ? '#303236' : '#292b2e';
    ctx.lineWidth = Math.max(1, point.t * 3);
    ctx.beginPath();
    ctx.moveTo(point.x - point.w / 2, y);
    ctx.lineTo(point.x + point.w / 2, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#e9e4d8';
  ctx.lineWidth = 5;
  let point = roadPoint(horizon);
  let bottom = roadPoint(H);
  ctx.beginPath();
  ctx.moveTo(point.x - point.w / 2, horizon);
  ctx.lineTo(bottom.x - bottom.w / 2, H);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(point.x + point.w / 2, horizon);
  ctx.lineTo(bottom.x + bottom.w / 2, H);
  ctx.stroke();

  ctx.strokeStyle = '#f1bf42';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 20]);
  ctx.lineDashOffset = roadOffset;
  ctx.beginPath();
  ctx.moveTo(point.x, horizon);
  ctx.lineTo(bottom.x, H);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawVehicle() {
  const baseY = H * 0.76;
  const baseX = W * 0.5 + player.x * W * 0.19;
  const scale = Math.max(0.72, Math.min(1.28, W / 900));
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(player.tilt * 0.035);
  ctx.scale(scale, scale);

  if (vehicle === 'moto') {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.ellipse(-58, 35, 32, 32, 0, 0, Math.PI * 2); ctx.fillStyle = '#080808'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(58, 35, 32, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.rotate(-player.wheelie * 0.32);
    ctx.strokeStyle = '#dc2d37'; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, 25); ctx.lineTo(-5, -30); ctx.lineTo(58, 25); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(18, -55, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#252525'; ctx.beginPath(); ctx.arc(20, -82, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef342f'; ctx.beginPath(); ctx.ellipse(-5, -32, 23, 31, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(10, -69); ctx.lineTo(38, -42); ctx.stroke();
  } else {
    ctx.rotate(-player.wheelie * 0.12);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 58, 110, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(-82, 34, 164, 50);
    ctx.fillStyle = '#ef3b35'; ctx.beginPath(); ctx.moveTo(-75, 34); ctx.lineTo(-48, -20); ctx.lineTo(49, -20); ctx.lineTo(82, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bce3ef'; ctx.beginPath(); ctx.moveTo(-38, -15); ctx.lineTo(-18, -57); ctx.lineTo(28, -57); ctx.lineTo(47, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(-60, 42, 120, 24);
    ctx.fillStyle = '#050505';
    [-58, 58].forEach(x => { ctx.beginPath(); ctx.arc(x, 68, 29, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#777'; ctx.lineWidth = 4; ctx.stroke(); });
    ctx.fillStyle = '#ffe900'; ctx.fillRect(-88, 15, 20, 8); ctx.fillRect(68, 15, 20, 8);
  }
  ctx.restore();
}

function update() {
  if (!playing) return;
  time++;
  const left = keys.arrowleft || keys.a;
  const right = keys.arrowright || keys.d;
  const wheelie = keys.arrowup || keys.w || keys[' '];
  if (left) player.lean -= 0.035;
  if (right) player.lean += 0.035;
  player.lean *= 0.92;
  player.lean = Math.max(-1, Math.min(1, player.lean));
  player.x += player.lean * 0.018;
  player.x = Math.max(-1.1, Math.min(1.1, player.x));
  player.wheelie += ((wheelie ? 1 : 0) - player.wheelie) * 0.09;
  player.tilt += (player.lean * 10 - player.tilt) * 0.1;
  speed += (0.012 - speed * 0.0002) * 0.01 + 0.002;
  roadOffset += speed * (vehicle === 'moto' ? 16 : 13);

  if (wheelie) {
    score += player.wheelie * (vehicle === 'moto' ? 1.8 : 1.3);
    combo = 1 + player.wheelie * (vehicle === 'moto' ? 1.5 : 0.8);
  } else {
    combo += (1 - combo) * 0.05;
  }
  if (player.wheelie > 0.92 && vehicle === 'moto') crashTimer += 0.035;
  if (Math.abs(player.x) > 1.02) crashTimer += 0.025;
  else if (!wheelie) crashTimer = Math.max(0, crashTimer - 0.01);
  if (crashTimer > 0.65) endGame();
  document.getElementById('score').textContent = Math.floor(score).toLocaleString('pt-BR');
  document.getElementById('combo').textContent = 'x' + combo.toFixed(1);
}

function endGame() {
  playing = false;
  document.getElementById('finalScore').textContent = Math.floor(score).toLocaleString('pt-BR');
  gameover.classList.remove('hidden');
  mobileControls.classList.add('hidden');
}

function draw() {
  drawSky();
  drawRoad();
  drawVehicle();
  const vignette = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.15, W / 2, H * 0.55, H * 0.75);
  vignette.addColorStop(0.55, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,.62)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function loop() {
  update();
  draw();
  window.requestAnimationFrame(loop);
}
loop();
