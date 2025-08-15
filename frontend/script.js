/* Full E-Commerce Frontend using Fake Store API */
const API = 'https://fakestoreapi.com/products';

// Elements
const productsEl = document.getElementById('products-container');
const emptyStateEl = document.getElementById('empty-state');
const searchEl = document.getElementById('search');
const categoryEl = document.getElementById('category');
const sortEl = document.getElementById('sort');
const cartBtn = document.getElementById('cart-btn');
const cartCountEl = document.getElementById('cart-count');

const cartModal = document.getElementById('cart-modal');
const closeCartBtn = document.getElementById('close-cart');
const cartItemsEl = document.getElementById('cart-items');
const subtotalEl = document.getElementById('subtotal');
const taxEl = document.getElementById('tax');
const totalEl = document.getElementById('total');
const clearCartBtn = document.getElementById('clear-cart');
const checkoutBtn = document.getElementById('checkout-btn');

const checkoutModal = document.getElementById('checkout-modal');
const closeCheckoutBtn = document.getElementById('close-checkout');
const backToCartBtn = document.getElementById('back-to-cart');
const checkoutForm = document.getElementById('checkout-form');

document.getElementById('year').textContent = new Date().getFullYear();

// State
let allProducts = [];
let viewProducts = [];
let cart = loadCart();


 const USD_TO_INR = 83;
  
// Utils
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const fmt = (n) => `₹${(n * USD_TO_INR).toFixed(2)}`;
function persistCart(){ localStorage.setItem('se_cart', JSON.stringify(cart)); }
function loadCart(){
  try { return JSON.parse(localStorage.getItem('se_cart') || '[]'); }
  catch { return []; }
}
function updateCartCount(){
  const count = cart.reduce((a,c)=>a+c.qty,0);
  cartCountEl.textContent = count;
}
function titleCase(s){
  return s.replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.slice(1));
}
function openModal(el){ el.classList.remove('hidden'); }
function closeModal(el){ el.classList.add('hidden'); }
function showToast(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.right = '20px';
  toast.style.background = 'linear-gradient(90deg, var(--brand), var(--brand-2))';
  toast.style.color = '#0b1220';
  toast.style.padding = '10px 16px';
  toast.style.borderRadius = '8px';
  toast.style.fontWeight = '600';
  toast.style.zIndex = '2000';
  toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
  toast.style.transition = 'opacity 0.3s ease';
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 1200);
}

// Init products
async function init(){
  try{
    const res = await fetch(API);
    allProducts = await res.json();
    viewProducts = [...allProducts];

    const cats = Array.from(new Set(allProducts.map(p=>p.category))).sort();
    cats.forEach(c=>{
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = titleCase(c);
      categoryEl.appendChild(opt);
    });

    renderProducts(viewProducts);
    updateCartCount();
  }catch(err){
    productsEl.innerHTML = `<div class="empty"><p>Failed to load products.</p></div>`;
    console.error(err);
  }
}

// Render products
function renderProducts(list){
  productsEl.innerHTML = '';
  if(list.length === 0){
    emptyStateEl.classList.remove('hidden');
    return;
  }
  emptyStateEl.classList.add('hidden');

  list.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img class="thumb" src="${p.image}" alt="${p.title}">
      <div class="title" title="${p.title}">${p.title}</div>
      <div class="price-cat">
        <span class="price">${fmt(p.price)}</span>
        <span>${titleCase(p.category)}</span>
      </div>
      <button class="add-btn">Add to Cart</button>
    `;
    $('.add-btn', card).addEventListener('click', () => addToCart(p));
    productsEl.appendChild(card);
  });
}

// Filters
function applyFilters(){
  const q = searchEl.value.trim().toLowerCase();
  const cat = categoryEl.value;
  let list = [...allProducts];
  if(cat !== 'all'){
    list = list.filter(p => p.category === cat);
  }
  if(q){
    list = list.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  }
  const sort = sortEl.value;
  if(sort === 'price-asc') list.sort((a,b)=>a.price-b.price);
  if(sort === 'price-desc') list.sort((a,b)=>b.price-a.price);
  if(sort === 'title-asc') list.sort((a,b)=>a.title.localeCompare(b.title));
  if(sort === 'title-desc') list.sort((a,b)=>b.title.localeCompare(a.title));

  viewProducts = list;
  renderProducts(viewProducts);
}
function debounce(fn, ms = 300){
  let t; return (...args) => { clearTimeout(t); t = setTimeout(()=>fn(...args), ms); };
}

// Cart logic
function addToCart(product) {
  const existing = cart.find(c => c.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, title: product.title, image: product.image, price: product.price, qty: 1 });
  }
  persistCart();
  updateCartCount();
  if (!cartModal.classList.contains('hidden')) {
    renderCart();
  }
  showToast(`${product.title} added to cart`);
}

function changeQty(id, delta){
  const idx = cart.findIndex(c=>c.id===id);
  if(idx === -1) return;
  cart[idx].qty += delta;
  if(cart[idx].qty <= 0) {
    cart.splice(idx,1);
  }
  persistCart();
  renderCart();
  updateCartCount();
}

function removeItem(id){
  cart = cart.filter(c=>c.id!==id);
  persistCart();
  renderCart();
  updateCartCount();
}

function clearCart(){
  cart = [];
  persistCart();
  renderCart();
  updateCartCount();
}

function calcTotals(){
  const subtotal = cart.reduce((a,c)=>a + c.price*c.qty, 0);
  const tax = subtotal * 0.10;
  const total = subtotal + tax;
  return {subtotal, tax, total};
}

// Render cart
function renderCart(){
  cartItemsEl.innerHTML = '';
  if(cart.length === 0){
    cartItemsEl.innerHTML = `<div class="empty"><p>Your cart is empty.</p></div>`;
  }else{
    cart.forEach(item=>{
      const row = document.createElement('div');
      row.className = 'cart-row';
      row.innerHTML = `
        <img class="cart-thumb" src="${item.image}" alt="${item.title}">
        <div class="cart-title">${item.title}</div>
        <div class="qty">
          <button aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button aria-label="Increase quantity">+</button>
        </div>
        <div class="cart-price">${fmt(item.price * item.qty)}</div>
        <button class="remove" title="Remove">Remove</button>
      `;
      const decBtn = row.querySelectorAll('.qty button')[0];
      const incBtn = row.querySelectorAll('.qty button')[1];
      decBtn.addEventListener('click', () => changeQty(item.id, -1));
      incBtn.addEventListener('click', () => changeQty(item.id, +1));
      row.querySelector('.remove').addEventListener('click', () => removeItem(item.id));
      cartItemsEl.appendChild(row);
    });
  }

 
  const t = calcTotals();

  subtotalEl.textContent = fmt(t.subtotal);
  taxEl.textContent = fmt(t.tax);
  totalEl.textContent = fmt(t.total);
}

// Modals
function wireModals(){
  cartBtn.addEventListener('click', () => { renderCart(); openModal(cartModal); });
  closeCartBtn.addEventListener('click', () => closeModal(cartModal));
  clearCartBtn.addEventListener('click', clearCart);
  checkoutBtn.addEventListener('click', () => { closeModal(cartModal); openModal(checkoutModal); });
  backToCartBtn.addEventListener('click', () => { closeModal(checkoutModal); openModal(cartModal); });
  closeCheckoutBtn.addEventListener('click', () => closeModal(checkoutModal));
  [cartModal, checkoutModal].forEach(modal=>{
    modal.addEventListener('click', (e)=>{ if(e.target === modal) closeModal(modal); });
  });
  document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape'){ closeModal(cartModal); closeModal(checkoutModal); }});
  checkoutForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    if(cart.length === 0){ alert('Your cart is empty.'); return; }
    const formData = new FormData(checkoutForm);
    const order = { items: cart, totals: calcTotals(), customer: Object.fromEntries(formData.entries()), placedAt: new Date().toISOString() };
    console.log('Order placed:', order);
    alert('Order placed successfully! (Demo)');
    clearCart();
    checkoutForm.reset();
    closeModal(checkoutModal);
  });
}

// Listeners
searchEl.addEventListener('input', debounce(applyFilters, 250));
categoryEl.addEventListener('change', applyFilters);
sortEl.addEventListener('change', applyFilters);

// Init
init();
wireModals();
