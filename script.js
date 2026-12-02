// 1) Contorul de banane: ~100 miliarde pe an împărțit la secundele dintr-un an
const BANANE_PE_SECUNDA = 100_000_000_000 / (365 * 24 * 60 * 60);
const start = Date.now();
const countEl = document.getElementById("count");
const topCountEl = document.getElementById("top-count"); // contorul din bara de sus (simbolul site-ului)

function actualizeazaContor() {
  const secunde = (Date.now() - start) / 1000;
  const text = Math.floor(secunde * BANANE_PE_SECUNDA).toLocaleString("ro-RO");
  countEl.textContent = text;    // în caseta cu date
  topCountEl.textContent = text; // în bara de sus
}
setInterval(actualizeazaContor, 100);

// 2) Fapte aleatorii
const fapte = [
  "Botanic vorbind, banana este o bacă — la fel ca roșia.",
  "„Bananierul” nu e un copac, ci cea mai mare plantă ierboasă din lume.",
  "India este cel mai mare producător de banane din lume.",
  "Bananele cresc în ciorchini numiți „mâini”, iar o banană se numește „deget”.",
  "Bananele Cavendish nu au semințe viabile, așa că se înmulțesc doar prin lăstari.",
  "Banana plutește în apă, pentru că e mai puțin densă decât apa.",
  "Coaja de banană strălucește ușor albastru sub lumină ultravioletă.",
  "Banana e curbată pentru că, în timp ce crește, fructul se întoarce în sus, spre lumină.",
  "Ecuadorul exportă mai multe banane decât orice altă țară din lume.",
];
const factEl = document.getElementById("fact");
const factSourceEl = document.getElementById("fact-source");
let ultimul = -1;

function showRandomFact() {
  let i;
  do { i = Math.floor(Math.random() * fapte.length); } while (i === ultimul);
  ultimul = i;
  factEl.textContent = fapte[i];
  factSourceEl.textContent = ""; // faptele noastre nu au nevoie de sursă separată
}
document.getElementById("fact-btn").addEventListener("click", showRandomFact);
showRandomFact(); // caseta nu mai e goală când deschizi pagina

// 3) Meniul de pe telefon: butonul ☰ deschide și închide cuprinsul
const sidebar = document.getElementById("sidebar");
const meniuBtn = document.getElementById("meniu-btn");

function seteazaMeniu(deschis) {
  sidebar.classList.toggle("deschis", deschis);
  meniuBtn.setAttribute("aria-expanded", deschis);
}
meniuBtn.addEventListener("click", () => seteazaMeniu(!sidebar.classList.contains("deschis")));
// Când alegi o secțiune din cuprins, meniul se închide singur
sidebar.addEventListener("click", (e) => {
  if (e.target.closest("a")) seteazaMeniu(false);
});
// Meniul se închide și cu tasta Esc sau cu un click în afara lui
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sidebar.classList.contains("deschis")) {
    seteazaMeniu(false);
    meniuBtn.focus();
  }
});
document.addEventListener("click", (e) => {
  const isOutside = !sidebar.contains(e.target) && !meniuBtn.contains(e.target);
  if (isOutside && sidebar.classList.contains("deschis")) seteazaMeniu(false);
});

// 4) Cuprinsul activ: marchează în cuprins secțiunea pe care o citești acum
const linkuriCuprins = [...document.querySelectorAll(".toc a")];
const vizibile = new Set(); // id-urile secțiunilor aflate acum în zona de sus a ecranului

const observator = new IntersectionObserver((intrari) => {
  intrari.forEach((intrare) => {
    if (intrare.isIntersecting) vizibile.add(intrare.target.id);
    else vizibile.delete(intrare.target.id);
  });
  // Dintre secțiunile vizibile, o alegem pe ultima din cuprins (cea mai „adâncă”)
  const activ = linkuriCuprins.filter((a) => vizibile.has(a.hash.slice(1))).pop();
  if (!activ) return;
  linkuriCuprins.forEach((a) => a.classList.toggle("activ", a === activ));
}, { rootMargin: "-84px 0px -60% 0px" }); // zona urmărită: sub bara de sus, până la 40% din ecran

linkuriCuprins.forEach((a) => {
  const sectiune = document.getElementById(a.hash.slice(1));
  if (sectiune) observator.observe(sectiune);
});

// 5) Căutarea: sare la prima secțiune care conține cuvântul căutat
const formularCautare = document.getElementById("cautare");
const campCautare = document.getElementById("cautare-text");
const mesajCautare = document.getElementById("cautare-mesaj");

// Litere mici și fără diacritice, ca „stiinta” să găsească și „Știință”
function simplifica(text) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

formularCautare.addEventListener("submit", (e) => {
  e.preventDefault(); // nu lăsăm formularul să reîncarce pagina
  const cuvant = simplifica(campCautare.value.trim());
  if (!cuvant) return;

  const sectiuni = [...document.querySelectorAll(".article > section")];
  const gasita = sectiuni.find((s) => simplifica(s.textContent).includes(cuvant));

  mesajCautare.textContent = gasita ? "" : "Nimic găsit";
  if (!gasita) return;

  gasita.scrollIntoView({ behavior: "smooth" });
  gasita.classList.add("gasit"); // o face să „clipească” (vezi .gasit în style.css)
  setTimeout(() => gasita.classList.remove("gasit"), 2000);
});
// Mesajul „Nimic găsit” dispare când începi să scrii din nou
campCautare.addEventListener("input", () => (mesajCautare.textContent = ""));

// 6) Bara de progres: se umple pe măsură ce derulezi pagina,
//    iar maimuța aleargă pe ea spre banana de la capăt
const progressBar = document.getElementById("progress-bar");
const progressMonkey = document.getElementById("progress-monkey");
const topbar = document.querySelector(".topbar");
const RUNNER_SPACE = 64;     // loc pentru maimuță și pentru banana de la capăt (px)
const FINISH_RATIO = 0.985;  // „aproape de jos” contează ca final

function updateProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  progressBar.style.transform = `scaleX(${ratio})`; // 0 = goală, 1 = plină
  const track = topbar.clientWidth - RUNNER_SPACE;
  // „translate”, nu „transform”: transform e folosit de animația de țopăit de la final
  progressMonkey.style.translate = `${Math.round(ratio * track)}px 0`;
  topbar.classList.toggle("is-finished", ratio >= FINISH_RATIO); // maimuța „mănâncă” banana
}
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();

// 7) Barele cu producătorii „cresc” abia când ajung pe ecran
const producerBars = document.querySelector(".bare");
producerBars.classList.add("bars-hidden"); // fără JavaScript, barele rămân pur și simplu pline

new IntersectionObserver((entries, observer) => {
  if (!entries[0].isIntersecting) return;
  producerBars.classList.remove("bars-hidden"); // CSS-ul face animația
  observer.disconnect(); // o singură dată e de ajuns
}, { threshold: 0.6 }).observe(producerBars);

// 8) Istoria se „desenează”: anii apar pe rând când ajungi la cronologie
const timeline = document.querySelector(".timeline");
[...timeline.children].forEach((item, i) => item.style.setProperty("--i", i)); // ordinea, pentru întârziere
timeline.classList.add("timeline-hidden"); // fără JavaScript, cronologia se vede direct

new IntersectionObserver((entries, observer) => {
  if (!entries[0].isIntersecting) return;
  timeline.classList.remove("timeline-hidden");
  observer.disconnect();
}, { threshold: 0.3 }).observe(timeline);

// 9) Banana din logo se curăță la click (și se „îmbracă” la loc la al doilea click)
const logoIcon = document.getElementById("logo-icon");
document.getElementById("logo").addEventListener("click", () => logoIcon.classList.toggle("is-peeled"));

// 10) Surpriza: ploaia de banane
//     – 5 apăsări pe banana din caseta cu date, una după alta;
//     – sau cuvântul „banana” scris pe tastatură (nu într-un câmp de text).
const RAIN_DROPS = 40;
const CLICKS_FOR_RAIN = 5;
const CLICK_WINDOW_MS = 2000;  // cât timp ai între două apăsări
const SECRET_WORD = "banana";
const infoBanana = document.getElementById("infobox-banana");
let bananaClicks = 0;
let clickResetTimer = 0;
let typedLetters = "";

infoBanana.addEventListener("click", () => {
  bananaClicks++;
  clearTimeout(clickResetTimer);
  clickResetTimer = setTimeout(() => (bananaClicks = 0), CLICK_WINDOW_MS);
  wiggle(infoBanana);
  if (bananaClicks < CLICKS_FOR_RAIN) return;
  bananaClicks = 0;
  rainBananas(RAIN_DROPS);
});

document.addEventListener("keydown", (e) => {
  // e.target poate fi și documentul (care nu are .closest), de aici „?.”
  if (e.key.length !== 1 || e.target.closest?.("input, textarea")) return;
  typedLetters = (typedLetters + e.key.toLowerCase()).slice(-SECRET_WORD.length);
  if (typedLetters === SECRET_WORD) rainBananas(RAIN_DROPS);
});

// Banana se clatină scurt la fiecare apăsare
function wiggle(element) {
  if (reducedMotionQuery.matches) return;
  element.animate(
    [{ transform: "rotate(0)" }, { transform: "rotate(-12deg) scale(1.08)" }, { transform: "rotate(10deg)" }, { transform: "rotate(0)" }],
    { duration: 400, easing: "ease-out" },
  );
}

// 11) Butonul „Distribuie articolul”
const shareBtn = document.getElementById("share-btn");
const shareMsg = document.getElementById("share-msg");

shareBtn.addEventListener("click", async () => {
  shareBtn.disabled = true; // ca să nu se deschidă meniul de două ori
  shareMsg.textContent = await sharePage({
    title: "Puterea bananelor în lume",
    text: "Uite ce am găsit pe Bananopedia: cum a schimbat banana lumea 🍌",
  });
  shareBtn.disabled = false;
});

// 12) Fapte de pe Wikipedia: frazele de la începutul a trei articole despre banane
const WIKI_ARTICLES = ["Banană", "Bananier", "Banană de gătit"];
const WIKI_API = "https://ro.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1"
  + `&exlimit=max&redirects=1&format=json&origin=*&titles=${encodeURIComponent(WIKI_ARTICLES.join("|"))}`;
const MIN_FACT_LENGTH = 40;   // fraze prea scurte nu spun nimic
const MAX_FACT_LENGTH = 220;  // fraze prea lungi nu încap frumos în casetă
const wikiBtn = document.getElementById("wiki-fact-btn");
let wikiFacts = [];           // { text, title }; se încarcă la prima apăsare
let lastWikiFact = -1;

async function loadWikiFacts() {
  const response = await fetch(WIKI_API);
  if (!response.ok) throw new Error(`Wikipedia a răspuns cu eroarea ${response.status}`);
  const data = await response.json();
  const pages = Object.values(data.query?.pages ?? {});
  return pages.flatMap((page) => splitIntoSentences(page.extract ?? "").map((text) => ({ text, title: page.title })));
}

// Împarte textul în fraze: după . ! ? urmat de spațiu și de o literă mare sau o cifră
function splitIntoSentences(text) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-ZĂÂÎȘȚ0-9])/)
    .filter((sentence) => sentence.length >= MIN_FACT_LENGTH && sentence.length <= MAX_FACT_LENGTH);
}

function showWikiFact() {
  let i;
  do { i = Math.floor(Math.random() * wikiFacts.length); } while (i === lastWikiFact && wikiFacts.length > 1);
  lastWikiFact = i;
  const { text, title } = wikiFacts[i];
  factEl.textContent = text;
  // Sursa, cu link spre articol (textul vine de pe Wikipedia, deci doar textContent)
  const link = document.createElement("a");
  link.href = `https://ro.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
  link.textContent = `„${title}”`;
  factSourceEl.replaceChildren("Din Wikipedia, articolul ", link, " (licență CC BY-SA).");
}

wikiBtn.addEventListener("click", async () => {
  wikiBtn.disabled = true;
  try {
    if (wikiFacts.length === 0) {
      factEl.textContent = "Se încarcă de pe Wikipedia…";
      factSourceEl.textContent = "";
      wikiFacts = await loadWikiFacts();
    }
    if (wikiFacts.length === 0) throw new Error("Wikipedia nu a trimis nicio frază potrivită");
    showWikiFact();
  } catch (error) {
    showRandomFact();
    factSourceEl.textContent = "Nu am putut încărca Wikipedia (poate nu ai internet), așa că ți-am arătat un fapt de-al nostru.";
  } finally {
    wikiBtn.disabled = false;
  }
});

// 13) Caseta cu Maimuța fugară arată ce ai făcut deja în jocul acela
const promoStats = document.getElementById("game-promo-stats");
const monkeyTotal = readStoredNumber("maimuta-banane-total");
const monkeyRecord = readStoredNumber("maimuta-record");
if (monkeyTotal > 0 || monkeyRecord > 0) {
  promoStats.textContent = `Maimuța ta a strâns până acum ${countWithDe(monkeyTotal, "banane", "banană")}. `
    + `Recordul tău: ${countWithDe(monkeyRecord, "puncte", "punct")}.`;
}
