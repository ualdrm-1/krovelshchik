(() => {
  const film = document.querySelector(".film");
  const stage = film.querySelector(".film__stage");
  const chapters = film.querySelector(".film-chapters");
  const buttons = [...chapters.querySelectorAll("button")];
  const guide = film.querySelector(".film-scroll");
  const heading = film.querySelector("h1");
  const titleFirst = film.querySelector("[data-title-first]");
  const titleLast = film.querySelector("[data-title-last]");
  const description = film.querySelector(".film-copy__description");
  const degrees = film.querySelector("[data-degrees]");
  const place = film.querySelector("[data-weather-place]");
  const icon = film.querySelector(".film-weather__icon");
  const menu = film.querySelector(".film-menu");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = [
    { at: 0, first: titleFirst.textContent, last: titleLast.textContent, copy: description.textContent },
    { at: .48, first: "Ближе", last: "к свету.", copy: "За стеклом уже горит свет. Подойдите к фасаду и загляните в гостиную." },
    { at: .94, first: "За окном", last: "лес.", copy: "Из тёплой гостиной видны заснеженные сосны. Теперь лес по другую сторону стекла." },
  ];
  let current = -1;
  let frame = 0;
  let scrubbing = false;
  const clamp = value => Math.max(0, Math.min(1, value));
  function ease(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  function render(progress) {
    const room = ease((progress - .59) / .23);
    stage.style.setProperty("--zoom", (1 + 1.22 * ease(progress / .86)).toFixed(4));
    stage.style.setProperty("--interior", room.toFixed(4));
    stage.style.setProperty("--room-scale", (1.08 - .08 * ease((progress - .65) / .35)).toFixed(4));
    const selected = progress < .28 ? 0 : progress < .72 ? 1 : 2;
    const bounds = [0, .28, .72, 1];
    buttons.forEach((button, i) => {
      const fill = clamp((progress - bounds[i]) / (bounds[i + 1] - bounds[i]));
      button.style.setProperty("--fill", i === selected ? Math.max(.16, fill) : fill);
    });
    if (current === selected) return;
    const changeShot = current >= 0 && !reduced.matches;
    current = selected;
    const scene = scenes[current];
    titleFirst.textContent = scene.first;
    titleLast.textContent = scene.last;
    description.textContent = scene.copy;
    if (changeShot) {
      for (const node of [heading, description]) {
        node.animate?.([{ opacity: .2, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], {
          duration: 330, easing: "ease-out",
        });
      }
    }
    degrees.textContent = current === 2 ? "+22°" : "−24°";
    place.textContent = current === 2 ? "Внутри" : "Снаружи";
    icon.textContent = current === 2 ? "☀" : "❄";
    buttons.forEach((button, i) => {
      if (i === selected) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    guide.querySelector("span").textContent = current === 2 ? "К технологиям" : scrubbing ? "Листайте вниз" : "Следующая сцена";
    guide.setAttribute("aria-label", current === 2 ? "К технологиям" : "Следующая сцена — " + buttons[current + 1].textContent.slice(2));
  }

  function update() {
    frame = 0;
    if (!scrubbing) return;
    const rect = film.getBoundingClientRect();
    render(clamp(-rect.top / (rect.height - stage.offsetHeight)));
  }
  function schedule() {
    if (scrubbing && !frame && (film.getBoundingClientRect().bottom > 0 || current !== 2)) {
      frame = requestAnimationFrame(update);
    }
  }
  function configure() {
    // A tall text layout at large font sizes must be able to scroll past the screen.
    scrubbing = !reduced.matches && stage.offsetHeight <= window.innerHeight + 1;
    film.toggleAttribute("data-scrub", scrubbing);
    current = -1;
    if (scrubbing) update();
    else render(0);
  }
  function goTo(index) {
    if (!scrubbing) {
      render(scenes[index].at);
      return;
    }
    const distance = film.offsetHeight - stage.offsetHeight;
    const target = window.scrollY + film.getBoundingClientRect().top + scenes[index].at * distance;
    window.scrollTo({ top: target, behavior: "smooth" });
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => goTo(index)));
  guide.addEventListener("click", event => {
    if (current === 2 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(current + 1);
  });
  document.querySelector("[data-replay]").addEventListener("click", () => {
    if (!scrubbing) render(0);
  });
  menu.addEventListener("click", event => {
    if (event.target.closest("a")) menu.open = false;
  });
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });

  chapters.hidden = false;
  configure();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", configure);
  window.addEventListener("pageshow", configure);
  reduced.addEventListener("change", configure);
  document.fonts?.ready.then(configure);
})();
