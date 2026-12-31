const REPO = 'wamaaofficial-wo/wamaa-storefront';
const BRANCH = 'main';
const TOKEN_KEY = 'wamaa-admin-gh-token';

const $ = id => document.getElementById(id);
const taka = n => `৳${Number(n || 0).toLocaleString('en-US')}`;

let items = [];
let productsSha = '';
let editingIndex = -1;
let primaryPhoto = { src: '', file: null, previewUrl: '' };
let galleryPhotos = []; // [{ src, view, file, previewUrl }]
let pendingUploads = []; // files to upload on save

function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
function setToken(t) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t.trim());
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
  updateConnectButton();
}
function updateConnectButton() {
  const has = !!getToken();
  $('connectBtn').textContent = has ? 'GitHub Connected' : 'Connect GitHub';
}

function showStatus(msg, type = '') {
  const el = $('statusBanner');
  el.textContent = msg;
  el.className = 'status-banner' + (type ? ' ' + type : '');
  el.hidden = !msg;
}

function closeAllMenus() {
  document.querySelectorAll('.menu-dropdown').forEach(m => { m.hidden = true; });
}
document.addEventListener('click', e => {
  if (!e.target.closest('.menu-wrap')) closeAllMenus();
});

async function loadCatalog() {
  showStatus('');
  try {
    const token = getToken();
    if (token) {
      const res = await fetch(`https://api.github.com/repos/${REPO}/contents/data/products.json?ref=${BRANCH}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
        cache: 'no-cache'
      });
      if (res.ok) {
        const json = await res.json();
        productsSha = json.sha;
        const bin = atob(json.content.replace(/\n/g, ''));
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        const parsed = JSON.parse(new TextDecoder().decode(bytes));
        items = Array.isArray(parsed.items) ? parsed.items : [];
        renderList();
        return;
      }
    }
    const res = await fetch('data/products.json', { cache: 'no-cache' });
    const parsed = await res.json();
    items = Array.isArray(parsed.items) ? parsed.items : [];
    renderList();
  } catch (err) {
    showStatus('Could not load products: ' + err.message, 'error');
  }
}

function renderList() {
  $('bagCount').textContent = `${items.length} ${items.length === 1 ? 'bag' : 'bags'}`;
  const list = $('bagList');
  if (!items.length) {
    list.innerHTML = '<p class="subtitle">No bags yet. Click + Add New Bag below to add your first product.</p>';
    return;
  }
  list.innerHTML = '';
  items.forEach((bag, index) => {
    const row = document.createElement('div');
    row.className = 'bag-row';

    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'bag-row-main';
    mainBtn.onclick = () => openEditor(index);

    const img = document.createElement('img');
    img.className = 'bag-thumb';
    img.src = bag.image || 'assets/logo.png';
    img.alt = bag.name || `Bag ${index + 1}`;

    const info = document.createElement('div');
    info.className = 'bag-row-info';

    const tag = document.createElement('span');
    tag.className = 'bag-row-tag';
    tag.textContent = `Bag ${index + 1}`;

    const title = document.createElement('div');
    title.className = 'bag-row-title';
    title.textContent = bag.name || 'Untitled Bag';
    if (bag.available === false) {
      const sold = document.createElement('span');
      sold.className = 'sold-out-tag';
      sold.textContent = 'Sold out';
      title.append(sold);
    }

    const meta = document.createElement('div');
    meta.className = 'bag-row-meta';
    meta.textContent = `${taka(bag.offer)} (Regular ${taka(bag.price)}) · ${(bag.gallery || []).length} gallery photos`;

    info.append(tag, title, meta);
    mainBtn.append(img, info);

    const menuWrap = document.createElement('div');
    menuWrap.className = 'menu-wrap';

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'menu-btn';
    menuBtn.setAttribute('aria-label', `Actions for Bag ${index + 1}`);
    menuBtn.textContent = '⋮';

    const dropdown = document.createElement('div');
    dropdown.className = 'menu-dropdown';
    dropdown.hidden = true;

    const editOpt = document.createElement('button');
    editOpt.type = 'button';
    editOpt.textContent = 'Edit';
    editOpt.onclick = () => { closeAllMenus(); openEditor(index); };

    const toggleOpt = document.createElement('button');
    toggleOpt.type = 'button';
    toggleOpt.textContent = bag.available === false ? 'Mark Available' : 'Mark Sold Out';
    toggleOpt.onclick = async () => {
      closeAllMenus();
      items[index].available = bag.available === false;
      await persistCatalog(`Toggle availability for ${bag.name}`);
    };

    const delOpt = document.createElement('button');
    delOpt.type = 'button';
    delOpt.className = 'danger-text';
    delOpt.textContent = 'Delete';
    delOpt.onclick = async () => {
      closeAllMenus();
      if (!confirm(`Delete "${bag.name}" (Bag ${index + 1})?`)) return;
      items.splice(index, 1);
      await persistCatalog(`Delete ${bag.name}`);
    };

    dropdown.append(editOpt, toggleOpt, delOpt);
    menuBtn.onclick = e => {
      e.stopPropagation();
      const wasHidden = dropdown.hidden;
      closeAllMenus();
      dropdown.hidden = !wasHidden;
    };
    menuWrap.append(menuBtn, dropdown);

    row.append(mainBtn, menuWrap);
    list.append(row);
  });
}

function openEditor(index) {
  editingIndex = index;
  pendingUploads = [];
  const isNew = index < 0;
  const bag = isNew ? {
    id: '', name: '', category: '', image: '', price: '', offer: '',
    colors: [], description: '', features: [], available: true, displayScale: 1, gallery: []
  } : items[index];

  $('editBagLabel').textContent = isNew ? 'Add New Bag' : `Bag ${index + 1}`;
  $('fieldName').value = bag.name || '';
  $('fieldId').value = bag.id || '';
  $('fieldCategory').value = bag.category || '';
  $('fieldScale').value = bag.displayScale ?? 1;
  $('fieldAvailable').checked = bag.available !== false;
  $('fieldPrice').value = bag.price || '';
  $('fieldOffer').value = bag.offer || '';
  $('fieldColors').value = (bag.colors || []).join(', ');
  $('fieldDescription').value = bag.description || '';
  $('fieldFeatures').value = (bag.features || []).join('\n');

  primaryPhoto = { src: bag.image || '', file: null, previewUrl: '' };
  renderPrimaryPreview();

  galleryPhotos = (bag.gallery || []).map(g => ({ src: g.src, view: g.view || '', file: null, previewUrl: '' }));
  renderGallery();

  $('listView').hidden = true;
  $('editView').hidden = false;
  window.scrollTo(0, 0);
}

function closeEditor() {
  $('editView').hidden = true;
  $('listView').hidden = false;
  window.scrollTo(0, 0);
}

function renderPrimaryPreview() {
  const url = primaryPhoto.previewUrl || primaryPhoto.src;
  const img = $('primaryPreviewImg');
  if (url) {
    img.src = url;
    img.hidden = false;
    $('primaryPlaceholder').hidden = true;
    $('primaryUploadLabel').textContent = 'Replace Display Image';
    $('removePrimaryBtn').hidden = false;
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    $('primaryPlaceholder').hidden = false;
    $('primaryUploadLabel').textContent = 'Upload Display Image';
    $('removePrimaryBtn').hidden = true;
  }
}

$('primaryImageInput').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  if (primaryPhoto.previewUrl) URL.revokeObjectURL(primaryPhoto.previewUrl);
  primaryPhoto = { src: '', file, previewUrl: URL.createObjectURL(file) };
  renderPrimaryPreview();
  e.target.value = '';
});
$('removePrimaryBtn').onclick = () => {
  if (primaryPhoto.previewUrl) URL.revokeObjectURL(primaryPhoto.previewUrl);
  primaryPhoto = { src: '', file: null, previewUrl: '' };
  renderPrimaryPreview();
};

function renderGallery() {
  const grid = $('galleryList');
  grid.innerHTML = '';
  if (!galleryPhotos.length) {
    grid.innerHTML = '<p class="help-text">No gallery photos yet. Upload 4–5 product images above.</p>';
    return;
  }
  galleryPhotos.forEach((photo, idx) => {
    const card = document.createElement('div');
    card.className = 'gallery-item';

    const img = document.createElement('img');
    img.src = photo.previewUrl || photo.src;
    img.alt = photo.view || `Gallery ${idx + 1}`;

    const viewInput = document.createElement('input');
    viewInput.type = 'text';
    viewInput.placeholder = `View label (e.g. back view)`;
    viewInput.value = photo.view || '';
    viewInput.oninput = () => { photo.view = viewInput.value; };

    const actions = document.createElement('div');
    actions.className = 'gallery-item-actions';

    const replaceLbl = document.createElement('label');
    replaceLbl.className = 'btn-soft';
    replaceLbl.textContent = 'Replace';
    const replaceInput = document.createElement('input');
    replaceInput.type = 'file';
    replaceInput.accept = 'image/png,image/webp,image/jpeg';
    replaceInput.hidden = true;
    replaceInput.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      photo.file = file;
      photo.src = '';
      photo.previewUrl = URL.createObjectURL(file);
      renderGallery();
    };
    replaceLbl.append(replaceInput);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-soft danger-text';
    removeBtn.textContent = 'Remove';
    removeBtn.onclick = () => {
      if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      galleryPhotos.splice(idx, 1);
      renderGallery();
    };

    actions.append(replaceLbl, removeBtn);
    card.append(img, viewInput, actions);
    grid.append(card);
  });
}

$('galleryImagesInput').addEventListener('change', e => {
  const files = Array.from(e.target.files || []);
  for (const file of files) {
    galleryPhotos.push({
      src: '',
      view: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
      file,
      previewUrl: URL.createObjectURL(file)
    });
  }
  renderGallery();
  e.target.value = '';
});

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadFileToGitHub(repoPath, base64Content, token, message) {
  let existingSha = '';
  const head = await fetch(`https://api.github.com/repos/${REPO}/contents/${repoPath}?ref=${BRANCH}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  });
  if (head.ok) {
    const info = await head.json();
    existingSha = info.sha;
  }
  const body = { message, content: base64Content, branch: BRANCH };
  if (existingSha) body.sha = existingSha;
  const put = await fetch(`https://api.github.com/repos/${REPO}/contents/${repoPath}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!put.ok) {
    const err = await put.json().catch(() => ({}));
    throw new Error(err.message || `Failed to upload ${repoPath}`);
  }
}

async function persistCatalog(commitMessage) {
  const token = getToken();
  if (!token) {
    $('tokenDialog').showModal();
    throw new Error('Please connect your GitHub token first.');
  }
  if (!productsSha) {
    const head = await fetch(`https://api.github.com/repos/${REPO}/contents/data/products.json?ref=${BRANCH}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
    });
    if (head.ok) productsSha = (await head.json()).sha;
  }
  const jsonText = JSON.stringify({ items }, null, 2) + '\n';
  const bytes = new TextEncoder().encode(jsonText);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin);

  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/data/products.json`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: commitMessage,
      content: b64,
      sha: productsSha,
      branch: BRANCH
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'GitHub save failed');
  }
  const updated = await res.json();
  productsSha = updated.content.sha;
  renderList();
  showStatus('Saved to GitHub! Your live storefront will update in ~30–60 seconds.', 'success');
}

$('bagForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('fieldId').value.trim().toLowerCase();
  const name = $('fieldName').value.trim();
  const category = $('fieldCategory').value.trim();
  const price = Number($('fieldPrice').value);
  const offer = Number($('fieldOffer').value);
  const description = $('fieldDescription').value.trim();
  const available = $('fieldAvailable').checked;
  const displayScale = Number($('fieldScale').value) || 1;
  const colors = $('fieldColors').value.split(',').map(s => s.trim()).filter(Boolean);
  const features = $('fieldFeatures').value.split('\n').map(s => s.trim()).filter(Boolean);

  if (!name || !id || !/^[a-z0-9-]+$/.test(id) || !price || !offer || !description) {
    showStatus('Please fill in all required fields (Name, valid ID, Regular Price, Offer Price, Description).', 'error');
    return;
  }
  if (items.some((b, idx) => b.id === id && idx !== editingIndex)) {
    showStatus(`Product ID "${id}" is already used by another bag.`, 'error');
    return;
  }
  if (!primaryPhoto.src && !primaryPhoto.file) {
    showStatus('Please upload a Display / Hanging Image for the homepage.', 'error');
    return;
  }
  const token = getToken();
  if (!token) {
    $('tokenDialog').showModal();
    return;
  }

  const saveBtn = $('saveBagBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';
  showStatus('');

  try {
    let imageSrc = primaryPhoto.src;
    if (primaryPhoto.file) {
      const ext = (primaryPhoto.file.name.split('.').pop() || 'png').toLowerCase();
      imageSrc = `assets/products/${id}-main.${ext}`;
      const b64 = await fileToBase64(primaryPhoto.file);
      await uploadFileToGitHub(imageSrc, b64, token, `Upload main image for ${name}`);
    }

    const finalGallery = [];
    for (let i = 0; i < galleryPhotos.length; i++) {
      const g = galleryPhotos[i];
      let gSrc = g.src;
      if (g.file) {
        const ext = (g.file.name.split('.').pop() || 'png').toLowerCase();
        gSrc = `assets/products/${id}-gallery-${i + 1}-${Date.now()}.${ext}`;
        const b64 = await fileToBase64(g.file);
        await uploadFileToGitHub(gSrc, b64, token, `Upload gallery image for ${name}`);
      }
      finalGallery.push({ src: gSrc, view: g.view.trim() || `view ${i + 1}` });
    }

    const updatedBag = {
      id, name, image: imageSrc, price, offer, colors, description, features, available, displayScale,
      ...(category ? { category } : {}),
      gallery: finalGallery
    };

    if (editingIndex < 0) items.push(updatedBag);
    else items[editingIndex] = updatedBag;

    await persistCatalog(editingIndex < 0 ? `Add bag: ${name}` : `Update bag: ${name}`);
    closeEditor();
  } catch (err) {
    showStatus('Save failed: ' + err.message, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Bag';
  }
});

$('addBagBtn').onclick = () => openEditor(-1);
$('backToListBtn').onclick = closeEditor;
$('cancelEditBtn').onclick = closeEditor;
$('connectBtn').onclick = () => {
  $('tokenInput').value = getToken();
  $('tokenDialog').showModal();
};
$('closeTokenBtn').onclick = () => $('tokenDialog').close();
$('clearTokenBtn').onclick = () => {
  setToken('');
  $('tokenDialog').close();
  showStatus('GitHub disconnected.');
};
$('tokenForm').addEventListener('submit', e => {
  e.preventDefault();
  setToken($('tokenInput').value);
  $('tokenDialog').close();
  loadCatalog();
});

updateConnectButton();
loadCatalog();
