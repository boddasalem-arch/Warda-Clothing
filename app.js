const STORE_CONFIG = {
  whatsappPhone: '201017166917',
  shippingFee: 90,
  currency: 'EGP'
};

const DEFAULT_BANNERS = {
  primary: {
    title: 'New Season Essentials',
    desc: 'Minimalist silhouettes crafted for everyday comfort.',
    image: '',
    btnText: 'Shop Now',
    link: '#productsSection'
  },
  secondary: {
    title: 'The Monochrome Edit',
    desc: 'Clean cuts, neutral tones, and timeless layering.',
    image: '',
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
  document.querySelectorAll('#cartCountBadge').forEach(el => {
    el.textContent = count;
  });
}

async function fetchStoreData() {
  try {
    const res = await fetch(`/api/store-data?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      storeState.banners = data.banners || DEFAULT_BANNERS;
      storeState.products = Array.isArray(data.products) ? data.products : [];
      return;
    }
  } catch (_) {}
  storeState.banners = DEFAULT_BANNERS;
  storeState.products = [...DEFAULT_PRODUCTS];
}

function renderBanners() {
  const primarySection = document.getElementById('primaryBanner');
  const secondarySection = document.getElementById('secondaryBanner');
  if (!primarySection && !secondarySection) return;

  const p = storeState.banners?.primary || DEFAULT_BANNERS.primary;
  const s = storeState.banners?.secondary || DEFAULT_BANNERS.secondary;

  if (primarySection) {
    primarySection.style.backgroundImage = p.image ? `url('${p.image}')` : 'none';
    const titleEl = document.getElementById('primaryBannerTitle');
    const descEl = document.getElementById('primaryBannerDesc');
    const btnEl = document.getElementById('primaryBannerBtn');
    if (titleEl) titleEl.textContent = p.title || '';
    if (descEl) descEl.textContent = p.desc || '';
    if (btnEl) {
      btnEl.textContent = p.btnText || 'Shop Now';
      btnEl.href = p.link || '#productsSection';
    }
  }

  if (secondarySection) {
    secondarySection.style.backgroundImage = s.image ? `url('${s.image}')` : 'none';
    const titleEl = document.getElementById('secondaryBannerTitle');
    const descEl = document.getElementById('secondaryBannerDesc');
    const btnEl = document.getElementById('secondaryBannerBtn');
    if (titleEl) titleEl.textContent = s.title || '';
    if (descEl) descEl.textContent = s.desc || '';
    if (btnEl) {
      btnEl.textContent = s.btnText || 'Explore Edit';
      btnEl.href = s.link || '#productsSection';
    }
  }
}

function renderProductsGrid() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  if (!storeState.products.length) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#6e6e73;padding:40px 0;">No products published yet.</p>`;
    return;
  }

  grid.innerHTML = storeState.products.map(product => {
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
    openCheckoutModal();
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
  const listEl = document.getElementById('cartItemsContainer');
  const subtotalEl = document.getElementById('cartSubtotal');
  if (!listEl) return;

  if (!cart.length) {
    listEl.innerHTML = `<p class="empty-cart-text">Your bag is currently empty.</p>`;
    if (subtotalEl) subtotalEl.textContent = `0 ${STORE_CONFIG.currency}`;
    return;
  }

  let subtotal = 0;
  listEl.innerHTML = cart.map((item, idx) => {
    subtotal += item.price * item.qty;
    return `
      <div class="cart-item-row">
        <img src="${item.image}" alt="${item.name}" />
        <div class="cart-item-meta">
          <h4>${item.name}</h4>
          <p>${item.size} / ${item.color}</p>
          <p>${item.price} ${STORE_CONFIG.currency}</p>
          <div class="qty-controls">
            <button type="button" onclick="changeCartQty(${idx}, -1)">-</button>
            <span>${item.qty}</span>
            <button type="button" onclick="changeCartQty(${idx}, 1)">+</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (subtotalEl) subtotalEl.textContent = `${subtotal} ${STORE_CONFIG.currency}`;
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

function openCheckoutModal() {
  closeCartDrawer();
  const modal = document.getElementById('checkoutModal');
  const backdrop = document.getElementById('modalBackdrop');
  if (!modal) return;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const total = subtotal + (subtotal > 0 ? STORE_CONFIG.shippingFee : 0);

  const summaryEl = document.getElementById('checkoutSummaryLines');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div>Subtotal: <strong>${subtotal} ${STORE_CONFIG.currency}</strong></div>
      <div>Shipping: <strong>${STORE_CONFIG.shippingFee} ${STORE_CONFIG.currency}</strong></div>
      <div>Total: <strong>${total} ${STORE_CONFIG.currency}</strong></div>
    `;
  }

  modal.classList.remove('hidden');
  backdrop?.classList.remove('hidden');
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal')?.classList.add('hidden');
  document.getElementById('modalBackdrop')?.classList.add('hidden');
}

function setupSecretAdminTrigger() {
  const logos = document.querySelectorAll('.brand-logo, [data-secret-admin="true"]');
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
  document.getElementById('openCartBtn')?.addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('drawerBackdrop')?.addEventListener('click', closeCartDrawer);

  document.getElementById('proceedCheckoutBtn')?.addEventListener('click', () => {
    if (!cart.length) return;
    openCheckoutModal();
  });

  document.getElementById('closeCheckoutBtn')?.addEventListener('click', closeCheckoutModal);
  document.getElementById('modalBackdrop')?.addEventListener('click', closeCheckoutModal);

  const billingRadios = document.querySelectorAll('input[name="billingOption"]');
  const diffBillingFields = document.getElementById('differentBillingFields');
  billingRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (!diffBillingFields) return;
      diffBillingFields.classList.toggle('hidden', radio.value !== 'different');
    });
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
      const payment = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'Cash on Delivery';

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
  setupCheckoutAndLeads();
  await fetchStoreData();
  renderBanners();
  renderProductsGrid();
  renderSingleProductPage();
});
