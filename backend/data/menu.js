const fs = require('fs');
const path = require('path');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const MENU_FILE = path.join(STORAGE_DIR, 'menu.json');

const DEFAULT_CATEGORIES = [
  {
    id: 'eastern-pizza',
    nameAr: 'بيتزا شرقي',
    descriptionAr: 'فطائر بيتزا شرقي أصلية بعجينة جهاد المورقة وحشو غني من الجبن واللحوم',
    svgKey: 'cat-eastern-pizza',
  },
  {
    id: 'italian-pizza',
    nameAr: 'بيتزا إيطالي',
    descriptionAr: 'بيتزا إيطالي بعجينة هشة وصلصة طماطم متبلة وموتزاريلا ذائبة',
    svgKey: 'cat-italian-pizza',
  },
  {
    id: 'stuffed-feteer-roll',
    nameAr: 'فطائر حشو داخلي / صاروخ رول',
    descriptionAr: 'رول وفطائر محشوة من الداخل ومخبوزة حتى القرمشة الذهبية',
    svgKey: 'cat-stuffed-roll',
  },
  {
    id: 'savory-crepe',
    nameAr: 'كريب حادق',
    descriptionAr: 'كريب ساخن محشو بالدجاج المقرمش أو الشاورما أو اللحوم والجبن',
    svgKey: 'cat-savory-crepe',
  },
  {
    id: 'alexandrian-hawawshi',
    nameAr: 'حواوشي إسكندراني',
    descriptionAr: 'حواوشي إسكندراني في العجين الطازج بتتبيلة جهاد الخاصة',
    svgKey: 'cat-hawawshi',
  },
  {
    id: 'sweet-feteer-crepe',
    nameAr: 'فطير حلو وكريب حلو',
    descriptionAr: 'فطير حلو محشي كاسترد وبسبوسة وكريب نوتيلا ولوتس بلجيكي',
    svgKey: 'cat-sweet-feteer',
  },
  {
    id: 'sides-appetizers',
    nameAr: 'مقبلات وإضافات',
    descriptionAr: 'بطاطس مقرمشة بالجبن الشيدر والهالبينو وأطباق جانبية ساخنة',
    svgKey: 'cat-sides',
  },
  {
    id: 'drinks',
    nameAr: 'مشروبات',
    descriptionAr: 'مشروبات غازية مثلجة ومياه معدنية لتكمل وجبتك',
    svgKey: 'cat-drinks',
  },
];

const DEFAULT_TOPPINGS = [
  { id: 'extra-mozzarella', nameAr: 'إضافة موتزاريلا', price: 20, type: 'savory' },
  { id: 'extra-cheddar', nameAr: 'إضافة صوص شيدر', price: 18, type: 'savory' },
  { id: 'extra-roumi', nameAr: 'إضافة جبنة رومي', price: 18, type: 'savory' },
  { id: 'extra-kiri', nameAr: 'إضافة جبنة كيري', price: 22, type: 'savory' },
  { id: 'extra-pastrami', nameAr: 'إضافة بسطرمة', price: 30, type: 'savory' },
  { id: 'extra-sausage', nameAr: 'إضافة سجق بلدي', price: 28, type: 'savory' },
  { id: 'extra-mushroom', nameAr: 'إضافة مشروم', price: 15, type: 'savory' },
  { id: 'extra-jalapeno', nameAr: 'إضافة هالبينو حار', price: 10, type: 'savory' },
  { id: 'extra-olives', nameAr: 'إضافة زيتون وفلفل ألوان', price: 10, type: 'savory' },
  { id: 'ranch-sauce', nameAr: 'صوص رانش إضافي', price: 15, type: 'savory' },
  { id: 'bbq-sauce', nameAr: 'صوص باربكيو إضافي', price: 12, type: 'savory' },
  { id: 'extra-nutella', nameAr: 'إضافة شوكولاتة نوتيلا', price: 30, type: 'sweet' },
  { id: 'extra-lotus', nameAr: 'إضافة صوص لوتس بلجيكي', price: 25, type: 'sweet' },
  { id: 'extra-qeshta', nameAr: 'إضافة قشطة وعسل', price: 20, type: 'sweet' },
  { id: 'extra-banana', nameAr: 'إضافة شرائح موز', price: 15, type: 'sweet' },
];

const DEFAULT_ITEMS = [
  {
    id: 'ep-cheese-mix-gehad',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا مشكل جبن جهاد',
    descriptionAr: 'موتزاريلا، جبنة رومي، كيري وشيدر على عجينة فطير شرقي مورقة',
    svgKey: 'pizza-cheese-mix',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 116 },
      { code: 'M', labelAr: 'وسط (M)', price: 132 },
      { code: 'L', labelAr: 'كبير (L)', price: 154 },
    ],
  },
  {
    id: 'ep-mushroom',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا مشروم شرقي',
    descriptionAr: 'مشروم طازج مع فلفل ألوان وزيتون وموتزاريلا',
    svgKey: 'pizza-mushroom',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 86 },
      { code: 'M', labelAr: 'وسط (M)', price: 103 },
      { code: 'L', labelAr: 'كبير (L)', price: 137 },
    ],
  },
  {
    id: 'ep-baladi-sausage',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا سجق بلدي شرقي',
    descriptionAr: 'قطع سجق بلدي متبل مع طماطم وفلفل وموتزاريلا',
    svgKey: 'pizza-sausage',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 105 },
      { code: 'M', labelAr: 'وسط (M)', price: 124 },
      { code: 'L', labelAr: 'كبير (L)', price: 165 },
    ],
  },
  {
    id: 'ep-pastrami',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا بسطرمة شرقي',
    descriptionAr: 'بسطرمة بلدي مع خليط الجبن والزيتون والفلفل',
    svgKey: 'pizza-pastrami',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 112 },
      { code: 'M', labelAr: 'وسط (M)', price: 135 },
      { code: 'L', labelAr: 'كبير (L)', price: 166 },
    ],
  },
  {
    id: 'ep-meat-mix-gehad',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا ميكس لحوم جهاد',
    descriptionAr: 'سجق شرقي، لحمة مفرومة، بسطرمة وسوسيس مع جبن ذائب',
    svgKey: 'pizza-meat-mix',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 119 },
      { code: 'M', labelAr: 'وسط (M)', price: 134 },
      { code: 'L', labelAr: 'كبير (L)', price: 160 },
    ],
  },
  {
    id: 'ep-chicken-ranch',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا تشيكن رانش شرقي',
    descriptionAr: 'قطع دجاج متبلة مع صوص الرانش الكريمي والموتزاريلا',
    svgKey: 'pizza-chicken-ranch',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 106 },
      { code: 'M', labelAr: 'وسط (M)', price: 127 },
      { code: 'L', labelAr: 'كبير (L)', price: 152 },
    ],
  },
  {
    id: 'ep-sea-ranch',
    categoryId: 'eastern-pizza',
    nameAr: 'بيتزا سي رانش شرقي',
    descriptionAr: 'جمبري وكاليماري طازج مع صوص الرانش والموتزاريلا',
    svgKey: 'pizza-seafood',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 132 },
      { code: 'M', labelAr: 'وسط (M)', price: 147 },
      { code: 'L', labelAr: 'كبير (L)', price: 174 },
    ],
  },
  {
    id: 'ip-pepperoni',
    categoryId: 'italian-pizza',
    nameAr: 'بيتزا بيبروني إيطالي',
    descriptionAr: 'شرائح بيبروني مدخن مع صلصة البيتزا الإيطالية وموتزاريلا',
    svgKey: 'italian-pepperoni',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 110 },
      { code: 'M', labelAr: 'وسط (M)', price: 140 },
      { code: 'L', labelAr: 'كبير (L)', price: 170 },
    ],
  },
  {
    id: 'ip-smoked-mix',
    categoryId: 'italian-pizza',
    nameAr: 'بيتزا مكس مدخنات إيطالي',
    descriptionAr: 'تركي مدخن، سلامي، سجق مدخن وروزبيف مع جبنة موتزاريلا',
    svgKey: 'italian-smoked',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 135 },
      { code: 'M', labelAr: 'وسط (M)', price: 160 },
      { code: 'L', labelAr: 'كبير (L)', price: 190 },
    ],
  },
  {
    id: 'ip-chicken-bbq',
    categoryId: 'italian-pizza',
    nameAr: 'بيتزا دجاج باربكيو إيطالي',
    descriptionAr: 'قطع دجاج مشوية مع صوص الباربكيو المدخن وبصل مكرمل',
    svgKey: 'italian-bbq',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 115 },
      { code: 'M', labelAr: 'وسط (M)', price: 145 },
      { code: 'L', labelAr: 'كبير (L)', price: 175 },
    ],
  },
  {
    id: 'ip-shrimp',
    categoryId: 'italian-pizza',
    nameAr: 'بيتزا جمبري إيطالي',
    descriptionAr: 'جمبري متبل مع فلفل ألوان وزيتون وموتزاريلا فاخرة',
    svgKey: 'italian-shrimp',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 130 },
      { code: 'M', labelAr: 'وسط (M)', price: 160 },
      { code: 'L', labelAr: 'كبير (L)', price: 190 },
    ],
  },
  {
    id: 'ip-four-season',
    categoryId: 'italian-pizza',
    nameAr: 'بيتزا فورسيزون جهاد',
    descriptionAr: '4 أربع نكهات في بيتزا واحدة (لحوم، دجاج، مدخنات، أجبان)',
    svgKey: 'italian-fourseason',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'وسط (M)', price: 250 },
      { code: 'L', labelAr: 'كبير (L)', price: 300 },
    ],
  },
  {
    id: 'sr-meat-mix-gehad',
    categoryId: 'stuffed-feteer-roll',
    nameAr: 'رول مشكل لحم جهاد',
    descriptionAr: 'سجق شرقي، لحمة مفرومة، بسطرمة وسوسيس ملفوفة داخل فطير مقرمش',
    svgKey: 'roll-meat',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 119 },
      { code: 'M', labelAr: 'وسط (M)', price: 140 },
      { code: 'L', labelAr: 'صاروخ (L)', price: 195 },
    ],
  },
  {
    id: 'sr-super-crunchy',
    categoryId: 'stuffed-feteer-roll',
    nameAr: 'رول سوبر كرانشي',
    descriptionAr: 'قطع استربس دجاج مقرمشة مع رومي مدخن وموتزاريلا',
    svgKey: 'roll-crunchy',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 112 },
      { code: 'M', labelAr: 'وسط (M)', price: 135 },
      { code: 'L', labelAr: 'صاروخ (L)', price: 195 },
    ],
  },
  {
    id: 'sr-al-pacino',
    categoryId: 'stuffed-feteer-roll',
    nameAr: 'رول الباتشينو',
    descriptionAr: 'قطع شيش طاووق فريش مع لحم رومي مدخن وجبن ذائب',
    svgKey: 'roll-chicken',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 106 },
      { code: 'M', labelAr: 'وسط (M)', price: 135 },
      { code: 'L', labelAr: 'صاروخ (L)', price: 195 },
    ],
  },
  {
    id: 'sr-sea-ranch',
    categoryId: 'stuffed-feteer-roll',
    nameAr: 'رول سي رانش',
    descriptionAr: 'جمبري وكاليماري مع صوص الرانش والموتزاريلا داخل الرول',
    svgKey: 'roll-seafood',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 132 },
      { code: 'M', labelAr: 'وسط (M)', price: 150 },
      { code: 'L', labelAr: 'صاروخ (L)', price: 200 },
    ],
  },
  {
    id: 'sc-zinger-spicy',
    categoryId: 'savory-crepe',
    nameAr: 'كريب زنجر حار',
    descriptionAr: 'صدور دجاج زنجر مقرمشة حارة مع خس ومخلل وصوص شيدر',
    svgKey: 'crepe-zinger',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'عادي (M)', price: 90 },
      { code: 'L', labelAr: 'جامبو (L)', price: 105 },
    ],
  },
  {
    id: 'sc-beef-shawerma',
    categoryId: 'savory-crepe',
    nameAr: 'كريب شاورما لحمة',
    descriptionAr: 'شاورما لحم بتتبيلة شرقية مع طحينة وموتزاريلا',
    svgKey: 'crepe-shawerma',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'عادي (M)', price: 105 },
      { code: 'L', labelAr: 'جامبو (L)', price: 120 },
    ],
  },
  {
    id: 'sc-cordon-bleu',
    categoryId: 'savory-crepe',
    nameAr: 'كريب كوردن بلو',
    descriptionAr: 'دجاج كوردن بلو محشي تركي مدخن وجبن ذائب',
    svgKey: 'crepe-cordon',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'عادي (M)', price: 90 },
      { code: 'L', labelAr: 'جامبو (L)', price: 105 },
    ],
  },
  {
    id: 'sc-fajita',
    categoryId: 'savory-crepe',
    nameAr: 'كريب فاهيتا دجاج',
    descriptionAr: 'شرائح دجاج مشوية مع فلفل ألوان وبصل وصوص مكسيكي',
    svgKey: 'crepe-fajita',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'عادي (M)', price: 95 },
      { code: 'L', labelAr: 'جامبو (L)', price: 110 },
    ],
  },
  {
    id: 'hw-meat',
    categoryId: 'alexandrian-hawawshi',
    nameAr: 'حواوشي لحم إسكندراني',
    descriptionAr: 'عجين طازج محشو لحم بلدي مفروم بتوابل إسكندرانية أصيلة',
    svgKey: 'hawawshi-meat',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'رغيف وسط (M)', price: 95 },
      { code: 'L', labelAr: 'رغيف كبير (L)', price: 115 },
    ],
  },
  {
    id: 'hw-meat-mix',
    categoryId: 'alexandrian-hawawshi',
    nameAr: 'حواوشي ميكس لحم',
    descriptionAr: 'لحم مفروم مع سجق وبسطرمة وموتزاريلا داخل العجين',
    svgKey: 'hawawshi-mix',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'رغيف وسط (M)', price: 110 },
      { code: 'L', labelAr: 'رغيف كبير (L)', price: 130 },
    ],
  },
  {
    id: 'hw-pastrami',
    categoryId: 'alexandrian-hawawshi',
    nameAr: 'حواوشي بسطرمة وجبن',
    descriptionAr: 'بسطرمة بلدي مع خليط جبن وموتزاريلا سايحة',
    svgKey: 'hawawshi-pastrami',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'رغيف وسط (M)', price: 105 },
      { code: 'L', labelAr: 'رغيف كبير (L)', price: 125 },
    ],
  },
  {
    id: 'sw-basbousa-qeshta',
    categoryId: 'sweet-feteer-crepe',
    nameAr: 'فطيرة بسبوسة وقشطة',
    descriptionAr: 'فطير شرقي ساخن محشو بسبوسة طرية وقشطة بلدي وسكر بودرة',
    svgKey: 'sweet-basbousa',
    popular: true,
    toppingType: 'sweet',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 115 },
      { code: 'M', labelAr: 'وسط (M)', price: 145 },
      { code: 'L', labelAr: 'كبير (L)', price: 180 },
    ],
  },
  {
    id: 'sw-nutella-feteer',
    categoryId: 'sweet-feteer-crepe',
    nameAr: 'فطيرة نوتيلا جهاد',
    descriptionAr: 'فطيرة بحشو كاسترد داخلي غني ومغطاة بشوكولاتة نوتيلا أصلية',
    svgKey: 'sweet-nutella',
    popular: true,
    toppingType: 'sweet',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 150 },
      { code: 'M', labelAr: 'وسط (M)', price: 175 },
      { code: 'L', labelAr: 'كبير (L)', price: 200 },
    ],
  },
  {
    id: 'sw-lotus-feteer',
    categoryId: 'sweet-feteer-crepe',
    nameAr: 'فطيرة لوتس بلجيكي',
    descriptionAr: 'فطيرة كاسترد مع زبدة وبسكويت اللوتس البلجيكي المقرمش',
    svgKey: 'sweet-lotus',
    popular: false,
    toppingType: 'sweet',
    sizes: [
      { code: 'S', labelAr: 'صغير (S)', price: 130 },
      { code: 'M', labelAr: 'وسط (M)', price: 160 },
      { code: 'L', labelAr: 'كبير (L)', price: 185 },
    ],
  },
  {
    id: 'sw-crepe-choco-banana',
    categoryId: 'sweet-feteer-crepe',
    nameAr: 'كريب شوكولاتة وموز',
    descriptionAr: 'كريب حلو دافئ محشو شوكولاتة غنية وشرائح موز طازج',
    svgKey: 'sweet-crepe',
    popular: false,
    toppingType: 'sweet',
    sizes: [
      { code: 'M', labelAr: 'عادي (M)', price: 60 },
      { code: 'L', labelAr: 'جامبو (L)', price: 75 },
    ],
  },
  {
    id: 'sd-fries-cheddar-jalapeno',
    categoryId: 'sides-appetizers',
    nameAr: 'بطاطس بالشيدر والهالبينو',
    descriptionAr: 'بطاطس مقرمشة مغطاة بصوص الشيدر الساخن وشرائح الهالبينو',
    svgKey: 'side-fries-cheddar',
    popular: true,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'باكت وسط (M)', price: 60 },
      { code: 'L', labelAr: 'باكت كبير (L)', price: 80 },
    ],
  },
  {
    id: 'sd-fries-mozzarella',
    categoryId: 'sides-appetizers',
    nameAr: 'بطاطس بالموتزاريلا',
    descriptionAr: 'بطاطس مقلية ذهبية مع جبنة موتزاريلا ذائبة في الفرن',
    svgKey: 'side-fries-mozz',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'باكت وسط (M)', price: 60 },
      { code: 'L', labelAr: 'باكت كبير (L)', price: 78 },
    ],
  },
  {
    id: 'sd-garlic-bread',
    categoryId: 'sides-appetizers',
    nameAr: 'خبز بالثوم والموتزاريلا',
    descriptionAr: 'شرائح خبز محمص بزبدة الثوم والأعشاب وجبنة موتزاريلا',
    svgKey: 'side-garlic-bread',
    popular: false,
    toppingType: 'savory',
    sizes: [
      { code: 'M', labelAr: 'طبق (4 قطع)', price: 45 },
    ],
  },
  {
    id: 'dr-cola-can',
    categoryId: 'drinks',
    nameAr: 'مشروب غازي بارد (كانز)',
    descriptionAr: 'كولا / برتقال / ليمون مثلج 330 مل',
    svgKey: 'drink-can',
    popular: true,
    toppingType: 'none',
    sizes: [
      { code: 'S', labelAr: 'كانز 330 مل', price: 25 },
      { code: 'L', labelAr: 'لتر عائلي', price: 45 },
    ],
  },
  {
    id: 'dr-water',
    categoryId: 'drinks',
    nameAr: 'مياه معدنية',
    descriptionAr: 'زجاجة مياه معدنية باردة 600 مل',
    svgKey: 'drink-water',
    popular: false,
    toppingType: 'none',
    sizes: [
      { code: 'S', labelAr: 'صغيرة 600 مل', price: 12 },
    ],
  },
];

function ensureMenuStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(MENU_FILE)) {
    const initial = {
      categories: DEFAULT_CATEGORIES,
      toppings: DEFAULT_TOPPINGS,
      items: DEFAULT_ITEMS,
    };
    fs.writeFileSync(MENU_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readMenuDb() {
  ensureMenuStorage();
  try {
    const parsed = JSON.parse(fs.readFileSync(MENU_FILE, 'utf8'));
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_CATEGORIES,
      toppings: Array.isArray(parsed.toppings) ? parsed.toppings : DEFAULT_TOPPINGS,
      items: Array.isArray(parsed.items) ? parsed.items : DEFAULT_ITEMS,
    };
  } catch {
    return { categories: DEFAULT_CATEGORIES, toppings: DEFAULT_TOPPINGS, items: DEFAULT_ITEMS };
  }
}

function writeMenuDb(menuDb) {
  ensureMenuStorage();
  fs.writeFileSync(MENU_FILE, JSON.stringify(menuDb, null, 2), 'utf8');
}

function getMenuPayload() {
  const db = readMenuDb();
  return {
    currency: 'EGP',
    currencySymbolAr: 'ج.م',
    categories: db.categories,
    toppings: db.toppings,
    items: db.items,
  };
}

function findMenuItem(itemId) {
  const db = readMenuDb();
  return db.items.find((item) => item.id === itemId) || null;
}

function findTopping(toppingId) {
  const db = readMenuDb();
  return db.toppings.find((t) => t.id === toppingId) || null;
}

function addCategory({ nameAr, descriptionAr, svgKey }) {
  const cleanName = String(nameAr || '').trim();
  if (!cleanName || cleanName.length < 2) {
    return { error: { status: 400, code: 'INVALID_CATEGORY_NAME', message: 'يرجى إدخال اسم القسم.' } };
  }
  const db = readMenuDb();
  const id = `cat-${Date.now().toString(36)}`;
  const newCat = {
    id,
    nameAr: cleanName,
    descriptionAr: String(descriptionAr || '').trim() || cleanName,
    svgKey: svgKey || 'cat-eastern-pizza',
  };
  db.categories.push(newCat);
  writeMenuDb(db);
  return { category: newCat };
}

function addMenuItem(payload) {
  const db = readMenuDb();
  const nameAr = String(payload.nameAr || '').trim();
  const categoryId = String(payload.categoryId || '').trim();

  if (!nameAr || nameAr.length < 2) {
    return { error: { status: 400, code: 'INVALID_ITEM_NAME', message: 'يرجى إدخال اسم الصنف.' } };
  }
  if (!db.categories.some((c) => c.id === categoryId)) {
    return { error: { status: 400, code: 'INVALID_CATEGORY', message: 'القسم المختار غير موجود.' } };
  }

  const rawSizes = Array.isArray(payload.sizes) ? payload.sizes : [];
  const validSizes = rawSizes
    .map((s) => ({
      code: String(s.code || 'M').toUpperCase(),
      labelAr: String(s.labelAr || s.code || 'وسط').trim(),
      price: Number(s.price),
    }))
    .filter((s) => Number.isFinite(s.price) && s.price > 0);

  if (validSizes.length === 0) {
    return { error: { status: 400, code: 'INVALID_SIZES', message: 'يجب تحديد حجم واحد وسعر صحيح على الأقل.' } };
  }

  const newItem = {
    id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    categoryId,
    nameAr,
    descriptionAr: String(payload.descriptionAr || '').trim() || 'من تحضير مطبخ بيتزا جهاد الطازج',
    svgKey: payload.svgKey || 'pizza-cheese-mix',
    imageUrl: payload.imageUrl ? String(payload.imageUrl).trim() : null,
    popular: Boolean(payload.popular),
    toppingType: ['savory', 'sweet', 'none'].includes(payload.toppingType) ? payload.toppingType : 'savory',
    sizes: validSizes,
  };

  db.items.push(newItem);
  writeMenuDb(db);
  return { item: newItem };
}

function updateMenuItem(itemId, payload) {
  const db = readMenuDb();
  const idx = db.items.findIndex((i) => i.id === itemId);
  if (idx === -1) {
    return { error: { status: 404, code: 'ITEM_NOT_FOUND', message: 'الصنف غير موجود.' } };
  }

  const item = db.items[idx];
  if (payload.nameAr !== undefined && String(payload.nameAr).trim()) {
    item.nameAr = String(payload.nameAr).trim();
  }
  if (payload.descriptionAr !== undefined) {
    item.descriptionAr = String(payload.descriptionAr).trim();
  }
  if (payload.imageUrl !== undefined) {
    item.imageUrl = payload.imageUrl ? String(payload.imageUrl).trim() : null;
  }
  if (payload.popular !== undefined) {
    item.popular = Boolean(payload.popular);
  }
  if (Array.isArray(payload.sizes) && payload.sizes.length > 0) {
    const validSizes = payload.sizes
      .map((s) => ({
        code: String(s.code || 'M').toUpperCase(),
        labelAr: String(s.labelAr || s.code).trim(),
        price: Number(s.price),
      }))
      .filter((s) => Number.isFinite(s.price) && s.price > 0);
    if (validSizes.length === 0) {
      return { error: { status: 400, code: 'INVALID_SIZES', message: 'الأسعار يجب أن تكون أرقاماً موجبة.' } };
    }
    item.sizes = validSizes;
  }

  db.items[idx] = item;
  writeMenuDb(db);
  return { item };
}

function deleteMenuItem(itemId) {
  const db = readMenuDb();
  const next = db.items.filter((i) => i.id !== itemId);
  if (next.length === db.items.length) {
    return { error: { status: 404, code: 'ITEM_NOT_FOUND', message: 'الصنف غير موجود.' } };
  }
  db.items = next;
  writeMenuDb(db);
  return { deleted: true };
}


function addTopping(payload) {
  const nameAr = String((payload && payload.nameAr) || '').trim();
  const price = Number(payload && payload.price);
  const type = payload && payload.type === 'sweet' ? 'sweet' : 'savory';
  if (!nameAr) {
    return { error: { status: 400, code: 'INVALID_TOPPING', message: 'اسم الإضافة مطلوب.' } };
  }
  if (!Number.isFinite(price) || price < 0) {
    return { error: { status: 400, code: 'INVALID_PRICE', message: 'السعر يجب أن يكون رقماً صحيحاً.' } };
  }
  const db = readMenuDb();
  if (!Array.isArray(db.toppings)) db.toppings = [];
  const id = `top-${Date.now()}`;
  const categoryIds = Array.isArray(payload && payload.categoryIds)
    ? payload.categoryIds.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const itemIds = Array.isArray(payload && payload.itemIds)
    ? payload.itemIds.map((i) => String(i).trim()).filter(Boolean)
    : [];
  const newTopping = { id, nameAr, price, type, categoryIds, itemIds };
  db.toppings.push(newTopping);
  writeMenuDb(db);
  return { topping: newTopping };
}

function updateTopping(toppingId, payload) {
  const db = readMenuDb();
  if (!Array.isArray(db.toppings)) db.toppings = [];
  const idx = db.toppings.findIndex((t) => t.id === toppingId);
  if (idx === -1) {
    return { error: { status: 404, code: 'TOPPING_NOT_FOUND', message: 'الإضافة غير موجودة.' } };
  }
  const top = db.toppings[idx];
  if (payload.nameAr !== undefined && String(payload.nameAr).trim()) {
    top.nameAr = String(payload.nameAr).trim();
  }
  if (payload.price !== undefined) {
    const p = Number(payload.price);
    if (!Number.isFinite(p) || p < 0) {
      return { error: { status: 400, code: 'INVALID_PRICE', message: 'السعر يجب أن يكون رقماً صحيحاً.' } };
    }
    top.price = p;
  }
  if (payload.type === 'savory' || payload.type === 'sweet') {
    top.type = payload.type;
  }
  if (Array.isArray(payload.categoryIds)) {
    top.categoryIds = payload.categoryIds.map((c) => String(c).trim()).filter(Boolean);
  }
  if (Array.isArray(payload.itemIds)) {
    top.itemIds = payload.itemIds.map((i) => String(i).trim()).filter(Boolean);
  }
  db.toppings[idx] = top;
  writeMenuDb(db);
  return { topping: top };
}

function deleteTopping(toppingId) {
  const db = readMenuDb();
  if (!Array.isArray(db.toppings)) db.toppings = [];
  const next = db.toppings.filter((t) => t.id !== toppingId);
  if (next.length === db.toppings.length) {
    return { error: { status: 404, code: 'TOPPING_NOT_FOUND', message: 'الإضافة غير موجودة.' } };
  }
  db.toppings = next;
  writeMenuDb(db);
  return { deleted: true };
}

module.exports = {
  getMenuPayload,
  findMenuItem,
  findTopping,
  addCategory,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  addTopping,
  updateTopping,
  deleteTopping,
};
