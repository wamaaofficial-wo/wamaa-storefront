function orderReference() {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2,'0')).join('');
  return 'WAMAA-' + id.toUpperCase();
}
// Reuse the reference for retries of the same order, useful for manual duplicate checks.
let lastSignature = '', lastReference = '';
function buildOrder(placedAt) {
  const s = calcSummary(store.cart, area);
  const notes = $('additionalNotes').value.trim();
  const payload = {
    'Full name': $('fullName').value.trim(),
    'Mobile number': $('phone').value.trim(),
    'Delivery address': $('address').value.trim(),
    'Customer Birthday': birthdayValue() || 'Not provided'
  };
  store.cart.forEach((l, i) => {
    const p = byId(l.id);
    payload[`Item ${i + 1}`] = `${p.name} (ID: ${p.id}) | Colour: ${l.color || 'None'} | Qty: ${l.qty}`;
  });
  payload['Delivery Charge'] = taka(s.delivery);
  payload['Total payable'] = taka(s.total);
  payload['Payment method'] = settings.payment[method];
  if (notes) payload['Additional notes'] = notes;
  const signature = JSON.stringify(payload);
  if (signature !== lastSignature) { lastSignature = signature; lastReference = orderReference(); }
  return {
    access_key: settings.web3formsAccessKey,
    subject: settings.orderSubject + ' | ' + lastReference,
    from_name: 'WAMAA Storefront',
    'Order ID': lastReference,
    'Order date and time (Bangladesh)': placedAt.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }),
    ...payload
  };
}

async function sendOrder(payload) {
  if (!settings.web3formsAccessKey || settings.web3formsAccessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
    throw new Error('activation');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), settings.requestTimeoutMs);
  try {
    // Send only text fields. The PNG and its artwork stay in the customer's browser.
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      referrerPolicy: 'origin',
      redirect: 'error',
      signal: controller.signal
    });
    const result = await response.json();
    if (!response.ok || result?.success !== true) {
      throw new Error('unconfirmed');
    }
  } finally {
    clearTimeout(timeout);
  }
}

let pendingOrder = null, retrying = false;
const retryButton = $('retryOrder');

function setConfirmationState(confirmed, notice = '') {
  $('confirmationTitle').textContent = confirmed ? 'Order Confirmed' : 'Order Not Received – Please Retry';
  $('confirmationLead').textContent = confirmed
    ? 'Your order has been submitted. Your invoice is available below.'
    : 'Your order could not be delivered yet. You can download a Pending Confirmation invoice below or retry sending your order.';
  $('orderEmailStatus').textContent = notice;
  $('orderEmailStatus').hidden = !notice;
  retryButton.hidden = confirmed;
  retryButton.disabled = false;
  retryButton.textContent = 'Retry';
}

function resetOrderConfirmation() {
  pendingOrder = null;
  retrying = false;
  setConfirmationState(true, '');
}

retryButton.addEventListener('click', async () => {
  if (!pendingOrder || retrying) return;
  retrying = true;
  retryButton.disabled = true;
  retryButton.textContent = settings.text.sending;
  $('orderEmailStatus').hidden = true;
  try {
    await sendOrder(pendingOrder.payload);
  } catch (err) {
    console.error('WAMAA FormSubmit retry error:', err);
    retrying = false;
    setConfirmationState(false, err.message === 'activation' ? settings.text.activationError : settings.text.sendError);
    return;
  }
  const confirmedInvoice = { ...pendingOrder.invoice, status: 'Confirmed (preview)' };
  pendingOrder = null;
  retrying = false;
  setConfirmationState(true, '');
  clearInvoice();
  currentInvoice = confirmedInvoice;
  prepareInvoice(confirmedInvoice);
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (submitting) return;
  const problem = validateOrder();
  if (problem) { error(problem); return; }
  error('');
  const placedAt = new Date();
  const payload = buildOrder(placedAt);
  const invoice = captureInvoice(payload, placedAt);
  payload['Invoice link'] = encodeInvoiceLink(invoice);
  let confirmed = true, emailNotice = '';
  setSubmitting(true);
  try {
    await sendOrder(payload);
  } catch (err) {
    console.error('WAMAA FormSubmit error:', err);
    confirmed = false;
    invoice.status = 'Pending Confirmation';
    emailNotice = err.message === 'activation' ? settings.text.activationError : settings.text.sendError;
  } finally { setSubmitting(false); }
  // Keep the successful order snapshot after checkout clears the cart.
  store.cart = [];
  persist();
  done = true;
  paid = false;
  pendingOrder = confirmed ? null : { payload, invoice };
  $('orderReference').textContent = invoice.id;
  setConfirmationState(confirmed, emailNotice);
  clearInvoice();
  currentInvoice = invoice;
  prepareInvoice(invoice);
  lastSignature = ''; lastReference = '';
  location.hash = 'done';
});
