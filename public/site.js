const buildOptions = {
  starter: [
    "Dragon’s Bane",
    "dragon",
    "Hydro bilan Vaporize reaksiyasiga asoslangan jamoada ishlaydigan 4★ nayza.",
  ],
  premium: [
    "Staff of Homa",
    "homa",
    "Hu Taoning 5★ nayzasi. CRIT DMG va maksimal HPni oshiradi. HP 50% dan past bo‘lsa, qo‘shimcha hujum kuchi beradi.",
  ],
};
const buildButtons = document.querySelectorAll("[data-build]");
buildButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const [weapon, image, note] = buildOptions[button.dataset.build];
    document.querySelector("#weapon").textContent = weapon;
    document.querySelector("#weapon-art").src = `media/build/${image}.png`;
    document.querySelector("#weapon-note").textContent = note;
    buildButtons.forEach((item) =>
      item.setAttribute("aria-pressed", item === button),
    );
  });
});

const questions = [
  {
    label: "Hu Tao Wangshengning nechanchi rahbari?",
    options: ["47-rahbari", "77-rahbari", "88-rahbari"],
    correct: 1,
  },
  {
    label: "Hu Tao qaysi elementdan foydalanadi?",
    options: ["Geo", "Anemo", "Pyro"],
    correct: 2,
  },
  {
    label: "Qaysi qobiliyat Hu Taoning nayzasiga Pyro kuchini beradi?",
    options: [
      "Guide to Afterlife",
      "Spirit Soother",
      "Secret Spear of Wangsheng",
    ],
    correct: 0,
  },
];
const count = document.querySelector("#quiz-count");
const question = document.querySelector("#question");
const answers = document.querySelector("#answers");
const feedback = document.querySelector("#feedback");
const next = document.querySelector("#next");
let index = 0;
let score = 0;

function showQuestion() {
  const current = questions[index];
  count.textContent = `${index + 1} / ${questions.length}`;
  question.textContent = current.label;
  answers.replaceChildren();
  feedback.textContent = "";
  next.hidden = true;
  current.options.forEach((label, number) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      [...answers.children].forEach((option, position) => {
        option.disabled = true;
        if (position === current.correct) option.classList.add("correct");
      });
      if (number === current.correct) {
        score += 1;
        feedback.textContent = "To‘g‘ri!";
      } else {
        button.classList.add("incorrect");
        feedback.textContent = `To‘g‘ri javob — ${current.options[current.correct]}.`;
      }
      next.textContent =
        index === questions.length - 1
          ? "Natijani ko‘rish →"
          : "Keyingi savol →";
      next.hidden = false;
      next.focus();
    });
    answers.append(button);
  });
}

next.addEventListener("click", () => {
  if (index === questions.length) {
    index = 0;
    score = 0;
  } else {
    index += 1;
  }
  if (index === questions.length) {
    answers.replaceChildren();
    count.textContent = "NATIJA";
    question.textContent = `${questions.length} ta savoldan ${score} tasi to‘g‘ri.`;
    feedback.textContent = "";
    next.textContent = "Qayta boshlash ↻";
    return;
  }
  showQuestion();
  answers.firstElementChild.focus();
});
showQuestion();
