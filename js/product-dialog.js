/* Product details, colour choices, wishlist and checklist. */
const dialog = $('productDialog');
let color, returnFocus = null;

function galleryMarkup(p, photos) {
  if (!photos || photos.length < 2) {
    return '<img class="modal-image" src="' + esc(p.image) + '" alt="' + esc(p.name) + '">';
  }
  return [
    '<div class="product-gallery" role="group" aria-label="Product photos">',
      '<button type="button" class="gallery-button gallery-previous" aria-label="Previous product photo">' + icon('left') + '</button>',
      '<img class="modal-image gallery-image" src="' + esc(photos[0].src) + '" alt="' + esc(p.name + ', ' + photos[0].view) + '">',
      '<button type="button" class="gallery-button gallery-next" aria-label="Next product photo">' + icon('right') + '</button>',
      '<p class="gallery-position" role="status" aria-atomic="true">Photo 1 of ' + photos.length + '</p>',
    '</div>'
  ].join('');
}
function connectGallery(p, photos) {
  if (!photos || photos.length < 2) return;
  const image = dialog.querySelector('.gallery-image');
  const position = dialog.querySelector('.gallery-position');
  let index = 0;
  function move(step) {
    index = (index + step + photos.length) % photos.length;
    const photo = photos[index];
    image.src = photo.src;
    image.alt = p.name + ', ' + photo.view;
    position.textContent = 'Photo ' + (index + 1) + ' of ' + photos.length;
  }
  const gallery = dialog.querySelector('.product-gallery');
  gallery.querySelector('.gallery-previous').onclick = () => move(-1);
  gallery.querySelector('.gallery-next').onclick = () => move(1);
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
}
function openProduct(p, trigger) {
  const additionalPhotos = productPhotoSets[p.id];
  const photos = additionalPhotos && [{ src: p.image, view: "original product photo" }, ...additionalPhotos];
  color = colorsOf(p)[0];
  returnFocus = trigger;
  const wished = store.wishlist.includes(p.id);
  const checked = store.checklist.includes(p.id);
  const available = p.available !== false;
  $('modalContent').innerHTML = `
    <button type="button" class="modal-close" aria-label="Close">${icon('close')}</button>
    ${galleryMarkup(p, photos)}
    <div>
      <h2 class="product-name" id="productName">${esc(p.name)}</h2>
      <p class="price-line"><del>${taka(p.price)}</del><span class="offer">${taka(p.offer)}</span>
        <span class="saving">Save ${taka(p.price - p.offer)}</span></p>
      <p class="description">${esc(p.description)}</p>
      ${colorsOf(p).length ? `<div class="color-group"><p>Colour</p><div class="color-options">
        ${colorsOf(p).map((c, i) => `<button type="button" data-color="${esc(c)}" class="${i === 0 ? 'selected' : ''}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('')}
      </div></div>` : ''}
      <div class="actions">
        <button type="button" class="btn-main" id="orderNow" ${available ? '' : 'disabled'}>${icon('bag')} ${available ? 'Order Now' : esc(settings.text.unavailable)}</button>
        <button type="button" class="btn-soft" id="addCart" ${available ? '' : 'disabled'}>Add to cart</button>
        <div class="three">
          <button type="button" class="btn-soft ${wished ? 'saved' : ''}" id="wish" aria-pressed="${wished}">${icon('heart')} ${wished ? 'Saved' : 'Wishlist'}</button>
          <button type="button" class="btn-soft" id="checklist" aria-pressed="${checked}">${icon('list')} ${checked ? 'Listed' : 'Checklist'}</button>
          <button type="button" class="btn-soft" id="showDetails" aria-expanded="false">${icon('info')} Details</button>
        </div>
      </div>
      <ul class="features" id="features" hidden>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    </div>`;
  dialog.querySelector('.modal-close').onclick = () => dialog.close();
  connectGallery(p, photos);
  dialog.querySelectorAll('[data-color]').forEach(b => b.onclick = () => {
    color = b.dataset.color;
    dialog.querySelectorAll('[data-color]').forEach(x => {
      x.classList.toggle('selected', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  });
  $('addCart').onclick = () => {
    if (add(p.id, color)) $('addCart').textContent = 'Added to cart ✓';
  };
  $('orderNow').onclick = () => {
    if (add(p.id, color)) { dialog.close(); location.hash = 'checkout'; }
  };
  $('wish').onclick = () => {
    const on = toggle('wishlist', p.id);
    $('wish').innerHTML = icon('heart') + ' ' + (on ? 'Saved' : 'Wishlist');
    $('wish').classList.toggle('saved', on);
    $('wish').setAttribute('aria-pressed', String(on));
  };
  $('checklist').onclick = () => {
    const on = toggle('checklist', p.id);
    $('checklist').innerHTML = icon('list') + ' ' + (on ? 'Listed' : 'Checklist');
    $('checklist').setAttribute('aria-pressed', String(on));
  };
  $('showDetails').onclick = () => {
    const f = $('features');
    f.hidden = !f.hidden;
    $('showDetails').setAttribute('aria-expanded', String(!f.hidden));
  };
  dialog.showModal();
  document.body.classList.add('modal-open');
}
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
  if (returnFocus && location.hash !== '#checkout') returnFocus.focus({ preventScroll: true });
});
