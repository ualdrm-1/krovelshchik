// Ключи технологий совпадают со значениями поля technology в калькуляторе.
const houses = [
  // TODO: заменить реальными проектные характеристики и уточнить сроки монтажа.
  {
    id: "house-modular", name: "Модульный дом", tech: "modular", area: 60, floors: 1, rooms: 2,
    roof: "Односкатная", facade: "Тёмное дерево", term: "14 дней",
    priceFromPerM2: estimateConfig.rates.modular ?? null,
    image: "assets/catalog/house-modular.webp", isRender: true,
    imageAlt: "Одноэтажный модульный дом с тёмным деревянным фасадом и крытой террасой у леса",
  },
  {
    id: "house-frame", name: "Каркасный дом", tech: "frame", area: 120, floors: 2, rooms: 4,
    roof: "Двускатная", facade: "Доска", feature: "Веранда", term: null,
    priceFromPerM2: estimateConfig.rates.frame ?? null,
    image: "assets/catalog/house-frame.webp", isRender: true,
    imageAlt: "Двухэтажный серо-синий каркасный дом с белыми колоннами веранды и двускатной крышей",
  },
  {
    id: "house-gasbeton", name: "Дом из газобетона", tech: "block", area: 150, floors: 2, rooms: 5,
    roof: "Двускатная", facade: "Кирпичная облицовка", term: null,
    priceFromPerM2: estimateConfig.rates.block ?? null,
    image: "assets/catalog/house-gasbeton.webp", isRender: true,
    imageAlt: "Двухэтажный дом с красной кирпичной облицовкой и застеклённым фронтоном над верандой",
  },
  {
    id: "house-monolith", name: "Монолитный дом", tech: "monolith", area: 180, floors: 2, rooms: 5,
    roof: "Плоская", facade: "Бетон и дерево", feature: "Панорамное остекление", term: null,
    priceFromPerM2: estimateConfig.rates.monolith ?? null,
    image: "assets/catalog/house-monolith.webp", isRender: true,
    imageAlt: "Монолитный дом с плоской крышей, панорамным остеклением и выступающей террасой",
  },
  {
    id: "house-modular-patio", name: "Модульный дом с патио", tech: "modular", area: 78, floors: 1, rooms: 3,
    roof: "Плоская", facade: "Светлая лиственница", feature: "Угловое патио", term: null,
    priceFromPerM2: estimateConfig.rates.modular ?? null,
    image: "assets/catalog/house-modular-patio.webp", isRender: true,
    imageAlt: "Светлый деревянный дом из двух модулей с настилом во внутреннем углу",
  },
  {
    id: "house-frame-barn", name: "Каркасный барнхаус", tech: "frame", area: 92, floors: 1, rooms: 3,
    roof: "Двускатная фальцевая", facade: "Крашеная доска", feature: "Остеклённый фронтон", term: null,
    priceFromPerM2: estimateConfig.rates.frame ?? null,
    image: "assets/catalog/house-frame-barn.webp", isRender: true,
    imageAlt: "Красный деревянный барнхаус с высокой двускатной крышей и окнами в торце",
  },
  {
    id: "house-block-courtyard", name: "Дом с садовой верандой", tech: "block", area: 112, floors: 1, rooms: 4,
    roof: "Вальмовая черепичная", facade: "Светлая штукатурка", feature: "Крытая веранда", term: null,
    priceFromPerM2: estimateConfig.rates.block ?? null,
    image: "assets/catalog/house-block-courtyard.webp", isRender: true,
    imageAlt: "Одноэтажный дом с кремовым фасадом, терракотовой крышей и верандой у цветника",
  },
  {
    id: "house-monolith-loggia", name: "Монолитный дом с лоджией", tech: "monolith", area: 156, floors: 2, rooms: 4,
    roof: "Плоская", facade: "Архитектурный бетон", feature: "Лоджия с деревянными ламелями", term: null,
    priceFromPerM2: estimateConfig.rates.monolith ?? null,
    image: "assets/catalog/house-monolith-loggia.webp", isRender: true,
    imageAlt: "Двухэтажный бетонный дом с деревянными ламелями на лоджии и угловым остеклением",
  },
  // Для объектов указаны только сведения из исходных фотографий и подписей.
  {
    id: "built-flat", name: "Дом с плоской кровлей", description: "Крытая терраса и навес для автомобиля.",
    tech: null, area: null, floors: 1, rooms: null, roof: "Плоская", facade: null, term: null, priceFromPerM2: null,
    image: "assets/catalog/built-flat.webp", isRender: false,
    imageAlt: "Одноэтажный дом с плоской кровлей и освещённой террасой у леса",
  },
  {
    id: "built-pines", name: "Терраса в соснах", description: "Деревянный фасад и панорамное остекление.",
    tech: null, area: null, floors: null, rooms: null, roof: null, facade: "Дерево", term: null, priceFromPerM2: null,
    image: "assets/catalog/built-pines.webp", isRender: false,
    imageAlt: "Деревянная терраса в соснах с панорамными окнами",
  },
  {
    id: "built-gable", name: "Дом с двускатной кровлей", description: "Тёмный фасад и контрастное обрамление окон.",
    tech: null, area: null, floors: null, rooms: null, roof: "Двускатная", facade: "Тёмный", term: null, priceFromPerM2: null,
    image: "assets/catalog/built-gable.webp", isRender: false,
    imageAlt: "Дом с двускатной кровлей, тёмным фасадом и белыми окнами",
  },
  {
    id: "built-garage", name: "Дом с гаражом", description: "Объект на этапе строительства.",
    tech: null, area: null, floors: null, rooms: null, roof: "Скатная", facade: null, term: null, priceFromPerM2: null,
    image: "assets/catalog/built-garage.webp", isRender: false,
    imageAlt: "Строящийся дом со скатной кровлей и гаражом зимой",
  },
];
