// TODO: Exporte les métadonnées des 5 compartiments (BENTO_SLOTS, DISPLAY_ORDER, CATEGORY_LABELS)
// et implémente chaque fonction pure sans aucune dépendance au DOM.
// Lance `npm test` pour vérifier ta progression au fur et à mesure.

export const BENTO_SLOTS = [
  {
    key: 'proteines',
    label: 'Protéines',
    shortLabel: 'Protéines',
    description: 'La base nourrissante de votre bento',
  },
  {
    key: 'feculents',
    label: 'Féculents',
    shortLabel: 'Féculents',
    description: 'Énergie durable pour la journée',
  },
  {
    key: 'legumes',
    label: 'Légumes',
    shortLabel: 'Légumes',
    description: 'Fraîcheur, fibres et équilibre',
  },
  {
    key: 'petits_ing',
    label: 'Petits ing.',
    shortLabel: 'Accomp.',
    description: 'La touche finale (pickles, fèves...)',
  },
  {
    key: 'extras',
    label: 'Extras',
    shortLabel: 'Extras',
    description: 'Complément gourmand au choix',
  },
];

export const DISPLAY_ORDER = [
  'legumes',
  'proteines',
  'feculents',
  'petits_ing',
  'extras',
];

export const CATEGORY_LABELS = {
  legumes: 'Légumes',
  proteines: 'Protéines',
  feculents: 'Féculents',
  petits_ing: 'Petits ingrédients',
  extras: 'Extras',
};

export function createEmptySelection() {
  return {
    proteines: null,
    feculents: null,
    legumes: null,
    petits_ing: null,
    extras: null,
  };
}

export function buildDefaultSelection(items) {
  const initial = createEmptySelection();
  const pickFirst = (slot) => items.find((item) => item.slot === slot) ?? null;

  initial.legumes = pickFirst('legumes');
  initial.proteines = pickFirst('proteines');
  initial.feculents = pickFirst('feculents');
  initial.petits_ing = pickFirst('petits_ing');
  initial.extras = pickFirst('extras');

  return initial;
}

export function getSelectedList(selection) {
  return Object.values(selection).filter((item) => item !== null && item !== undefined);
}

export function countFilledSlots(selection) {
  return getSelectedList(selection).length;
}

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

export function computeTotals(selection) {
  return getSelectedList(selection).reduce(
    (acc, item) => ({
      price_da: acc.price_da + item.price_da,
      calories: acc.calories + item.calories,
      protein: roundOne(acc.protein + item.protein),
      carbs: roundOne(acc.carbs + item.carbs),
      fat: roundOne(acc.fat + item.fat),
      fiber: roundOne(acc.fiber + item.fiber),
    }),
    { price_da: 0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
}

export function buildOrderItem(selection, quantity = 1) {
  const totals = computeTotals(selection);
  const slots = {};
  const ingredients = [];

  Object.entries(selection).forEach(([slot, item]) => {
    if (!item) return;
    slots[slot] = item.id;
    ingredients.push({
      id: item.id,
      slug: item.slug,
      name: item.name,
      slot,
      price_da: item.price_da,
    });
  });

  return {
    type: 'bento',
    quantity,
    unit_price_da: totals.price_da,
    details: { slots, ingredients },
  };
}

export function formatPriceDa(amount) {
  return `${Math.round(amount).toLocaleString('fr-FR')} DA`;
}

export function filterCategoryGroups(ingredients, activeCategory, searchQuery) {
  const query = searchQuery.trim().toLowerCase();

  return DISPLAY_ORDER.map((slotKey) => {
    const meta = BENTO_SLOTS.find((slot) => slot.key === slotKey);
    return {
      ...meta,
      displayLabel: CATEGORY_LABELS[slotKey],
    };
  })
    .filter((slotMeta) => Boolean(query) || activeCategory === 'all' || slotMeta.key === activeCategory)
    .map((slotMeta) => ({
      slotMeta,
      items: ingredients.filter(
        (item) =>
          item.slot === slotMeta.key &&
          (!query ||
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query)),
      ),
    }))
    .filter((group) => group.items.length > 0);
}