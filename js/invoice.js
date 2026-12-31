/* Keep only the currently confirmed order and its prepared download in memory. */
let currentInvoice = null;
let invoiceUrl = '';
const invoiceLink = $('downloadInvoice');
let localInvoiceAssets;
const invoiceStatus = $('invoiceStatus');

function encodeInvoiceLink(invoice) {
  const json = JSON.stringify(invoice);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return location.href.split('#')[0] + '#invoice=' + b64;
}

function decodeInvoiceHash(hash) {
  if (!hash.startsWith('invoice=')) return null;
  try {
    let b64 = hash.slice(8).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data.id !== 'string' || !data.customer || !Array.isArray(data.items)) return null;
    for (const item of data.items) {
      if (typeof item.photo !== 'string' || !item.photo.startsWith('assets/')) item.photo = '';
    }
    return data;
  } catch (e) {
    return null;
  }
}

function captureInvoice(payload, placedAt, status = 'Confirmed (preview)') {
  const s = calcSummary(store.cart, area);
  return {
    id: payload['Order ID'],
    placedAt: placedAt.getTime(),
    customer: {
      name: payload['Full name'],
      phone: payload['Mobile number'],
      address: payload['Delivery address']
    },
    items: store.cart.map(line => {
      const product = byId(line.id);
      return {
        name: product.name,
        photo: product.image,
        color: line.color,
        quantity: line.qty,
        unitPrice: taka(product.offer),
        lineTotal: taka(product.offer * line.qty)
      };
    }),
    subtotal: payload['Regular subtotal'] || taka(s.subtotal),
    discount: payload['Total discount'] || taka(s.discount),
    delivery: payload['Delivery charge'] || taka(s.delivery),
    total: payload['Total payable'],
    payment: payload['Payment method'],
    status
  };
}


function loadLocalInvoiceAssets() {
  if (localInvoiceAssets) return localInvoiceAssets;
  localInvoiceAssets = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('js/invoice-local-images.js', document.baseURI).href;
    script.onload = () => {
      script.remove();
      if (typeof invoiceLocalImages === 'undefined') {
        reject(new Error('Local invoice artwork unavailable.'));
        return;
      }
      resolve(new Map(Object.entries(invoiceLocalImages).map(([name, data]) =>
        [new URL(name, document.baseURI).href, data]
      )));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Local invoice artwork unavailable.'));
    };
    document.head.append(script);
  }).catch(error => {
    localInvoiceAssets = undefined;
    throw error;
  });
  return localInvoiceAssets;
}

function invoiceImage(src, localAssets) {
  return new Promise(resolve => {
    if (!src) { resolve(null); return; }
    const address = new URL(src, document.baseURI);
    const image = new Image();
    if (/^https?:$/.test(address.protocol) && address.origin !== location.origin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = localAssets?.get(address.href) || address.href;
  });
}

async function renderInvoice(invoice) {
  const logoSource = document.querySelector('.brand img').src;
  const showroom = getComputedStyle(document.documentElement).getPropertyValue('--showroom-image').trim();
  const showroomPath = /^url\("([^"]+)"\)$/.exec(showroom)?.[1];
  const stylesheetUrl = document.querySelector('link[rel="stylesheet"]')?.href || document.baseURI;
  const showroomSource = showroomPath && new URL(showroomPath, stylesheetUrl).href;
  const localAssets = location.protocol === "file:" && !logoSource.startsWith("data:") ? await loadLocalInvoiceAssets() : null;
  const [logo, background, productImages] = await Promise.all([
    invoiceImage(logoSource, localAssets),
    invoiceImage(showroomSource, localAssets),
    Promise.all(invoice.items.map(item => invoiceImage(item.photo, localAssets)))
  ]);

  const width = 660, margin = 36, contentWidth = width - 2 * margin, density = 2;
  const palette = {
    ink:'#231d27', muted:'#59505d', purple:'#5421a1', cream:'#fff9f4',
    paper:'#fffdf9', line:'#e3d8e3', lavender:'#f0e8f7'
  };
  const sans = '"Segoe UI", system-ui, sans-serif';
  const serif = 'Georgia, serif';
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable.');

  function label(value, x, y, font, color = palette.ink, align = 'left') {
    context.font = font;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function wrap(value, maxWidth, font) {
    const words = String(value).trim().split(/\s+/u);
    context.font = font;
    const lines = [];
    let line = '';
    for (const word of words) {
      const combined = line ? line + ' ' + word : word;
      if (context.measureText(combined).width <= maxWidth) { line = combined; continue; }
      if (line) lines.push(line);
      if (context.measureText(word).width <= maxWidth) { line = word; continue; }
      line = '';
      for (const character of word) {
        if (line && context.measureText(line + character).width > maxWidth) { lines.push(line); line = ''; }
        line += character;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function box(x, y, w, h, radius, fill) {
    context.beginPath();
    if (typeof context.roundRect === "function") {
      context.roundRect(x, y, w, h, radius);
    } else {
      context.moveTo(x + radius, y);
      context.arcTo(x + w, y, x + w, y + h, radius);
      context.arcTo(x + w, y + h, x, y + h, radius);
      context.arcTo(x, y + h, x, y, radius);
      context.arcTo(x, y, x + w, y, radius);
      context.closePath();
    }
    context.fillStyle = fill;
    context.fill();
  }

  function rule(y) {
    context.fillStyle = palette.line;
    context.fillRect(margin, y, contentWidth, 1);
  }

  function contain(image, x, y, w, h) {
    if (!image) return;
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const drawnWidth = image.naturalWidth * scale, drawnHeight = image.naturalHeight * scale;
    context.drawImage(image, x + (w - drawnWidth) / 2, y + (h - drawnHeight) / 2, drawnWidth, drawnHeight);
  }

  function money(value) { return value.replace(/^৳/, 'BDT '); }

  if (document.fonts) await document.fonts.ready;
  const placedAt = new Date(invoice.placedAt);
  const orderDate = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Dhaka', dateStyle:'long'}).format(placedAt);
  const orderTime = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Asia/Dhaka', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
  }).format(placedAt);
  const bodyFont = '15px ' + sans, productFont = '600 14px ' + sans, small = '12px ' + sans;
  const nameLines = wrap(invoice.customer.name, contentWidth - 32, bodyFont);
  const addressLines = wrap(invoice.customer.address, contentWidth - 32, bodyFont);
  const customerHeight = 95 + 21 * (nameLines.length + addressLines.length);
  const rows = invoice.items.map(item => {
    const name = wrap(item.name, 214, productFont);
    const color = wrap(item.color ? 'Colour: ' + item.color : 'Colour: —', 214, small);
    return { name, color, height: Math.max(68, 21 + name.length * 19 + color.length * 16) };
  });
  const rowHeight = rows.reduce((sum,row) => sum + row.height, 0);
  const summary = [
    ['Subtotal',invoice.subtotal], ['Discount','− ' + money(invoice.discount)], ['Delivery charge',invoice.delivery]
  ];
  const itemStart = 230 + customerHeight + 65;
  const paymentStart = itemStart + rowHeight + 22;
  const height = paymentStart + 220;
  canvas.width = width * density;
  canvas.height = height * density;
  context.scale(density, density);
  context.textBaseline = 'alphabetic';
  context.fillStyle = palette.paper;
  context.fillRect(0,0,width,height);

  context.fillStyle = palette.cream;
  context.fillRect(0,0,width,126);
  if (background) {
    const factor = Math.max(width / background.naturalWidth, 126 / background.naturalHeight);
    context.save();
    context.beginPath();
    context.rect(0,0,width,126);
    context.clip();
    context.globalAlpha = .22;
    const w = background.naturalWidth * factor, h = background.naturalHeight * factor;
    context.drawImage(background,(width-w)/2,(126-h)/2,w,h);
    context.restore();
  }
  context.fillStyle = palette.purple;
  context.fillRect(0,0,width,5);
  if (logo) contain(logo, margin - 12, 18, 188, 75);
  else label('WAMAA', margin, 68, '700 29px ' + sans, palette.purple);
  label('Invoice', width-margin, 59, '34px ' + serif, palette.ink, 'right');
  label('Order ID  ' + invoice.id, width-margin, 90, '600 12px ' + sans, palette.ink, 'right');

  box(margin, 142, contentWidth, 61, 12, palette.lavender);
  const dataColumns = [
    ['Order date',orderDate,margin+16], ['Order time (Dhaka)',orderTime,margin+215], ['Order status',invoice.status,margin+393]
  ];
  for (const [title,value,x] of dataColumns) {
    label(title,x,164,small,palette.muted);
    label(value,x,185,'600 14px ' + sans);
  }

  box(margin,230,contentWidth,customerHeight,12,palette.cream);
  const customerX = margin+16;
  label('Customer details',customerX,257,'600 16px ' + sans);
  let y = 280;
  for (const line of nameLines) { label(line,customerX,y,bodyFont); y += 21; }
  label(invoice.customer.phone,customerX,y,bodyFont,palette.muted);
  y += 24;
  label('Delivery address',customerX,y,'600 12px ' + sans,palette.muted);
  y += 20;
  for (const line of addressLines) { label(line,customerX,y,bodyFont); y += 21; }

  label('Items ordered',margin,itemStart-35,'600 17px ' + sans);
  const qtyX = 364, unitX = 497, rowTotalX = width - margin - 10;
  box(margin,itemStart-24,contentWidth,25,6,palette.lavender);
  label('Product',margin+10,itemStart-7,'600 12px ' + sans);
  label('Qty',qtyX,itemStart-7,'600 12px ' + sans,palette.ink,'center');
  label('Unit price',unitX,itemStart-7,'600 12px ' + sans,palette.ink,'right');
  label('Amount',rowTotalX,itemStart-7,'600 12px ' + sans,palette.ink,'right');

  y = itemStart;
  invoice.items.forEach((item,index) => {
    const row = rows[index], x = margin + 65;
    if (productImages[index]) {
      box(margin+9,y+10,44,48,7,palette.cream);
      contain(productImages[index],margin+12,y+12,38,44);
    }
    let textY = y+23;
    for (const line of row.name) { label(line,x,textY,productFont); textY += 19; }
    for (const line of row.color) { label(line,x,textY,small,palette.muted); textY += 16; }
    label(String(item.quantity),qtyX,y+31,bodyFont,palette.ink,'center');
    label(money(item.unitPrice),unitX,y+31,bodyFont,palette.ink,'right');
    label(money(item.lineTotal),rowTotalX,y+31,'600 14px ' + sans,palette.ink,'right');
    y += row.height;
    rule(y);
  });

  label('Payment method',margin,paymentStart+8,'600 13px ' + sans,palette.muted);
  label(invoice.payment,margin,paymentStart+32,bodyFont);
  summary.forEach(([name,value],i) => {
    const rowY = paymentStart + 8 + 25*i;
    label(name,348,rowY,bodyFont,palette.muted);
    label(money(value),width-margin,rowY,bodyFont,palette.ink,'right');
  });
  box(margin,paymentStart+84,contentWidth,57,12,palette.purple);
  label('Total payable',margin+17,paymentStart+118,'600 16px ' + sans,'#ffffff');
  label(money(invoice.total),width-margin-17,paymentStart+120,'700 23px ' + sans,'#ffffff','right');
  label('Thank You for Shopping With Us!',width/2,paymentStart+176,'21px ' + serif,palette.ink,'center');
  label('WAMAA',width/2,paymentStart+199,'700 11px ' + sans,palette.purple,'center');

  if (typeof canvas.toBlob === "function" && typeof URL.createObjectURL === "function") {
    const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (png) return URL.createObjectURL(png);
  }
  const png = canvas.toDataURL("image/png");
  if (!png.startsWith("data:image/png;base64,")) throw new Error("PNG encoding failed.");
  return png;
}

function showInvoiceStatus(message) {
  invoiceStatus.textContent = message;
  invoiceStatus.hidden = !message;
}


function revokeInvoiceUrl(url) {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}

function disableInvoiceLink() {
  invoiceLink.removeAttribute('href');
  invoiceLink.removeAttribute('download');
  invoiceLink.setAttribute('aria-disabled','true');
  invoiceLink.tabIndex = -1;
}

function clearInvoice() {
  currentInvoice = null;
  revokeInvoiceUrl(invoiceUrl);
  invoiceUrl = '';
  disableInvoiceLink();
  showInvoiceStatus('');
}

async function prepareInvoice(invoice) {
  disableInvoiceLink();
  showInvoiceStatus('Preparing your invoice…');
  try {
    const pngUrl = await renderInvoice(invoice);
    if (currentInvoice !== invoice) {
      revokeInvoiceUrl(pngUrl);
      return;
    }
    invoiceUrl = pngUrl;
    invoiceLink.href = pngUrl;
    invoiceLink.download = invoice.id + '-invoice.png';
    invoiceLink.removeAttribute('aria-disabled');
    invoiceLink.removeAttribute('tabindex');
    showInvoiceStatus('');
  } catch (error) {
    if (currentInvoice !== invoice) return;
    console.error('WAMAA invoice preparation failed:', error);
    const useServer = location.protocol === 'file:' && error.message === 'Local invoice artwork unavailable.';
    showInvoiceStatus(useServer
      ? 'Open this project with Live Server to download the invoice.'
      : 'Your invoice could not be prepared. Select Download Your Invoice to try again.');
    invoiceLink.tabIndex = 0;
  }
}

invoiceLink.addEventListener('click', event => {
  if (invoiceUrl) return;
  event.preventDefault();
  if (currentInvoice && invoiceLink.tabIndex === 0) prepareInvoice(currentInvoice);
});
invoiceLink.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !invoiceUrl && invoiceLink.tabIndex === 0) invoiceLink.click();
});
