(() => {
  const section = document.querySelector("#projects");
  const find = selector => section.querySelector(selector);
  const calculator = document.querySelector("#estimate-form");
  const techNames = new Map(Object.entries(estimateConfig.technologies).map(([key, tech]) => [key, tech.name]));
  const currency = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const thumbList = find(".catalogue-thumbs");
  const images = find(".catalogue-images");
  const photo = find(".catalogue-photo");
  const viewer = document.querySelector(".photo-view");
  const compareCheck = find(".passport-check input");
  const compareButton = find(".compare-bar > button");
  const tableBox = find("#house-comparison");
  const hint = find(".compare-hint");
  const selection = new Set();
  const request = document.querySelector("#request form");
  const plaque = request.querySelector(".request-house");
  const fields = {
    area: "Площадь", floors: "Этажи", rooms: "Комнаты", tech: "Технология",
    roof: "Кровля", facade: "Фасад", feature: "Особенности", term: "Срок монтажа", price: "Стоимость",
  };
  let mode = "projects";
  let filter = "all";
  let visible = [];
  let active;
  let shownImage;

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function value(house, key) {
    if (key === "tech") return techNames.get(house.tech);
    if (key === "area" && house.area != null) return house.area + " м²";
    if (key === "price") {
      if (house.area != null && house.priceFromPerM2 != null) return "от " + currency.format(house.area * house.priceFromPerM2);
      return "Цена по запросу";
    }
    return house[key];
  }

  function pressed(group, item) {
    for (const button of group.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button === item));
  }

  function showPhoto(house) {
    const image = new Image(house.isRender ? 1600 : 800, house.isRender ? 1000 : 600);
    image.alt = house.imageAlt;
    image.loading = "lazy";
    image.setAttribute("fetchpriority", "high");
    // Пока следующий кадр загружается, оставляем предыдущий внизу.
    for (const old of images.children) old.setAttribute("aria-hidden", "true");
    images.replaceChildren(...(shownImage ? [shownImage] : []), image);
    image.addEventListener("load", () => {
      if (image.parentNode !== images) return;
      const previous = shownImage;
      shownImage = image;
      image.classList.add("ready");
      if (previous) {
        if (motion.matches) previous.remove();
        else setTimeout(() => previous.remove(), 340);
      }
    }, { once: true });
    image.src = house.image;
    photo.setAttribute("aria-label", "Увеличить фото: " + house.name);
    find(".catalogue-badge").hidden = !house.isRender;
  }

  function showPassport(house) {
    find("#house-name").textContent = house.name;
    const description = find(".passport-description");
    description.hidden = !house.description;
    description.textContent = house.description || "";
    const stats = find(".passport-stats");
    const details = find(".passport-details");
    stats.replaceChildren();
    details.replaceChildren();
    let rowIndex = 0;
    for (const [key, label] of Object.entries(fields)) {
      if (key === "price") continue;
      const text = value(house, key);
      if (text == null) continue;
      const row = document.createElement("div");
      row.style.setProperty("--row", rowIndex++);
      row.append(element("dt", label), element("dd", text));
      (["area", "floors", "rooms"].includes(key) ? stats : details).append(row);
    }
    stats.hidden = !stats.childElementCount;
    details.hidden = !details.childElementCount;
    find(".passport-price span").textContent = house.priceFromPerM2 != null ? "Тёплый контур · ориентировочно" : "Стоимость";
    find(".passport-price strong").textContent = value(house, "price");
    find('[href="#estimate"] span').textContent = house.tech || house.area ? "Посчитать такой же" : "Перейти к калькулятору";
    compareCheck.checked = selection.has(house);
    hint.textContent = "";
  }

  function revealThumbnail(button) {
    const left = button.getBoundingClientRect().left - thumbList.getBoundingClientRect().left + thumbList.scrollLeft;
    if (left < thumbList.scrollLeft || left + button.offsetWidth > thumbList.scrollLeft + thumbList.clientWidth) {
      thumbList.scrollTo({ left: left - (thumbList.clientWidth - button.offsetWidth) / 2, behavior: motion.matches ? "auto" : "smooth" });
    }
  }

  function activate(house) {
    active = house;
    const button = thumbList.querySelector(`[data-house="${house.id}"]`);
    pressed(thumbList, button);
    revealThumbnail(button);
    const position = visible.indexOf(house) + 1;
    find("[data-position]").textContent = String(position).padStart(2, "0") + " / " + String(visible.length).padStart(2, "0");
    showPhoto(house);
    showPassport(house);
    find(".catalogue-live").textContent = [house.name, value(house, "area"), value(house, "price")].filter(Boolean).join(", ");
  }

  function refresh() {
    visible = houses.filter(house => house.isRender === (mode === "projects") && (filter === "all" || house.tech === filter));
    thumbList.replaceChildren();
    find(".catalogue-layout").hidden = !visible.length;
    find(".catalogue-empty").hidden = Boolean(visible.length);
    find(".catalogue-paging").hidden = !visible.length;
    for (const arrow of section.querySelectorAll("[data-step]")) arrow.disabled = visible.length < 2;
    hint.textContent = "";
    if (!visible.length) {
      active = null;
      find(".catalogue-live").textContent = "Домов по этому фильтру пока нет";
      return;
    }
    for (const house of visible) {
      const button = element("button", "");
      button.type = "button";
      button.dataset.house = house.id;
      const thumb = new Image(320, 200);
      thumb.loading = "lazy";
      thumb.alt = "";
      thumb.src = house.image.replace(".webp", "-thumb.webp");
      button.append(thumb, element("span", house.name));
      button.addEventListener("click", () => activate(house));
      thumbList.append(button);
    }
    activate(visible[0]);
  }

  for (const button of section.querySelectorAll("[data-mode], [data-tech]")) {
    button.addEventListener("click", () => {
      if (button.dataset.mode) mode = button.dataset.mode;
      else filter = button.dataset.tech;
      pressed(button.parentNode, button);
      refresh();
    });
  }
  find(".catalogue-empty button").addEventListener("click", () => {
    const all = find('[data-tech="all"]');
    all.click();
    all.focus();
  });

  function step(direction) {
    activate(visible[(visible.indexOf(active) + direction + visible.length) % visible.length]);
  }
  for (const button of section.querySelectorAll("[data-step]")) button.addEventListener("click", () => step(Number(button.dataset.step)));
  section.addEventListener("keydown", event => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
    if (thumbList.contains(event.target)) thumbList.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  photo.addEventListener("click", () => {
    viewer.querySelector("h2").textContent = active.name;
    const image = viewer.querySelector("img");
    image.alt = active.imageAlt;
    image.src = active.image;
    viewer.showModal();
  });
  viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });

  function renderComparison() {
    const pair = Array.from(selection);
    const table = document.createElement("table");
    table.append(element("caption", "Сравнение домов"));
    const header = table.createTHead().insertRow();
    for (const title of ["Характеристика", ...pair.map(house => house.name)]) {
      const cell = element("th", title);
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    for (const [key, label] of Object.entries(fields)) {
      const values = pair.map(house => value(house, key));
      if (values.every(text => text == null)) continue;
      const row = body.insertRow();
      row.classList.toggle("different", values[0] !== values[1]);
      const name = element("th", label);
      name.scope = "row";
      row.append(name, ...values.map(text => element("td", text ?? "—")));
    }
    tableBox.replaceChildren(table);
  }

  function updateSelection() {
    const list = find(".compare-selection");
    list.replaceChildren();
    for (const house of selection) {
      const remove = element("button", house.name + " ×");
      remove.type = "button";
      remove.setAttribute("aria-label", "Убрать из сравнения: " + house.name);
      remove.addEventListener("click", () => {
        selection.delete(house);
        updateSelection();
        (list.firstElementChild || (active ? compareCheck : find('[data-tech="all"]'))).focus();
      });
      list.append(remove);
    }
    compareCheck.checked = selection.has(active);
    find(".catalogue-compare").hidden = !selection.size;
    compareButton.disabled = selection.size !== 2;
    hint.textContent = selection.size === 1 ? "Выберите ещё один дом для сравнения." : "";
    tableBox.hidden = true;
    compareButton.setAttribute("aria-expanded", "false");
  }
  compareCheck.addEventListener("change", () => {
    if (!compareCheck.checked) selection.delete(active);
    else if (selection.size < 2) selection.add(active);
    else {
      compareCheck.checked = false;
      hint.textContent = "Можно сравнить два дома. Уберите один из выбранных.";
      return;
    }
    updateSelection();
  });
  compareButton.addEventListener("click", () => {
    if (tableBox.hidden) renderComparison();
    tableBox.hidden = !tableBox.hidden;
    compareButton.setAttribute("aria-expanded", String(!tableBox.hidden));
  });

  function navigate(link, prepare, focusTarget) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      prepare();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      focusTarget.focus({ preventScroll: true });
      document.querySelector(link.hash).scrollIntoView({ behavior: motion.matches ? "auto" : "smooth" });
    });
  }
  navigate(find('[href="#estimate"]'), () => {
    siteState.set({ house: active });
    window.estimateSetParams({ tech: active.tech, area: active.area });
  }, calculator.elements.area);
  navigate(find('[href="#request"]'), () => {
    const text = [active.name, value(active, "tech"), value(active, "area")].filter(Boolean).join(" · ");
    siteState.set({ house: active });
    plaque.dataset.houseId = active.id;
    request.elements.house.value = text;
    request.elements.house.disabled = false;
    plaque.querySelector("span").textContent = "Выбран дом: " + text;
    plaque.hidden = false;
  }, request.elements.namedItem("name"));
  plaque.querySelector("button").addEventListener("click", () => {
    if (siteState.get().house?.id === plaque.dataset.houseId) siteState.set({ house: null });
    request.elements.house.value = "";
    request.elements.house.disabled = true;
    plaque.hidden = true;
    request.elements.namedItem("name").focus();
  });
  new ResizeObserver(() => {
    const current = thumbList.querySelector('[aria-pressed="true"]');
    if (current) revealThumbnail(current);
  }).observe(thumbList);
  refresh();
})();
