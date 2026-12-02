// =========================================================
// Maimuța fugară: controalele (tastatură, deget, butoane) și pauza.
// Folosește variabilele și funcțiile din monkey-run.js, care se încarcă înainte.
// =========================================================

// ---------- Controale ----------
document.addEventListener("keydown", (e) => {
  if (e.key === "p" || e.key === "P") {
    togglePause();
    return;
  }
  if (!isRunning) return;
  if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
    if (!e.repeat) jump(); // ținută apăsat, tasta nu face sărituri la nesfârșit
  } else if (e.key === "ArrowDown" || e.key === "s") {
    input.isDuckHeld = true;
  } else {
    return;
  }
  e.preventDefault(); // fără asta, Space și săgețile ar derula pagina
});
document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowDown" || e.key === "s") input.isDuckHeld = false;
  // Space ridicat de pe un buton l-ar „apăsa” (de ex. Pauză); în timpul jocului, Space = săritură
  if (e.key === " " && isRunning) e.preventDefault();
});

// Pe ecranul jocului: atingere = săritură, tragere în jos = aplecare
let swipeStartY = null;
let didSwipe = false;
canvas.addEventListener("pointerdown", (e) => {
  swipeStartY = e.clientY;
  didSwipe = false;
});
canvas.addEventListener("pointermove", (e) => {
  if (swipeStartY === null || didSwipe) return;
  if (e.clientY - swipeStartY > SWIPE_DISTANCE) {
    didSwipe = true;
    game.monkey.duckTimer = DUCK_MIN_TIME;
  }
});
canvas.addEventListener("pointerup", () => {
  if (swipeStartY !== null && !didSwipe) jump();
  swipeStartY = null;
});
canvas.addEventListener("pointercancel", () => (swipeStartY = null));

// Butoanele de sub joc: reacționează imediat la apăsare (pointerdown).
// e.detail === 0 înseamnă click din tastatură (Tab + Enter).
const jumpBtn = document.getElementById("run-jump");
const duckBtn = document.getElementById("run-duck");
jumpBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  jump();
});
jumpBtn.addEventListener("click", (e) => {
  if (e.detail === 0) jump();
});
duckBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  input.isDuckHeld = true;
});
["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
  duckBtn.addEventListener(type, () => (input.isDuckHeld = false));
});
duckBtn.addEventListener("click", (e) => {
  if (e.detail === 0 && isRunning) game.monkey.duckTimer = DUCK_MIN_TIME;
});

startBtn.addEventListener("click", () => (isPaused ? resumeGame() : startGame()));
pauseBtn.addEventListener("click", togglePause);
shareBtn.addEventListener("click", async () => {
  shareBtn.disabled = true; // ca să nu se deschidă meniul de două ori
  shareMsgEl.textContent = await sharePage({
    title: "Maimuța fugară",
    text: `Am făcut ${countWithDe(getScore(), "puncte", "punct")} în Maimuța fugară! 🐒🍌 Mă poți întrece?`,
  });
  shareBtn.disabled = false;
});

// ---------- Pauză ----------
function togglePause() {
  if (isRunning) pauseGame();
  else if (isPaused) resumeGame();
}

function pauseGame() {
  if (!isRunning) return;
  isRunning = false;
  isPaused = true;
  input.isDuckHeld = false;
  titleEl.textContent = "Pauză ⏸️";
  textEl.textContent = `Scorul tău: ${getScore()}. Apasă „Continuă” sau tasta P.`;
  startBtn.textContent = "Continuă";
  shareBtn.hidden = true;
  shareMsgEl.textContent = "";
  screenEl.hidden = false;
}

function resumeGame() {
  isPaused = false;
  isRunning = true;
  screenEl.hidden = true;
  startBtn.blur();
  lastTime = performance.now(); // altfel lumea ar „sări” peste timpul de pauză
  requestAnimationFrame(loop);
}

// Pauză automată când schimbi fila sau fereastra
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseGame();
});
window.addEventListener("blur", pauseGame);
// …sau când derulezi și jocul iese pe jumătate din ecran (pe telefon)
new IntersectionObserver((entries) => {
  if (entries[0].intersectionRatio < 0.5) pauseGame();
}, { threshold: 0.5 }).observe(canvas);
