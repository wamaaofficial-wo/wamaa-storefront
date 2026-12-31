/* Original golden rail, horizontal scrolling and spring-based bag movement. */
const railWindow = $('railWindow');
const track = $('railTrack');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let productCount = 0, firstCards = [], cards = [], states = [];
let width = 0, cycle = 0, maxScroll = 0, visible = [], tabStops = [];
let drag = null, suppressUntil = 0, settleTimer;

function initCollection() {
  track.innerHTML = products.map((p, i) => `
    <article class="bag-card" data-index="${i}">
      <span class="hanger" aria-hidden="true"><i></i></span>
      <button class="bag-button" type="button" aria-label="${esc(p.name)}, ${taka(p.offer)}. View details">
        <div class="swing"><div class="visual">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" draggable="false" style="--bag-scale:${Number(p.displayScale) || 1}">
        </div></div>
        <span class="bag-meta"><span class="bag-title">${esc(p.name)}</span><span class="bag-number">${String(i + 1).padStart(2, '0')}</span></span>
        <span class="bag-price"><span class="offer">${taka(p.offer)}</span><del>${taka(p.price)}</del>${p.available === false ? `<span class="stock-label">${esc(settings.text.unavailable)}</span>` : ''}</span>
      </button>
    </article>`).join('');

  productCount = products.length;
  firstCards = Array.from(track.children);
  const copies = document.createDocumentFragment();
  for (let copy = 1; copy < 7; copy++) {
    for (const card of firstCards) copies.append(card.cloneNode(true));
  }
  track.append(copies);
  cards = Array.from(track.children, (card, index) => ({
    card, product: index % productCount, button: card.querySelector('.bag-button'),
    swing: card.querySelector('.swing'), left: 0, width: 0
  }));
  states = products.map((p, i) => ({
    theta: 0, omega: 0, dragging: false, rotation: 'rotate(0deg)', phase: i * 1.7, freq: 1.1 + (i % 3) * .17
  }));
  width = 0; cycle = 0; maxScroll = 0; visible = []; tabStops = [];

  cards.forEach(({button, product}) => {
    button.addEventListener('click', e => {
      if (submitting || (e.detail !== 0 && performance.now() < suppressUntil)) return;
      if (!reduced.matches) states[product].omega += 40;
      openProduct(products[product], button);
    });
    button.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !reduced.matches) {
        const r = button.getBoundingClientRect();
        states[product].omega += e.clientX < r.left + r.width / 2 ? -14 : 14;
      }
    });
  });
}

function phaseOf(position) {
  return ((position % cycle) + cycle) % cycle;
}
function centeredPosition(position) {
  const phase = phaseOf(position);
  return phase + Math.round((maxScroll / 2 - phase) / cycle) * cycle;
}

// Rebase by whole copies so the visible cards keep their screen positions.
function setPosition(position, settle = false) {
  if (!cycle) return;
  const guard = Math.min(cycle, maxScroll / 4);
  const rebase = position < guard || position > maxScroll - guard ||
    (settle && Math.abs(position - maxScroll / 2) > cycle);
  const next = rebase ? centeredPosition(position) : position;
  if (Math.abs(next - railWindow.scrollLeft) < .5) return;
  railWindow.scrollLeft = next;
  if (rebase) {
    const focusedIndex = cards.findIndex(item => item.button === document.activeElement);
    const equivalent = focusedIndex < 0 ? null : cards[focusedIndex + Math.round((next - position) / cycle) * productCount];
    if (equivalent) {
      equivalent.card.removeAttribute('aria-hidden');
      equivalent.button.focus({ preventScroll: true });
    }
  }
}
function measureRail(viewWidth) {
  const previousFraction = cycle ? phaseOf(railWindow.scrollLeft) / cycle : 0;
  const origin = railWindow.getBoundingClientRect().left - railWindow.scrollLeft;
  for (const item of cards) {
    const rect = item.card.getBoundingClientRect();
    item.left = rect.left - origin;
    item.width = rect.width;
  }
  cycle = cards[productCount].left - cards[0].left;
  width = viewWidth;
  maxScroll = railWindow.scrollWidth - width;
  if (!cycle) return;
  railWindow.scrollLeft = centeredPosition(previousFraction * cycle);
  const mobile = width <= 760, edge = mobile ? 22 : 32, sag = mobile ? 34 : 52;
  $('rail').setAttribute('viewBox', ['0','0',width,edge + sag + 25].join(' '));
  $('rail').setAttribute('height', edge + sag + 25);
  const path = ['M',0,edge,'Q',width / 2,edge + 2 * sag,width,edge].join(' ');
  for (const id of ['railShadow', 'railGold', 'railGlint']) $(id).setAttribute('d', path);
  $('railHint').textContent = mobile ? settings.text.mobileHint : settings.text.desktopHint;
}
function updateTabStops(position) {
  const lastCopy = cards.length / productCount - 1;
  const nextStops = firstCards.map((_, index) => {
    const item = cards[index];
    const copy = Math.round((position + width / 2 - item.left - item.width / 2) / cycle);
    return index + Math.max(0, Math.min(lastCopy, copy)) * productCount;
  });
  if (nextStops.every((index, product) => index === tabStops[product])) return;
  const focused = cards.find((item, index) => item.button === document.activeElement && !nextStops.includes(index));
  if (focused) {
    const equivalent = cards[nextStops[focused.product]];
    equivalent.card.removeAttribute('aria-hidden');
    equivalent.button.focus({ preventScroll: true });
  }
  cards.forEach((item, index) => {
    const accessible = nextStops.includes(index);
    item.button.tabIndex = accessible ? 0 : -1;
    if (accessible) item.card.removeAttribute('aria-hidden');
    else item.card.setAttribute('aria-hidden', 'true');
  });
  tabStops = nextStops;
}
function layout() {
  if ($('home').hidden || !railWindow.clientWidth) return;
  if (width !== railWindow.clientWidth || !cycle) measureRail(railWindow.clientWidth);
  if (!cycle) return;
  const position = railWindow.scrollLeft;
  const edge = width <= 760 ? 22 : 32, sag = width <= 760 ? 34 : 52;
  visible = cards.filter(item => item.left < position + width + 100 && item.left + item.width > position - 100);
  for (const item of visible) {
    const t = Math.max(0, Math.min(1, (item.left + item.width / 2 - position) / width));
    item.card.style.marginTop = (edge + 4 * sag * t * (1 - t) + 14) + 'px';
    item.swing.style.transform = states[item.product].rotation;
  }
  $('progress').style.transform = 'scaleX(' + phaseOf(position) / cycle + ')';
  const active = visible.find(item => item.left + item.width > position + 35);
  if (active) $('railIndex').textContent = String(active.product + 1).padStart(2, '0') + ' / ' + String(productCount).padStart(2, '0');
  updateTabStops(position);
}

// Each copy of a product uses the same spring state, including during a rebase.
let last = performance.now();
function animate(now) {
  const dt = Math.min((now - last) / 1000, .034);
  last = now;
  if (!$('home').hidden) {
    for (const s of states) {
      if (!s.dragging) { s.omega += (-38 * s.theta - 2.4 * s.omega) * dt; s.theta += s.omega * dt; }
      const idle = reduced.matches ? 0 : Math.sin(now / 1000 * s.freq + s.phase) * 1.6;
      s.rotation = 'rotate(' + (reduced.matches ? 0 : s.theta + idle).toFixed(3) + 'deg)';
    }
    for (const item of visible) item.swing.style.transform = states[item.product].rotation;
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

railWindow.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const card = e.target.closest('.bag-card');
  const i = card ? Number(card.dataset.index) : -1;
  const r = card?.getBoundingClientRect();
  drag = { i, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false,
    pivotX: r ? r.left + r.width / 2 : 0, pivotY: r ? r.top : 0,
    lastTheta: i >= 0 ? states[i].theta : 0, lastTime: performance.now() };
});
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerType !== 'mouse') return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  drag.moved = true;
  if (drag.i < 0) {
    railWindow.classList.add('dragging');
    setPosition(railWindow.scrollLeft + drag.lastX - e.clientX);
    drag.lastX = e.clientX;
    return;
  }
  if (reduced.matches) return;
  const s = states[drag.i];
  s.dragging = true;
  const theta = Math.max(-38, Math.min(38, -Math.atan2(e.clientX - drag.pivotX, Math.max(e.clientY - drag.pivotY, 30)) * 180 / Math.PI));
  const now = performance.now();
  s.omega = (theta - drag.lastTheta) / Math.max((now - drag.lastTime) / 1000, .008);
  s.theta = theta;
  drag.lastTheta = theta;
  drag.lastTime = now;
});
function endDrag() {
  if (!drag) return;
  if (drag.moved) suppressUntil = performance.now() + 250;
  if (drag.i >= 0) {
    const s = states[drag.i];
    s.dragging = false;
    s.omega = Math.max(-260, Math.min(260, s.omega));
  }
  drag = null;
  railWindow.classList.remove('dragging');
}
['pointerup', 'pointercancel', 'blur'].forEach(event => window.addEventListener(event, endDrag));
function scrollRail(dir) {
  setPosition(railWindow.scrollLeft);
  railWindow.scrollBy({ left: dir * width * .7, behavior: reduced.matches ? 'instant' : 'smooth' });
}
$('prev').onclick = () => scrollRail(-1);
$('next').onclick = () => scrollRail(1);

railWindow.addEventListener('scroll', () => {
  if ($('home').hidden) return;
  setPosition(railWindow.scrollLeft);
  layout();
  clearTimeout(settleTimer);
  // The buffer lets native swipes and arrow animations settle before a normal rebase.
  settleTimer = setTimeout(() => {
    if (drag || dialog.open || $('home').hidden) return;
    setPosition(railWindow.scrollLeft, true);
    layout();
  }, 180);
}, { passive: true });
railWindow.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); scrollRail(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
railWindow.addEventListener('wheel', e => {
  if (!cycle || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1;
  setPosition(railWindow.scrollLeft + e.deltaY * unit);
}, { passive: false });
window.addEventListener('resize', layout);
