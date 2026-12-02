// =========================================================
// Joc: Maimuța fugară 🐒
// Maimuța aleargă singură. Tu sari peste bușteni și pietre,
// te apleci sub crengi și culegi banane. După 20 de banane
// se trezește fermierul și pornește după tine.
// Desenele sunt în monkey-draw.js, controalele în monkey-controls.js,
// banana în common.js.
// =========================================================

const canvas = document.getElementById("run-canvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;   // 800
const HEIGHT = canvas.height; // 400
const GROUND_Y = HEIGHT - 50;
const MONKEY_X = 300;

// Mișcarea maimuței (pixeli și secunde)
const GRAVITY = 2000;
const JUMP_SPEED = 760;
const SECOND_JUMP_POWER = 0.85; // a doua săritură din aer e puțin mai mică
const MAX_JUMPS = 2;
const FAST_FALL = 2.2;          // aplecată în aer, cade mai repede
const STAND_HEIGHT = 60;
const DUCK_HEIGHT = 38;
const DUCK_MIN_TIME = 0.5;      // cât stă aplecată după o tragere cu degetul
const SWIPE_DISTANCE = 30;

// Viteza lumii
const START_SPEED = 280;
const MAX_SPEED = 560;
const SPEED_GAIN = 6;           // cu cât crește viteza în fiecare secundă
const PIXELS_PER_METER = 40;
const CHUNK_GAP_MIN = 420;      // spațiul dintre două obstacole
const CHUNK_GAP_MAX = 760;
const BRANCHES_AFTER = 6;       // primele secunde doar sărituri, ca să te obișnuiești

// Bananele și efectele lor
const BANANA_POINTS = 10;
const BANANA_SCALE = 0.32;
const BANANA_RADIUS = 16;
const ITEM_COLORS = { normal: "#f6c744", gold: "#ffb300", rotten: "#6b4a2a" };
const HIT_BANANA_LOSS = 2;
const EFFECTS = {
  boost:   { factor: 1.4, time: 3 },    // banana aurie
  slow:    { factor: 0.8, time: 1 },     // banana stricată
  stumble: { factor: 0.6, time: 0.6 },  // lovit de un obstacol
};
const INVULNERABLE_TIME = 1.2;

// Fermierul: „gap” = câți pixeli sunt între el și maimuță
const BANANAS_TO_WAKE_FARMER = 20;
const FARMER_WAKE_TIME = 45;    // se trezește oricum după atâtea secunde
const FARMER_START_GAP = 220;
const FARMER_MAX_GAP = 260;
const FARMER_CATCH_GAP = 36;
const FARMER_DANGER_GAP = 110;
const FARMER_BASE_CHASE = 6;    // cât se apropie pe secundă, la început
const FARMER_CHASE_GROWTH = 0.15; // și cu cât mai mult, în fiecare secundă de fugă
const GAP_PER_SPEED = 140;      // cât câștigi (sau pierzi) când fugi mai repede (sau mai încet)
const HIT_GAP_LOSS = 45;
const BANANA_GAP_GAIN = 8;

const RECORD_KEY = "maimuta-record";
const TOTAL_KEY = "maimuta-banane-total"; // îl citește și Bananopedia
const BANNER_TIME = 2.2;

const screenEl = document.getElementById("run-screen");
const titleEl = document.getElementById("run-title");
const textEl = document.getElementById("run-text");
const startBtn = document.getElementById("run-start");
const shareBtn = document.getElementById("run-share");
const shareMsgEl = document.getElementById("run-share-msg");
const scoreEl = document.getElementById("run-score");
const bananasEl = document.getElementById("run-bananas");
const recordEl = document.getElementById("run-record");
const statusEl = document.getElementById("run-status");
const pauseBtn = document.getElementById("run-pause");

let game = createGame();
let isRunning = false;
let isPaused = false;
let lastTime = 0;
let record = readStoredNumber(RECORD_KEY);
const input = { isDuckHeld: false };
recordEl.textContent = record;

function createGame() {
  return {
    speed: START_SPEED,
    scroll: 0,          // câți pixeli a alergat maimuța
    elapsed: 0,
    bananas: 0,
    collected: 0,       // toate bananele culese (pentru totalul de pe Bananopedia)
    phase: "hunt",      // "hunt" = culegi liniștit, "chase" = fermierul e după tine
    farmerGap: FARMER_START_GAP,
    farmerDrawGap: MONKEY_X + 80, // fermierul intră în ecran din stânga, nu apare brusc
    chaseTime: 0,
    monkey: { y: GROUND_Y, vy: 0, jumpsLeft: MAX_JUMPS, duckTimer: 0, runPhase: 0 },
    effect: { factor: 1, timeLeft: 0 },
    invulnerable: 0,
    shake: 0,
    obstacles: [],
    items: [],
    nextChunkIn: 500,
    banner: { text: "Culege 20 de banane! 🍌", timeLeft: BANNER_TIME },
  };
}

function startGame() {
  game = createGame();
  isPaused = false;
  isRunning = true;
  screenEl.hidden = true;
  startBtn.blur(); // altfel Space ar apăsa butonul ascuns, nu ar face maimuța să sară
  updatePanel();
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function loop(now) {
  if (!isRunning) return;
  const dt = Math.min((now - lastTime) / 1000, 0.05); // secunde de la cadrul anterior
  lastTime = now;
  update(dt);
  draw();
  if (isRunning) requestAnimationFrame(loop);
}

// ---------- Actualizarea lumii ----------
function update(dt) {
  game.elapsed += dt;
  game.speed = Math.min(MAX_SPEED, game.speed + SPEED_GAIN * dt);
  updateEffect(dt);
  const dx = game.speed * game.effect.factor * dt;
  game.scroll += dx;

  updateMonkey(dt, dx);
  moveWorld(dx);
  checkCollisions();
  updateFarmer(dt);

  game.invulnerable = Math.max(0, game.invulnerable - dt);
  game.shake = Math.max(0, game.shake - dt);
  game.banner.timeLeft -= dt;
  updatePanel();
}

function updateEffect(dt) {
  game.effect.timeLeft -= dt;
  if (game.effect.timeLeft <= 0) game.effect.factor = 1;
}

function setEffect(name) {
  game.effect = { factor: EFFECTS[name].factor, timeLeft: EFFECTS[name].time };
}

function updateMonkey(dt, dx) {
  const monkey = game.monkey;
  monkey.runPhase += dx / 18; // picioarele merg mai repede când fuge mai repede
  monkey.duckTimer = Math.max(0, monkey.duckTimer - dt);
  if (monkey.y >= GROUND_Y && monkey.vy === 0) return; // stă pe pământ

  const fall = input.isDuckHeld || monkey.duckTimer > 0 ? FAST_FALL : 1;
  monkey.vy += GRAVITY * fall * dt;
  monkey.y += monkey.vy * dt;
  if (monkey.y >= GROUND_Y) {
    monkey.y = GROUND_Y;
    monkey.vy = 0;
    monkey.jumpsLeft = MAX_JUMPS;
  }
}

function jump() {
  const monkey = game.monkey;
  if (!isRunning || monkey.jumpsLeft === 0) return;
  const isFirstJump = monkey.jumpsLeft === MAX_JUMPS;
  monkey.vy = -JUMP_SPEED * (isFirstJump ? 1 : SECOND_JUMP_POWER);
  monkey.jumpsLeft--;
  monkey.duckTimer = 0;
}

function isDucking() {
  const monkey = game.monkey;
  return monkey.y >= GROUND_Y && (input.isDuckHeld || monkey.duckTimer > 0);
}

// ---------- Obstacole și banane noi ----------
function moveWorld(dx) {
  game.obstacles.forEach((obstacle) => (obstacle.x -= dx));
  game.items.forEach((item) => (item.x -= dx));
  game.obstacles = game.obstacles.filter((obstacle) => obstacle.x + obstacle.w > -60);
  game.items = game.items.filter((item) => item.x > -40 && !item.isTaken);

  game.nextChunkIn -= dx;
  if (game.nextChunkIn > 0) return;
  // Când lumea merge mai repede, obstacolele vin mai rar, ca să ai timp să reacționezi
  const gap = randomBetween(CHUNK_GAP_MIN, CHUNK_GAP_MAX) * Math.sqrt(game.speed / START_SPEED);
  spawnChunk(WIDTH + 60, gap);
  game.nextChunkIn = gap;
}

function spawnChunk(x, gap) {
  const roll = Math.random();
  if (game.elapsed > BRANCHES_AFTER && roll < 0.3) {
    const branch = { type: "branch", x, w: 110, bottom: GROUND_Y - 54 };
    game.obstacles.push(branch);
    // Bananele de sub creangă le prinzi doar dacă te apleci
    [15, 55, 95].forEach((dx) => addBanana(x + dx, GROUND_Y - 20));
  } else {
    const isRock = roll < 0.5;
    const obstacle = isRock
      ? { type: "rock", x, w: 46, h: 40 }
      : { type: "log", x, w: 58, h: 34 };
    game.obstacles.push(obstacle);
    const middle = x + obstacle.w / 2;
    if (Math.random() < 0.5) {
      [[-60, 70], [0, 105], [60, 70]].forEach(([dx, up]) => addBanana(middle + dx, GROUND_Y - up)); // un arc deasupra
    } else {
      [-220, -180, -140].forEach((dx) => addBanana(middle + dx, GROUND_Y - 24)); // un rând înainte
    }
  }
  // Uneori, câteva banane și la mijlocul drumului până la următorul obstacol
  if (Math.random() < 0.5) {
    const height = Math.random() < 0.5 ? 24 : 60;
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) addBanana(x + gap / 2 + i * 40, GROUND_Y - height);
  }
}

function addBanana(x, y) {
  const roll = Math.random();
  const kind = roll < 0.05 ? "gold" : roll < 0.15 ? "rotten" : "normal"; // 5% aurii, 10% stricate
  game.items.push({ x, y, kind, isTaken: false, bob: Math.random() * Math.PI * 2 });
}

// ---------- Ciocniri ----------
function getMonkeyBox() {
  const height = isDucking() ? DUCK_HEIGHT : STAND_HEIGHT;
  const y = game.monkey.y;
  return { left: MONKEY_X - 14, right: MONKEY_X + 18, top: y - height, bottom: y };
}

function getObstacleBox(obstacle) {
  if (obstacle.type === "branch") {
    return { left: obstacle.x, right: obstacle.x + obstacle.w, top: 0, bottom: obstacle.bottom };
  }
  // Puțin mai mică decât desenul, ca o atingere la milimetru să nu conteze
  return { left: obstacle.x + 5, right: obstacle.x + obstacle.w - 5, top: GROUND_Y - obstacle.h + 5, bottom: GROUND_Y };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function checkCollisions() {
  const monkeyBox = getMonkeyBox();
  game.items.forEach((item) => {
    const itemBox = { left: item.x - BANANA_RADIUS, right: item.x + BANANA_RADIUS, top: item.y - BANANA_RADIUS, bottom: item.y + BANANA_RADIUS };
    if (!item.isTaken && overlaps(monkeyBox, itemBox)) collectBanana(item);
  });
  if (game.invulnerable > 0) return;
  const hitObstacle = game.obstacles.find((obstacle) => !obstacle.isHit && overlaps(monkeyBox, getObstacleBox(obstacle)));
  if (hitObstacle) hitByObstacle(hitObstacle);
}

function collectBanana(item) {
  item.isTaken = true;
  if (item.kind === "rotten") {
    setEffect("slow");
    return;
  }
  if (item.kind === "gold") setEffect("boost");
  game.bananas++;
  game.collected++;
  if (game.phase === "chase") game.farmerGap = Math.min(FARMER_MAX_GAP, game.farmerGap + BANANA_GAP_GAIN);
  if (game.phase === "hunt" && game.bananas >= BANANAS_TO_WAKE_FARMER) wakeFarmer();
}

function hitByObstacle(obstacle) {
  obstacle.isHit = true;
  game.invulnerable = INVULNERABLE_TIME;
  game.shake = 0.25;
  setEffect("stumble");
  if (game.phase === "hunt") game.bananas = Math.max(0, game.bananas - HIT_BANANA_LOSS);
  else game.farmerGap -= HIT_GAP_LOSS;
}

// ---------- Fermierul ----------
function wakeFarmer() {
  game.phase = "chase";
  game.banner = { text: "Fermierul s-a trezit! Fugi! 🧑‍🌾", timeLeft: BANNER_TIME };
  statusEl.textContent = "Fermierul s-a trezit și aleargă după maimuță!";
}

function updateFarmer(dt) {
  if (game.phase === "hunt") {
    if (game.elapsed >= FARMER_WAKE_TIME) wakeFarmer();
    return;
  }
  game.chaseTime += dt;
  const chase = FARMER_BASE_CHASE + FARMER_CHASE_GROWTH * game.chaseTime;
  const escape = (game.effect.factor - 1) * GAP_PER_SPEED;
  game.farmerGap = Math.min(FARMER_MAX_GAP, game.farmerGap + (escape - chase) * dt);
  // Desenul îl urmează lin pe fermier, ca să nu „sară” când se schimbă distanța
  game.farmerDrawGap += (game.farmerGap - game.farmerDrawGap) * Math.min(1, dt * 4);
  if (game.farmerGap <= FARMER_CATCH_GAP) endGame();
}

// ---------- Scorul ----------
function getMeters() {
  return Math.floor(game.scroll / PIXELS_PER_METER);
}

function getScore() {
  return getMeters() + game.bananas * BANANA_POINTS;
}

function updatePanel() {
  const score = getScore();
  // Schimbăm textul doar când chiar se schimbă numărul
  if (scoreEl.textContent !== String(score)) scoreEl.textContent = score;
  if (bananasEl.textContent !== String(game.bananas)) bananasEl.textContent = game.bananas;
}

function endGame() {
  isRunning = false;
  draw();
  const score = getScore();
  const isNewRecord = score > record;
  let isSaved = storeNumber(TOTAL_KEY, readStoredNumber(TOTAL_KEY) + game.collected);
  if (isNewRecord) {
    record = score;
    recordEl.textContent = record;
    isSaved = storeNumber(RECORD_KEY, record) && isSaved;
    rainBananas(30);
  }
  titleEl.textContent = isNewRecord ? "Record nou! 🎉" : "Fermierul te-a prins! 🧺";
  textEl.textContent = `Ai fugit ${countWithDe(getMeters(), "metri", "metru")} și ai strâns `
    + `${countWithDe(game.bananas, "banane", "banană")}: ${countWithDe(score, "puncte", "punct")}. Recordul tău: ${record.toLocaleString("ro-RO")}.`
    + (isSaved ? "" : " (Browserul nu lasă salvarea, așa că recordul se pierde la închidere.)");
  startBtn.textContent = "Joacă din nou";
  shareBtn.hidden = false;
  shareMsgEl.textContent = "";
  // Nu mutăm focusul pe buton: un Space apăsat pentru săritură ar porni imediat alt joc
  screenEl.hidden = false;
}

// ---------- Desenarea ----------
function draw() {
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6); // tremură la lovitură
  drawScene(ctx, game.scroll, WIDTH, HEIGHT, GROUND_Y);
  game.obstacles.forEach((obstacle) => drawObstacle(ctx, obstacle, GROUND_Y));
  game.items.forEach(drawItem);
  if (game.phase === "chase") drawFarmer(ctx, MONKEY_X - game.farmerDrawGap, GROUND_Y, game.monkey.runPhase * 0.9);

  const isBlinking = game.invulnerable > 0 && Math.floor(game.invulnerable * 10) % 2 === 0;
  if (!isBlinking) {
    drawMonkey(ctx, {
      x: MONKEY_X,
      y: game.monkey.y,
      isDucking: isDucking(),
      isAirborne: game.monkey.y < GROUND_Y,
      runPhase: game.monkey.runPhase,
    });
  }
  ctx.restore();

  if (game.phase === "chase" && game.farmerGap < FARMER_DANGER_GAP) {
    drawDanger(ctx, 1 - (game.farmerGap - FARMER_CATCH_GAP) / (FARMER_DANGER_GAP - FARMER_CATCH_GAP), HEIGHT);
  }
  // Mesajul mare apare doar în timpul jocului, nu și în spatele ecranului de start
  if (isRunning && game.banner.timeLeft > 0) drawBanner(ctx, game.banner.text, WIDTH);
}

function drawItem(item) {
  const bob = Math.sin(game.elapsed * 4 + item.bob) * 3; // bananele plutesc ușor
  ctx.save();
  ctx.translate(item.x, item.y + bob);
  ctx.scale(BANANA_SCALE, BANANA_SCALE);
  ctx.translate(-60, -40); // desenul bananei are 120 x 80; așa o centrăm
  drawBanana(ctx, ITEM_COLORS[item.kind], { isGlowing: item.kind === "gold", isRotten: item.kind === "rotten" });
  ctx.restore();
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

draw(); // scena se vede în spatele ecranului de start
