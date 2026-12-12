// Базовые ставки и коэффициенты перенесены из исходного калькулятора.
const estimateConfig = {
  rates: { modular: 65000, frame: 54500, block: 79000, monolith: 98500 },
  packages: { shell: 0.72, warm: 1, complete: 1.28 },
  technologies: {
    modular: { name: "Модульный", note: "Готовые секции", roof: "flat" },
    frame: { name: "Каркасный", note: "Деревянный каркас", roof: "gable" },
    block: { name: "Из газобетона", note: "Кладка из блоков", roof: "gable" },
    monolith: { name: "Монолитный", note: "Железобетон", roof: "flat" },
  },
  kits: { shell: "Коробка дома", warm: "Тёплый контур", complete: "С отделкой и инженерией" },
  defaults: { tech: "modular", area: 120, kit: "complete" },
  area: { min: 30, max: 400, step: 5, presets: [60, 100, 150, 200] },
  range: { low: 0.9, high: 1.15 },
  // TODO: заменить реальными долями. Для неполной комплектации доли включённых этапов нормируются.
  // TODO: согласовать состав слоёв для каждой комплектации.
  layers: [
    { id: "base", name: "Основание", share: 15, kits: ["shell", "warm", "complete"] },
    { id: "shell", name: "Коробка дома", share: 35, kits: ["shell", "warm", "complete"] },
    { id: "roof", name: "Кровля и фасад", share: 20, kits: ["warm", "complete"] },
    { id: "systems", name: "Инженерные системы", share: 18, kits: ["complete"] },
    { id: "finish", name: "Отделка и интерьер", share: 12, kits: ["complete"] },
  ],
  works: {
    roof: { name: "Кровля", unit: "м²", quantity: "Площадь покрытия", includes: "Устройство кровельного покрытия и водоотвода.", clarify: "Материал покрытия и узлы примыкания." },
    concrete: { name: "Бетонирование фундамента", unit: "м³", quantity: "Объём бетона", includes: "Подготовка основания и укладка бетона.", clarify: "Грунт, рельеф и нагрузку от дома." },
    steps: { name: "Отделка ступеней", unit: "ступ.", quantity: "Количество ступеней", includes: "Подготовка поверхностей и чистовая отделка.", clarify: "Размеры ступеней и материал облицовки." },
    facade: { name: "Фасад", unit: "м²", quantity: "Площадь покрытия", includes: "Подготовка поверхностей и монтаж облицовки.", clarify: "Материал фасада и размеры проёмов." },
  },
};
