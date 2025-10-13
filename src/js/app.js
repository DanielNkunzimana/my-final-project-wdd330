// app.js — bootstrap modules, wire events
import { initSearch } from './search.js';
import { renderList } from './recipeList.js';
import { initFavorites } from './favorites.js';
import { initShopping } from './shoppingList.js';
import { el } from './ui.js';

/* Initialize app */
function mount() {
  initFavorites();
  initShopping();

  initSearch((recipes, err) => {
    if (err) {
      el('#recipe-list').innerHTML = `<div class="panel">Search failed: ${err.message}</div>`;
      return;
    }
    // If spoonacular returns object with results, ensure array
    const arr = Array.isArray(recipes) ? recipes : (recipes.results || []);
    renderList(arr);
  });

  // quick initial sample: show empty state
  el('#recipe-list').innerHTML = `<div class="panel">Start by searching ingredients or a cuisine. Try "tomato, cheese" or "Italian".</div>`;

  // meal plan button
  el('#mealplan-btn').addEventListener('click', () => {
    openMealPlan();
  });
}

/* Minimal meal plan generator: picks up favorites and lists a week plan */
function openMealPlan() {
  const panel = el('#mealplan-panel');
  panel.innerHTML = `<h3>Weekly Meal Plan</h3>`;
  // naive: take favorites or recent recipes
  import('./favorites.js').then(mod => {
    const favs = mod && mod.loadFavorites ? mod.loadFavorites() : [];
    const picks = favs.length ? favs.slice(0,7) : [];
    if (!picks.length) {
      panel.innerHTML += `<div class="panel">No favorites to generate meal plan. Save recipes to favorites first.</div>`;
      panel.classList.toggle('hidden');
      return;
    }
    const list = document.createElement('ol');
    picks.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `${r.title} <button class="open">Open</button>`;
      li.querySelector('.open').addEventListener('click', () => mod && mod.openRecipeDetail ? mod.openRecipeDetail(r) : null);
      list.appendChild(li);
    });
    panel.appendChild(list);
    panel.classList.toggle('hidden');
  });
}

document.addEventListener('DOMContentLoaded', mount);
