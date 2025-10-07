// recipeList.js — displays recipes in list/grid
import { renderRecipeCard, el, clearChildren, show } from './ui.js';
import { getRecipeDetails } from './api.js';
import { openRecipeDetail } from './recipeDetail.js';

const listNode = el('#recipe-list');

export function renderList(recipes = []) {
  clearChildren(listNode);
  if (!recipes.length) {
    listNode.innerHTML = `<div class="panel">No recipes found. Try different ingredients.</div>`;
    return;
  }
  recipes.forEach(r => {
    const card = renderRecipeCard(r, async (recipe) => {
      // in search results, recipe may include id or spoonacularId
      const id = recipe.id || recipe.spoonacularId;
      if (!id) {
        // fallback: open quick modal with basic info
        openRecipeDetail({ ...recipe, title: recipe.title || 'Recipe' });
        return;
      }
      try {
        const details = await getRecipeDetails(id);
        openRecipeDetail(details);
      } catch (err) {
        console.error('detail fetch failed', err);
        // fallback to minimal
        openRecipeDetail(recipe);
      }
    });
    listNode.appendChild(card);
  });
  show(listNode);
}
