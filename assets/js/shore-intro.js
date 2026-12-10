(() => {
  const film = document.querySelector(".shore");
  if (!film) return;
  const stage = film.querySelector(".shore__stage");
  const frame = film.querySelector(".shore-frame");
  const chapters = film.querySelector(".shore-chapters");
  const buttons = [...chapters.querySelectorAll("button")];
  const copy = film.querySelector(".shore-copy");
  const firstLine = copy.querySelector("h1 span");
  const lastLine = copy.querySelector("h1 em");
  const description = copy.querySelector("p");
  const counter = film.querySelector(".shore-counter b");
  const caption = film.querySelector("figcaption b");
  const guide = film.querySelector(".shore-guide");
  const menu = film.querySelector(".shore-menu");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const shots = [
    { at: 0, first: firstLine.textContent, last: lastLine.textContent,
      lines: [...description.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent),
      caption: caption.textContent },
    { at: .53, first: "Линии", last: "дома.", lines: ["Два ската, дерево и стекло.", "Фасад открывается к воде."], caption: "Контур фасада" },
    { at: 1, first: "Тишина", last: "внутри.", lines: ["Мягкий свет в гостиной.", "За стеклом — озеро и лес."], caption: "Вид из гостиной" },
  ];
  const clamp = value => Math.min(1, Math.max(0, value));
  const ramp = (value, start, end) => {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };
  let current = -1;
  let pinned = false;
  let start = 0;
  let distance = 0;
  let raf = 0;
  let lastProgress = -1;

  function render(progress) {
    if (progress === lastProgress) return;
    lastProgress = progress;
    const inside = ramp(progress, .64, .85);
    frame.style.setProperty("--zoom", 1 + .21 * ramp(progress, 0, .6) + .62 * ramp(progress, .6, .84));
    frame.style.setProperty("--wipe", (100 * (1 - ramp(progress, .22, .52))) + "%");
    frame.style.setProperty("--inside", inside);
    frame.style.setProperty("--room-scale", 1.08 - .08 * ramp(progress, .77, 1));
    const selected = progress < .34 ? 0 : progress < .75 ? 1 : 2;
    if (selected === current) return;
    const animate = current !== -1 && pinned;
    current = selected;
    const shot = shots[current];
    firstLine.textContent = shot.first;
    lastLine.textContent = shot.last;
    description.replaceChildren(shot.lines[0], document.createElement("br"), shot.lines[1]);
    counter.textContent = String(current + 1).padStart(2, "0");
    caption.textContent = shot.caption;
    buttons.forEach((button, i) => {
      if (i === current) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    const guideLabel = current === 2 ? "К технологиям" : pinned ? "Листайте вниз" : "Следующий эпизод";
    guide.querySelector("span").textContent = guideLabel;
    guide.setAttribute("aria-label", current === 2 ? guideLabel : "Следующий эпизод");
    if (animate) {
      for (const element of [copy.querySelector("h1"), description]) {
        element.animate?.([{ opacity: .25, transform: "translateY(7px)" }, { opacity: 1, transform: "none" }], { duration: 270, easing: "ease-out" });
      }
    }
  }

  function sync() {
    raf = 0;
    if (pinned) render(clamp((window.scrollY - start) / distance));
  }
  function measure() {
    const height = stage.offsetHeight;
    const wasPinned = pinned;
    pinned = !reduced.matches && height <= window.innerHeight + 1;
    film.toggleAttribute("data-pinned", pinned);
    start = window.scrollY + film.getBoundingClientRect().top;
    distance = Math.max(1, film.offsetHeight - height);
    if (wasPinned !== pinned) {
      current = -1;
      lastProgress = -1;
    }
    if (pinned) sync();
    else if (current === -1) render(0);
  }
  function goTo(index) {
    if (pinned) window.scrollTo({ top: start + shots[index].at * distance, behavior: "smooth" });
    else render(shots[index].at);
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => goTo(index)));
  guide.addEventListener("click", event => {
    if (current === 2 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(current + 1);
  });
  document.querySelectorAll('a[href="#top"]').forEach(link => link.addEventListener("click", () => {
    if (!pinned) render(0);
  }));
  document.addEventListener("click", event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest("a"))) menu.open = false;
  });
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  chapters.hidden = false;
  measure();
  window.addEventListener("scroll", () => {
    if (pinned && !raf) raf = requestAnimationFrame(sync);
  }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);
  reduced.addEventListener("change", measure);
  document.fonts?.ready.then(measure);
})();
