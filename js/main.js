/* Startup and hash navigation. Keep this file last in index.html. */
function route() {
  const hash = location.hash.slice(1) || 'home';
  // Keep a pending order visible and prevent navigation/cart changes until resolved.
  if (submitting && hash !== 'checkout') { location.hash = 'checkout'; return; }
  const sharedInvoice = decodeInvoiceHash(hash);
  const page = hash === 'checkout' ? 'checkout' : (sharedInvoice || (hash === 'done' && done)) ? 'done' : 'home';
  if (page !== 'done' && done) {
    clearInvoice();
    resetOrderConfirmation();
    done = false; form.reset(); updateDays(); area = 'dhaka'; method = 'cod'; paid = false;
  }
  if (sharedInvoice) {
    done = true;
    $('orderReference').textContent = sharedInvoice.id;
    setConfirmationState(true, '');
    clearInvoice();
    currentInvoice = sharedInvoice;
    prepareInvoice(sharedInvoice);
  }
  if (dialog.open) dialog.close();
  for (const id of ['home', 'checkout', 'done']) $(id).hidden = id !== page;
  document.title = page === 'checkout' ? 'Checkout Preview | WAMAA' : 'WAMAA | Website Preview';
  if (page === 'checkout') { if (!submitting) error(''); renderCheckout(); }
  if (page === 'home') layout();
  window.scrollTo(0, 0);
  if (page === 'done') $('confirmationTitle').focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);
(async () => {
  await loadProducts();
  syncStoreWithCatalog();
  initCollection();
  updateHeader();
  setSubmitting(false);
  route();
})();
