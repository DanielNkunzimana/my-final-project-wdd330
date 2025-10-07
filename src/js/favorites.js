// favorites.js — manage favorites (localStorage)
import { loadFavorites, saveFavorites } from './storage.js';
import { el, clearChildren, renderRecipeCard, show, hide } from './ui.js';
import { openRecipeDetail } from './recipeDetail.js';

const favBtn = el('#favorites-btn');
const favPanel = el('#favorites-panel');

export function initFavorites() {
  favBtn.addEventListener('click', () => {
    const list = loadFavorites();
    renderFavorites(list);
    favPanel.classList.toggle('hidden');
  });
}

export function addToFavorites(recipe) {
  const current = loadFavorites();
  if (current.find(r => r.id === recipe.id)) return;
  current.unshift(recipe);
  saveFavorites(current);
}

export function removeFromFavorites(id) {
  const current = loadFavorites();
  const updated = current.filter(r => r.id !== id);
  saveFavorites(updated);
}

export function isFavorite(id) {
  if (!id) return false;
  return !!loadFavorites().find(r => r.id === id);
}

function renderFavorites(list = []) {
  clearChildren(favPanel);
  if (!list.length) {
    favPanel.innerHTML = `<div class="panel">No favorites yet.</div>`;
    return;
  }
  const container = document.createElement('div');
  container.style.display = 'grid';
  container.style.gridTemplateColumns = '1fr';
  container.style.gap = '0.5rem';
  list.forEach(r => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-body">
        <h4>${r.title}</h4>
        <div class="meta">${r.ready || ''} min • ${r.servings || ''} servings</div>
        <div style="margin-top:.5rem">
          <button class="open">Open</button>
          <button class="remove">Remove</button>
        </div>
      </div>
    `;
    card.querySelector('.open').addEventListener('click', () => openRecipeDetail(r));
    card.querySelector('.remove').addEventListener('click', () => {
      removeFromFavorites(r.id);
      renderFavorites(loadFavorites());
    });
    container.appendChild(card);
  });
  favPanel.appendChild(container);
  show(favPanel);
}
