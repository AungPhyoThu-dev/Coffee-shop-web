export type MenuCategory = 'coffee' | 'bakery';

export interface ProductSize {
  label: string;
  volume: string;
  price: number;
}

export interface ProductGalleryImage {
  src: string;
  alt: string;
}

export interface MenuItem {
  id: string;
  slug: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  longDescription: string;
  image: string;
  imageAlt: string;
  gallery?: ProductGalleryImage[];
  featuredInGrid: boolean;
  sizes?: ProductSize[];
  temperatures?: ('Hot' | 'Iced')[];
  ingredients: string[];
  flavorProfile: string[];
  preparation: string;
  allergens?: string[];
  relatedSlugs: string[];
}

export interface NavLinkItem {
  label: string;
  href: string;
  sectionId: string;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', href: '/#home', sectionId: 'home' },
  { label: 'Coffee', href: '/#coffee', sectionId: 'coffee' },
  { label: 'Bakery', href: '/#bakery', sectionId: 'bakery' },
  { label: 'About', href: '/#about', sectionId: 'about' },
  { label: 'Location', href: '/#location', sectionId: 'location' },
];

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_cafe_counter_1798338529797.jpg',
  alt: 'Sunlit specialty cafe counter with espresso machine, stacked ceramic cups, and sourdough loaves on oak shelves',
};

export const ABOUT_IMAGE = {
  src: '/src/assets/images/hero_cafe_counter_1798338529797.jpg',
  alt: 'Barista carefully steaming milk beside fresh loaves at the Alder coffee bar',
};

export const CAFE_INFO = {
  name: 'Alder',
  fullName: 'Alder Café & Bakery',
  tagline: 'A Little Moment of Happiness.',
  addressLine1: '412 Alder Street, Suite B',
  addressLine2: 'Portland, OR 97204',
  fullAddress: '412 Alder Street, Suite B, Portland, OR 97204',
  mapUrl: 'https://maps.google.com/?q=412+Alder+Street+Portland+OR+97204',
  phone: '(503) 555-0148',
  email: 'hello@aldercafe.example',
  hours: [
    { days: 'Monday – Friday', time: '7:00 AM – 4:00 PM' },
    { days: 'Saturday – Sunday', time: '8:00 AM – 5:00 PM' },
  ],
  bakingNote:
    'Sourdough loaves leave the oven at 7:30 AM. Pastries are baked fresh at 7:00 AM and 10:30 AM.',
  socials: [
    { label: 'Instagram', href: 'https://instagram.com' },
    { label: 'Facebook', href: 'https://facebook.com' },
  ],
};

export const COFFEE_MENU: MenuItem[] = [
  {
    id: 'espresso',
    slug: 'espresso',
    name: 'Espresso',
    category: 'coffee',
    price: 3.75,
    description: 'Rich double shot pulled to order with golden crema and toasted cocoa notes.',
    longDescription:
      'Our house espresso is dialed in every morning for sweetness, balance, and syrupy body. Pulled at 9 bars from freshly roasted seasonal lots, it highlights roasted hazelnut and bittersweet cocoa with a lingering caramel finish.',
    image: '/src/assets/images/coffee_espresso_cup_1798338985753.jpg',
    imageAlt: 'Warm cream ceramic demitasse cup of espresso with velvety crema on beige stone',
    gallery: [
      {
        src: '/src/assets/images/coffee_espresso_cup_1798338985753.jpg',
        alt: 'Espresso served in a warm ceramic demitasse cup',
      },
      {
        src: '/src/assets/images/hero_cafe_counter_1798338529797.jpg',
        alt: 'Pulled fresh at the Alder espresso bar',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Single', volume: '1 oz', price: 3.0 },
      { label: 'Double', volume: '2 oz', price: 3.75 },
    ],
    temperatures: ['Hot'],
    ingredients: ['Freshly ground specialty Arabica espresso blend', 'Filtered brewing water'],
    flavorProfile: ['Dark Cocoa', 'Toasted Hazelnut', 'Brown Sugar'],
    preparation: 'Extracted to order for 27–30 seconds at 93°C into a pre-warmed stoneware demitasse.',
    relatedSlugs: ['americano', 'cappuccino', 'cafe-latte'],
  },
  {
    id: 'americano',
    slug: 'americano',
    name: 'Americano',
    category: 'coffee',
    price: 4.25,
    description: 'Smooth house espresso lengthened with filtered hot water for a clean, crisp cup.',
    longDescription:
      'Clean, aromatic, and easy to drink from the first sip to the last. We pour a bright double shot of our house espresso directly over filtered water so the delicate crema stays intact.',
    image: '/src/assets/images/coffee_pourover_1798338530449.jpg',
    imageAlt: 'Glass carafe of amber black coffee next to a ceramic tasting cup',
    gallery: [
      {
        src: '/src/assets/images/coffee_pourover_1798338530449.jpg',
        alt: 'Amber black coffee served hot in glass carafe and stoneware cup',
      },
      {
        src: '/src/assets/images/coffee_espresso_cup_1798338985753.jpg',
        alt: 'Base house espresso with velvety crema',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Small', volume: '8 oz', price: 3.75 },
      { label: 'Medium', volume: '12 oz', price: 4.25 },
      { label: 'Large', volume: '16 oz', price: 4.75 },
    ],
    temperatures: ['Hot', 'Iced'],
    ingredients: ['Double shot house espresso', 'Filtered water (or clear ice)'],
    flavorProfile: ['Crisp Caramel', 'Milk Chocolate', 'Soft Citrus'],
    preparation: 'Espresso poured slowly over 90°C filtered water to preserve aromatic oils and crema.',
    relatedSlugs: ['espresso', 'cold-brew', 'cappuccino'],
  },
  {
    id: 'cafe-latte',
    slug: 'cafe-latte',
    name: 'Café Latte',
    category: 'coffee',
    price: 5.5,
    description: 'Velvety steamed milk poured over our signature espresso with delicate latte art.',
    longDescription:
      'Silky, comforting, and naturally sweet without added sugar. Steamed local whole milk is textured to fine microfoam and poured gently over a rich double shot of espresso.',
    image: '/src/assets/images/coffee_flat_white_1798338529073.jpg',
    imageAlt: 'Stoneware cup of silky café latte with rosetta latte art',
    gallery: [
      {
        src: '/src/assets/images/coffee_flat_white_1798338529073.jpg',
        alt: 'Silky café latte with rosetta microfoam art',
      },
      {
        src: '/src/assets/images/coffee_iced_latte_1798338529607.jpg',
        alt: 'Iced café latte poured over clear ice cubes',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Small', volume: '8 oz', price: 5.0 },
      { label: 'Medium', volume: '12 oz', price: 5.5 },
      { label: 'Large', volume: '16 oz', price: 6.25 },
    ],
    temperatures: ['Hot', 'Iced'],
    ingredients: ['Double shot house espresso', 'Local whole milk (oat or almond available)'],
    flavorProfile: ['Sweet Cream', 'Roasted Almond', 'Smooth Espresso'],
    preparation: 'Milk steamed to 60°C for natural sweetness and poured freehand over fresh espresso.',
    allergens: ['Dairy (when prepared with whole milk)'],
    relatedSlugs: ['vanilla-latte', 'caramel-macchiato', 'cappuccino'],
  },
  {
    id: 'caramel-macchiato',
    slug: 'caramel-macchiato',
    name: 'Caramel Macchiato',
    category: 'coffee',
    price: 5.75,
    description: 'Layered steamed milk, espresso, and house-made amber caramel drizzle.',
    longDescription:
      'A smooth espresso blended with silky steamed milk, lightly scented with Madagascar vanilla, and finished with a delicate drizzle of rich house-made caramel.',
    image: '/src/assets/images/coffee_caramel_macchiato_1798338985700.jpg',
    imageAlt: 'Layered caramel macchiato in a clear glass mug with golden caramel drizzle',
    gallery: [
      {
        src: '/src/assets/images/coffee_caramel_macchiato_1798338985700.jpg',
        alt: 'Layered hot caramel macchiato in a footed glass mug',
      },
      {
        src: '/src/assets/images/coffee_iced_latte_1798338529607.jpg',
        alt: 'Iced layered espresso and milk preparation',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Small', volume: '8 oz', price: 5.25 },
      { label: 'Medium', volume: '12 oz', price: 5.75 },
      { label: 'Large', volume: '16 oz', price: 6.5 },
    ],
    temperatures: ['Hot', 'Iced'],
    ingredients: [
      'Double shot house espresso',
      'Steamed local whole milk',
      'House-made salted amber caramel',
      'Hint of vanilla bean syrup',
    ],
    flavorProfile: ['Toasted Caramel', 'Silky Milk', 'Gentle Espresso Bite'],
    preparation: 'Espresso poured slowly through steamed vanilla milk to form distinct layers, topped with warm caramel.',
    allergens: ['Dairy'],
    relatedSlugs: ['vanilla-latte', 'cafe-latte', 'cappuccino'],
  },
  {
    id: 'mocha',
    slug: 'mocha',
    name: 'Mocha',
    category: 'coffee',
    price: 5.75,
    description: 'Espresso blended with melted dark chocolate, warm milk, and a cocoa dusting.',
    longDescription:
      'Indulgent without being overly sweet. Real 70% dark chocolate ganache melts into fresh hot espresso, softened with steamed milk and crowned with fine cocoa powder.',
    image: '/src/assets/images/coffee_mocha_cup_1798338985784.jpg',
    imageAlt: 'Beige stoneware cup of mocha topped with cocoa dusting beside dark chocolate',
    gallery: [
      {
        src: '/src/assets/images/coffee_mocha_cup_1798338985784.jpg',
        alt: 'Mocha dusted with cocoa beside a dark chocolate square',
      },
      {
        src: '/src/assets/images/coffee_espresso_cup_1798338985753.jpg',
        alt: 'Rich espresso base pulled for our mocha',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Small', volume: '8 oz', price: 5.25 },
      { label: 'Medium', volume: '12 oz', price: 5.75 },
      { label: 'Large', volume: '16 oz', price: 6.5 },
    ],
    temperatures: ['Hot', 'Iced'],
    ingredients: ['Double shot house espresso', '70% dark chocolate ganache', 'Steamed whole milk', 'Dutch-process cocoa'],
    flavorProfile: ['Bittersweet Chocolate', 'Velvety Cream', 'Roasted Coffee'],
    preparation: 'Dark chocolate whisked directly into fresh espresso before folding in textured milk.',
    allergens: ['Dairy', 'Soy (trace in dark chocolate)'],
    relatedSlugs: ['caramel-macchiato', 'cafe-latte', 'vanilla-latte'],
  },
  {
    id: 'cold-brew',
    slug: 'cold-brew',
    name: 'Cold Brew',
    category: 'coffee',
    price: 5.25,
    description: 'Slow-steeped eighteen hours over ice, naturally sweet with milk or black.',
    longDescription:
      'Brewed patiently in cold filtered water for eighteen hours to draw out smooth chocolate sweetness while keeping acidity low. Crisp, refreshing, and never bitter.',
    image: '/src/assets/images/coffee_iced_latte_1798338529607.jpg',
    imageAlt: 'Tall glass of cold brew coffee layered with cold milk over ice',
    gallery: [
      {
        src: '/src/assets/images/coffee_iced_latte_1798338529607.jpg',
        alt: 'Cold brew coffee poured over clear ice with a splash of milk',
      },
      {
        src: '/src/assets/images/coffee_pourover_1798338530449.jpg',
        alt: 'Single-origin filter beans steeped for clarity',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Medium', volume: '12 oz', price: 5.25 },
      { label: 'Large', volume: '16 oz', price: 6.0 },
    ],
    ingredients: ['Coarsely ground washed Colombian coffee', 'Filtered cold water', 'Optional oat or whole milk'],
    flavorProfile: ['Dark Chocolate', 'Clean Finish', 'Low Acidity'],
    preparation: 'Cold-immersed for 18 hours, triple-filtered through paper, and served over clear cube ice.',
    relatedSlugs: ['americano', 'caramel-macchiato', 'cafe-latte'],
  },
  {
    id: 'cappuccino',
    slug: 'cappuccino',
    name: 'Cappuccino',
    category: 'coffee',
    price: 5.0,
    description: 'Equal parts rich espresso, steamed milk, and airy, softly domed microfoam.',
    longDescription:
      'Served in our classic 6-ounce ceramic cup so the espresso flavor shines clearly through thick, glossy, gently sweet microfoam.',
    image: '/src/assets/images/coffee_cappuccino_cup_1798339474243.jpg',
    imageAlt: 'Classic cappuccino with thick domed white microfoam in a warm ceramic cup',
    gallery: [
      {
        src: '/src/assets/images/coffee_cappuccino_cup_1798339474243.jpg',
        alt: 'Classic domed cappuccino in warm stoneware',
      },
      {
        src: '/src/assets/images/hero_cafe_counter_1798338529797.jpg',
        alt: 'Freshly steamed at the morning espresso bar',
      },
    ],
    featuredInGrid: false,
    sizes: [
      { label: 'Traditional', volume: '6 oz', price: 5.0 },
      { label: 'Large', volume: '10 oz', price: 5.75 },
    ],
    temperatures: ['Hot'],
    ingredients: ['Double shot house espresso', 'Local whole milk'],
    flavorProfile: ['Bold Espresso', 'Velvety Foam', 'Subtle Sweetness'],
    preparation: 'Aerated gently to create a dense, spoonable foam dome crowning rich espresso crema.',
    allergens: ['Dairy'],
    relatedSlugs: ['cafe-latte', 'espresso', 'vanilla-latte'],
  },
  {
    id: 'vanilla-latte',
    slug: 'vanilla-latte',
    name: 'Vanilla Latte',
    category: 'coffee',
    price: 5.75,
    description: 'Creamy espresso and steamed milk lightly sweetened with real vanilla bean syrup.',
    longDescription:
      'Fragrant with specks of Madagascar vanilla bean steeped slowly with raw cane sugar. Delicate, floral, and smoothly balanced with double espresso.',
    image: '/src/assets/images/coffee_vanilla_latte_cup_1798339475256.jpg',
    imageAlt: 'Hot vanilla bean latte with latte art beside a dark vanilla pod',
    gallery: [
      {
        src: '/src/assets/images/coffee_vanilla_latte_cup_1798339475256.jpg',
        alt: 'Vanilla bean latte served with a whole vanilla pod',
      },
      {
        src: '/src/assets/images/coffee_flat_white_1798338529073.jpg',
        alt: 'Silky microfoam finish poured to order',
      },
    ],
    featuredInGrid: false,
    sizes: [
      { label: 'Small', volume: '8 oz', price: 5.25 },
      { label: 'Medium', volume: '12 oz', price: 5.75 },
      { label: 'Large', volume: '16 oz', price: 6.5 },
    ],
    temperatures: ['Hot', 'Iced'],
    ingredients: ['Double shot house espresso', 'Steamed local whole milk', 'House Madagascar vanilla bean syrup'],
    flavorProfile: ['Madagascar Vanilla', 'Soft Custard', 'Sweet Espresso'],
    preparation: 'Vanilla bean syrup infused into hot espresso before silky steamed milk is poured in.',
    allergens: ['Dairy'],
    relatedSlugs: ['caramel-macchiato', 'cafe-latte', 'cappuccino'],
  },
];

export const BAKERY_MENU: MenuItem[] = [
  {
    id: 'butter-croissant',
    slug: 'butter-croissant',
    name: 'Butter Croissant',
    category: 'bakery',
    price: 4.75,
    description: 'Three-day laminated dough folded with cultured butter for crisp, airy layers.',
    longDescription:
      'Our signature morning pastry shatters delicately on the outside and reveals a tender, honeycombed interior rich with cultured European-style butter.',
    image: '/src/assets/images/bread_croissant_1798338530650.jpg',
    imageAlt: 'Golden flaky butter croissants and pastry on a stoneware plate',
    gallery: [
      {
        src: '/src/assets/images/bread_croissant_1798338530650.jpg',
        alt: 'Freshly baked golden butter croissants on a stoneware plate',
      },
      {
        src: '/src/assets/images/bakery_chocolate_croissant_1798338987300.jpg',
        alt: 'Laminated morning pastries baked side by side',
      },
    ],
    featuredInGrid: true,
    ingredients: ['Unbleached bread flour', 'Cultured 84% butter', 'Whole milk', 'Sea salt', 'Organic sugar', 'Yeast'],
    flavorProfile: ['Toasted Butter', 'Caramelized Crust', 'Airy Crumb'],
    preparation: 'Cold-fermented for 72 hours, hand-folded into 27 delicate layers, and baked fresh twice each morning.',
    allergens: ['Wheat', 'Dairy', 'Egg wash'],
    relatedSlugs: ['chocolate-croissant', 'cinnamon-roll', 'blueberry-muffin'],
  },
  {
    id: 'chocolate-croissant',
    slug: 'chocolate-croissant',
    name: 'Chocolate Croissant',
    category: 'bakery',
    price: 5.25,
    description: 'Flaky golden pastry folded generously around glossy dark chocolate batons.',
    longDescription:
      'Traditional pain au chocolat made from our three-day laminated butter dough wrapped around two batons of rich 70% dark chocolate that stay softly molten when warm.',
    image: '/src/assets/images/bakery_chocolate_croissant_1798338987300.jpg',
    imageAlt: 'Pain au chocolat chocolate croissants broken open to reveal melted dark chocolate',
    gallery: [
      {
        src: '/src/assets/images/bakery_chocolate_croissant_1798338987300.jpg',
        alt: 'Pain au chocolat showing glossy dark chocolate layers',
      },
      {
        src: '/src/assets/images/bread_croissant_1798338530650.jpg',
        alt: 'Flaky golden laminated morning pastries',
      },
    ],
    featuredInGrid: true,
    ingredients: ['Laminated butter dough', '70% dark chocolate batons', 'Cultured butter', 'Free-range egg wash'],
    flavorProfile: ['Dark Chocolate', 'Flaky Pastry', 'Warm Butter'],
    preparation: 'Hand-rolled with two chocolate batons, proofed overnight, and baked until deep amber.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy (trace in chocolate)'],
    relatedSlugs: ['butter-croissant', 'chocolate-cake', 'cinnamon-roll'],
  },
  {
    id: 'cinnamon-roll',
    slug: 'cinnamon-roll',
    name: 'Cinnamon Roll',
    category: 'bakery',
    price: 5.5,
    description: 'Warm swirled dough layered with Ceylon cinnamon and light cream cheese glaze.',
    longDescription:
      'Soft, fragrant morning roll spiraled generously with brown butter, aromatic Ceylon cinnamon, and muscovado sugar, finished while warm with a thin ribbon of vanilla cream cheese icing.',
    image: '/src/assets/images/bakery_cinnamon_roll_1798338987210.jpg',
    imageAlt: 'Freshly baked cinnamon roll drizzled with white glaze on a cream ceramic plate',
    featuredInGrid: true,
    ingredients: ['Enriched pastry flour', 'Ceylon cinnamon', 'Brown butter', 'Muscovado sugar', 'Cream cheese glaze'],
    flavorProfile: ['Warm Cinnamon', 'Brown Sugar', 'Tangy Vanilla Glaze'],
    preparation: 'Hand-rolled each dawn and glazed lightly just after leaving the deck oven.',
    allergens: ['Wheat', 'Dairy', 'Eggs'],
    relatedSlugs: ['butter-croissant', 'blueberry-muffin', 'chocolate-croissant'],
  },
  {
    id: 'cheesecake',
    slug: 'cheesecake',
    name: 'Cheesecake',
    category: 'bakery',
    price: 6.75,
    description: 'Creamy vanilla bean baked cheesecake with a lightly caramelized golden top.',
    longDescription:
      'Velvety, delicate, and lightly sweet. Slow-baked with whole vanilla bean seeds and rich cream cheese atop a thin, crisp butter biscuit base.',
    image: '/src/assets/images/bakery_cheesecake_slice_1798338987168.jpg',
    imageAlt: 'Slice of vanilla bean cheesecake on a cream plate with a brass fork',
    featuredInGrid: true,
    ingredients: ['Cream cheese', 'Heavy cream', 'Free-range eggs', 'Madagascar vanilla bean', 'Butter biscuit crust'],
    flavorProfile: ['Vanilla Bean', 'Custardy Cream', 'Lightly Caramelized'],
    preparation: 'Baked gently in a water bath and chilled overnight for a silky sliceable texture.',
    allergens: ['Dairy', 'Eggs', 'Wheat'],
    relatedSlugs: ['chocolate-cake', 'cinnamon-roll', 'blueberry-muffin'],
  },
  {
    id: 'sourdough-bread',
    slug: 'sourdough-bread',
    name: 'Sourdough Bread',
    category: 'bakery',
    price: 9.0,
    description: 'Naturally leavened country loaf with a blistered crust and tender open crumb.',
    longDescription:
      'Made from just four simple ingredients and time. Stone-milled wheat gives our signature country boule nutty warmth, a crackly caramelized crust, and a naturally tangy, airy interior.',
    image: '/src/assets/images/bread_sourdough_1798338531437.jpg',
    imageAlt: 'Halved golden country sourdough loaf on a pale limestone board',
    gallery: [
      {
        src: '/src/assets/images/bread_sourdough_1798338531437.jpg',
        alt: 'Halved country sourdough revealing open crumb',
      },
      {
        src: '/src/assets/images/hero_cafe_counter_1798338529797.jpg',
        alt: 'Loaves cooling on white oak shelves each morning',
      },
    ],
    featuredInGrid: true,
    sizes: [
      { label: 'Half Loaf', volume: '425 g', price: 5.0 },
      { label: 'Whole Loaf', volume: '850 g', price: 9.0 },
    ],
    ingredients: ['Organic bread flour', 'Stone-milled whole wheat', 'Filtered water', 'Fine sea salt', 'Wild levain culture'],
    flavorProfile: ['Toasted Wheat', 'Gentle Tang', 'Crackly Crust'],
    preparation: 'Bulk-fermented, hand-shaped, cold-proofed for 36 hours, and baked on hearth stone at 245°C.',
    allergens: ['Wheat'],
    relatedSlugs: ['butter-croissant', 'chocolate-croissant', 'blueberry-muffin'],
  },
  {
    id: 'blueberry-muffin',
    slug: 'blueberry-muffin',
    name: 'Blueberry Muffin',
    category: 'bakery',
    price: 4.25,
    description: 'Tender buttermilk muffin studded with wild blueberries and sparkling sugar crust.',
    longDescription:
      'Bright, juicy, and wonderfully tender. Baked with tangy cultured buttermilk, fresh lemon zest, and abundant wild blueberries beneath a crisp coarse-sugar crown.',
    image: '/src/assets/images/bakery_blueberry_muffin_1798339473374.jpg',
    imageAlt: 'Golden wild blueberry muffin with sparkling sugar crust on a cream plate',
    featuredInGrid: false,
    ingredients: ['Pastry flour', 'Wild blueberries', 'Cultured buttermilk', 'Butter', 'Lemon zest', 'Demerara sugar'],
    flavorProfile: ['Wild Berry', 'Fresh Lemon Zest', 'Crisp Sugar Top'],
    preparation: 'Mixed gently by hand so blueberries burst softly during the morning bake.',
    allergens: ['Wheat', 'Dairy', 'Eggs'],
    relatedSlugs: ['cinnamon-roll', 'butter-croissant', 'cheesecake'],
  },
  {
    id: 'chocolate-cake',
    slug: 'chocolate-cake',
    name: 'Chocolate Cake',
    category: 'bakery',
    price: 6.5,
    description: 'Moist single-origin dark cocoa sponge finished with silky chocolate ganache.',
    longDescription:
      'Three tender layers of deeply chocolatey sponge brushed lightly with espresso syrup and covered in a satin-smooth dark ganache made from single-origin cacao.',
    image: '/src/assets/images/bakery_chocolate_cake_1798339476721.jpg',
    imageAlt: 'Slice of rich dark chocolate layer cake with glossy ganache and brass fork',
    featuredInGrid: false,
    ingredients: ['Single-origin dark chocolate', 'Dutch-process cocoa', 'Buttermilk', 'Espresso syrup', 'Butter', 'Eggs'],
    flavorProfile: ['Rich Dark Cocoa', 'Glossy Ganache', 'Hint of Espresso'],
    preparation: 'Layered by hand each morning and chilled slightly for a clean, decadent slice.',
    allergens: ['Wheat', 'Dairy', 'Eggs'],
    relatedSlugs: ['cheesecake', 'chocolate-croissant', 'cinnamon-roll'],
  },
];

export const ALL_MENU_ITEMS: MenuItem[] = [...COFFEE_MENU, ...BAKERY_MENU];

export function getProductBySlug(slug: string): MenuItem | undefined {
  return ALL_MENU_ITEMS.find((item) => item.slug === slug);
}

export function getRelatedProducts(item: MenuItem, count = 3): MenuItem[] {
  const mapped = item.relatedSlugs
    .map((slug) => getProductBySlug(slug))
    .filter((entry): entry is MenuItem => Boolean(entry && entry.slug !== item.slug));

  if (mapped.length >= count) {
    return mapped.slice(0, count);
  }

  const extras = ALL_MENU_ITEMS.filter(
    (entry) =>
      entry.category === item.category &&
      entry.slug !== item.slug &&
      !mapped.some((existing) => existing.slug === entry.slug),
  );

  return [...mapped, ...extras].slice(0, count);
}

export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
