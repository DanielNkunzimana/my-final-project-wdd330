// shoppingList.js — simple shopping list generator and manager
import { loadShopping, saveShopping } from './storage.js';
import { el, clearChildren, show } from './ui.js';

const shoppingBtn = el('#shopping-btn');
const shoppingPanel = el('#shopping-panel');

export function initShopping() {
  shoppingBtn.addEventListener('click', () => {
    renderShopping();
    shoppingPanel.classList.toggle('hidden');
  });
  // initial render hidden
  renderShopping();
}

export function addMissingToShopping(ingredients = []) {
  // naive: add every ingredient to shopping if not already present
  const current = loadShopping();
  const lower = current.map(i => i.toLowerCase());
  const toAdd = [];
  ingredients.forEach(ing => {
    const key = ing.toLowerCase();
    if (!lower.includes(key)) toAdd.push(ing);
  });
  const updated = [...current, ...toAdd];
  saveShopping(updated);
  // optionally re-render if panel visible
  renderShopping();
}

export function renderShopping() {
  clearChildren(shoppingPanel);
  const list = loadShopping();
  if (!list.length) {
    shoppingPanel.innerHTML = `<div class="panel">Shopping list is empty.</div>`;
    return;
  }
  const ul = document.createElement('ul');
  list.forEach((item, idx) => {
    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.style.padding = '.25rem 0';
    li.innerHTML = `<span>${item}</span> <span>
      <button class="remove" data-idx="${idx}">Remove</button>
    </span>`;
    ul.appendChild(li);
  });
  shoppingPanel.appendChild(ul);

  shoppingPanel.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const i = Number(btn.dataset.idx);
      const updated = loadShopping().filter((_, idx) => idx !== i);
      saveShopping(updated);
      renderShopping();
    });
  });
  show(shoppingPanel);
}
