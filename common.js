// =========================================================
// Lucruri comune pentru Bananopedia și pentru ambele jocuri:
// desenul bananei pe canvas, ploaia de banane, distribuirea
// linkului și salvarea numerelor (record, total) în browser.
// =========================================================

const SVG_NS = "http://www.w3.org/2000/svg";
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

// ---------- Banana desenată pe canvas ----------
// Aceeași formă ca în logo (desenul are 120 x 80)
const BANANA_PATH = new Path2D("M98 10 L106 12 C110 56 62 84 14 62 C12 61 13 58 16 58 C56 64 92 46 98 10 Z");
const ROTTEN_SPOTS = [[40, 62, 5], [68, 59, 6], [90, 40, 4]];

// Desenează banana în coordonatele desenului (120 x 80).
// Cine o cheamă mută, rotește și micșorează înainte (translate, rotate, scale).
function drawBanana(ctx, color, { isGlowing = false, isRotten = false } = {}) {
  if (isGlowing) {
    ctx.shadowColor = "#ffd34d"; // strălucire
    ctx.shadowBlur = 25;
  }
  ctx.fillStyle = color;
  ctx.fill(BANANA_PATH);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#5a4020";
  ctx.fillRect(97, 3, 9, 10); // codița
  if (!isRotten) return;
  ctx.fillStyle = "#2e1f12"; // pete
  ROTTEN_SPOTS.forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ---------- Ploaia de banane ----------
const RAIN_MAX_DELAY_S = 1.2;
const RAIN_MIN_FALL_S = 1.8;
const RAIN_EXTRA_FALL_S = 1.2;
const RAIN_CLEANUP_MS = 4200; // după ce cade și ultima banană

// Bananele cad peste toată pagina, apoi dispar. Pagina trebuie să aibă simbolul #banana.
function rainBananas(count) {
  if (reducedMotionQuery.matches) return; // cine a cerut mai puține animații nu primește ploaia
  const layer = document.createElement("div");
  layer.className = "banana-rain";
  layer.setAttribute("aria-hidden", "true");

  for (let i = 0; i < count; i++) {
    const drop = document.createElementNS(SVG_NS, "svg");
    drop.setAttribute("viewBox", "0 0 120 80");
    drop.classList.add("banana-drop");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#banana");
    drop.append(use);
    // Fiecare banană are alt loc, altă întârziere și altă viteză (CSS-ul citește variabilele)
    drop.style.setProperty("--x", `${Math.random() * 100}vw`);
    drop.style.setProperty("--delay", `${Math.random() * RAIN_MAX_DELAY_S}s`);
    drop.style.setProperty("--fall", `${RAIN_MIN_FALL_S + Math.random() * RAIN_EXTRA_FALL_S}s`);
    drop.style.setProperty("--spin", `${Math.round((Math.random() - 0.5) * 720)}deg`);
    layer.append(drop);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), RAIN_CLEANUP_MS);
}

// ---------- Distribuirea linkului ----------
// Pe telefon deschide meniul de distribuire; altfel copiază linkul.
// Întoarce mesajul de arătat utilizatorului (gol = nu e nevoie de mesaj).
async function sharePage({ title, text }) {
  const url = location.href.split("#")[0];
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return "";
    } catch (error) {
      if (error.name === "AbortError") return ""; // a închis meniul: nu e o greșeală
      // Altfel încercăm copierea, mai jos
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "Linkul a fost copiat! Lipește-l unde vrei. 📋";
  } catch (error) {
    return `Nu am putut copia singur linkul. Copiază-l de aici: ${url}`;
  }
}

// ---------- Numere salvate în browser ----------
function readStoredNumber(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch (error) {
    return 0; // browserul nu lasă salvarea (de ex. modul privat): pornim de la 0
  }
}

// Întoarce false dacă browserul nu lasă salvarea, ca jocul să poată spune asta
function storeNumber(key, value) {
  try {
    localStorage.setItem(key, String(value));
    return true;
  } catch (error) {
    return false;
  }
}

// „1 banană”, „5 banane”, „27 de banane”: în română, de la 20 în sus (și la sute) se pune „de”
function countWithDe(count, plural, singular) {
  if (count === 1) return `1 ${singular}`;
  const lastTwo = count % 100;
  const needsDe = count !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return `${count.toLocaleString("ro-RO")} ${needsDe ? "de " : ""}${plural}`;
}
