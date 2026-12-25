import manifest from "./food-manifest.json";

/**
 * Local, illustrative food photos (DESIGN §9.5). Files live in /public/img/food/<key>.webp and are
 * listed in food-manifest.json by scripts/fetch-food-images.mjs. Anything not in the manifest
 * renders the leaf-50 + UtensilsCrossed fallback tile, so missing photos never 404 or shift layout.
 */
export const FOOD = {
  spread: "An overhead spread of curries, rice and breads",
  thali: "A North Indian thali with sabzi, dal and parathas",
  dal: "A thali of dals with papad and rotis",
  biryani: "Vegetable biryani in copper handis",
  dosa: "Masala dosa with sambar and chutneys",
  idli: "Idlis with coconut chutney on a banana leaf",
  paneer: "Paneer tikka on a sizzling platter",
  curry: "Paneer butter masala in a copper bowl",
  kadai: "A kadai curry finished with coriander",
  tikka: "Tikka skewers over charcoal",
  momos: "Steamed and pan-fried momos",
  noodles: "Hakka noodles with chopsticks",
  pavbhaji: "Pav bhaji with buttered pav",
  samosa: "Samosas with green chilli and chutney",
  meals: "South Indian meals on a banana leaf",
  salad: "A colourful salad bowl",
  coffee: "Coffee and cold drinks on a tray",
} as const;

export type FoodKey = keyof typeof FOOD;

const available = new Set<string>(manifest as string[]);

/**
 * Most specific first: whole dish names before single words, because the first match wins
 * ("Vada Pav" must hit street food before "vada" hits idli; "Butter Chicken" is a curry, not a tikka).
 * Desserts have no photo, so they map to nothing rather than to something wrong.
 */
const NO_PHOTO = /gulab jamun|rasmalai|brownie|custard|chikki|halwa|kheer|ice ?cream|cake|dessert|sweet|mithai|ladoo|jalebi/i;

const RULES: [RegExp, FoodKey][] = [
  [/fried rice|noodle|hakka|chow ?mein|schezwan|szechuan|manchurian|kung pao|chilli (paneer|chicken|garlic)|wok|chinese|asian|thai/i, "noodles"],
  [/biryani|pulao|pulav|dum\b|jeera rice/i, "biryani"],
  [/salad|bowl|quinoa|sprout|poke|healthy|protein/i, "salad"],
  [/pav|dabeli|bhel|pani ?puri|sev puri|chaat|street|bombay|mumbai/i, "pavbhaji"],
  [/dosa|uttapam|appam/i, "dosa"],
  [/idli|vada\b|sambar|upma|pongal/i, "idli"],
  [/thali|paratha|combo meal|rajasthani|gujarati|punjabi|north indian/i, "thali"],
  [/meals|lemon rice|curd rice|south indian|udupi|banana leaf|andhra|kerala/i, "meals"],
  [/momo|dumpling|tibet|nepal|thukpa/i, "momos"],
  [/samosa|kachori|pakora|snack/i, "samosa"],
  [/paneer tikka|sizzler|tandoor|malai tikka/i, "paneer"],
  [/\bdal\b|lentil|chole|chana|rajma|khichdi/i, "dal"],
  [/kadai|kadhai|kofta|bhindi|sabzi|aloo/i, "kadai"],
  [/curry|seafood|prawn|crab|makhani|masala|korma|butter|rogan|chettinad|vindaloo|palak|mughlai|paneer/i, "curry"],
  [/kebab|kabab|seekh|tikka|grill|bbq|fry|roll|chicken|mutton|fish/i, "tikka"],
  [/coffee|chai|tea|lassi|shake|juice|beverage|drink|cafe/i, "coffee"],
];

export function foodFor(...texts: (string | null | undefined)[]): FoodKey | null {
  const s = texts.filter(Boolean).join(" ");
  if (NO_PHOTO.test(s)) return null;
  for (const [re, key] of RULES) if (re.test(s)) return key;
  return null;
}

/** Deterministic pick for restaurant covers when no keyword matches. */
export function foodForRestaurant(name: string, cuisine?: string): FoodKey | null {
  // A sweet shop shows the plain tile, never a random curry photo.
  if (NO_PHOTO.test(`${cuisine ?? ""} ${name}`)) return null;
  const k = foodFor(cuisine, name);
  if (k) return k;
  const pool: FoodKey[] = ["thali", "curry", "biryani", "kadai", "dal", "meals"];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

export function foodSrc(key: FoodKey | null | undefined): string | null {
  return key && available.has(key) ? `/img/food/${key}.webp` : null;
}

export function foodAlt(key: FoodKey | null | undefined) {
  return key ? FOOD[key] : "";
}
