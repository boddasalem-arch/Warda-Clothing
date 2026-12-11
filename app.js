const STORE_CONFIG = {
  whatsappPhone: '201017166917',
  shippingFee: 90,
  currency: 'EGP'
};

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

// مصفوفة المنتجات الافتراضية فاضية تماماً — هتعرض بس المنتجات اللي بتضيفها من الأدمن
const DEFAULT_PRODUCTS = [];

let storeState = {
  banners: DEFAULT_BANNERS,
  products: []
};

let activeHeroSlide = 0;
let cart = JSON.parse(localStorage.getItem('wc_cart') || '[]');
let activeProduct = null;
let selectedSize = '';
let selectedColor = '';
let telegramLeadSentForPhone = '';

function saveCart() {
  localStorage.setItem('wc_cart', JSON.stringify(cart));
  updateCartBadges();
}

function updateCartBadges() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('#cartCount, #cartCountBadge').forEach(el => {
    el.textContent = count;
  });
}

async function fetchStoreData() {
  try {
    const res = await fetch(`/api/store-data?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      storeState.banners = {
        primary: { ...DEFAULT_BANNERS.primary, ...(data.banners?.primary || {}) },
        secondary: { ...DEFAULT_BANNERS.secondary, ...(data.banners?.secondary || {}) }
      };
      storeState.products = Array.isArray(data.products) ? data.products : [];
      return;
    }
  } catch (_) {}
  storeState.banners = DEFAULT_BANNERS;
  storeState.products = [...DEFAULT_PRODUCTS];
}

function applyHeroSlide(index) {
  const p = storeState.banners?.primary || DEFAULT_BANNERS.primary;
  const s = storeState.banners?.secondary || DEFAULT_BANNERS.secondary;
  const slides = [p, s];
  activeHeroSlide = index === 1 ? 1 : 0;
  const current = slides[activeHeroSlide];

  const heroImg = document.getElementById('bannerPrimaryImg');
  const heroTitle = document.getElementById('bannerPrimaryTitle');
  const heroDesc = document.getElementById('bannerPrimaryDesc');
  const heroBtn = document.getElementById('bannerPrimaryBtn');

  if (heroImg && current.image) {
    heroImg.src = current.image;
    heroImg.alt = current.title || 'WARDA Hero';
  }
  if (heroTitle) heroTitle.textContent = current.title || '';
  if (heroDesc) heroDesc.textContent = current.desc || '';
  if (heroBtn) {
    heroBtn.textContent = current.btnText || 'Shop Now';
    heroBtn.href = current.link || '#productsSection';
  }

  document.querySelectorAll('#heroDashControls .hero-dash-btn').forEach((btn, idx) => {
    btn.classList.toggle('active', idx === activeHeroSlide);
  });
}

function renderBanners() {
  const p = storeState.banners?.primary || DEFAULT_BANNERS.primary;
  const s = storeState.banners?.secondary || DEFAULT_BANNERS.secondary;

  applyHeroSlide(activeHeroSlide);

  const secondarySection = document.getElementById('bannerSecondary');
  const secondaryImg = document.getElementById('bannerSecondaryImg');
  const secondaryTitle = document.getElementById('bannerSecondaryTitle');
  const secondaryDesc = document.getElementById('bannerSecondaryDesc');
  const secondaryBtn = document.getElementById('bannerSecondaryBtn');

  if (secondaryImg && s.image) {
    secondaryImg.src = s.image;
    secondaryImg.alt = s.title || 'Secondary Banner';
  }
  if (secondarySection && s.image) {
    secondarySection.style.backgroundImage = `url('${s.image}')`;
  }
  if (secondaryTitle) secondaryTitle.textContent = s.title || '';
  if (secondaryDesc) secondaryDesc.textContent = s.desc || '';
  if (secondaryBtn) {
    secondaryBtn.textContent = s.btnText || 'Explore Edit';
    secondaryBtn.href = s.link || '#productsSection';
  }
}

function setupHeroDashes() {
  document.querySelectorAll('#heroDashControls .hero-dash-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-slide')) || 0;
      applyHeroSlide(idx);
    });
  });
}

function renderProductsGrid(filterQuery = '') {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  const q = filterQuery.trim().toLowerCase();
  const list = q
    ? storeState.products.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      )
    : storeState.products;

  if (!list.length) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#6e6e73;padding:40px 0;">${q ? 'No matching items found.' : 'No products published yet.'}</p>`;
    return;
  }

  grid.innerHTML = list.map(product => {
    const imgs = (product.images && product.images.length) ? product.images : (product.image ? [product.image] : []);
    const slidesHtml = imgs.map(src => `<img src="${src}" alt="${product.name}" loading="lazy" />`).join('');
    const dotsHtml = imgs.length > 1
      ? `<div class="card-dots">${imgs.map((_, idx) => `<span class="card-dot ${idx === 0 ? 'active' : ''}"></span>`).join('')}</div>`
      : '';

    return `
      <article class="product-card">
        <div class="card-media-wrap">
          <div class="card-slider" data-product-id="${product.id}">
            ${slidesHtml}
          </div>
          ${dotsHtml}
        </div>
        <a href="product.html?id=${encodeURIComponent(product.id)}" class="card-info">
          <h3 class="card-title">${product.name}</h3>
          <p class="card-price">${product.price} ${STORE_CONFIG.currency}</p>
        </a>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.card-slider').forEach(slider => {
    slider.addEventListener('scroll', () => {
      const width = slider.clientWidth || 1;
      const activeIdx = Math.round(slider.scrollLeft / width);
      const dots = slider.parentElement.querySelectorAll('.card-dot');
      dots.forEach((dot, idx) => dot.classList.toggle('active', idx === activeIdx));
    });

    slider.addEventListener('click', () => {
      const pid = slider.getAttribute('data-product-id');
      window.location.href = `product.html?id=${encodeURIComponent(pid)}`;
    });
  });
}

function renderSingleProductPage() {
  const container = document.getElementById('singleProductContainer');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const product = storeState.products.find(p => p.id === id) || storeState.products[0];

  if (!product) {
    container.innerHTML = `<p style="text-align:center;color:#6e6e73;padding:60px 0;">Product not found.</p>`;
    return;
  }

  activeProduct = product;
  const imgs = (product.images && product.images.length) ? product.images : (product.image ? [product.image] : []);
  const sizes = (product.sizes && product.sizes.length) ? product.sizes : ['S', 'M', 'L', 'XL'];
  const colors = (product.colors && product.colors.length) ? product.colors : ['Black', 'White'];

  selectedSize = sizes[0];
  selectedColor = colors[0];

  container.innerHTML = `
    <div class="product-detail-layout">
      <div class="product-gallery">
        <div class="main-gallery-slider" id="detailMainSlider">
          ${imgs.map(src => `<img src="${src}" alt="${product.name}" />`).join('')}
        </div>
        <div class="gallery-thumbs" id="detailThumbs">
          ${imgs.map((src, idx) => `
            <button type="button" class="thumb-btn ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
              <img src="${src}" alt="" />
            </button>
          `).join('')}
        </div>
      </div>

      <div class="product-detail-info">
        <h1>${product.name}</h1>
        <p class="detail-price">${product.price} ${STORE_CONFIG.currency}</p>
        <p class="detail-desc">${product.description || ''}</p>

        <div class="option-block">
          <label>Size</label>
          <div class="option-pills" id="sizePills">
            ${sizes.map((s, idx) => `<button type="button" class="option-pill ${idx === 0 ? 'active' : ''}" data-val="${s}">${s}</button>`).join('')}
          </div>
        </div>

        <div class="option-block">
          <label>Color</label>
          <div class="option-pills" id="colorPills">
            ${colors.map((c, idx) => `<button type="button" class="option-pill ${idx === 0 ? 'active' : ''}" data-val="${c}">${c}</button>`).join('')}
          </div>
        </div>

        <div class="detail-actions">
          <button type="button" id="addToCartBtn" class="secondary-pill-btn">Add to Bag</button>
          <button type="button" id="buyNowBtn" class="primary-pill-btn">Buy It Now</button>
        </div>
      </div>
    </div>
  `;

  const mainSlider = document.getElementById('detailMainSlider');
  const thumbs = document.querySelectorAll('#detailThumbs .thumb-btn');

  thumbs.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-idx'));
      mainSlider.scrollTo({ left: idx * mainSlider.clientWidth, behavior: 'smooth' });
      thumbs.forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  mainSlider.addEventListener('scroll', () => {
    const idx = Math.round(mainSlider.scrollLeft / (mainSlider.clientWidth || 1));
    thumbs.forEach((t, i) => t.classList.toggle('active', i === idx));
  });

  document.querySelectorAll('#sizePills .option-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedSize = btn.getAttribute('data-val');
      document.querySelectorAll('#sizePills .option-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('#colorPills .option-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedColor = btn.getAttribute('data-val');
      document.querySelectorAll('#colorPills .option-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('addToCartBtn').addEventListener('click', () => {
    addItemToCart(product, selectedSize, selectedColor);
    openCartDrawer();
  });

  document.getElementById('buyNowBtn').addEventListener('click', () => {
    addItemToCart(product, selectedSize, selectedColor);
    openCartDrawer();
  });
}

function addItemToCart(product, size, color) {
  const key = `${product.id}_${size}_${color}`;
  const existing = cart.find(item => item.key === key);
  const thumb = (product.images && product.images[0]) || product.image || '';

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key,
      id: product.id,
      name: product.name,
      price: Number(product.price),
      size,
      color,
      image: thumb,
      qty: 1
    });
  }
  saveCart();
  renderCartItems();
}

function renderCartItems() {
  const listEl = document.getElementById('cartItemsList') || document.getElementById('cartItemsContainer');
  const subtotalEl = document.getElementById('cartSubtotal');
  const totalEl = document.getElementById('cartTotal');
  const checkoutBox = document.getElementById('checkoutSection');

  if (!listEl) return;

  if (!cart.length) {
    listEl.innerHTML = `<p style="color:#6e6e73;font-size:14px;">Your bag is currently empty.</p>`;
    if (subtotalEl) subtotalEl.textContent = `0 ${STORE_CONFIG.currency}`;
    if (totalEl) totalEl.textContent = `0 ${STORE_CONFIG.currency}`;
    checkoutBox?.classList.add('hidden');
    return;
  }

  checkoutBox?.classList.remove('hidden');

  let subtotal = 0;
  listEl.innerHTML = cart.map((item, idx) => {
    subtotal += item.price * item.qty;
    return `
      <div class="cart-item">
        <div style="display:flex;align-items:center;gap:10px;">
          ${item.image ? `<img src="${item.image}" alt="${item.name}" style="width:46px;height:58px;object-fit:cover;border-radius:8px;" />` : ''}
          <div>
            <strong>${item.name}</strong>
            <div style="font-size:12px;color:#6e6e73;">${item.size} / ${item.color}</div>
            <div style="font-size:13px;font-weight:600;">${item.price} ${STORE_CONFIG.currency}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="back-link" style="padding:2px 9px;" onclick="changeCartQty(${idx}, -1)">-</button>
          <span>${item.qty}</span>
          <button type="button" class="back-link" style="padding:2px 9px;" onclick="changeCartQty(${idx}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');

  const total = subtotal + STORE_CONFIG.shippingFee;
  if (subtotalEl) subtotalEl.textContent = `${subtotal} ${STORE_CONFIG.currency}`;
  if (totalEl) totalEl.textContent = `${total} ${STORE_CONFIG.currency}`;
}

window.changeCartQty = function(idx, delta) {
  if (!cart[idx]) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCart();
  renderCartItems();
};

function openCartDrawer() {
  renderCartItems();
  document.getElementById('cartDrawer')?.classList.remove('hidden');
  document.getElementById('drawerBackdrop')?.classList.remove('hidden');
}

function closeCartDrawer() {
  document.getElementById('cartDrawer')?.classList.add('hidden');
  document.getElementById('drawerBackdrop')?.classList.add('hidden');
}

function setupSecretAdminTrigger() {
  const logos = document.querySelectorAll('#brandLogoTrigger, .brand-logo, [data-secret-admin="true"]');
  logos.forEach(logo => {
    let clicks = 0;
    let timer = null;
    const href = logo.getAttribute('href') || 'index.html';

    logo.addEventListener('click', (e) => {
      e.preventDefault();
      clicks += 1;
      clearTimeout(timer);

      if (clicks >= 3) {
        clicks = 0;
        window.location.href = 'admin.html';
        return;
      }

      timer = setTimeout(() => {
        clicks = 0;
        if (href && href !== '#' && !window.location.pathname.endsWith('/' + href)) {
          window.location.href = href;
        }
      }, 650);
    });
  });
}

function setupCheckoutAndLeads() {
  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    renderProductsGrid(e.target.value);
  });

  document.getElementById('openCartBtn')?.addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('drawerBackdrop')?.addEventListener('click', closeCartDrawer);
  document.getElementById('closeModalBtn')?.addEventListener('click', () => {
    document.getElementById('productModal')?.classList.add('hidden');
  });

  const phoneInput = document.getElementById('custPhone');
  if (phoneInput) {
    phoneInput.addEventListener('input', async () => {
      const digits = phoneInput.value.replace(/\D/g, '');
      if (digits.length === 11 && telegramLeadSentForPhone !== digits) {
        telegramLeadSentForPhone = digits;
        const name = document.getElementById('custName')?.value.trim() || 'Unknown';
        const address = document.getElementById('custAddress')?.value.trim() || '';
        const city = document.getElementById('custCity')?.value.trim() || '';
        try {
          await fetch('/api/telegram-lead', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'abandoned_lead',
              name,
              phone: digits,
              address,
              city,
              items: cart
            })
          });
        } catch (_) {}
      }
    });
  }

  const checkoutForm = document.getElementById('checkoutForm');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!cart.length) return;

      const name = document.getElementById('custName')?.value.trim() || '';
      const phone = document.getElementById('custPhone')?.value.trim() || '';
      const city = document.getElementById('custCity')?.value.trim() || '';
      const address = document.getElementById('custAddress')?.value.trim() || '';
      const payment = document.querySelector('input[name="payment"]:checked')?.value ||
        document.querySelector('input[name="paymentMethod"]:checked')?.value ||
        'COD';

      const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      const total = subtotal + STORE_CONFIG.shippingFee;

      const itemsLines = cart
        .map(item => `- ${item.name} (${item.size} / ${item.color}) x${item.qty} = ${item.price * item.qty} ${STORE_CONFIG.currency}`)
        .join('\n');

      const message =
        `New Order — WARDA Clothing\n` +
        `Name: ${name}\n` +
        `Phone: ${phone}\n` +
        `City: ${city}\n` +
        `Address: ${address}\n` +
        `Payment: ${payment}\n\n` +
        `Items:\n${itemsLines}\n\n` +
        `Subtotal: ${subtotal} ${STORE_CONFIG.currency}\n` +
        `Shipping: ${STORE_CONFIG.shippingFee} ${STORE_CONFIG.currency}\n` +
        `Total: ${total} ${STORE_CONFIG.currency}`;

      const waUrl = `https://wa.me/${STORE_CONFIG.whatsappPhone}?text=${encodeURIComponent(message)}`;
      window.open(waUrl, '_blank');
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  updateCartBadges();
  setupSecretAdminTrigger();
  setupHeroDashes();
  setupCheckoutAndLeads();
  await fetchStoreData();
  renderBanners();
  renderProductsGrid();
  renderSingleProductPage();
});
