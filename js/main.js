import { initHero } from "./hero-body.js";
import { initUsct } from "./usct-context.js";
import { initNonlinear } from "./nonlinear-ai.js";
import { initLimits } from "./limits-risks.js";
import { initRegulatory } from "./regulatory-future.js";

const presentation = document.querySelector("#presentation");
const slides = [...document.querySelectorAll(".slide")];
const navItems = [...document.querySelectorAll("#side-nav a")];
const progressBar = document.querySelector("#progress-indicator span");
const counter = document.querySelector("#slide-counter");

const controllers = [
  initHero(),
  initUsct(),
  initNonlinear(),
  initLimits(),
  initRegulatory()
];

function setActive(index) {
  slides.forEach((slide, i) => slide.classList.toggle("active", i === index));
  navItems.forEach((item, i) => item.classList.toggle("active", i === index));
  controllers.forEach((controller, i) => controller?.setActive?.(Math.abs(i - index) <= 1));
  counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
}

function updateScrollState() {
  const max = presentation.scrollHeight - presentation.clientHeight;
  const ratio = max <= 0 ? 0 : presentation.scrollTop / max;
  progressBar.style.width = `${ratio * 100}%`;

  let activeIndex = 0;
  let closest = Infinity;
  slides.forEach((slide, index) => {
    const distance = Math.abs(slide.offsetTop - presentation.scrollTop);
    if (distance < closest) {
      closest = distance;
      activeIndex = index;
    }
    const start = slide.offsetTop - presentation.clientHeight;
    const end = slide.offsetTop + slide.offsetHeight;
    const local = (presentation.scrollTop - start) / (end - start);
    controllers[index]?.setProgress?.(local);
  });
  setActive(activeIndex);
}

navItems.forEach((item) => {
  item.addEventListener("click", (event) => {
    event.preventDefault();
    document.querySelector(item.getAttribute("href"))?.scrollIntoView({ behavior: "smooth" });
  });
});

presentation.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState);
setActive(0);
updateScrollState();
