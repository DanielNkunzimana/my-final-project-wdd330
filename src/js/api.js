// api.js — small wrapper for Spoonacular + Edamam
import config from './config.js';

const SPOON_BASE = 'https://api.spoonacular.com';
const EDAMAM_PARSE = 'https://api.edamam.com/api/nutrition-details?type=public';

function spoonFetch(path, params = {}) {
  const url = new URL(`${SPOON_BASE}${path}`);
  const apiKey = config.SPOONACULAR_API_KEY;
  if (!apiKey) throw new Error('Spoonacular API key missing in config.js');
  url.searchParams.set('apiKey', apiKey);
  Object.entries(params).forEach(([k,v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });
  return fetch(url.href).then(checkStatus).then(r => r.json());
}

async function checkStatus(response) {
  if (!response.ok) {
    const text = await response.text().catch(()=>'');
    const err = new Error(`HTTP ${response.status}: ${response.statusText} ${text}`);
    err.status = response.status;
    throw err;
  }
  return response;
}

/**
 * Search recipes by ingredients (Spoonacular)
 * @param {string} ingredients - comma separated
 * @param {object} options - { cuisine, number }
 */
export async function searchByIngredients(ingredients, options = {}) {
  // We'll use /recipes/complexSearch for richer results when possible
  if (config.SPOONACULAR_USE_COMPLEX_SEARCH) {
    const params = {
      query: ingredients,
      number: options.number || 12,
      cuisine: options.cuisine || '',
      includeIngredients: ingredients || '',
      diet: options.diet || ''
    };
    return spoonFetch('/recipes/complexSearch', params);
  }
  // Fallback: /recipes/findByIngredients
  return spoonFetch('/recipes/findByIngredients', {
    ingredients,
    number: options.number || 12,
  });
}

export async function getRecipeDetails(recipeId) {
  return spoonFetch(`/recipes/${recipeId}/information`, {
    includeNutrition: false
  });
}

/**
 * Nutrition: Edamam Nutrition Analysis API (post ingredient list)
 * @param {Array<string>} ingredientLines
 */
export async function analyzeNutrition(ingredientLines, yieldServings = 1) {
  if (!config.EDAMAM_APP_ID || !config.EDAMAM_APP_KEY) {
    throw new Error('Edamam credentials missing in config.js');
  }
  const url = new URL(EDAMAM_PARSE);
  url.searchParams.set('app_id', config.EDAMAM_APP_ID);
  url.searchParams.set('app_key', config.EDAMAM_APP_KEY);

  const res = await fetch(url.href, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({
      title: 'Recipe Analysis',
      ingr: ingredientLines
    })
  });
  if (!res.ok) {
    const txt = await res.text().catch(()=>'');
    throw new Error(`Edamam API error: ${res.status} ${txt}`);
  }
  const json = await res.json();
  // optionally scale per serving
  if (yieldServings && json.yield) {
    const factor = yieldServings / json.yield;
    if (!isNaN(factor) && isFinite(factor)) {
      // scale calories and totalNutrients
      json.calories = json.calories * factor;
      if (json.totalNutrients) {
        Object.keys(json.totalNutrients).forEach(k => {
          json.totalNutrients[k].quantity = json.totalNutrients[k].quantity * factor;
        });
      }
    }
  }
  return json;
}

/**
 * Search suggestions — helper (Spoonacular's autocomplete)
 */
export async function suggestionQuery(q) {
  const url = new URL('https://api.spoonacular.com/food/ingredients/autocomplete');
  url.searchParams.set('apiKey', config.SPOONACULAR_API_KEY);
  url.searchParams.set('query', q);
  url.searchParams.set('number', 6);
  const res = await fetch(url.href);
  if (!res.ok) throw new Error('Suggestion request failed');
  return res.json();
}
