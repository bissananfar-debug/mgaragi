import type { ProductDraft } from './product-draft';

type Condition = ProductDraft['condition'];

// Makers that mostly sell aftermarket parts. Some also supply carmakers, so this only triggers a reminder, never a block.
const AFTERMARKET_BRANDS = new Set(['luk', 'valeo', 'bosch', 'sachs', 'skf', 'ina', 'febi', 'ate', 'brembo', 'trw', 'mahle', 'mann', 'mannfilter', 'hella', 'denso', 'ngk', 'gates', 'dayco', 'contitech', 'monroe', 'kyb', 'lemforder', 'bilstein', 'ferodo', 'textar', 'delphi', 'nissens', 'sasic', 'ruville', 'swag', 'topran', 'meyle', 'blueprint', 'stark', 'zimmermann', 'bendix', 'champion', 'purflux', 'fram', 'knecht']);

const normalize = (brand: string) => brand.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/** True when the brand name is an aftermarket parts maker (LuK, Valeo, Bosch…). */
export const likelyAftermarket = (brand: string) => AFTERMARKET_BRANDS.has(normalize(brand));

export const CONDITION_HELP: Record<Condition, { ar: string; fr: string }> = {
  oem: {
    ar: 'جديدة من مصنّع السيارة نفسه (Renault، Toyota، VW…) بعلبتها وشعارها. لا تختر هذا إلا إن كنت متأكدا.',
    fr: "Neuve, du constructeur du véhicule (Renault, Toyota, VW…), dans son emballage d'origine. Ne choisissez ceci que si vous en êtes certain.",
  },
  adaptable: {
    ar: 'جديدة من مصنّع قطع آخر (LuK، Valeo، Bosch، Sachs…) وتناسب السيارة. قد تكون جودتها ممتازة وسعرها أقل، لكنها ليست «أصلية».',
    fr: "Neuve, d'un fabricant tiers (LuK, Valeo, Bosch, Sachs…) compatible avec le véhicule. Souvent d'excellente qualité et moins chère, mais pas « d'origine ».",
  },
  used: {
    ar: 'قطعة مستعملة (من «الكاسة»). اذكر حالتها بصدق في الوصف.',
    fr: "Pièce d'occasion (casse). Décrivez honnêtement son état.",
  },
};

/** Reminder shown when a part is marked "original" but its brand is an aftermarket maker. */
export const aftermarketWarning = (condition: Condition, brand: string, ar: boolean) => condition === 'oem' && likelyAftermarket(brand)
  ? (ar ? `«${brand.trim()}» ماركة قطع غيار بديلة في الغالب. إن لم تكن القطعة من مصنّع السيارة نفسه فاختر «بديل (Adaptable)».`
    : `« ${brand.trim()} » est surtout une marque de pièces adaptables. Sauf si la pièce porte la marque du constructeur du véhicule, choisissez « Adaptable ».`)
  : '';
