/* Checkout UI, optional birthday, and validation. Order confirmation is handled by orders.js. */
let area = 'dhaka', method = 'cod', paid = false, done = false, submitting = false;
const form = $('orderForm');
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
$('birthMonth').innerHTML = '<option value="">Month</option>' + months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');

// Use a leap-year day table so February 29 is allowed, with no birth year collected.
function updateDays() {
  const day = $('birthDay');
  const old = day.value;
  const month = Number($('birthMonth').value);
  const max = month ? [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] : 31;
  day.innerHTML = '<option value="">Day</option>' + Array.from({ length: max }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  if (Number(old) <= max) day.value = old;
}
$('birthMonth').addEventListener('change', updateDays);
updateDays();

function renderCheckout() {
  $('cartLines').innerHTML = store.cart.length ? store.cart.map((l, i) => {
    const p = byId(l.id);
    return `<div class="cart-line">
      <img src="${esc(p.image)}" alt="${esc(p.name)}">
      <div class="line-info"><p>${esc(p.name)}</p>${l.color ? `<small>${esc(l.color)}</small>` : ''}<p><del>${taka(p.price)}</del> ${taka(p.offer)}</p></div>
      <div class="qty"><button type="button" data-line="${i}" data-change="-1" aria-label="Less">${icon('minus')}</button>
      <span>${l.qty}</span><button type="button" data-line="${i}" data-change="1" aria-label="More">${icon('plus')}</button></div>
    </div>`;
  }).join('') : '<p class="empty">Cart is empty. <a href="#home">Pick a bag</a></p>';
  const s = calcSummary(store.cart, area);
  $('subtotal').textContent = taka(s.subtotal);
  $('discount').textContent = '− ' + taka(s.discount);
  $('delivery').textContent = s.delivery ? taka(s.delivery) : 'Free';
  $('total').textContent = taka(s.total);
  $('saving').textContent = `Save ${taka(s.discount)} on your order today!`;
  // Preserve the direct payment panel and Pay Now step, but never claim payment occurred.
  $('payNow').textContent = paid ? 'Direct payment selected ✓' : `Pay Now ${taka(s.total)}`;
  $('payNow').disabled = paid || !store.cart.length || submitting;
  $('directPanel').hidden = method !== 'direct';
  $('directNote').textContent = settings.text.directNote;
  document.querySelectorAll('[data-area]').forEach(b => {
    const option = settings.delivery[b.dataset.area];
    b.textContent = `${option.label} · ${taka(option.charge)}`;
    b.classList.toggle('selected', b.dataset.area === area);
    b.setAttribute('aria-pressed', String(b.dataset.area === area));
  });
  document.querySelectorAll('input[name=pay]').forEach(r => {
    r.checked = r.value === method;
    r.closest('label').classList.toggle('selected', r.checked);
    r.nextElementSibling.textContent = settings.payment[r.value];
  });
  if (submitting) setSubmitting(true);
}
$('cartLines').addEventListener('click', e => {
  const b = e.target.closest('[data-line]');
  if (!b || submitting) return;
  const i = Number(b.dataset.line);
  store.cart[i].qty += Number(b.dataset.change);
  if (store.cart[i].qty <= 0) store.cart.splice(i, 1);
  paid = false; persist(); renderCheckout();
});
document.querySelectorAll('[data-area]').forEach(b => b.onclick = () => {
  if (submitting) return;
  if (area !== b.dataset.area) paid = false;
  area = b.dataset.area; renderCheckout();
});
document.querySelectorAll('input[name=pay]').forEach(r => r.onchange = () => {
  if (submitting) return;
  method = r.value; paid = false; renderCheckout();
});
$('payNow').onclick = () => {
  if (!submitting && store.cart.length) { paid = true; renderCheckout(); }
};
function error(msg) {
  $('error').textContent = msg;
  $('error').hidden = !msg;
}
function setSubmitting(on) {
  submitting = on;
  form.setAttribute('aria-busy', String(on));
  form.querySelectorAll('input, textarea, select, button').forEach(el => el.disabled = on);
  $('cartLines').querySelectorAll('button').forEach(el => el.disabled = on);
  $('confirmOrder').textContent = on ? settings.text.sending : settings.text.confirm;
  $('payNow').disabled = on || paid || !store.cart.length;
}

const customerFields = ['fullName', 'phone', 'address'].map($);
const customerError = 'Please correct the highlighted fields.';
const missingCustomerField = {
  fullName: 'Enter your full name.',
  phone: 'Enter your mobile number.',
  address: 'Enter your complete delivery address.'
};

function customerFieldMessage(field) {
  if (!field.value.trim()) return missingCustomerField[field.id];
  if (field.id === 'phone' && !/^01[0-9]{9}$/.test(field.value)) {
    return 'Enter an 11-digit mobile number starting with 01.';
  }
  return '';
}

function showCustomerFieldError(field, message) {
  const hint = $(field.id + 'Error');
  hint.textContent = message;
  hint.hidden = !message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

for (const field of customerFields) {
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') !== 'true') return;
    showCustomerFieldError(field, customerFieldMessage(field));
    if ($('error').textContent === customerError &&
        customerFields.every(input => input.getAttribute('aria-invalid') !== 'true')) error('');
  });
}
form.addEventListener('reset', () => {
  for (const field of customerFields) showCustomerFieldError(field, '');
});

function validateCustomerInformation() {
  let firstInvalid;
  for (const field of customerFields) {
    const message = customerFieldMessage(field);
    showCustomerFieldError(field, message);
    if (message && !firstInvalid) firstInvalid = field;
  }
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

function validateOrder() {
  if (!validateCustomerInformation()) return customerError;
  if (!store.cart.length) return 'Your cart is empty.';
  if (!store.cart.every(validLine)) return 'One of your bags is no longer available. Please update your cart.';
  if (!form.checkValidity()) return 'Please check the highlighted fields.';
  if (!Object.hasOwn(settings.delivery, area) || !Object.hasOwn(settings.payment, method)) return 'Please choose delivery and payment options.';
  if (method === 'direct' && !paid) return 'Please tap Pay Now to select direct payment first.';
  // A blank or partially selected birthday is ignored; it never blocks an order.
  return '';
}
function birthdayValue() {
  const month = Number($('birthMonth').value), day = Number($('birthDay').value);
  return month && day ? `${day} ${months[month - 1]}` : '';
}
