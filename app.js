// منتجات مبدئية قابلة للتعديل أو الربط بقاعدة البيانات في الخطوة التالية
const PRODUCTS = [
  {
    id: 'wc-1',
    name: 'هودي أوفرسايز قطن ثقيل',
    price: 750,
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['أسود', 'رمادي', 'بيج']
  },
  {
    id: 'wc-2',
    name: 'سويت شيرت بيزيك',
    price: 620,
    image: 'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=600&q=80',
    sizes: ['M', 'L', 'XL'],
    colors: ['أبيض', 'كحلي']
  },
  {
    id: 'wc-3',
    name: 'جاكيت دنيم كاجوال',
    price: 1150,
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&q=80',
    sizes: ['S', 'M', 'L'],
    colors: ['أزرق فاتح', 'أسود']
  }
];

let cart = [];
let selectedProduct = null;
let selectedSize = '';
let selectedColor = '';

const productsGrid = document.getElementById('productsGrid');
const searchInput = document.getElementById('searchInput');
const productModal = document.getElementById('productModal');
const cartDrawer = document.getElementById('cartDrawer');

function renderProducts(list) {
  productsGrid.innerHTML = list.map(p => `
    <div class="product-card">
      <div class="product-img-wrap" onclick="openProductModal('${p.id}')">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
        <button class="quick-bag-btn" title="اختر المقاس">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
        </button>
      </div>
      <div class="product-info">
        <span class="product-title">${p.name}</span>
        <span class="product-price">${p.price} EGP</span>
      </div>
    </div>
  `).join('');
}

window.openProductModal = function(id) {
  selectedProduct = PRODUCTS.find(p => p.id === id);
  if (!selectedProduct) return;

  selectedSize = selectedProduct.sizes[0];
  selectedColor = selectedProduct.colors[0];

  document.getElementById('modalImg').src = selectedProduct.image;
  document.getElementById('modalTitle').textContent = selectedProduct.name;
  document.getElementById('modalPrice').textContent = `${selectedProduct.price} EGP`;

  renderChoicePills('sizeOptions', selectedProduct.sizes, selectedSize, val => { selectedSize = val; });
  renderChoicePills('colorOptions', selectedProduct.colors, selectedColor, val => { selectedColor = val; });

  productModal.classList.remove('hidden');
};

function renderChoicePills(containerId, items, current, onSelect) {
  const container = document.getElementById(containerId);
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

document.getElementById('confirmAddBtn').onclick = () => {
  if (!selectedProduct) return;
  cart.push({
    ...selectedProduct,
    size: selectedSize,
    color: selectedColor
  });
  updateCartUI();
  productModal.classList.add('hidden');
  cartDrawer.classList.remove('hidden');
};

function updateCartUI() {
  document.getElementById('cartCount').textContent = cart.length;
  const list = document.getElementById('cartItemsList');
  const checkoutSection = document.getElementById('checkoutSection');

  if (cart.length === 0) {
    list.innerHTML = '<p style="color:#6e6e73;text-align:center;margin-top:24px;">الحقيبة فارغة حالياً</p>';
    checkoutSection.classList.add('hidden');
    return;
  }

  checkoutSection.classList.remove('hidden');
  list.innerHTML = cart.map((item, idx) => `
    <div class="cart-item">
      <div>
        <strong>${item.name}</strong>
        <div style="font-size:12px;color:#6e6e73;">المقاس: ${item.size} | اللون: ${item.color}</div>
        <div>${item.price} EGP</div>
      </div>
      <button onclick="removeFromCart(${idx})" style="background:none;border:none;color:#d00;cursor:pointer;">حذف</button>
    </div>
  `).join('');

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  document.getElementById('cartTotal').textContent = `${total} EGP`;
}

window.removeFromCart = function(index) {
  cart.splice(index, 1);
  updateCartUI();
};

// إغلاق النوافذ والبحث
document.getElementById('closeModalBtn').onclick = () => productModal.classList.add('hidden');
document.getElementById('openCartBtn').onclick = () => { updateCartUI(); cartDrawer.classList.remove('hidden'); };
document.getElementById('closeCartBtn').onclick = () => cartDrawer.classList.add('hidden');

searchInput.oninput = (e) => {
  const q = e.target.value.trim();
  renderProducts(PRODUCTS.filter(p => p.name.includes(q)));
};

// اقتناص رقم العميل أو بياناته تلقائياً وإرسالها لتليجرام
let leadTimer = null;
const phoneInput = document.getElementById('custPhone');
const nameInput = document.getElementById('custName');

function triggerLeadCapture() {
  clearTimeout(leadTimer);
  const phone = phoneInput.value.trim();
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 11) return;

  leadTimer = setTimeout(() => {
    const name = nameInput.value.trim();
    const sentKey = `wc_lead_${digits}_${name ? 'named' : 'phone'}`;
    if (sessionStorage.getItem(sentKey)) return;

    const itemsSummary = cart.map(i => `${i.name} (${i.size} - ${i.color})`).join('، ');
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

phoneInput.addEventListener('input', triggerLeadCapture);
nameInput.addEventListener('input', triggerLeadCapture);

// تأكيد الطلب النهائي
document.getElementById('checkoutForm').onsubmit = (e) => {
  e.preventDefault();
  alert('تم استلام طلبك بنجاح! سنتواصل معك لتأكيد المقاس والشحن.');
  cart = [];
  updateCartUI();
  cartDrawer.classList.add('hidden');
};

renderProducts(PRODUCTS);