const COLORS = [
  "#c98f3d",
  "#7fa650",
  "#5b7f9e",
  "#ece5db",
  "#c75c4a",
  "#9b6fb0",
];

/** Dependency-free confetti burst: falling CSS-animated particles. */
export function fireConfetti(count = 90) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "confetti";
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = COLORS[i % COLORS.length];
    el.style.animationDelay = `${Math.random() * 0.5}s`;
    el.style.animationDuration = `${2 + Math.random() * 2}s`;
    el.style.setProperty("--drift", `${(Math.random() * 2 - 1) * 160}px`);
    el.style.setProperty("--spin", `${Math.random() * 900 - 450}deg`);
    if (Math.random() < 0.4) el.style.borderRadius = "50%";
    document.body.appendChild(el);
    el.addEventListener("animationend", () => el.remove());
  }
}
