(() => {
  const cfg = estimateConfig;
  const form = document.getElementById("estimate-form");
  const find = selector => form.querySelector(selector);
  const area = form.elements.area;
  const slider = find("#estimate-slider");
  const areaHint = find("#est-area-hint");
  const price = find("#estimate-price");
  const transfer = find("[data-transfer]");
  const dock = find(".est-mobile-total");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const numbers = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  const plurals = new Intl.PluralRules("ru-RU");
  const squareUnits = { one: "квадратный метр", few: "квадратных метра", many: "квадратных метров", other: "квадратного метра" };
  const rubles = n => numbers.format(n) + " ₽";
  const limit = n => Math.max(cfg.area.min, Math.min(cfg.area.max, n));
  const own = (obj, key) => typeof key === "string" && Object.hasOwn(obj, key);
  const request = document.querySelector("#request form");
  const plaque = request.querySelector(".request-estimate");
  const saved = request.elements.estimate;

  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  // В плитках остаются нативные radio: стрелки, Tab и Space работают без эмуляции.
  const icons = {
    modular: "M3 11h11v10H3z M14 6h7v15h-7 M6 14h4v4H6z",
    frame: "M2 12 12 3l10 9 M5 10v11h14V10 M8 21V10l8 11V10",
    block: "M2 7h20v14H2z M2 14h20 M9 7v7 M16 14v7",
    monolith: "M3 20V9h9V4h9v16z M7 12v5 M15 8v3h3V8z",
  };
  function options(container, name, entries, selected) {
    for (const [key, { title, note }] of entries) {
      const label = node("label", null, "est-option");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = key;
      input.checked = key === selected;
      const face = node("span", null, "est-face");
      if (icons[key]) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", icons[key]);
        svg.append(path);
        face.append(svg);
      }
      face.append(node("span", title));
      if (note) face.append(node("small", note));
      label.append(input, face);
      container.append(label);
    }
  }
  options(find('[data-options="technology"]'), "technology",
    Object.entries(cfg.technologies).map(([key, t]) => [key, { title: t.name, note: t.note }]), cfg.defaults.tech);
  options(find('[data-options="package"]'), "package",
    Object.entries(cfg.kits).map(([key, title]) => [key, { title }]), cfg.defaults.kit);

  for (const field of [area, slider]) {
    field.min = cfg.area.min;
    field.max = cfg.area.max;
  }
  slider.step = cfg.area.step;
  const presets = cfg.area.presets.map(n => {
    const button = node("button", n + " м²");
    button.type = "button";
    button.addEventListener("click", () => setParams({ area: n }));
    find(".est-presets").append(button);
    return { n, button };
  });

  function setParams(params = {}) {
    const patch = {};
    const tech = params.tech === "gasbeton" ? "block" : params.tech;
    if (own(cfg.technologies, tech)) patch.tech = tech;
    if (own(cfg.kits, params.kit)) patch.kit = params.kit;
    if ((typeof params.area === "number" || typeof params.area === "string" && /^\d+(?:\.\d+)?$/.test(params.area)) && Number.isFinite(Number(params.area))) {
      patch.area = limit(Number(params.area));
      area.value = patch.area;
      areaHint.textContent = patch.area === Number(params.area) ? "" : boundsHint(patch.area);
    }
    siteState.set(patch);
  }
  window.estimateSetParams = setParams;
  const boundsHint = n => "Диапазон " + cfg.area.min + "–" + cfg.area.max + " м². Для расчёта взято " + n + " м².";
  function editArea() {
    const entered = area.valueAsNumber;
    const valid = Number.isFinite(entered);
    const bounded = valid ? limit(entered) : null;
    areaHint.textContent = !valid ? "Введите площадь дома." : bounded !== entered ? boundsHint(bounded) : "";
    siteState.set({ area: bounded });
  }
  area.addEventListener("input", editArea);
  area.addEventListener("blur", () => {
    if (siteState.get().area !== null) area.value = siteState.get().area;
  });
  slider.addEventListener("input", () => {
    const n = cfg.area.min + Math.round((slider.valueAsNumber - cfg.area.min) / cfg.area.step) * cfg.area.step;
    setParams({ area: n });
  });
  slider.addEventListener("keydown", event => {
    if (slider.step !== "any" || !["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const steps = (slider.valueAsNumber - cfg.area.min) / cfg.area.step;
    const next = ["ArrowUp", "ArrowRight"].includes(event.key) ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
    setParams({ area: cfg.area.min + next * cfg.area.step });
  });
  form.addEventListener("change", event => {
    if (event.target.name === "technology") setParams({ tech: event.target.value });
    if (event.target.name === "package") setParams({ kit: event.target.value });
  });
  for (const link of document.querySelectorAll("[data-estimate-technology]")) {
    link.addEventListener("click", () => setParams({ tech: link.dataset.estimateTechnology }));
  }

  function totalFor(tech, square, kit) {
    return Math.round(square * cfg.rates[tech] * cfg.packages[kit]);
  }
  function calculate({ tech, area: square, kit }) {
    if (square === null) return null;
    const total = totalFor(tech, square, kit);
    const included = cfg.layers.filter(layer => layer.kits.includes(kit));
    const weight = included.reduce((sum, layer) => sum + layer.share, 0);
    // Округляем накопленный итог: последняя строка получает остаток до целого рубля.
    let sum = 0, allocated = 0, percent = 0;
    const parts = cfg.layers.map(layer => {
      const on = layer.kits.includes(kit);
      if (on) sum += layer.share;
      const end = Math.round(total * sum / weight);
      const percentEnd = Math.round(1000 * sum / weight);
      const part = { layer, on, cost: end - allocated, percent: (percentEnd - percent) / 10, start: percent / 10 };
      allocated = end;
      percent = percentEnd;
      return part;
    });
    return { total, parts, count: included.length, low: Math.round(total * cfg.range.low), high: Math.round(total * cfg.range.high) };
  }

  const layers = cfg.layers.map(layer => {
    const row = node("div", null, "est-row");
    row.dataset.layer = layer.id;
    row.tabIndex = 0;
    const label = node("span", layer.name);
    const share = node("span", null, "est-share");
    const amount = node("strong");
    row.append(label, share, amount);
    find(".est-rows").append(row);
    const segment = node("i");
    segment.dataset.layer = layer.id;
    find(".est-stack").append(segment);
    const shape = find(`svg [data-layer="${layer.id}"]`);
    return { row, share, amount, segment, shape };
  });
  // Один идентификатор связывает графику, строку и сегмент.
  function highlight(id) {
    for (const el of form.querySelectorAll("[data-layer]")) el.classList.toggle("is-highlighted", el.dataset.layer === id);
  }
  for (const { row, shape } of layers) {
    for (const el of [row, shape]) {
      el.addEventListener("pointerenter", () => highlight(el.dataset.layer));
      el.addEventListener("pointerleave", () => highlight(document.activeElement?.dataset.layer));
      el.addEventListener("focus", () => highlight(el.dataset.layer));
      el.addEventListener("blur", () => highlight(null));
    }
  }
  const peers = Object.entries(cfg.technologies).map(([key, t]) => {
    const button = node("button", null, "est-peer");
    button.type = "button";
    const amount = node("strong");
    const track = node("span", null, "est-track");
    const fill = node("i");
    track.append(fill);
    button.append(node("span", t.name), amount, track);
    button.addEventListener("click", () => setParams({ tech: key }));
    find(".est-peer-list").append(button);
    return { key, button, amount, fill };
  });
  const band = result => "от " + numbers.format(result.low) + " до " + rubles(result.high);
  function summary(state, result) {
    const lines = [
      "Расчёт дома", cfg.technologies[state.tech].name + " · " + numbers.format(state.area) + " м² · " + cfg.kits[state.kit],
      "Расчётная стоимость — " + rubles(result.total), "Диапазон — " + band(result),
    ];
    if (state.house) lines.push("Дом из каталога — " + state.house.name);
    for (const p of result.parts.filter(p => p.on)) lines.push(p.layer.name + " — " + rubles(p.cost) + " (" + numbers.format(p.percent) + " %)");
    lines.push("Демонстрационные ставки. Смету уточняют по проекту и участку.");
    return lines.join("\n");
  }

  let frame = 0, displayed = null, target = null;
  function countTo(next) {
    if (next === target && !motion.matches) return;
    target = next;
    cancelAnimationFrame(frame);
    if (next === null || displayed === null || motion.matches) {
      displayed = next;
      price.textContent = next === null ? "—" : rubles(next);
      return;
    }
    const from = displayed, start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 320);
      displayed = Math.round(from + (next - from) * (1 - (1 - progress) ** 3));
      price.textContent = rubles(displayed);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  motion.addEventListener("change", () => { if (motion.matches) countTo(target); });

  let announcement, currentSummary = "";
  const copy = find("[data-copy]");
  function render(state) {
    const { tech, area: square, kit } = state;
    const result = calculate(state);
    form.elements.technology.value = tech;
    form.elements.package.value = kit;
    if (document.activeElement !== area) area.value = square ?? "";
    // Каталожные площади между шагами сохраняются точно до следующего движения ползунка.
    slider.step = square != null && (square - cfg.area.min) % cfg.area.step !== 0 ? "any" : String(cfg.area.step);
    slider.value = square ?? cfg.area.min;
    slider.setAttribute("aria-valuetext", square == null ? "Площадь не указана" : numbers.format(square) + " " + squareUnits[plurals.select(square)]);
    for (const { n, button } of presets) button.setAttribute("aria-pressed", String(n === square));
    find("[data-drawing-kit]").textContent = cfg.kits[kit];
    for (const shape of form.querySelectorAll("[data-roof]")) shape.style.display = shape.dataset.roof === cfg.technologies[tech].roof ? "" : "none";

    countTo(result?.total ?? null);
    find("[data-range]").textContent = result ? band(result) : "Введите площадь для расчёта";
    find("[data-unit-price]").textContent = result ? rubles(cfg.rates[tech] * cfg.packages[kit]) + " / м²" : "— ₽ / м²";
    find("[data-count]").textContent = result ? "Этапов: " + result.count + " из " + layers.length : "Этапы —";
    layers.forEach(({ row, share, amount, segment, shape }, index) => {
      const p = result?.parts[index];
      const on = Boolean(p?.on);
      const layer = cfg.layers[index];
      row.classList.toggle("is-off", !on);
      shape.classList.toggle("is-off", !on);
      shape.setAttribute("aria-label", layer.name + (on ? " — " + rubles(p.cost) : (result ? " — вне комплектации" : " — площадь не указана")));
      share.textContent = on ? numbers.format(p.percent) + " %" : "";
      amount.textContent = on ? rubles(p.cost) : result ? "Не входит" : "—";
      segment.style.transform = `translateX(${p?.start ?? 0}%) scaleX(${(p?.percent ?? 0) / 100})`;
    });
    const maxRate = Math.max(...Object.values(cfg.rates));
    for (const peer of peers) {
      peer.button.setAttribute("aria-pressed", String(peer.key === tech));
      peer.amount.textContent = result ? rubles(totalFor(peer.key, square, kit)) : "—";
      peer.fill.style.transform = "scaleX(" + (result ? cfg.rates[peer.key] / maxRate : 0) + ")";
    }
    currentSummary = result ? summary(state, result) : "";
    transfer.disabled = copy.disabled = !result;
    const added = result && !saved.disabled && saved.value === currentSummary;
    transfer.textContent = added ? "Добавлено ✓" : "Перенести расчёт в заявку";
    dock.querySelector("button").disabled = !result;
    dock.querySelector("span").textContent = result ? "≈ " + rubles(result.total) + " · " + numbers.format(square) + " м²" : "Введите площадь";
    find("[data-copy-status]").textContent = "";
    find("[data-share-url]").hidden = true;
    clearTimeout(announcement);
    announcement = setTimeout(() => {
      find("[data-live-price]").textContent = result ? "Расчётная стоимость " + rubles(result.total) + ", " + band(result) : "Введите площадь для расчёта";
    }, 500);
  }
  siteState.subscribe(render);
  render(siteState.get());

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!currentSummary) return;
    saved.disabled = false;
    saved.value = currentSummary;
    plaque.querySelector("p").textContent = currentSummary;
    plaque.hidden = false;
    transfer.textContent = "Добавлено ✓";
    location.hash = "request";
    request.elements.namedItem("name").focus({ preventScroll: true });
    document.getElementById("request").scrollIntoView();
  });
  plaque.querySelector("button").addEventListener("click", () => {
    saved.value = "";
    saved.disabled = true;
    plaque.hidden = true;
    plaque.querySelector("p").textContent = "";
    transfer.textContent = "Перенести расчёт в заявку";
    request.elements.namedItem("name").focus();
  });

  copy.addEventListener("click", async () => {
    const { tech, area, kit } = siteState.get();
    const url = new URL(location.href);
    url.search = new URLSearchParams({ tech: tech === "block" ? "gasbeton" : tech, area, kit }).toString();
    url.hash = "estimate";
    try {
      await navigator.clipboard.writeText(url.href);
      find("[data-copy-status]").textContent = "Ссылка скопирована";
    } catch {
      const field = find("[data-share-url]");
      field.value = url.href;
      field.hidden = false;
      field.focus();
      field.select();
      find("[data-copy-status]").textContent = "Скопируйте выделенную ссылку";
    }
  });
  const query = new URLSearchParams(location.search);
  const linked = {};
  const linkedTech = query.get("tech");
  if (linkedTech === "gasbeton" || own(cfg.technologies, linkedTech)) linked.tech = linkedTech;
  if (own(cfg.kits, query.get("kit"))) linked.kit = query.get("kit");
  const rawArea = query.get("area") ?? "";
  if (/^\d+(?:\.\d+)?$/.test(rawArea) && Number(rawArea) >= cfg.area.min && Number(rawArea) <= cfg.area.max) linked.area = Number(rawArea);
  if (Object.keys(linked).length) {
    setParams(linked);
    if (!location.hash && (linked.area || linked.kit || linked.tech === "block")) location.replace("#estimate");
  }

  // Резервируем место в потоке: строка у края экрана не накрывает следующие поля.
  const mobile = matchMedia("(max-width: 600px)");
  const controls = find(".est-controls");
  const areaGroup = find(".est-area");
  const sliderGroup = find(".est-area-controls");
  let dragging = false;
  function updateDock() {
    const rect = slider.getBoundingClientRect();
    const editing = dragging || document.activeElement === slider || dock.contains(document.activeElement);
    if (!mobile.matches || !editing || rect.bottom < 0 || rect.top > innerHeight) {
      dock.hidden = true;
      return;
    }
    // Измеряем исходные границы без ранее зарезервированного места.
    dock.hidden = true;
    const dockHeight = 60;
    const anchor = [controls, areaGroup, sliderGroup].find(el => el.getBoundingClientRect().bottom <= innerHeight - dockHeight) || sliderGroup;
    if (anchor.nextElementSibling !== dock) anchor.after(dock);
    dock.style.marginTop = "0px";
    dock.hidden = false;
    const gap = Math.max(0, innerHeight - dock.getBoundingClientRect().bottom);
    dock.style.marginTop = gap + "px";
  }
  slider.addEventListener("pointerdown", () => { dragging = true; updateDock(); });
  window.addEventListener("pointerup", () => { if (dragging) { dragging = false; updateDock(); } });
  slider.addEventListener("pointercancel", () => { dragging = false; updateDock(); });
  slider.addEventListener("focus", updateDock);
  slider.addEventListener("blur", event => { if (!dock.contains(event.relatedTarget)) dock.hidden = true; });
  dock.addEventListener("focusout", () => { if (!dragging) dock.hidden = true; });
  // Не перестраиваем строку во время нажатия на её собственную кнопку.
  window.addEventListener("scroll", () => { if (dragging || document.activeElement === slider) updateDock(); }, { passive: true });
  window.addEventListener("resize", updateDock);

  const work = document.getElementById("work-estimate-form");
  const workButton = work.querySelector('[type="submit"]');
  const first = Object.keys(cfg.works)[0];
  options(work.querySelector("[data-options]"), "work", Object.entries(cfg.works).map(([key, w]) => [key, { title: w.name }]), first);
  const { quantity, rate } = work.elements;
  function chooseWork() {
    const key = work.elements.work.value;
    const w = cfg.works[key];
    work.querySelector("[data-includes]").textContent = w.includes;
    work.querySelector("[data-clarify]").textContent = w.clarify;
    work.querySelector("[data-quantity-label]").textContent = w.quantity + ", " + w.unit;
    work.querySelector("[data-rate-label]").textContent = (key === "steps" ? "Цена за ступень" : "Цена за " + w.unit) + ", ₽";
    quantity.step = key === "steps" ? "1" : "any";
    quantity.min = key === "steps" ? "1" : "0.01";
    const previous = siteState.get().works.find(item => item.key === key);
    quantity.value = previous?.quantity ?? "";
    rate.value = previous?.rate ?? "";
    updateWork();
  }
  function updateWork() {
    const total = quantity.valueAsNumber * rate.valueAsNumber;
    const valid = quantity.validity.valid && rate.validity.valid && Number.isFinite(total);
    workButton.disabled = !valid;
    work.querySelector("output").textContent = valid ? rubles(total) : "—";
  }
  work.addEventListener("change", event => { if (event.target.name === "work") chooseWork(); });
  work.addEventListener("input", updateWork);
  work.addEventListener("submit", event => {
    event.preventDefault();
    if (workButton.disabled) return;
    const key = work.elements.work.value, w = cfg.works[key];
    const entry = { key, quantity: quantity.valueAsNumber, rate: rate.valueAsNumber };
    siteState.set({ works: [...siteState.get().works.filter(item => item.key !== key), entry] });
    addToRequest("work-" + key, w.name + ": " + numbers.format(entry.quantity) + " " + w.unit + " × " + rubles(entry.rate) + " = " + rubles(entry.quantity * entry.rate) + ".");
    location.hash = "request";
    request.elements.namedItem("name").focus({ preventScroll: true });
  });
  chooseWork();
})();
