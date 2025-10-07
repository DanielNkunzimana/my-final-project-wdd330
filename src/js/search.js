// search.js — handles search input, suggestions, calling API
import { suggestionQuery, searchByIngredients } from './api.js';
import { el, on, show, hide } from './ui.js';
import { saveHistory, loadHistory } from './storage.js';

const input = el('#ingredient-input');
const suggestionsBox = el('#suggestions');
const searchBtn = el('#search-btn');

let lastTimeout = null;

export function initSearch(onResults) {
  on(input, 'input', async (e) => {
    const q = e.target.value.trim();
    if (lastTimeout) clearTimeout(lastTimeout);
    if (!q) { hide(suggestionsBox); return; }
    lastTimeout = setTimeout(async () => {
      try {
        const suggestions = await suggestionQuery(q);
        renderSuggestions(suggestions.map(s => s.name));
      } catch (err) {
        console.debug('suggest err', err);
        hide(suggestionsBox);
      }
    }, 250);
  });

  on(suggestionsBox, 'click', (ev) => {
    const item = ev.target.closest('.item');
    if (!item) return;
    input.value = item.dataset.value;
    hide(suggestionsBox);
    triggerSearch(onResults);
  });

  on(searchBtn, 'click', () => triggerSearch(onResults));

  // handle enter
  on(input, 'keydown', (e) => { if (e.key === 'Enter') triggerSearch(onResults); });

  // populate from history if present (simple)
  const hist = loadHistory();
  if (hist.length) {
    // don't show UI too aggressively - could extend later
    input.placeholder = `Recent: ${hist.slice(0,3).join(', ')}`;
  }
}

function renderSuggestions(list = []) {
  if (!list.length) { hide(suggestionsBox); return; }
  suggestionsBox.innerHTML = list.map(s => `<div class="item" data-value="${s}">${s}</div>`).join('');
  show(suggestionsBox);
}

async function triggerSearch(onResults) {
  const q = input.value.trim();
  if (!q) return;
  // Save history
  const hist = loadHistory();
  const updated = [q, ...hist.filter(x=>x!==q)].slice(0,20);
  saveHistory(updated);

  // call API
  try {
    const params = { number: 18 };
    const cuisine = document.querySelector('#cuisine-select').value;
    if (cuisine) params.cuisine = cuisine;
    // diet filters
    const diet = [];
    if (document.querySelector('#filter-vegetarian').checked) diet.push('vegetarian');
    if (document.querySelector('#filter-vegan').checked) diet.push('vegan');
    if (document.querySelector('#filter-glutenfree').checked) diet.push('gluten free');
    if (document.querySelector('#filter-keto').checked) diet.push('keto');
    if (diet.length) params.diet = diet.join(',');
    const res = await searchByIngredients(q, params);
    // Spoonacular complexSearch returns {results: [...]}
    const results = res.results || res;
    onResults(results);
  } catch (err) {
    console.error('search error', err);
    onResults([], err);
  }
}
