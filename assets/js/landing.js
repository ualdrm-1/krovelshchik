function setupLightbox() {
  const cards = [...document.querySelectorAll("[data-project]")];
  const filters = document.querySelector(".project-filters");
  const projectGrid = document.querySelector(".project-grid");
  const lightbox = document.querySelector(".lightbox");
  const title = lightbox.querySelector("#lightbox-title");
  const imageArea = lightbox.querySelector(".lightbox__image");
  let visibleCards = cards;
  const filterButtons = [...filters.querySelectorAll("[data-filter]")];
  for (const button of filterButtons) {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      visibleCards = cards.filter(card => filter === "all" || card.dataset.project === filter);
      for (const card of cards) card.hidden = !visibleCards.includes(card);
      for (const option of filterButtons) option.setAttribute("aria-pressed", String(option === button));
      projectGrid.toggleAttribute("data-filtered", filter !== "all");
      window.ScrollTrigger?.refresh();
    });
  }
  filters.hidden = false;

  if (typeof lightbox.showModal !== "function") return;

  const image = document.createElement("img");
  image.width = 1280;
  image.height = 960;
  image.decoding = "async";
  imageArea.append(image);
  let selected = 0;

  function show(index) {
    selected = (index + visibleCards.length) % visibleCards.length;
    const card = visibleCards[selected];
    title.textContent = card.querySelector("strong").textContent;
    image.alt = card.querySelector("img").alt;
    image.src = card.href;
  }

  for (const card of cards) {
    card.setAttribute("aria-haspopup", "dialog");
    card.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(visibleCards.indexOf(card));
      lightbox.showModal();
    });
  }

  for (const button of lightbox.querySelectorAll("[data-project-turn]")) {
    button.addEventListener("click", () => show(selected + Number(button.dataset.projectTurn)));
  }

  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(selected + (event.key === "ArrowLeft" ? -1 : 1));
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
}

function animateLanding() {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;

  const desktop = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    for (const node of document.querySelectorAll("[data-reveal]")) {
      gsap.from(node, {
        y: 29,
        opacity: 0,
        duration: .72,
        ease: "power2.out",
        scrollTrigger: { trigger: node, start: "top 91%", once: true },
        clearProps: "transform,opacity",
      });
    }

    for (const gallery of document.querySelectorAll("[data-stagger]")) {
      gsap.from(gallery.children, {
        y: 28,
        opacity: 0,
        stagger: .09,
        duration: .62,
        ease: "power2.out",
        scrollTrigger: { trigger: gallery, start: "top 91%", once: true },
        clearProps: "transform,opacity",
      });
    }
    for (const card of document.querySelectorAll("[data-image-reveal]")) {
      gsap.from(card, {
        clipPath: "inset(10% 2% 10% 2% round 8px)",
        duration: .9,
        ease: "power3.out",
        scrollTrigger: { trigger: card, start: "top 91%", once: true },
        clearProps: "clipPath",
      });
    }
  });

  gsap.matchMedia().add(desktop, () => {
    for (const card of document.querySelectorAll("[data-image-reveal]")) {
      gsap.fromTo(card.querySelector("img"), { yPercent: -4, scale: 1.09 }, {
        yPercent: 4,
        scale: 1.09,
        ease: "none",
        scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: .6 },
      });
    }

    for (const step of document.querySelectorAll(".process__steps li")) {
      ScrollTrigger.create({
        trigger: step,
        start: "top 72%",
        end: "bottom 45%",
        toggleClass: "is-active",
      });
    }
  });
}

function setupEstimate() {
  const form = document.querySelector("#estimate-form");
  const output = form.querySelector("output");
  const transfer = form.querySelector(".estimate__transfer");
  const message = document.querySelector('.contact-panel__form [name="message"]');
  const numbers = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
  let brief = "";
  let transferred = "";

  form.addEventListener("submit", event => {
    event.preventDefault();
    const { area, rate, technology, scope } = form.elements;
    const squareMetres = area.valueAsNumber;
    const hasRate = Number.isFinite(rate.valueAsNumber);
    const price = hasRate ? rubles.format(squareMetres * rate.valueAsNumber) : "";
    output.textContent = hasRate
      ? `По вашей ставке — ${price}.`
      : "Параметры готовы для заявки на смету.";
    brief = `Площадь: ${numbers.format(squareMetres)} м². Технология: ${technology.value}. Объём работ: ${scope.value}.`;
    if (hasRate) brief += ` Ориентир по моей ставке: ${price}.`;
    transfer.hidden = false;
  });

  form.addEventListener("input", () => {
    output.textContent = "";
    transfer.hidden = true;
  });

  transfer.addEventListener("click", () => {
    const existing = message.value.endsWith(transferred) && transferred
      ? message.value.slice(0, -transferred.length).trimEnd()
      : message.value.trimEnd();
    message.value = [existing, brief].filter(Boolean).join("\n\n");
    transferred = brief;
  });
}

setupLightbox();
setupEstimate();
animateLanding();
