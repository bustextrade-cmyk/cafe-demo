/* Примерные данные для демо. Не являются реальным меню заведения. */
window.CAFE = {
  name: "Полдень",
  tagline: "Завтраки, боулы и кофе в центре Донецка",
  city: "Донецк",
  address: "ул. Артёма, 124",
  phone: "+7 949 000 12 34",
  telegram: "Glebvassss",
  hours: "Пн–Вс · 08:00–22:00",
  hoursDetail: [
    { days: "Понедельник — пятница", time: "08:00 – 22:00" },
    { days: "Суббота — воскресенье", time: "09:00 – 22:00" },
  ],
  about:
    "Дневное кафе с домашней кухней: сытные завтраки до обеда, лёгкие боулы и паста, десерты своей выпечки и кофе на зерне. Место, куда заходят на час — и остаются на весь полдень.",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=37.79%2C48.00%2C37.82%2C48.02&layer=mapnik&marker=48.015%2C37.805",
  mapLink: "https://www.openstreetmap.org/?mlat=48.015&mlon=37.805#map=16/48.015/37.805",
  deliveryFee: 150,
  freeDeliveryFrom: 1200,
  firstOrderDiscount: 0.1,
  happyHours: { from: 15, to: 17, label: "15:00–17:00", discount: 0.15 },
};

window.MENU = [
  {
    id: "br-shakshuka",
    cat: "breakfast",
    name: "Шакшука",
    desc: "Яйца в томатном соусе с перцем, зеленью и тёплым хлебом",
    price: 390,
    image:
      "https://images.unsplash.com/photo-1590412200988-a436970781fa?auto=format&fit=crop&w=640&q=80",
    isNew: true,
  },
  {
    id: "br-syrmiki",
    cat: "breakfast",
    name: "Сырники со сметаной",
    desc: "Творожные, с ванилью и ягодным соусом",
    price: 320,
    image:
      "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "br-toast",
    cat: "breakfast",
    name: "Тост с авокадо",
    desc: "Чиабатта, авокадо, яйцо пашот, микрозелень",
    price: 360,
    image:
      "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "br-granola",
    cat: "breakfast",
    name: "Гранола с йогуртом",
    desc: "Домашняя гранола, греческий йогурт, сезонные ягоды",
    price: 290,
    image:
      "https://images.unsplash.com/photo-1511690656952-34328dd7f3d5?auto=format&fit=crop&w=640&q=80",
    isNew: true,
  },
  {
    id: "mn-bowl",
    cat: "mains",
    name: "Боул с лососем",
    desc: "Рис, лосось, авокадо, эдамаме, кунжутный соус",
    price: 520,
    image:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=640&q=80",
    isNew: true,
  },
  {
    id: "mn-pasta",
    cat: "mains",
    name: "Паста карбонара",
    desc: "Спагетти, гуанчиале, яйцо, пармезан, чёрный перец",
    price: 450,
    image:
      "https://images.unsplash.com/photo-1612874742237-990e327b1a5c?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "mn-burger",
    cat: "mains",
    name: "Бургер Полдень",
    desc: "Говяжья котлета, сыр, карамелизированный лук, соус дома",
    price: 480,
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "mn-soup",
    cat: "mains",
    name: "Томатный суп",
    desc: "Крем-суп с базиликом и гренками",
    price: 280,
    image:
      "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "mn-chicken",
    cat: "mains",
    name: "Курица с овощами",
    desc: "Филе на гриле, запечённые овощи, соус йогурт-зелень",
    price: 470,
    image:
      "https://images.unsplash.com/photo-1432139509613-5c4255815697?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "ds-cheesecake",
    cat: "desserts",
    name: "Чизкейк",
    desc: "Классический нью-йорк с ягодным кули",
    price: 310,
    image:
      "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "ds-brownie",
    cat: "desserts",
    name: "Брауни",
    desc: "Тёплый шоколадный с мороженым",
    price: 290,
    image:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=640&q=80",
    isNew: true,
  },
  {
    id: "ds-napoleon",
    cat: "desserts",
    name: "Наполеон",
    desc: "Слоёный торт по домашнему рецепту",
    price: 270,
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "dr-latte",
    cat: "drinks",
    name: "Латте",
    desc: "Эспрессо и молоко, 300 мл",
    price: 190,
    image:
      "https://images.unsplash.com/photo-1561882468-9110e03096ea?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "dr-capp",
    cat: "drinks",
    name: "Капучино",
    desc: "Классика на двойном эспрессо",
    price: 180,
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "dr-matcha",
    cat: "drinks",
    name: "Матча латте",
    desc: "Японская матча, молоко на выбор",
    price: 240,
    image:
      "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=640&q=80",
    isNew: true,
  },
  {
    id: "dr-smoothie",
    cat: "drinks",
    name: "Смузи ягодный",
    desc: "Клубника, банан, йогурт",
    price: 260,
    image:
      "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=640&q=80",
  },
  {
    id: "dr-tea",
    cat: "drinks",
    name: "Чай авторский",
    desc: "Чёрный / зелёный / травяной, чайник на двоих",
    price: 220,
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=640&q=80",
  },
];

window.CATEGORIES = [
  { id: "breakfast", label: "Завтраки" },
  { id: "mains", label: "Основное" },
  { id: "desserts", label: "Десерты" },
  { id: "drinks", label: "Напитки" },
];

window.PROMOS = [
  {
    id: "combo",
    title: "Комбо «Утро»",
    text: "Любой завтрак + кофе — скидка 100 ₽",
    badge: "Комбо",
  },
  {
    id: "first",
    title: "−10% на первый заказ",
    text: "С телефона: отметьте в комментарии «первый заказ»",
    badge: "Скидка",
  },
  {
    id: "happy",
    title: "Счастливые часы",
    text: "15:00–17:00 — −15% на десерты и напитки",
    badge: "Happy hours",
  },
];
