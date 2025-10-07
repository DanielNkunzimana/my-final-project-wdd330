// recipeDetail.js — render recipe detail + nutrition integration
import { el, clearChildren, hide, show } from './ui.js';
import { analyzeNutrition } from './api.js';
import { addToFavorites, isFavorite } from './favorites.js';
import { addMissingToShopping } from './shoppingList.js';

const detailNode = el('#recipe-detail');

export function openRecipeDetail(recipe) {
  // show panel, hide lists
  el('#favorites-panel')?.classList.add('hidden');
  el('#shopping-panel')?.classList.add('hidden');
  el('#mealplan-panel')?.classList.add('hidden');

  render(recipe);
  detailNode.classList.remove('hidden');
  detailNode.scrollIntoView({behavior: 'smooth'});
}

function render(recipe) {
  clearChildren(detailNode);
  const title = recipe.title || recipe.name || 'Recipe';
  const image = recipe.image || '';
  const servings = recipe.servings || 1;
  const ready = recipe.readyInMinutes || 'N/A';
  const instructions = extractInstructions(recipe);
  const ingredients = extractIngredients(recipe);

  const favLabel = isFavorite(recipe.id || recipe.spoonacularId) ? 'Saved' : 'Save';

  detailNode.innerHTML = `
    <div class="recipe-header">
      <h2>${title}</h2>
      <div class="meta">Ready: ${ready} min • Servings: ${servings}</div>
    </div>
    <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:.75rem">
      <img src="${image}" alt="${title}" style="width:320px;height:220px;object-fit:cover;border-radius:8px"/>
      <div style="flex:1">
        <button id="save-fav" class="btn-primary">${favLabel}</button>
        <button id="analyze-btn" class="btn-primary" style="margin-left:.5rem">Check Nutrition</button>
        <button id="add-shopping" class="btn-primary" style="margin-left:.5rem">Add Missing to Shopping</button>
        <h4 style="margin-top:.75rem">Ingredients</h4>
        <ul id="ingredients-list">${ingredients.map(i=>`<li>${i}</li>`).join('')}</ul>
      </div>
    </div>

    <div style="margin-top:1rem">
      <h4>Instructions</h4>
      <div id="instructions">${instructions || '<em>No instructions available</em>'}</div>
    </div>

    <div id="nutrition-result" style="margin-top:1rem"></div>
  `;

  document.querySelector('#save-fav').addEventListener('click', () => {
    addToFavorites({
      id: recipe.id || recipe.spoonacularId || Date.now(),
      title,
      image,
      servings,
      ready
    });
    document.querySelector('#save-fav').textContent = 'Saved';
  });

  document.querySelector('#analyze-btn').addEventListener('click', async () => {
    const nr = document.querySelector('#nutrition-result');
    nr.innerHTML = 'Analyzing...';
    try {
      const analysis = await analyzeNutrition(ingredients, servings);
      nr.innerHTML = formatNutrition(analysis, servings);
    } catch (err) {
      nr.innerHTML = `<div class="panel">Nutrition analysis failed: ${err.message}</div>`;
    }
  });

  document.querySelector('#add-shopping').addEventListener('click', () => {
    addMissingToShopping(ingredients);
    // simple feedback
    const btn = document.querySelector('#add-shopping');
    btn.textContent = 'Added';
    setTimeout(()=>btn.textContent = 'Add Missing to Shopping', 1200);
  });
}

function extractInstructions(recipe) {
  if (recipe.instructions) return recipe.instructions;
  // Spoonacular sometimes has analyzedInstructions
  if (recipe.analyzedInstructions && recipe.analyzedInstructions.length) {
    return recipe.analyzedInstructions.map(stepBlock => {
      return '<ol>' + stepBlock.steps.map(s => `<li>${s.step}</li>`).join('') + '</ol>';
    }).join('');
  }
  return '';
}

function extractIngredients(recipe) {
  if (recipe.extendedIngredients) {
    return recipe.extendedIngredients.map(i => i.originalString || `${i.amount} ${i.unit} ${i.name}`.trim());
  }
  if (recipe.ingredients) {
    return recipe.ingredients.map(i => i.text || i);
  }
  if (recipe.ingredientLines) {
    return recipe.ingredientLines;
  }
  return [];
}

function formatNutrition(analysis, servings) {
  const calories = Math.round(analysis.calories || 0);
  const totalNutrients = analysis.totalNutrients || {};
  const protein = Math.round((totalNutrients.PROCNT?.quantity || 0));
  const fat = Math.round((totalNutrients.FAT?.quantity || 0));
  const carbs = Math.round((totalNutrients.CHOCDF?.quantity || 0));
  return `
    <div class="panel">
      <h4>Nutrition (per recipe — adjust servings)</h4>
      <p><strong>Calories:</strong> ${calories}</p>
      <p><strong>Protein:</strong> ${protein} g • <strong>Carbs:</strong> ${carbs} g • <strong>Fat:</strong> ${fat} g</p>
      <details>
        <summary>Full nutrients</summary>
        <pre style="white-space:pre-wrap">${JSON.stringify(analysis.totalNutrients, null, 2)}</pre>
      </details>
    </div>
  `;
}
