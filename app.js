// Store WhatsApp number to receive confirmed orders (in international format without +)
const STORE_WHATSAPP_NUMBER = '201017166917';

// Triple-click / triple-tap on logo opens admin.html
const brandLogoTrigger = document.getElementById('brandLogoTrigger');
if (brandLogoTrigger) {
  let logoClicks = 0;
  let logoResetTimer = null;

  brandLogoTrigger.addEventListener('click', (e) => {
    e.preventDefault();
    logoClicks += 1;
    clearTimeout(logoResetTimer);

    if (logoClicks >= 3) {
      logoClicks = 0;
      window.location.assign('admin.html');
      return;
    }

    logoResetTimer = setTimeout(() => {
      if (logoClicks === 1) {
        logoClicks = 0;
        if (!location.pathname.endsWith('/') && !location.pathname.endsWith('index.html')) {
          window.location.assign('index.html');
        }
      } else {
        logoClicks = 0;
      }
    }, 1200);
  });
}

const DEFAULT_BANNERS = {
  primary: {
    title: 'New Season Collection',
    desc: 'Modern silhouettes crafted from selected fabrics — delivery across Egypt',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1600&q=80',
    btnText: 'Shop Now',
    link: '#productsSection'
  },
  secondary: {
    title: 'Everyday Essentials',
    desc: 'Clean cuts, soft cotton blends, and effortless fits made for daily wear',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&q=80',
    btnText: 'Explore Edit',
    link: '#productsSection'
  }
};

const DEFAULT_PRODUCTS = [
  {
    id: 'wc-1',
    name: 'Heavyweight Oversized Hoodie',
    price: 750,
    description: 'Relaxed drop-shoulder fit crafted from breathable heavyweight cotton fleece.',
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700&q=80',
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=700&q=80',
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=700&q=80',
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80',
      'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=700&q=80'
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'Grey', 'Beige']
  },
  {
    id: 'wc-2',
    name: 'Essential Cotton Sweatshirt',
    price: 620,
    description: 'Clean everyday crewneck with ribbed cuffs and soft brushed interior.',
    images: [
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=700&q=80',
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700&q=80',
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80'
    ],
    sizes: ['M', 'L', 'XL'],
    colors: ['White', 'Navy']
  },
  {
    id: 'wc-3',
    name: 'Casual Denim Jacket',
    price: 1150,
    description: 'Structured denim layer with durable metal buttons and classic chest pockets.',
    images: [
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=700&q=80',
      'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=700&q=80',
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700&q=80'
    ],
    sizes: ['S', 'M', 'L'],
    colors: ['Light Blue', 'Black']
  }
];

let banners = { ...DEFAULT_BANNERS };
let products = [...DEFAULT_PRODUCTS];
let cart = JSON.parse(localStorage.getItem('wc_cart') || '[]');
let selectedProduct = null;
let selectedSize = '';
let selectedColor = '';
const cardImageIndex = {};

function saveCart() {
  localStorage.setItem('wc_cart', JSON.stringify(cart));
  updateCartUI();
}

function getProductImages(p) {
  return (p.images && p.images.length ? p.images : [p.image]).slice(0, 5);
}

function applyBanners() {
  const p = banners.primary || DEFAULT_BANNERS.primary;
  const s = banners.secondary || DEFAULT_BANNERS.secondary;

  const pImg = document.getElementById('bannerPrimaryImg');
  const pTitle = document.getElementById('bannerPrimaryTitle');
  const pDesc = document.getElementById('bannerPrimaryDesc');
  const pBtn = document.getElementById('bannerPrimaryBtn');

  if (pImg && p.image) pImg.src = p.image;
  if (pTitle && p.title) pTitle.textContent = p.title;
  if (pDesc && p.desc) pDesc.textContent = p.desc;
  if (pBtn) {
    if (p.btnText) pBtn.textContent = p.btnText;
    if (p.link) pBtn.href = p.link;
  }

  const sImg = document.getElementById('bannerSecondaryImg');
  const sTitle = document.getElementById('bannerSecondaryTitle');
  const sDesc = document.getElementById('bannerSecondaryDesc');
  const sBtn = document.getElementById('bannerSecondaryBtn');

  if (sImg && s.image) sImg.src = s.image;
  if (sTitle && s.title) sTitle.textContent = s.title;
  if (sDesc && s.desc) sDesc.textContent = s.desc;
  if (sBtn) {
    if (s.btnText) sBtn.textContent = s.btnText;
    if (s.link) sBtn.href = s.link;
  }
}

function attachSwipeHandler(el, getCount, getIndex, onChangeIndex) {
  if (!el) return;
  let startX = null;

  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.quick-bag-btn')) return;
    startX = e.clientX;
  });

  el.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const diffX = e.clientX - startX;
    startX = null;
    const total = getCount();
    if (total <= 1 || Math.abs(diffX) < 35) return;

    const current = getIndex();
    const next = diffX > 0
      ? (current - 1 + total) % total
      : (current + 1) % total;
    onChangeIndex(next);
  });
}

function renderProducts(list) {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  grid.innerHTML = list.map(p => {
    const imgs = getProductImages(p);
    const idx = cardImageIndex[p.id] || 0;
    return `
      <div class="product-card">
        <div class="product-img-wrap" id="wrap-${p.id}">
          <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;width:100%;height:100%;">
            <img id="img-${p.id}" src="${imgs[idx]}" alt="${p.name}" loading="lazy" draggable="false" />
          </a>
          ${imgs.length > 1 ? `
            <div class="img-dots" id="dots-${p.id}">
              ${imgs.map((_, i) => `<span class="img-dot ${i === idx ? 'active' : ''}"></span>`).join('')}
            </div>
          ` : ''}
          <button type="button" class="quick-bag-btn" title="Quick Add" onclick="openProductModal('${p.id}')">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          </button>
        </div>
        <div class="product-info" onclick="location.href='product.html?id=${encodeURIComponent(p.id)}'">
          <span class="product-title">${p.name}</span>
          <span class="product-price">${p.price} EGP</span>
        </div>
      </div>
    `;
  }).join('');

  list.forEach(p => {
    const imgs = getProductImages(p);
    const wrap = document.getElementById(`wrap-${p.id}`);
    attachSwipeHandler(
      wrap,
      () => imgs.length,
      () => cardImageIndex[p.id] || 0,
      (nextIdx) => {
        cardImageIndex[p.id] = nextIdx;
        const imgEl = document.getElementById(`img-${p.id}`);
        if (imgEl) imgEl.src = imgs[nextIdx];
        const dots = document.querySelectorAll(`#dots-${p.id} .img-dot`);
        dots.forEach((d, i) => d.classList.toggle('active', i === nextIdx));
      }
    );
  });
}

function renderProductDetailPage() {
  const root = document.getElementById('productDetailRoot');
  if (!root) return;

  const params = new URLSearchParams(location.search);
  const prod = products.find(p => p.id === params.get('id')) || products[0];
  const imgs = getProductImages(prod);
  const sizes = (prod.sizes && prod.sizes.length) ? prod.sizes : ['S', 'M', 'L', 'XL'];
  const colors = (prod.colors && prod.colors.length) ? prod.colors : ['Black', 'White'];
  let activeIdx = 0;
  let chosenSize = sizes[0];
  let chosenColor = colors[0];

  document.title = `${prod.name} — WARDA Clothing`;

  root.innerHTML = `
    <div class="product-detail-grid">
      <div>
        <div class="gallery-main" id="detailGallery">
          <img id="detailMainImg" src="${imgs[0]}" alt="${prod.name}" draggable="false" />
        </div>
        <div class="thumbs-row" id="detailThumbs">
          ${imgs.map((src, i) => `
            <img src="${src}" class="thumb-img ${i === 0 ? 'active' : ''}" onclick="setDetailImage(${i})" alt="View ${i + 1}" />
          `).join('')}
        </div>
      </div>

      <div class="detail-info">
        <h1>${prod.name}</h1>
        <div class="detail-price">${prod.price} EGP</div>
        <p class="detail-desc">${prod.description || ''}</p>

        <div class="option-group">
          <label>Size:</label>
          <div id="detailSizes" class="pills-row"></div>
        </div>

        <div class="option-group">
          <label>Color:</label>
          <div id="detailColors" class="pills-row"></div>
        </div>

        <button id="detailAddBtn" class="primary-pill-btn">Add to Bag</button>
      </div>
    </div>
  `;

  window.setDetailImage = function(idx) {
    activeIdx = idx;
    document.getElementById('detailMainImg').src = imgs[activeIdx];
    document.querySelectorAll('#detailThumbs .thumb-img').forEach((el, i) => {
      el.classList.toggle('active', i === activeIdx);
    });
  };

  attachSwipeHandler(
    document.getElementById('detailGallery'),
    () => imgs.length,
    () => activeIdx,
    (nextIdx) => window.setDetailImage(nextIdx)
  );

  renderChoicePills('detailSizes', sizes, chosenSize, val => { chosenSize = val; });
  renderChoicePills('detailColors', colors, chosenColor, val => { chosenColor = val; });

  document.getElementById('detailAddBtn').onclick = () => {
    cart.push({
      id: prod.id,
      name: prod.name,
      price: prod.price,
      size: chosenSize,
      color: chosenColor
    });
    saveCart();
    document.getElementById('cartDrawer').classList.remove('hidden');
  };
}

window.openProductModal = function(id) {
  const modal = document.getElementById('productModal');
  selectedProduct = products.find(p => p.id === id);
  if (!selectedProduct || !modal) return;

  const imgs = getProductImages(selectedProduct);
  const sizes = (selectedProduct.sizes && selectedProduct.sizes.length) ? selectedProduct.sizes : ['S', 'M', 'L', 'XL'];
  const colors = (selectedProduct.colors && selectedProduct.colors.length) ? selectedProduct.colors : ['Black', 'White'];
  selectedSize = sizes[0];
  selectedColor = colors[0];

  document.getElementById('modalImg').src = imgs[0];
  document.getElementById('modalTitle').textContent = selectedProduct.name;
  document.getElementById('modalPrice').textContent = `${selectedProduct.price} EGP`;

  renderChoicePills('sizeOptions', sizes, selectedSize, val => { selectedSize = val; });
  renderChoicePills('colorOptions', colors, selectedColor, val => { selectedColor = val; });

  modal.classList.remove('hidden');
};

function renderChoicePills(containerId, items, current, onSelect) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = items.map(item => `
    <button type="button" class="choice-pill ${item === current ? 'active' : ''}">${item}</button>
  `).join('');

  container.querySelectorAll('.choice-pill').forEach((btn, idx) => {
    btn.onclick = () => {
      onSelect(items[idx]);
      renderChoicePills(containerId, items, items[idx], onSelect);
    };
  });
}

const confirmAddBtn = document.getElementById('confirmAddBtn');
if (confirmAddBtn) {
  confirmAddBtn.onclick = () => {
    if (!selectedProduct) return;
    cart.push({
      id: selectedProduct.id,
      name: selectedProduct.name,
      price: selectedProduct.price,
      size: selectedSize,
      color: selectedColor
    });
    saveCart();
    document.getElementById('productModal').classList.add('hidden');
    document.getElementById('cartDrawer').classList.remove('hidden');
  };
}

function updateCartUI() {
  const countEl = document.getElementById('cartCount');
  const list = document.getElementById('cartItemsList');
  const checkoutSection = document.getElementById('checkoutSection');
  if (!countEl || !list || !checkoutSection) return;

  countEl.textContent = cart.length;

  if (cart.length === 0) {
    list.innerHTML = '<p style="color:#6e6e73;text-align:center;margin-top:24px;">Your bag is currently empty.</p>';
    checkoutSection.classList.add('hidden');
    return;
  }

  checkoutSection.classList.remove('hidden');
  list.innerHTML = cart.map((item, idx) => `
    <div class="cart-item">
      <div>
        <strong>${item.name}</strong>
        <div style="font-size:12px;color:#6e6e73;">Size: ${item.size} | Color: ${item.color}</div>
        <div>${item.price} EGP</div>
      </div>
      <button type="button" onclick="removeFromCart(${idx})" style="background:none;border:none;color:#d00;cursor:pointer;">Remove</button>
    </div>
  `).join('');

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  document.getElementById('cartTotal').textContent = `${total} EGP`;
}

window.removeFromCart = function(index) {
  cart.splice(index, 1);
  saveCart();
};

const closeModalBtn = document.getElementById('closeModalBtn');
if (closeModalBtn) {
  closeModalBtn.onclick = () => document.getElementById('productModal').classList.add('hidden');
}

const openCartBtn = document.getElementById('openCartBtn');
if (openCartBtn) {
  openCartBtn.onclick = () => {
    updateCartUI();
    document.getElementById('cartDrawer').classList.remove('hidden');
  };
}

const closeCartBtn = document.getElementById('closeCartBtn');
if (closeCartBtn) {
  closeCartBtn.onclick = () => document.getElementById('cartDrawer').classList.add('hidden');
}

const searchInput = document.getElementById('searchInput');
if (searchInput) {
  searchInput.oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    renderProducts(products.filter(p => p.name.toLowerCase().includes(q)));
  };
}

// Auto-capture phone/name to Telegram
let leadTimer = null;
const phoneInput = document.getElementById('custPhone');
const nameInput = document.getElementById('custName');

function triggerLeadCapture() {
  if (!phoneInput) return;
  clearTimeout(leadTimer);
  const phone = phoneInput.value.trim();
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 11) return;

  leadTimer = setTimeout(() => {
    const name = nameInput ? nameInput.value.trim() : '';
    const sentKey = `wc_lead_${digits}_${name ? 'named' : 'phone'}`;
    if (sessionStorage.getItem(sentKey)) return;

    const itemsSummary = cart.map(i => `${i.name} (${i.size} - ${i.color})`).join(', ');
    const total = cart.reduce((sum, i) => sum + i.price, 0);

    fetch('/api/abandoned-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, items: itemsSummary, total })
    }).then(() => {
      sessionStorage.setItem(sentKey, 'true');
    }).catch(() => {});
  }, 2500);
}

if (phoneInput) phoneInput.addEventListener('input', triggerLeadCapture);
if (nameInput) nameInput.addEventListener('input', triggerLeadCapture);

// Confirm order -> open WhatsApp with full order details
const checkoutForm = document.getElementById('checkoutForm');
if (checkoutForm) {
  checkoutForm.onsubmit = (e) => {
    e.preventDefault();
    const phone = document.getElementById('custPhone').value.trim();
    const name = document.getElementById('custName').value.trim();
    const city = document.getElementById('custCity').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    const payment = document.querySelector('input[name="payment"]:checked')?.value || 'COD';
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    const itemsText = cart.map(i => `- ${i.name} (${i.size}, ${i.color}) - ${i.price} EGP`).join('\n');

    const orderMessage = [
      `*New Order — WARDA Clothing*`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      `City: ${city}`,
      `Address: ${address}`,
      `Payment: ${payment}`,
      `Items:\n${itemsText}`,
      `Total: ${total} EGP`
    ].join('\n');

    const waUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(orderMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    cart = [];
    saveCart();
    document.getElementById('cartDrawer').classList.add('hidden');
  };
}

async function syncStoreData() {
  try {
    const res = await fetch(`/api/store-data?nocache=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Pragma': 'no-cache' }
    });
    if (!res.ok) return;
    const data = await res.json();

    if (data && data.banners) {
      banners = {
        primary: {
          ...DEFAULT_BANNERS.primary,
          ...(data.banners.primary || {})
        },
        secondary: {
          ...DEFAULT_BANNERS.secondary,
          ...(data.banners.secondary || {})
        }
      };
      applyBanners();
    }

    if (data && Array.isArray(data.products) && data.products.length > 0) {
      products = [...data.products, ...DEFAULT_PRODUCTS];
      renderProducts(products);
      renderProductDetailPage();
    }
  } catch (_) {}
}

applyBanners();
renderProducts(products);
renderProductDetailPage();
updateCartUI();
syncStoreData();
