/* Shared catalogue, money, cart and wishlist logic. No page layout here. */
const $ = id => document.getElementById(id);
const byId = id => products.find(p => p.id === id);
const taka = n => `৳${n.toLocaleString('en-US')}`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const colorsOf = p => p.colors || [];
const validLine = l => {
  const p = l && byId(l.id);
  return !!p && p.available !== false && Number.isSafeInteger(l.qty) && l.qty > 0 &&
    (colorsOf(p).length ? colorsOf(p).includes(l.color) : !l.color);
};

// Retain the original storage key so existing customers keep saved bags.
let store = { cart: [], wishlist: [], checklist: [] };
try {
  const storageKey = 'wamaa-homepage-preview-v1';
  // Recover saved bags when this storefront has been rebranded on the same origin.
  let savedData = localStorage.getItem(storageKey);
  if (savedData === null) {
    const priorKeys = Object.keys(localStorage).filter(key => key.endsWith('-homepage-preview-v1'));
    if (priorKeys.length === 1) savedData = localStorage.getItem(priorKeys[0]);
  }
  const saved = JSON.parse(savedData || '{}');
  for (const key of ['wishlist', 'checklist']) {
    if (Array.isArray(saved[key])) store[key] = [...new Set(saved[key].filter(byId))];
  }
  if (Array.isArray(saved.cart)) store.cart = saved.cart.filter(validLine);
} catch (e) { /* Storage is optional (e.g. private browsing). */ }

function syncStoreWithCatalog() {
  store.wishlist = store.wishlist.filter(byId);
  store.checklist = store.checklist.filter(byId);
  store.cart = store.cart.filter(validLine);
  persist();
}

function updateHeader() {
  $('cartCount').textContent = store.cart.reduce((sum, l) => sum + l.qty, 0);
  $('wishCount').textContent = store.wishlist.length;
}
function persist() {
  try { localStorage.setItem('wamaa-homepage-preview-v1', JSON.stringify(store)); } catch (e) { /* Keep in memory. */ }
  updateHeader();
}
function add(id, color) {
  if (submitting || !validLine({ id, color, qty: 1 })) return false;
  const line = store.cart.find(l => l.id === id && l.color === color);
  if (line) line.qty++;
  else store.cart.push(color ? { id, qty: 1, color } : { id, qty: 1 });
  paid = false;
  persist();
  return true;
}
function toggle(key, id) {
  const list = store[key];
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1);
  else list.push(id);
  persist();
  return list.includes(id);
}

// One calculation for the screen AND email. Subtotal is before discount.
function calcSummary(lines, area) {
  let subtotal = 0, offerSubtotal = 0;
  for (const l of lines) {
    const p = byId(l.id);
    subtotal += p.price * l.qty;
    offerSubtotal += p.offer * l.qty;
  }
  const discount = subtotal - offerSubtotal;
  const delivery = lines.length ? settings.delivery[area].charge : 0;
  return { subtotal, offerSubtotal, discount, delivery, total: offerSubtotal + delivery };
}
