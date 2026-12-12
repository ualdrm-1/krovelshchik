// Расчёт и дом живут в пределах страницы. Список вопросов можно открыть при следующем посещении.
const siteState = (() => {
  const storageKey = "krovelshchik.inspectionQuestions";
  let inspectionQuestions = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) inspectionQuestions = [...new Set(saved.filter(q => typeof q === "string" && q.trim()))];
  } catch {
    // Список доступен в памяти, даже когда хранилище отключено.
  }
  let current = Object.freeze({ house: null, ...estimateConfig.defaults, works: [], inspectionQuestions });
  const listeners = new Set();
  return {
    get: () => current,
    set(patch) {
      if (Object.keys(patch).every(key => current[key] === patch[key])) return;
      if (patch.inspectionQuestions && patch.inspectionQuestions !== current.inspectionQuestions) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(patch.inspectionQuestions));
        } catch {
          // Изменения всё равно попадут в форму и скачиваемую заявку.
        }
      }
      current = Object.freeze({ ...current, ...patch });
      for (const listener of listeners) listener(current);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
})();
