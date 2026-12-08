const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

function setupGallery() {
  const gallery = document.querySelector(".hero__gallery");
  const controls = document.querySelector(".photos__controls");
  const caption = document.querySelector("#photo-caption");
  const count = controls.querySelector("b");

  const photos = [
    { title: caption.textContent, image: gallery.querySelector("img") },
    { file: "house-pines", title: "Терраса среди сосен", alt: "Деревянная терраса с панорамным остеклением", position: "68% 50%" },
    { file: "house-interior", title: "Интерьер дома", alt: "Гостиная с деревянным потолком и открытыми балками", position: "65% 59%" },
    { file: "house-gable", title: "Дом с двускатной кровлей", alt: "Дом с тёмным фасадом и заснеженной двускатной кровлей", position: "76% 55%" },
    { file: "house-winter", title: "Дом на этапе строительства", alt: "Дом с односкатной кровлей в процессе строительства зимой", position: "61% 51%" },
  ];

  let current = 0;
  let requested = current;
  let revision = 0;

  function loadPhoto(photo) {
    if (photo.ready) return photo.ready;
    if (photo.image) return Promise.resolve(photo.image);

    const image = document.createElement("img");
    image.className = "hero__photo";
    image.width = 1280;
    image.height = 960;
    image.alt = photo.alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.setAttribute("aria-hidden", "true");
    image.style.setProperty("--position", photo.position);
    photo.ready = new Promise((resolve, reject) => {
      image.addEventListener("load", () => resolve(image), { once: true });
      image.addEventListener("error", reject, { once: true });
    });
    image.sizes = photos[0].image.sizes;
    image.srcset = `assets/images/${photo.file}-768.webp 768w, assets/images/${photo.file}.webp 1280w`;
    image.src = `assets/images/${photo.file}.webp`;
    gallery.append(image);
    photo.image = image;
    return photo.ready;
  }

  async function show(direction) {
    const next = (requested + direction + photos.length) % photos.length;
    const change = ++revision;
    const photo = photos[next];
    requested = next;

    try {
      const image = await loadPhoto(photo);
      if (typeof image.decode === "function") await image.decode();
      if (change !== revision) return;

      const previous = photos[current].image;
      previous.classList.remove("is-current");
      previous.setAttribute("aria-hidden", "true");
      image.classList.add("is-current");
      image.removeAttribute("aria-hidden");
      caption.textContent = photo.title;
      count.textContent = String(next + 1).padStart(2, "0");
      current = next;
    } catch {
      if (next !== 0 && next !== current) {
        photo.image?.remove();
        delete photo.image;
        delete photo.ready;
      }
      if (change === revision) {
        requested = current;
        caption.textContent = "Фото недоступно. Попробуйте ещё раз.";
      }
    }
  }

  for (const button of controls.querySelectorAll("button")) {
    button.addEventListener("click", () => show(Number(button.dataset.slide)));
  }

  const figure = controls.closest("figure");
  figure.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(event.key === "ArrowRight" ? 1 : -1);
  });

  controls.hidden = false;
}

function setupRequest() {
  const dialog = document.querySelector("#request");
  const format = dialog.querySelector('[name="format"]');

  for (const trigger of document.querySelectorAll("[data-request]")) {
    trigger.addEventListener("click", () => {
      if (trigger.dataset.format) format.value = trigger.dataset.format;
      dialog.showModal();
    });
  }

  // The action attribute activates each form once the live endpoint is available.
  for (const form of document.querySelectorAll(".request__form")) {
    const canSubmit = Boolean(form.getAttribute("action")?.trim());
    form.querySelector('[type="submit"]').disabled = !canSubmit;
    form.querySelector(".request__status").hidden = canSubmit;
    if (!canSubmit) {
      form.addEventListener("submit", (event) => event.preventDefault());
    }
  }
}

function playIntro(gsap) {
  if (motionPreference.matches || document.visibilityState === "hidden" || window.location.hash || window.scrollY > 0) return;

  const intro = document.querySelector(".intro");
  const surface = intro.querySelector(".intro__surface");
  const stage = intro.querySelector(".intro__stage");
  const canvas = stage.querySelector("canvas");
  const renderer = createSoftwareHouse(canvas);
  if (!renderer) return;

  const skip = intro.querySelector(".intro__skip");
  const hero = document.querySelector(".hero__viewport");
  const copy = hero.querySelectorAll(".hero__enter");
  const brand = intro.querySelector(".intro__brand");
  const pages = document.querySelectorAll("header, main, footer");
  const listeners = new AbortController();
  const state = { yaw: .56, targetY: 2.23, walls: 1.74, roof: 4.38, zoom: 1.14 };

  intro.hidden = false;
  for (const section of pages) section.inert = true;
  let aspect = 1;

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    renderer.resize(width, height, true);
    render();
  }

  function render() {
    renderer.draw({
      yaw: state.yaw, vertical: Math.max(11.9, 18.35 / aspect) * state.zoom,
      cameraY: 9.1, targetY: state.targetY, eye: [8.1, 13.3],
      offsets: [0, state.walls, state.roof],
    });
  }

  function finish() {
    const shouldFocus = document.activeElement === skip;
    timeline.kill();
    listeners.abort();
    intro.hidden = true;
    canvas.width = canvas.height = 1;
    for (const section of pages) section.inert = false;
    gsap.set(copy, { clearProps: "opacity,transform" });
    if (shouldFocus) document.querySelector(".header__brand").focus({ preventScroll: true });
  }

  resize();
  const timeline = gsap.timeline({ onComplete: finish });
  timeline
    .set(copy, { opacity: 0, y: 24 }, 0)
    .from(canvas, { opacity: 0, duration: .38, ease: "power2.out" }, 0)
    .from(brand, { opacity: 0, y: 16, duration: .78, ease: "power2.out" }, .18)
    .to(state, { yaw: -.55, targetY: 1.15, zoom: .99, duration: 2.65, ease: "power2.inOut", onUpdate: render }, 0)
    .to(state, { walls: 0, duration: .84, ease: "power3.inOut" }, .48)
    .to(state, { roof: 0, duration: 1.08, ease: "power3.inOut" }, .78)
    .to(brand, { opacity: 0, y: -10, duration: .38 }, 2.14)
    .to(skip, { opacity: 0, duration: .24 }, 2.23)
    .to(surface, { opacity: 0, scale: 1.04, duration: .66, ease: "power2.inOut" }, 2.12)
    .to(copy, { opacity: 1, y: 0, duration: .48, stagger: .075, ease: "power2.out" }, 2.45);

  const options = { signal: listeners.signal };
  skip.addEventListener("click", finish, options);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") finish();
  }, options);
  motionPreference.addEventListener("change", finish, options);
  window.addEventListener("wheel", finish, { ...options, passive: true });
  window.addEventListener("resize", resize, options);
}

function setupMotion() {
  const { gsap, ScrollTrigger } = window;
  if (!gsap) return;

  if (ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.to(".hero__gallery", {
        yPercent: 9,
        ease: "none",
        scrollTrigger: { trigger: ".hero__viewport", start: "top top", end: "bottom top", scrub: true },
      });
    });
  }

  playIntro(gsap);
}

setupGallery();
setupRequest();
setupMotion();
