const API = 'http://127.0.0.1:8000';
let cart = {};      // { food_id: { name, price, qty } }
let menuData = [];  // full menu cache

// ─── PAGE NAV ──────────────────────────────────────────────────────────────
function switchPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  btn.classList.add('active');

  if (id === 'dashboard') loadDashboard();
  if (id === 'menu')      loadMenu();
  if (id === 'order')     loadOrderMenu();
  if (id === 'orders')    loadOrders();
}

// ─── TOAST ─────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ─── DASHBOARD ─────────────────────────────────────────────────────────────
async function loadDashboard() {
  // Stats from /dashboard endpoint
  try {
    const res  = await fetch(`${API}/dashboard`);
    const data = await res.json();
    document.getElementById('stat-items').textContent   = data.total_food   ?? '—';
    document.getElementById('stat-orders').textContent  = data.total_orders ?? '—';
    document.getElementById('stat-revenue').textContent = '₹' + (parseFloat(data.revenue) || 0).toLocaleString('en-IN');
  } catch {
    ['stat-items', 'stat-orders', 'stat-revenue'].forEach(id => document.getElementById(id).textContent = '—');
  }

  // Recent orders table — now shows customer_name
  try {
    const res    = await fetch(`${API}/view_orders`);
    const orders = await res.json();
    const tbody  = document.getElementById('recentOrdersTable');
    const recent = orders.slice(0, 5);

    if (!recent.length) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty"><div class="empty-icon">📋</div><p>No orders yet</p></div></td></tr>`;
      return;
    }

    tbody.innerHTML = recent.map(o => {
      const itemList = (o.items || []).map(i => `${i.food_name} ×${i.quantity}`).join(', ') || '—';
      const customer = o.customer_name || 'Guest';
      return `
        <tr>
          <td><span style="color:var(--muted);font-size:0.8rem;">#${o.order_id}</span></td>
          <td>
            <span style="font-weight:600">${customer}</span>
            ${o.phone ? `<br><span style="color:var(--muted);font-size:0.75rem;">${o.phone}</span>` : ''}
          </td>
          <td>${itemList}</td>
          <td style="color:var(--accent);font-weight:600">₹${parseFloat(o.total_price).toLocaleString('en-IN')}</td>
          <td><span class="pill pill-green">Paid</span></td>
        </tr>`;
    }).join('');
  } catch {
    document.getElementById('recentOrdersTable').innerHTML =
      `<tr><td colspan="5"><div class="empty"><div class="empty-icon">⚠️</div><p>Could not load orders</p></div></td></tr>`;
  }
}

// ─── ADD FOOD ──────────────────────────────────────────────────────────────
async function addFood() {
  const name         = document.getElementById('food_name').value.trim();
  const price        = document.getElementById('price').value;
  const availability = document.getElementById('availability').value;
  const category     = document.getElementById('category').value;

  if (!name || !price) { toast('Please fill in all fields', 'error'); return; }

  const btn     = document.getElementById('addBtn');
  const spinner = document.getElementById('addSpinner');
  btn.querySelector('span').textContent = 'Adding…';
  spinner.style.display   = 'block';
  btn.style.pointerEvents = 'none';

  try {
    const res  = await fetch(`${API}/add_food`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ food_name: name, price: parseFloat(price), availability, category })
    });
    const data = await res.json();
    toast(data.message || 'Food item added!');
    clearForm();
    loadMenu();
  } catch {
    toast('Failed to connect to server', 'error');
  } finally {
    btn.querySelector('span').textContent  = 'Add Item';
    spinner.style.display   = 'none';
    btn.style.pointerEvents = '';
  }
}

function clearForm() {
  ['food_name', 'price'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('availability').value = 'Available';
  document.getElementById('category').value     = 'Breakfast';
}

// ─── LOAD MENU TABLE ───────────────────────────────────────────────────────
async function loadMenu() {
  try {
    const res = await fetch(`${API}/view_food`);
    menuData  = await res.json();
    renderMenuTable(menuData);
  } catch {
    document.getElementById('menuTable').innerHTML =
      `<tr><td colspan="6"><div class="empty"><div class="empty-icon">⚠️</div><p>Could not load menu. Is the server running?</p></div></td></tr>`;
  }
}

function renderMenuTable(items) {
  const tbody = document.getElementById('menuTable');
  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty"><div class="empty-icon">🍽️</div><p>No food items added yet</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = items.map(item => `
    <tr>
      <td><span style="color:var(--muted);font-size:0.8rem;">#${item.food_id}</span></td>
      <td style="font-weight:500">${item.food_name}</td>
      <td style="color:var(--accent);font-weight:600">₹${item.price}</td>
      <td><span class="pill pill-orange">${item.category || '—'}</span></td>
      <td><span class="pill ${item.availability === 'Available' ? 'pill-green' : 'pill-red'}">${item.availability}</span></td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteFood(${item.food_id})">Delete</button></td>
    </tr>
  `).join('');
}

// ─── DELETE FOOD ───────────────────────────────────────────────────────────
async function deleteFood(id) {
  if (!confirm('Remove this item from the menu?')) return;
  try {
    const res  = await fetch(`${API}/delete_food/${id}`, { method: 'DELETE' });
    const data = await res.json();
    toast(data.message || 'Item deleted');
    loadMenu();
  } catch {
    toast('Failed to delete item', 'error');
  }
}

// ─── ORDER PAGE — FOOD CARDS ───────────────────────────────────────────────
async function loadOrderMenu() {
  try {
    const res = await fetch(`${API}/view_food`);
    menuData  = await res.json();
    renderFoodCards(menuData);
  } catch {
    document.getElementById('menuGrid').innerHTML =
      `<div class="empty"><div class="empty-icon">⚠️</div><p>Server not available</p></div>`;
  }
}

function renderFoodCards(items) {
  const grid = document.getElementById('menuGrid');
  if (!items.length) {
    grid.innerHTML = `<div class="empty"><div class="empty-icon">😔</div><p>No items on the menu</p></div>`;
    return;
  }
  grid.innerHTML = items.map(item => `
    <div class="food-card ${item.availability !== 'Available' ? 'unavailable' : ''}"
         onclick="addToCart(${item.food_id}, '${item.food_name.replace(/'/g, "\\'")}', ${item.price})">
      <div class="food-card-add">+</div>
      <div class="food-card-name">${item.food_name}</div>
      <div style="font-size:0.7rem;color:var(--muted);margin-bottom:8px;">${item.category || ''}</div>
      <div class="food-card-price">₹${item.price} <span>per item</span></div>
      ${item.availability !== 'Available' ? '<div style="font-size:0.7rem;color:var(--red);margin-top:6px;">Not Available</div>' : ''}
    </div>
  `).join('');
}

function filterFoodCards() {
  const q = document.getElementById('searchMenu').value.toLowerCase();
  renderFoodCards(menuData.filter(i => i.food_name.toLowerCase().includes(q)));
}

// ─── CART ──────────────────────────────────────────────────────────────────
function addToCart(id, name, price) {
  if (cart[id]) { cart[id].qty++; }
  else          { cart[id] = { name, price, qty: 1 }; }
  renderCart();
  toast(`${name} added to cart`);
}

function changeQty(id, delta) {
  if (!cart[id]) return;
  cart[id].qty += delta;
  if (cart[id].qty <= 0) delete cart[id];
  renderCart();
}

function clearCart() {
  cart = {};
  renderCart();
}

function renderCart() {
  const ids = Object.keys(cart);
  document.getElementById('cartCount').textContent = ids.reduce((s, k) => s + cart[k].qty, 0);

  if (!ids.length) {
    document.getElementById('cartItems').innerHTML =
      `<div class="empty" style="padding:30px 0"><div class="empty-icon">🛒</div><p>No items added</p></div>`;
    document.getElementById('cartTotal').textContent = '₹0';
    return;
  }

  let total = 0;
  document.getElementById('cartItems').innerHTML = ids.map(id => {
    const item = cart[id];
    const sub  = item.price * item.qty;
    total += sub;
    return `
      <div class="cart-item">
        <div class="cart-item-name">${item.name}</div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${id}, -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${id}, 1)">+</button>
        </div>
        <div class="cart-item-price">₹${sub}</div>
      </div>`;
  }).join('');

  document.getElementById('cartTotal').textContent = `₹${total}`;
}

// ─── PLACE ORDER ───────────────────────────────────────────────────────────
// POST /place_order
// Body: { customer_name, phone, items: [{ f_name, price, quantity }], total_price }
async function placeOrder() {
  const ids           = Object.keys(cart);
  const customer_name = document.getElementById('cust_name').value.trim();
  const phone         = document.getElementById('cust_phone').value.trim();

  if (!customer_name) { toast('Please enter customer name', 'error'); return; }
  if (!ids.length)    { toast('Add items to cart first', 'error'); return; }

  const total_price = ids.reduce((s, id) => s + cart[id].price * cart[id].qty, 0);
  const items = ids.map(id => ({
    f_name:   cart[id].name,
    price:    cart[id].price,
    quantity: cart[id].qty
  }));

  try {
    const res = await fetch(`${API}/place_order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_name, phone, items, total_price })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast(err.message || `Server error: ${res.status}`, 'error');
      return;
    }

    const data = await res.json();
    toast(data.message || 'Order placed successfully!');
    clearCart();
    document.getElementById('cust_name').value  = '';
    document.getElementById('cust_phone').value = '';
    loadDashboard();
  } catch (e) {
    console.error(e);
    toast('Failed to place order — is the server running?', 'error');
  }
}

// ─── VIEW ORDERS ───────────────────────────────────────────────────────────
async function loadOrders() {
  try {
    const res    = await fetch(`${API}/view_orders`);
    const orders = await res.json();
    renderOrdersTable(orders);
  } catch {
    document.getElementById('ordersTable').innerHTML =
      `<tr><td colspan="5"><div class="empty"><div class="empty-icon">⚠️</div><p>Could not load orders</p></div></td></tr>`;
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('ordersTable');
  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty"><div class="empty-icon">📦</div><p>No orders yet</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => {
    const itemList = (o.items || []).map(i =>
      `<span style="display:block">${i.food_name} ×${i.quantity}
       <span style="color:var(--muted);font-size:0.78rem;">(₹${i.price} each)</span></span>`
    ).join('') || '—';

    const customer = o.customer_name || 'Guest';

    return `
      <tr>
        <td><span style="color:var(--muted);font-size:0.8rem;">#${o.order_id}</span></td>
        <td>
          <span style="font-weight:600">${customer}</span>
          ${o.phone ? `<br><span style="color:var(--muted);font-size:0.75rem;">${o.phone}</span>` : ''}
        </td>
        <td>${itemList}</td>
        <td style="color:var(--accent);font-weight:600;white-space:nowrap">₹${parseFloat(o.total_price).toLocaleString('en-IN')}</td>
        <td><span class="pill pill-green">Paid</span></td>
      </tr>`;
  }).join('');
}

// ─── INIT ──────────────────────────────────────────────────────────────────
loadDashboard();