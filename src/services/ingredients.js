export async function fetchBentoIngredients() {
  const response = await fetch('./src/data/ingredients.json',{
    headers: { accept: 'application/json' }
  })

  if (!response.ok) {
    throw new Error(`Impossible de charger les ingrédients (HTTP ${response.status}).`);
  }

  const data = await response.json();
  return {
    ingredients: data.filter((item) => item.is_available),
    source: 'local',
  };
}
