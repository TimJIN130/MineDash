const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const menu = document.querySelector("#menu");
const gameOver = document.querySelector("#gameOver");
const startButton = document.querySelector("#start");
const practiceButton = document.querySelector("#practice");
const retryButton = document.querySelector("#retry");
const exitButton = document.querySelector("#exit");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const modeEl = document.querySelector("#mode");
const resultEl = document.querySelector("#result");
const characterButtons = [...document.querySelectorAll(".character")];

const W = canvas.width;
const H = canvas.height;
const groundY = 425;
const gravity = 1900;
const jumpForce = -720;
const bestKey = "minedash-best";

const characters = {
  steve: {
    shirt: "#2d8ecf",
    pants: "#355ca8",
    skin: "#d49b6a",
    hair: "#5c351f",
    shoe: "#2f2b28",
  },
  alex: {
    shirt: "#66a85f",
    pants: "#72523a",
    skin: "#e0a16f",
    hair: "#d96e2b",
    shoe: "#3e3128",
  },
  creeper: {
    shirt: "#63c956",
    pants: "#3e973a",
    skin: "#7bd765",
    hair: "#58be4b",
    shoe: "#2f8032",
    face: "creeper",
  },
  zombie: {
    shirt: "#2d8ecf",
    pants: "#514a77",
    skin: "#71a76b",
    hair: "#4e7e49",
    shoe: "#29243b",
  },
  chicken: {
    shirt: "#ffffff",
    pants: "#f0b342",
    skin: "#f7f7ee",
    hair: "#e73838",
    shoe: "#d39122",
    face: "chicken",
  },
};

let selectedCharacter = "steve";
let running = false;
let practice = false;
let lastTime = 0;
let spawnTimer = 0;
let score = 0;
let best = Number(localStorage.getItem(bestKey) || 0);
let speed = 420;
let pulse = 0;

const player = {
  x: 150,
  y: groundY - 58,
  w: 46,
  h: 58,
  vy: 0,
  grounded: true,
  rotation: 0,
};

let obstacles = [];
let particles = [];
let audioContext;
let bgmTimer;
let bgmStep = 0;

bestEl.textContent = best;

function reset(isPractice = false) {
  startBgm();
  practice = isPractice;
  running = true;
  lastTime = performance.now();
  spawnTimer = 0.8;
  score = 0;
  speed = isPractice ? 360 : 420;
  pulse = 0;
  player.y = groundY - player.h;
  player.vy = 0;
  player.grounded = true;
  player.rotation = 0;
  obstacles = [];
  particles = [];
  scoreEl.textContent = "0";
  modeEl.textContent = isPractice ? "Practice" : "Run";
  menu.classList.add("hidden");
  gameOver.classList.add("hidden");
}

function showCharacterSelect() {
  running = false;
  stopBgm();
  obstacles = [];
  particles = [];
  score = 0;
  speed = 420;
  player.x = 150;
  player.y = groundY - player.h;
  player.vy = 0;
  player.grounded = true;
  player.rotation = 0;
  scoreEl.textContent = "0";
  modeEl.textContent = "Run";
  gameOver.classList.add("hidden");
  menu.classList.remove("hidden");
}

function startBgm() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  if (!audioContext) audioContext = new AudioCtor();
  if (audioContext.state === "suspended") audioContext.resume();
  if (bgmTimer) return;

  bgmStep = 0;
  playBgmNote();
  bgmTimer = window.setInterval(playBgmNote, 185);
}

function stopBgm() {
  if (!bgmTimer) return;
  window.clearInterval(bgmTimer);
  bgmTimer = undefined;
}

function playBgmNote() {
  if (!audioContext || audioContext.state !== "running") return;
  const melody = [392, 523, 587, 523, 392, 330, 392, 494, 392, 523, 659, 587, 523, 392, 330, 294];
  const bass = [98, 98, 130, 130, 147, 147, 130, 130];
  const now = audioContext.currentTime;
  const note = melody[bgmStep % melody.length];

  playTone(note, now, 0.105, "square", 0.035);
  if (bgmStep % 2 === 0) {
    playTone(bass[(bgmStep / 2) % bass.length], now, 0.15, "triangle", 0.026);
  }
  bgmStep += 1;
}

function playTone(frequency, start, duration, type, volume) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function jump() {
  if (!running) return;
  if (player.grounded) {
    player.vy = jumpForce;
    player.grounded = false;
    burst(player.x + player.w / 2, groundY, 10, "#d7c18f");
  }
}

function spawnObstacle() {
  const type = Math.random();
  const tall = type > 0.64;
  const wide = type < 0.18;
  obstacles.push({
    x: W + 30,
    y: groundY - (tall ? 74 : 46),
    w: wide ? 72 : tall ? 42 : 48,
    h: tall ? 74 : 46,
    passed: false,
    color: tall ? "#85603d" : "#60524a",
  });
}

function burst(x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 230,
      vy: -Math.random() * 230,
      life: 0.35 + Math.random() * 0.35,
      color,
    });
  }
}

function rectsOverlap(a, b) {
  const pad = 8;
  return (
    a.x + pad < b.x + b.w &&
    a.x + a.w - pad > b.x &&
    a.y + pad < b.y + b.h &&
    a.y + a.h - pad > b.y
  );
}

function endRun() {
  if (practice) {
    burst(player.x + player.w / 2, player.y + player.h / 2, 18, "#ffdf64");
    player.x = 150;
    player.y = groundY - player.h;
    player.vy = 0;
    player.grounded = true;
    obstacles = obstacles.filter((obstacle) => obstacle.x > player.x + 160);
    return;
  }

  running = false;
  stopBgm();
  best = Math.max(best, Math.floor(score));
  localStorage.setItem(bestKey, String(best));
  bestEl.textContent = best;
  resultEl.textContent = `Score ${Math.floor(score)} - best ${best}`;
  gameOver.classList.remove("hidden");
}

function update(dt) {
  pulse += dt;
  score += dt * 11;
  speed = Math.min(speed + dt * 7.5, 680);
  scoreEl.textContent = Math.floor(score);

  player.vy += gravity * dt;
  player.y += player.vy * dt;
  player.rotation += player.grounded ? 0 : dt * 7.5;

  if (player.y >= groundY - player.h) {
    player.y = groundY - player.h;
    player.vy = 0;
    player.grounded = true;
    player.rotation = Math.round(player.rotation / (Math.PI / 2)) * (Math.PI / 2);
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnObstacle();
    spawnTimer = 0.9 + Math.random() * 0.68 - Math.min(score / 900, 0.25);
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed * dt;
    if (!obstacle.passed && obstacle.x + obstacle.w < player.x) {
      obstacle.passed = true;
      score += 18;
      burst(obstacle.x + obstacle.w / 2, obstacle.y, 7, "#86e27a");
    }
    if (rectsOverlap(player, obstacle)) endRun();
  });
  obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.w > -30);

  particles.forEach((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 720 * dt;
    particle.life -= dt;
  });
  particles = particles.filter((particle) => particle.life > 0);
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#82d7f1");
  sky.addColorStop(0.7, "#4f99b8");
  sky.addColorStop(1, "#326272");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,0.82)";
  for (let i = 0; i < 7; i += 1) {
    const x = (i * 180 - ((pulse * 24) % 180)) - 60;
    ctx.fillRect(x, 70 + (i % 3) * 38, 46, 16);
    ctx.fillRect(x + 32, 54 + (i % 3) * 38, 64, 16);
    ctx.fillRect(x + 78, 70 + (i % 3) * 38, 42, 16);
  }

  ctx.fillStyle = "#2f6f4c";
  drawBlockyHill(-40 - ((pulse * 60) % 260), 294, 260, 130);
  drawBlockyHill(250 - ((pulse * 60) % 260), 320, 240, 104);
  drawBlockyHill(560 - ((pulse * 60) % 260), 300, 300, 124);
  drawBlockyHill(870 - ((pulse * 60) % 260), 324, 250, 100);

  ctx.fillStyle = "#58b957";
  ctx.fillRect(0, groundY, W, 22);
  ctx.fillStyle = "#7b5236";
  ctx.fillRect(0, groundY + 22, W, H - groundY - 22);
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  for (let x = -80 - ((pulse * speed) % 64); x < W; x += 64) {
    ctx.fillRect(x, groundY + 46, 34, 12);
    ctx.fillRect(x + 28, groundY + 86, 42, 12);
  }
}

function drawBlockyHill(x, y, w, h) {
  ctx.fillRect(x, y + h * 0.45, w, h * 0.55);
  ctx.fillRect(x + w * 0.16, y + h * 0.25, w * 0.7, h * 0.75);
  ctx.fillRect(x + w * 0.34, y, w * 0.38, h);
}

function drawPlayer() {
  const c = characters[selectedCharacter];
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(player.rotation);
  ctx.translate(-player.w / 2, -player.h / 2);

  if (c.face === "chicken") {
    drawChicken(c);
    ctx.restore();
    return;
  }

  ctx.fillStyle = c.pants;
  ctx.fillRect(7, 38, 13, 17);
  ctx.fillRect(26, 38, 13, 17);
  ctx.fillStyle = c.shoe;
  ctx.fillRect(7, 54, 13, 4);
  ctx.fillRect(26, 54, 13, 4);

  ctx.fillStyle = c.shirt;
  ctx.fillRect(5, 23, 36, 18);
  ctx.fillRect(0, 25, 8, 18);
  ctx.fillRect(38, 25, 8, 18);

  ctx.fillStyle = c.skin;
  ctx.fillRect(8, 3, 30, 24);
  ctx.fillRect(0, 40, 8, 8);
  ctx.fillRect(38, 40, 8, 8);

  ctx.fillStyle = c.hair;
  ctx.fillRect(8, 3, 30, 7);
  ctx.fillRect(8, 9, 5, 10);

  ctx.fillStyle = "#162322";
  if (c.face === "creeper") {
    ctx.fillRect(14, 12, 6, 6);
    ctx.fillRect(27, 12, 6, 6);
    ctx.fillRect(21, 20, 6, 7);
    ctx.fillRect(16, 26, 5, 6);
    ctx.fillRect(27, 26, 5, 6);
  } else {
    ctx.fillRect(15, 14, 4, 4);
    ctx.fillRect(28, 14, 4, 4);
    ctx.fillStyle = "#7b4639";
    ctx.fillRect(20, 22, 9, 3);
  }

  ctx.restore();
}

function drawChicken(c) {
  ctx.fillStyle = c.pants;
  ctx.fillRect(10, 50, 7, 8);
  ctx.fillRect(29, 50, 7, 8);

  ctx.fillStyle = c.shirt;
  ctx.fillRect(5, 25, 36, 25);
  ctx.fillStyle = c.skin;
  ctx.fillRect(9, 9, 28, 24);

  ctx.fillStyle = c.hair;
  ctx.fillRect(17, 2, 12, 9);
  ctx.fillStyle = "#ef9d2d";
  ctx.fillRect(18, 24, 10, 7);

  ctx.fillStyle = "#162322";
  ctx.fillRect(14, 17, 5, 5);
  ctx.fillRect(28, 17, 5, 5);
}

function drawObstacle(obstacle) {
  ctx.fillStyle = obstacle.color;
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.fillStyle = "rgba(255,255,255,0.13)";
  ctx.fillRect(obstacle.x + 7, obstacle.y + 7, obstacle.w - 14, 8);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(obstacle.x, obstacle.y + obstacle.h - 10, obstacle.w, 10);
}

function drawParticles() {
  particles.forEach((particle) => {
    ctx.globalAlpha = Math.max(particle.life * 2, 0);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 5, 5);
  });
  ctx.globalAlpha = 1;
}

function draw() {
  drawBackground();
  obstacles.forEach(drawObstacle);
  drawPlayer();
  drawParticles();

  ctx.fillStyle = "rgba(255,255,255,0.74)";
  ctx.font = "700 16px Inter, sans-serif";
  ctx.fillText("Jump over blocks. Keep the rhythm.", 24, 34);
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  if (running) update(dt);
  draw();
  requestAnimationFrame(loop);
}

characterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedCharacter = button.dataset.character;
    characterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    draw();
  });
});

startButton.addEventListener("click", () => reset(false));
practiceButton.addEventListener("click", () => reset(true));
retryButton.addEventListener("click", () => reset(practice));
exitButton.addEventListener("click", showCharacterSelect);
window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    if (!running && !menu.classList.contains("hidden")) reset(false);
    jump();
  }
});
canvas.addEventListener("pointerdown", jump);

draw();
requestAnimationFrame(loop);
