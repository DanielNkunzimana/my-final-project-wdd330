// storage.js — localStorage helpers and keys
const KEYS = {
  FAVORITES: 'rn_favorites',
  SHOPPING: 'rn_shopping',
  HISTORY: 'rn_search_history'
};

export function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('storage load error', e);
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn('storage save error', e);
    return false;
  }
}

export function loadFavorites() {
  return load(KEYS.FAVORITES) || [];
}
export function saveFavorites(list) {
  return save(KEYS.FAVORITES, list);
}

export function loadShopping() {
  return load(KEYS.SHOPPING) || [];
}
export function saveShopping(list) {
  return save(KEYS.SHOPPING, list);
}

export function loadHistory() {
  return load(KEYS.HISTORY) || [];
}
export function saveHistory(list) {
  return save(KEYS.HISTORY, list);
}
