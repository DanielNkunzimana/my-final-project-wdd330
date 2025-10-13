// recipeDetail.js — render recipe detail + nutrition integration
import { el, clearChildren } from './ui.js';
import { addToFavorites, isFavorite } from './favorites.js';
import { addMissingToShopping } from './shoppingList.js';
import config from './config.js'; // make sure config.js exports EDAMAM_APP_ID + KEY and SPOONACULAR_API_KEY

const detailNode = el('#recipe-detail');

// --- Initialization Logic for Recipe Page Load ---

function getRecipeIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    // Assuming the URL looks like recipe.html?id=633330
    return params.get('id'); 
}

/**
 * 🔑 IMPLEMENTED: Fetches the recipe data from the Spoonacular API using the provided ID.
 */
async function fetchRecipeDetails(id) {
    if (!config.SPOONACULAR_API_KEY) {
        throw new Error("Spoonacular API Key is missing in config.js");
    }

    const apiKey = config.SPOONACULAR_API_KEY; 
    // Spoonacular's "Get Recipe Information" endpoint
    const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${apiKey}&includeNutrition=false`;

    console.log(`Fetching real recipe details for ID: ${id}`);
    
    try {
        const res = await fetch(url);

        if (!res.ok) {
            const errorBody = await res.text();
            console.error(`Spoonacular API Error ${res.status}:`, errorBody);
            throw new Error(`Failed to fetch recipe details (Status: ${res.status}). Check API key and ID.`);
        }

        return res.json();
        
    } catch (error) {
        // Handle network errors or issues with the fetch call itself
        console.error("Network or API call error:", error);
        throw new Error("Could not connect to the recipe API service.");
    }
}


async function initRecipeDetailPage() {
    const recipeId = getRecipeIdFromUrl();

    if (!recipeId) {
        detailNode.innerHTML = '<h2>Error: No recipe ID found in the URL.</h2>';
        detailNode.classList.remove('hidden');
        return;
    }

    detailNode.innerHTML = '<div class="panel">Loading recipe details...</div>';
    detailNode.classList.remove('hidden');
    
    try {
        const recipe = await fetchRecipeDetails(recipeId);
        
        if (recipe) {
            render(recipe);
        } else {
            detailNode.innerHTML = `<h2>Recipe not found for ID: ${recipeId}.</h2>`;
        }
    } catch (error) {
        console.error('Failed to load recipe:', error);
        detailNode.innerHTML = `<h2>Error loading recipe: ${error.message || 'Check console for details.'}</h2>`;
    }
    
    // Ensure the detail view is visible and scrolled into view
    detailNode.scrollIntoView({ behavior: 'smooth' });
}

// Check if this script is running on the dedicated recipe.html page
// This ensures initRecipeDetailPage only runs on the detail page, not index.html
if (window.location.pathname.includes('recipe.html')) {
    initRecipeDetailPage();
}

// --- Your existing openRecipeDetail function (for in-page navigation) ---
export function openRecipeDetail(recipe) {
  // Hide other panels
  el('#favorites-panel')?.classList.add('hidden');
  el('#shopping-panel')?.classList.add('hidden');
  el('#mealplan-panel')?.classList.add('hidden');

  render(recipe);
  detailNode.classList.remove('hidden');
  detailNode.scrollIntoView({ behavior: 'smooth' });
}

// --- Your existing render and helper functions (no changes needed) ---
function render(recipe) {
  clearChildren(detailNode);
  const title = recipe.title || recipe.name || 'Recipe';
  // Spoonacular often uses 'image' for the main image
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
        <ul id="ingredients-list">${ingredients.map(i => `<li>${i}</li>`).join('')}</ul>
      </div>
    </div>

    <div style="margin-top:1rem">
      <h4>Instructions</h4>
      <div id="instructions">${instructions || '<em>No instructions available</em>'}</div>
    </div>

    <div id="nutrition-result" style="margin-top:1rem"></div>
  `;

  // 🩷 Save to Favorites
  el('#save-fav').addEventListener('click', () => {
    addToFavorites({
      id: recipe.id || recipe.spoonacularId || Date.now(),
      title,
      image,
      servings,
      ready
    });
    el('#save-fav').textContent = 'Saved';
  });

  // 🧠 Analyze Nutrition
  el('#analyze-btn').addEventListener('click', async () => {
    const nr = el('#nutrition-result');
    nr.innerHTML = '<div class="panel">Analyzing nutrition...</div>';
    try {
      const analysis = await fetchNutritionData(ingredients);
      nr.innerHTML = formatNutrition(analysis, servings);
    } catch (err) {
      console.error('Nutrition fetch failed', err);
      nr.innerHTML = `<div class="panel">Nutrition analysis failed: ${err.message}</div>`;
    }
  });

  // 🛒 Add Missing Ingredients to Shopping List
  el('#add-shopping').addEventListener('click', () => {
    addMissingToShopping(ingredients);
    const btn = el('#add-shopping');
    btn.textContent = 'Added';
    setTimeout(() => (btn.textContent = 'Add Missing to Shopping'), 1200);
  });
}

// --- Extractors ---
function extractInstructions(recipe) {
  if (recipe.instructions) return recipe.instructions;
  if (recipe.analyzedInstructions && recipe.analyzedInstructions.length) {
    return recipe.analyzedInstructions
      .map(block => '<ol>' + block.steps.map(s => `<li>${s.step}</li>`).join('') + '</ol>')
      .join('');
  }
  return '';
}

function extractIngredients(recipe) {
  if (recipe.extendedIngredients)
    return recipe.extendedIngredients.map(i => i.originalString || `${i.amount} ${i.unit} ${i.name}`.trim());
  if (recipe.ingredients)
    return recipe.ingredients.map(i => i.text || i);
  if (recipe.ingredientLines)
    return recipe.ingredientLines;
  return [];
}

// --- Nutrition Fetch (direct Edamam call) ---
async function fetchNutritionData(ingredients) {
  const ingrList = ingredients.join('\n');
  const url = `https://api.edamam.com/api/nutrition-details?app_id=${config.EDAMAM_APP_ID}&app_key=${config.EDAMAM_APP_KEY}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Recipe', ingr: ingredients })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }

  return res.json();
}

// --- Nutrition Display ---
function formatNutrition(analysis, servings) {
  const calories = Math.round(analysis.calories || 0);
  const totalNutrients = analysis.totalNutrients || {};
  const protein = Math.round(totalNutrients.PROCNT?.quantity || 0);
  const fat = Math.round(totalNutrients.FAT?.quantity || 0);
  const carbs = Math.round(totalNutrients.CHOCDF?.quantity || 0);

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