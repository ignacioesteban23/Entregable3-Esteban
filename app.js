const PRODUCTS_JSON_PATH = './data/products.json';

const productosListEl = document.getElementById('productos-list');
const cartListEl = document.getElementById('cart-list');
const cartTotalEl = document.getElementById('cart-total');
const cartCountEl = document.getElementById('cart-count');
const cartPanelEl = document.getElementById('cart-panel');
const btnToggleCart = document.getElementById('btn-toggle-cart');
const btnClearCart = document.getElementById('btn-clear-cart');
const formNewProduct = document.getElementById('form-new-product');
const inputNewName = document.getElementById('new-name');
const inputNewPrice = document.getElementById('new-price');
const searchInput = document.getElementById('search-input'); 

let productos = []; 
let carrito = [];   
let nextId = 1;     

const LS_PRODUCTS_KEY = 'miTienda_productos';
const LS_CART_KEY = 'miTienda_carrito';


function saveProductsToStorage() {
  localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(productos));
}
function loadProductsFromStorage() {
  const raw = localStorage.getItem(LS_PRODUCTS_KEY);
  if (raw) productos = JSON.parse(raw);
}
function saveCartToStorage() {
  localStorage.setItem(LS_CART_KEY, JSON.stringify(carrito));
}
function loadCartFromStorage() {
  const raw = localStorage.getItem(LS_CART_KEY);
  if (raw) carrito = JSON.parse(raw);
}


function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.dataset.id = product.id;

  const title = document.createElement('h3');
  title.textContent = product.name;

  const price = document.createElement('p');
  price.textContent = `$${product.price}`;

  const actions = document.createElement('div');
  actions.className = 'product-actions';

  const btnAdd = document.createElement('button');
  btnAdd.textContent = 'Agregar';
  btnAdd.addEventListener('click', () => addProductToCart(product.id));

  const btnDelete = document.createElement('button');
  btnDelete.textContent = 'Eliminar';
  btnDelete.className = 'secondary';
  btnDelete.addEventListener('click', () => deleteProduct(product.id));

  actions.appendChild(btnAdd);
  actions.appendChild(btnDelete);

  card.appendChild(title);
  card.appendChild(price);
  card.appendChild(actions);

  return card;
}

function renderProducts(lista = productos) {
  productosListEl.innerHTML = '';
  lista.forEach(p => {
    const card = createProductCard(p);
    productosListEl.appendChild(card);
  });
}

function renderCart() {
  cartListEl.innerHTML = '';
  let total = 0;
  carrito.forEach((item, index) => {
    const li = document.createElement('li');
    li.dataset.index = index;

    const left = document.createElement('div');
    left.innerHTML = `
      ${item.name} 
      <input type="number" min="1" value="${item.qty}" data-index="${index}" class="qty-input" />
    `;

    const right = document.createElement('div');
    right.innerHTML = `<span>$${item.price * item.qty}</span> <button class="secondary" data-action="remove">Quitar</button>`;

    li.appendChild(left);
    li.appendChild(right);
    cartListEl.appendChild(li);

    total += item.price * item.qty;
  });

  cartTotalEl.textContent = total;
  cartCountEl.textContent = carrito.reduce((acc, it) => acc + it.qty, 0);
  saveCartToStorage();
}

function findProductById(id) {
  return productos.find(p => Number(p.id) === Number(id));
}

function addProductToCart(productId, qty = 1) {
  const product = findProductById(productId);
  if (!product) return;

  qty = Number(qty);
  if (!Number.isInteger(qty) || qty < 1) qty = 1;

  const existing = carrito.find(item => item.id === product.id);
  if (existing) {
    existing.qty += qty;
  } else {
    carrito.push({ id: product.id, name: product.name, price: product.price, qty });
  }

  renderCart();
  showCartPanel();
}

function removeFromCart(index) {
  index = Number(index);
  if (index >= 0 && index < carrito.length) {
    carrito.splice(index, 1);
    renderCart();
  }
}

function clearCart() {
  carrito = [];
  renderCart();
}

function addNewProduct(name, price) {
  if (!name || !price) return;
  price = Number(price);
  if (isNaN(price) || price <= 0) return;

  const id = nextId++;
  const nuevo = { id, name: String(name).trim(), price };
  productos.push(nuevo);
  saveProductsToStorage();
  renderProducts();
}

function deleteProduct(productId) {
  if (!confirm('¿Eliminar este producto del catálogo?')) return;
  productos = productos.filter(p => p.id !== productId);
  saveProductsToStorage();
  renderProducts();
}

function filterProducts(query) {
  const lowerQuery = query.toLowerCase();
  const filtrados = productos.filter(p => p.name.toLowerCase().includes(lowerQuery));
  renderProducts(filtrados);
}


function showCartPanel() { cartPanelEl.classList.remove('hidden'); }
function hideCartPanel() { cartPanelEl.classList.add('hidden'); }
function toggleCartPanel() { cartPanelEl.classList.toggle('hidden'); }


async function loadInitialProducts() {
  loadProductsFromStorage();
  if (productos.length > 0) {
    nextId = productos.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    return;
  }

  try {
    const res = await fetch(PRODUCTS_JSON_PATH);
    if (!res.ok) throw new Error('No se pudo cargar products.json');
    const json = await res.json();
    productos = json.map(p => ({ id: Number(p.id), name: p.name, price: Number(p.price) }));
    nextId = productos.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    saveProductsToStorage();
  } catch {
    productos = [];
  }
}


function setupEventListeners() {
  cartListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('li');
    const index = li?.dataset.index;
    if (btn.dataset.action === 'remove') removeFromCart(index);
  });

  cartListEl.addEventListener('change', (e) => {
    if (e.target.classList.contains('qty-input')) {
      const index = e.target.dataset.index;
      let nuevaCantidad = Number(e.target.value);
      if (!Number.isInteger(nuevaCantidad) || nuevaCantidad < 1) nuevaCantidad = 1;
      carrito[index].qty = nuevaCantidad;
      renderCart();
    }
  });

  btnToggleCart.addEventListener('click', toggleCartPanel);

  btnClearCart.addEventListener('click', () => {
    if (confirm('¿Vaciar carrito?')) clearCart();
  });

  formNewProduct.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = inputNewName.value;
    const price = Number(inputNewPrice.value);
    if (!name || isNaN(price) || price <= 0) {
      inputNewPrice.classList.add('invalid');
      setTimeout(() => inputNewPrice.classList.remove('invalid'), 800);
      return;
    }
    addNewProduct(name, price);
    formNewProduct.reset();
  });


  searchInput.addEventListener('input', (e) => {
    filterProducts(e.target.value);
  });
}


async function init() {
  await loadInitialProducts();
  loadCartFromStorage();
  renderProducts();
  renderCart();
  setupEventListeners();
}

document.addEventListener('DOMContentLoaded', init);
