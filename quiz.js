// =========================================================
// Quiz: „Cât de bine cunoști banana?”
// O întrebare pe rând. După fiecare răspuns vezi explicația
// și un link spre secțiunea din articol unde scrie răspunsul.
// =========================================================

// Fiecare întrebare: textul, variantele, poziția răspunsului corect (de la 0),
// explicația și id-ul secțiunii din articol.
const QUESTIONS = [
  {
    text: "Din punct de vedere botanic, banana este…",
    answers: ["o nucă", "o bacă, la fel ca roșia", "o drupă, la fel ca piersica"],
    correct: 1,
    explain: "Banana este o bacă, la fel ca roșia și strugurele.",
    section: "descriere",
  },
  {
    text: "Cine a inventat expresia „republică bananieră”?",
    answers: ["Mark Twain", "Ernest Hemingway", "O. Henry"],
    correct: 2,
    explain: "Scriitorul O. Henry, în 1904, inspirat de Honduras.",
    section: "republica-bananiera",
  },
  {
    text: "Ce soi de banane domină azi comerțul mondial?",
    answers: ["Cavendish", "Gros Michel", "Plantain"],
    correct: 0,
    explain: "Cavendish. Soiul Gros Michel a fost distrus de boala Panama în anii 1950.",
    section: "o-singura-clona",
  },
  {
    text: "Care țară produce cele mai multe banane?",
    answers: ["Ecuador", "India", "Brazilia"],
    correct: 1,
    explain: "India. Ecuadorul este cel mai mare exportator, dar nu cel mai mare producător.",
    section: "productie",
  },
  {
    text: "De ce sunt bananele puțin „radioactive”?",
    answers: ["Conțin potasiu-40", "Cresc lângă vulcani", "Din cauza îngrășămintelor"],
    correct: 0,
    explain: "O parte foarte mică din potasiul din banane este potasiu-40, care e radioactiv. Nu e niciun pericol.",
    section: "banana-radioactiva",
  },
];

const progressEl = document.getElementById("quiz-progress");
const questionEl = document.getElementById("quiz-question");
const answersEl = document.getElementById("quiz-answers");
const feedbackEl = document.getElementById("quiz-feedback");
const nextBtn = document.getElementById("quiz-next");

let current = 0;     // la ce întrebare suntem
let points = 0;      // câte răspunsuri corecte
let finished = false;

// Afișează întrebarea curentă cu butoanele de răspuns
function showQuestion(moveFocus) {
  const q = QUESTIONS[current];
  progressEl.textContent = `Întrebarea ${current + 1} din ${QUESTIONS.length}`;
  questionEl.textContent = q.text;
  feedbackEl.textContent = "";
  feedbackEl.className = "quiz-feedback";
  nextBtn.hidden = true;

  answersEl.replaceChildren(...q.answers.map((answer, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = answer;
    btn.addEventListener("click", () => choose(i));
    return btn;
  }));
  // La prima încărcare nu mutăm focusul, altfel pagina ar sări la quiz
  if (moveFocus) answersEl.firstChild.focus();
}

// Ce se întâmplă când alegi un răspuns
function choose(index) {
  const q = QUESTIONS[current];
  const isRight = index === q.correct;
  if (isRight) points++;

  // Blocăm butoanele și marcăm răspunsul corect (și pe cel greșit, dacă e cazul)
  [...answersEl.children].forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correct) btn.classList.add("correct");
    else if (i === index) btn.classList.add("wrong");
  });

  // Mesajul are și text (✅/❌), nu doar culoare
  feedbackEl.className = "quiz-feedback " + (isRight ? "correct" : "wrong");
  feedbackEl.textContent = (isRight ? "✅ Corect! " : "❌ Nu chiar. ") + q.explain + " ";
  const link = document.createElement("a");
  link.href = "#" + q.section;
  link.textContent = "Citește în articol";
  feedbackEl.append(link);

  const isLast = current === QUESTIONS.length - 1;
  nextBtn.textContent = isLast ? "Vezi rezultatul 🏁" : "Următoarea întrebare →";
  nextBtn.hidden = false;
  nextBtn.focus();
}

// Ecranul final, cu un mesaj în funcție de scor
function showResult() {
  finished = true;
  progressEl.textContent = "Gata!";
  questionEl.textContent = `Ai răspuns corect la ${points} din ${QUESTIONS.length} întrebări.`;
  answersEl.replaceChildren();
  feedbackEl.className = "quiz-feedback";
  if (points === QUESTIONS.length) {
    feedbackEl.textContent = "Perfect! Ești un adevărat expert în banane. 🍌👑";
    rainBananas(40); // din common.js: plouă cu banane de bucurie
  } else if (points >= 3) feedbackEl.textContent = "Foarte bine! Mai citești puțin și ajungi expert. 🍌";
  else feedbackEl.textContent = "Mai citește articolul și încearcă din nou! 📖";
  nextBtn.textContent = "Încearcă din nou 🔄";
}

nextBtn.addEventListener("click", () => {
  if (finished) {
    // O luăm de la capăt
    finished = false;
    current = 0;
    points = 0;
    showQuestion(true);
  } else if (current < QUESTIONS.length - 1) {
    current++;
    showQuestion(true);
  } else {
    showResult();
  }
});

showQuestion(false);
