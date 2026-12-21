export async function fetchBentoIngredients() {
  const response = await fetch('./src/data/ingredients.json',{
    headers: { accept: 'application/json' }
  })

  if(!responseok){
    throw new Error(`Impossible de charger les ingrédients (HTTP ${response.status}).`);
  }

  const data = await responsejson();
  return {
    ingredients : data.filter ((item) => item.is_available),
    source :'local' } 
   }
