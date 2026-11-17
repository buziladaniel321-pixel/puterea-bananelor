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
let ultimul = -1;

function showRandomFact() {
  let i;
  do { i = Math.floor(Math.random() * fapte.length); } while (i === ultimul);
  ultimul = i;
  factEl.textContent = fapte[i];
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

// 6) Bara de progres: se umple pe măsură ce derulezi pagina
const progressBar = document.getElementById("progress-bar");

function updateProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  progressBar.style.transform = `scaleX(${ratio})`; // 0 = goală, 1 = plină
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
