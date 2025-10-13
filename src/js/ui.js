// ui.js — basic DOM helpers

// Shortcut to select elements
export const el = (selector) => document.querySelector(selector);

// Add event listeners easily
export const on = (element, event, handler) => {
  if (!element) return;
  element.addEventListener(event, handler);
};

// Show / hide helpers
export const show = (element) => {
  if (element) element.style.display = '';
};

export const hide = (element) => {
  if (element) element.style.display = 'none';
};

export const clearChildren = (element) => {
  if (!element) return;
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
};

// import { toggleFavorite } from './favorites.js';


// inside renderRecipeCard()
export const renderRecipeCard = (recipe) => {
  const card = document.createElement('div');
  card.className = 'recipe-card';
  card.innerHTML = `
    <img src="${recipe.image || './assets/placeholder.jpg'}" alt="${recipe.title}">
    <h3>${recipe.title}</h3>
    <button class="fav-btn" title="Add to Favorites">❤️</button>
  `;

  const favBtn = card.querySelector('.fav-btn');
  favBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const added = toggleFavorite(recipe);
    favBtn.textContent = added ? '💖' : '❤️';
  });

  card.addEventListener('click', () => {
    window.location.href = `recipe.html?id=${recipe.id}`;
  });
  return card;
};
