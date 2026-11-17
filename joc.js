// =========================================================
// Joc: Prinde bananele 🍌
// Bananele cad de sus, iar tu le prinzi cu coșul.
// =========================================================

const canvas = document.getElementById("joc-canvas");
const ctx = canvas.getContext("2d"); // „pensula” cu care desenăm pe canvas
const LATIME = canvas.width;   // 600
const INALTIME = canvas.height; // 400

const ecran = document.getElementById("joc-ecran"); // ecranul de start / final
const ecranTitlu = document.getElementById("joc-titlu");
const ecranText = document.getElementById("joc-text");
const butonStart = document.getElementById("joc-start");
const scorEl = document.getElementById("joc-scor");
const recordEl = document.getElementById("joc-record");
const vieteEl = document.getElementById("joc-vieti");

// Aceeași formă de banană ca în logo (desenul are 120 x 80)
const formaBanana = new Path2D("M98 10 L106 12 C110 56 62 84 14 62 C12 61 13 58 16 58 C56 64 92 46 98 10 Z");

// Cele 3 feluri de banane
const TIPURI = {
  normala:  { culoare: "#f6c744", puncte: 1 },
  aurie:    { culoare: "#ffb300", puncte: 5 },
  stricata: { culoare: "#6b4a2a", puncte: 0 }, // pe asta trebuie s-o ocolești
};

let cos = { x: LATIME / 2, latime: 90 };
let banane = [];
let scor = 0;
let vieti = 3;
let pauzaIntreBanane = 0; // câte secunde mai sunt până apare următoarea banană
let ruleaza = false;
let paused = false; // true = jocul e oprit pe pauză și poate continua
let ultimulTimp = 0;
const taste = { stanga: false, dreapta: false };

// Recordul rămâne salvat în browser (dacă browserul permite)
let record = 0;
try { record = Number(localStorage.getItem("banane-record")) || 0; } catch (e) {}
recordEl.textContent = record;

function porneste() {
  cos.x = LATIME / 2;
  banane = [];
  scor = 0;
  vieti = 3;
  pauzaIntreBanane = 0;
  paused = false;
  actualizeazaPanou();
  ecran.hidden = true;
  ruleaza = true;
  ultimulTimp = performance.now();
  requestAnimationFrame(bucla);
}

// Bucla jocului: rulează de ~60 de ori pe secundă
function bucla(acum) {
  if (!ruleaza) return;
  const dt = Math.min((acum - ultimulTimp) / 1000, 0.05); // secunde trecute de la cadrul anterior
  ultimulTimp = acum;
  actualizeaza(dt);
  deseneaza();
  requestAnimationFrame(bucla);
}

function adaugaBanana() {
  const r = Math.random();
  const tip = r < 0.08 ? "aurie" : r < 0.25 ? "stricata" : "normala"; // 8% aurii, 17% stricate
  banane.push({
    x: 30 + Math.random() * (LATIME - 60),
    y: -30,
    tip,
    rotatie: Math.random() * Math.PI,
    rotire: (Math.random() - 0.5) * 3, // cât de repede se învârte
  });
}

function actualizeaza(dt) {
  // Coșul se mișcă și cu săgețile
  const directie = (taste.dreapta ? 1 : 0) - (taste.stanga ? 1 : 0);
  cos.x = limiteaza(cos.x + directie * 420 * dt);

  // Cu cât ai mai multe puncte, cu atât bananele apar mai des și cad mai repede
  pauzaIntreBanane -= dt;
  if (pauzaIntreBanane <= 0) {
    adaugaBanana();
    pauzaIntreBanane = Math.max(0.35, 1.1 - scor * 0.015);
  }
  const viteza = 120 + scor * 4; // pixeli pe secundă

  banane = banane.filter((b) => {
    b.y += viteza * dt;
    b.rotatie += b.rotire * dt;

    // A ajuns banana în coș?
    const inCos = b.y > INALTIME - 60 && b.y < INALTIME - 25 && Math.abs(b.x - cos.x) < cos.latime / 2 + 10;
    if (inCos) {
      if (b.tip === "stricata") pierdeViata();
      else scor += TIPURI[b.tip].puncte;
      actualizeazaPanou();
      return false; // o scoatem din joc
    }
    // A căzut pe jos?
    if (b.y > INALTIME + 30) {
      if (b.tip !== "stricata") pierdeViata(); // cele stricate pot să cadă liniștite
      return false;
    }
    return true;
  });
}

function pierdeViata() {
  if (!ruleaza) return;
  vieti--;
  actualizeazaPanou();
  if (vieti <= 0) termina();
}

function termina() {
  ruleaza = false;
  const recordNou = scor > record;
  if (recordNou) {
    record = scor;
    try { localStorage.setItem("banane-record", record); } catch (e) {}
  }
  recordEl.textContent = record;
  ecranTitlu.textContent = recordNou ? "Record nou! 🎉" : "Joc terminat!";
  ecranText.textContent = `Ai strâns ${scor} puncte. Recordul tău: ${record}.`;
  butonStart.textContent = "Joacă din nou";
  ecran.hidden = false;
}

function actualizeazaPanou() {
  scorEl.textContent = scor;
  vieteEl.textContent = "❤️".repeat(vieti) + "🤍".repeat(3 - vieti);
}

// ---------- Desenarea ----------
function deseneaza() {
  // Cerul cald, în degrade
  const cer = ctx.createLinearGradient(0, 0, 0, INALTIME);
  cer.addColorStop(0, "#ffe2c6");
  cer.addColorStop(1, "#fff6dd");
  ctx.fillStyle = cer;
  ctx.fillRect(0, 0, LATIME, INALTIME);

  // Soarele și iarba
  ctx.fillStyle = "rgba(246, 199, 68, 0.4)";
  ctx.beginPath();
  ctx.arc(520, 70, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9cc46b";
  ctx.fillRect(0, INALTIME - 14, LATIME, 14);

  banane.forEach(deseneazaBanana);
  deseneazaCos();
}

function deseneazaBanana(b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.rotatie);
  ctx.scale(0.45, 0.45);
  ctx.translate(-60, -40); // ca banana să se învârtă în jurul mijlocului ei
  if (b.tip === "aurie") {
    ctx.shadowColor = "#ffd34d"; // strălucire
    ctx.shadowBlur = 25;
  }
  ctx.fillStyle = TIPURI[b.tip].culoare;
  ctx.fill(formaBanana);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#5a4020";
  ctx.fillRect(97, 3, 9, 10); // codița
  if (b.tip === "stricata") {
    ctx.fillStyle = "#2e1f12"; // pete
    [[40, 62, 5], [68, 59, 6], [90, 40, 4]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function deseneazaCos() {
  const y = INALTIME - 50;
  const l = cos.latime;
  // Corpul coșului (un trapez)
  ctx.fillStyle = "#a0662b";
  ctx.beginPath();
  ctx.moveTo(cos.x - l / 2, y);
  ctx.lineTo(cos.x + l / 2, y);
  ctx.lineTo(cos.x + l / 2 - 12, y + 36);
  ctx.lineTo(cos.x - l / 2 + 12, y + 36);
  ctx.closePath();
  ctx.fill();
  // Marginea de sus și liniile împletiturii
  ctx.fillStyle = "#7a4a1d";
  ctx.fillRect(cos.x - l / 2 - 4, y - 4, l + 8, 8);
  ctx.strokeStyle = "rgba(255, 230, 180, 0.5)";
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cos.x - l / 2 + 4 * i, y + 12 * i);
    ctx.lineTo(cos.x + l / 2 - 4 * i, y + 12 * i);
    ctx.stroke();
  }
}

// ---------- Controale ----------
// Coșul nu are voie să iasă din ecran
function limiteaza(x) {
  return Math.max(cos.latime / 2, Math.min(LATIME - cos.latime / 2, x));
}

// Mouse și deget: coșul urmărește poziția pe orizontală
function mutaCosul(e) {
  if (!ruleaza) return;
  const r = canvas.getBoundingClientRect();
  // canvas-ul poate fi micșorat pe telefon, așa că transformăm pixelii de pe ecran în pixelii jocului
  cos.x = limiteaza((e.clientX - r.left) * (LATIME / r.width));
}
canvas.addEventListener("pointermove", mutaCosul);
canvas.addEventListener("pointerdown", mutaCosul);

// Tastatură: săgețile stânga / dreapta
document.addEventListener("keydown", (e) => {
  if (!ruleaza) return;
  if (e.key === "ArrowLeft") taste.stanga = true;
  else if (e.key === "ArrowRight") taste.dreapta = true;
  else return;
  e.preventDefault();
});
document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft") taste.stanga = false;
  if (e.key === "ArrowRight") taste.dreapta = false;
});

// Același buton: „Continuă” dacă e pauză, altfel joc nou
butonStart.addEventListener("click", () => (paused ? resumeGame() : porneste()));

// ---------- Pauză automată ----------
// Ca să nu pierzi vieți când nu te uiți la joc
function pauseGame() {
  if (!ruleaza) return;
  ruleaza = false;
  paused = true;
  taste.stanga = false;
  taste.dreapta = false;
  ecranTitlu.textContent = "Pauză ⏸️";
  ecranText.textContent = `Scorul tău: ${scor}. Apasă butonul ca să continui.`;
  butonStart.textContent = "Continuă";
  ecran.hidden = false;
}

function resumeGame() {
  paused = false;
  ecran.hidden = true;
  ruleaza = true;
  ultimulTimp = performance.now(); // altfel bananele ar „sări” peste timpul de pauză
  requestAnimationFrame(bucla);
}

// Pauză când schimbi tab-ul…
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseGame();
});
// …sau când derulezi și jocul iese pe jumătate din ecran
new IntersectionObserver((entries) => {
  if (entries[0].intersectionRatio < 0.5) pauseGame(); // se vede mai puțin de jumătate
}, { threshold: 0.5 }).observe(canvas);

deseneaza(); // desenăm scena o dată, ca să se vadă în spatele ecranului de start
