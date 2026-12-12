(() => {
  const section = document.getElementById("technologies");
  const find = selector => section.querySelector(selector);
  const tabs = find(".tech-tabs");
  const panel = find("#tech-panel");
  const picker = find(".wall-picker");
  const drawing = find("[data-wall-layers]");
  const add = find(".wall-add");
  const questionsList = find(".wall-questions ul");
  const requestQuestions = document.querySelector("#request .request-inspection");
  const field = requestQuestions.querySelector("input");
  const technologies = new Map(technologiesData.map(item => [item.id, item]));
  const wallTitles = {
    modular: "Пример стены модуля", frame: "Каркасная стена в разрезе",
    gasbeton: "Стена из газобетона", monolith: "Монолитная стена",
  };
  let technology;
  let selected = 0;
  let shownQuestions;

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
  function svg(tag, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function setQuestionButton() {
    const { hidden, inspectQuestion } = technology.layers[selected];
    const added = siteState.get().inspectionQuestions.includes(inspectQuestion);
    add.hidden = !hidden;
    add.textContent = added ? "Вопрос добавлен" : "В мои вопросы";
    add.setAttribute("aria-disabled", String(added));
  }

  function renderQuestions({ inspectionQuestions }) {
    if (inspectionQuestions === shownQuestions) return;
    shownQuestions = inspectionQuestions;
    questionsList.replaceChildren();
    for (const question of inspectionQuestions) {
      const row = element("li", "");
      const remove = element("button", "Убрать");
      remove.type = "button";
      remove.setAttribute("aria-label", "Убрать вопрос: " + question);
      remove.addEventListener("click", () => {
        const current = siteState.get().inspectionQuestions;
        const index = current.indexOf(question);
        siteState.set({ inspectionQuestions: current.filter(item => item !== question) });
        const buttons = questionsList.querySelectorAll("button");
        (buttons[index] || buttons[index - 1] || find(".wall-questions h3")).focus();
      });
      row.append(element("span", question), remove);
      questionsList.append(row);
    }
    find("[data-question-count]").textContent = String(inspectionQuestions.length);
    requestQuestions.hidden = field.disabled = !inspectionQuestions.length;
    field.value = inspectionQuestions.map(question => "• " + question).join("\r\n");
    requestQuestions.querySelector("ul").replaceChildren(...inspectionQuestions.map(q => element("li", q)));
    setQuestionButton();
  }

  add.addEventListener("click", () => {
    const layer = technology.layers[selected];
    const current = siteState.get().inspectionQuestions;
    if (layer.hidden && !current.includes(layer.inspectQuestion)) {
      siteState.set({ inspectionQuestions: [...current, layer.inspectQuestion] });
    }
  });

  function selectLayer(index) {
    selected = index;
    const layer = technology.layers[index];
    const number = String(index + 1).padStart(2, "0");
    find("[data-wall-index]").textContent = "Слой " + number + " / " + String(technology.layers.length).padStart(2, "0");
    find("[data-layer-title]").textContent = layer.title;
    find("[data-layer-text]").textContent = layer.text;
    find(".wall-inspection").hidden = !layer.hidden;
    Array.from(picker.children).forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      button.tabIndex = i === index ? 0 : -1;
      drawing.children[i].classList.toggle("is-selected", i === index);
    });
    setQuestionButton();
  }

  function buildLayers(animate) {
    drawing.replaceChildren();
    picker.replaceChildren();
    const cell = 640 / technology.layers.length;
    picker.style.setProperty("--layer-columns", technology.layers.length === 6 ? 3 : technology.layers.length);
    technology.layers.forEach((layer, i) => {
      const group = svg("g", { transform: `translate(${cell * (i + 0.5) - 36} 37)` });
      const material = svg("g", { class: "wall-material" });
      material.append(svg("use", { href: "#wall-" + layer.visualKind }));
      material.append(svg("path", { class: "wall-outline", d: "M-4 -2 75 -28v128l-79 26z" }));
      const marker = svg("g", { class: "wall-marker", transform: "translate(36 105)" });
      const number = svg("text", { y: 42, "text-anchor": "middle" });
      number.textContent = String(i + 1).padStart(2, "0");
      marker.append(svg("path", { d: "M0 0v25" }), svg("rect", { x: -16, y: 25, width: 32, height: 25, rx: 5 }), number);
      material.append(marker);
      if (animate) {
        material.classList.add("wall-enter");
        material.style.animationDelay = i * 50 + "ms";
      }
      group.append(material, svg("rect", { x: 36 - cell / 2, y: -37, width: cell, height: 200, fill: "transparent" }));
      group.addEventListener("click", () => selectLayer(i));
      drawing.append(group);
      const button = element("button", String(i + 1));
      button.type = "button";
      button.setAttribute("aria-label", `Слой ${i + 1}. ${layer.title}`);
      button.addEventListener("click", () => selectLayer(i));
      picker.append(button);
    });
    selectLayer(0);
  }

  function showTechnology(id, updateUrl = false) {
    const next = technologies.get(id) || technologies.get("frame");
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set("tech", next.id);
      history.replaceState(history.state, "", url);
    }
    if (technology === next) return;
    const animate = Boolean(technology);
    technology = next;
    for (const tab of tabs.children) {
      const active = tab.dataset.technology === next.id;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) {
        panel.setAttribute("aria-labelledby", tab.id);
        if (tabs.scrollWidth > tabs.clientWidth) {
          tabs.scrollLeft += tab.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - tab.offsetWidth) / 2;
        }
      }
    }
    find("[data-wall-title]").textContent = wallTitles[next.id];
    find("[data-passport-title]").textContent = next.title;
    find("[data-tech-suits]").replaceChildren(...next.suits.map(text => element("li", text)));
    find("[data-tech-checks]").replaceChildren(...next.checks.map(text => element("li", text)));
    buildLayers(animate);
  }

  for (const tech of technologies.values()) {
    const tab = element("button", "");
    tab.type = "button";
    tab.id = "tech-tab-" + tech.id;
    tab.dataset.technology = tech.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    const icon = svg("svg", { viewBox: "0 0 32 32", "aria-hidden": "true", focusable: "false" });
    icon.append(svg("use", { href: "#tech-icon-" + tech.id }));
    const label = element("strong", tech.title);
    const short = element("span", tech.short);
    label.id = tab.id + "-name";
    short.id = tab.id + "-short";
    tab.setAttribute("aria-labelledby", label.id);
    tab.setAttribute("aria-describedby", short.id);
    tab.append(icon, label, short);
    tab.addEventListener("click", () => showTechnology(tech.id, true));
    tabs.append(tab);
  }

  function navigateButtons(event) {
    const buttons = Array.from(event.currentTarget.children);
    const index = buttons.indexOf(event.target);
    if (index < 0) return;
    let next;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % buttons.length; break;
      case "ArrowLeft": next = (index + buttons.length - 1) % buttons.length; break;
      case "Home": next = 0; break;
      case "End": next = buttons.length - 1; break;
      default: return;
    }
    event.preventDefault();
    buttons[next].focus();
    buttons[next].click();
  }
  tabs.addEventListener("keydown", navigateButtons);
  picker.addEventListener("keydown", navigateButtons);

  // В каталоге и полях старого калькулятора газобетон хранится под ключом block.
  const fieldKey = () => technology.id === "gasbeton" ? "block" : technology.id;
  function prepareEstimate() {
    if (typeof window.estimateSetParams === "function") {
      window.estimateSetParams({ tech: technology.id });
    } else {
      const input = document.querySelector(`#estimate-form [name="technology"][value="${fieldKey()}"]`);
      if (input) {
        input.checked = true;
        for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
      }
    }
  }

  function prepareProjects() {
    const chip = document.querySelector(`#projects [data-tech="${fieldKey()}"]`);
    if (chip) {
      document.querySelector('#projects [data-mode="projects"][aria-pressed="false"]')?.click();
      chip.click();
    }
  }

  find(".tech-actions").addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.hash === "#estimate") prepareEstimate();
    else prepareProjects();
    // После обновления блоков переход выполняет сам браузер, без повторной прокрутки интро.
    event.stopPropagation();
  });

  const linkedTech = () => new URLSearchParams(location.search).get("tech");
  showTechnology(linkedTech());
  siteState.subscribe(renderQuestions);
  renderQuestions(siteState.get());
  if (!location.hash && technologies.has(linkedTech())) location.replace("#technologies");
  window.addEventListener("popstate", () => showTechnology(linkedTech()));
})();
