/* ============================================================
   IronIc Gym — app behaviour
   Demo only: accounts, cart and orders live in localStorage.
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- storage ---------------- */
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(`ironic.${key}`);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`ironic.${key}`, JSON.stringify(value));
    } catch (error) {
      /* storage unavailable — run in memory */
    }
  },
  del(key) {
    try {
      localStorage.removeItem(`ironic.${key}`);
    } catch (error) {
      /* ignore */
    }
  },
};

const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(value).trim());
const initialsOf = (name) =>
  String(name || 'IG')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();

/* ---------------- toasts ---------------- */
const toastHost = $('#toasts');
function toast(message, tone = '') {
  if (!toastHost) return;
  const el = document.createElement('div');
  el.className = `toast${tone ? ` toast--${tone}` : ''}`;
  el.textContent = message;
  toastHost.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

/* ============================================================
   THEME
   ============================================================ */
const root = document.documentElement;
function applyTheme(theme) {
  root.dataset.theme = theme;
  const btn = $('#themeToggle');
  if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  store.set('theme', theme);
}
applyTheme(store.get('theme', 'dark') === 'light' ? 'light' : 'dark');
$('#themeToggle')?.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
$('#footerTheme')?.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ============================================================
   OVERLAY PLUMBING
   ============================================================ */
const OVERLAY_SELECTOR = '.modal, .drawer, .overlay, .lightbox';
function syncLock() {
  const anyOpen = $$(OVERLAY_SELECTOR).some((el) => !el.hidden);
  document.body.classList.toggle('is-locked', anyOpen);
}
function openModal(id) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return;
  el.hidden = false;
  syncLock();
  const focusable =
    el.querySelector('input:not([type=hidden]):not([type=checkbox]), select, textarea') || el.querySelector('button');
  setTimeout(() => focusable?.focus({ preventScroll: true }), 60);
}
function closeModal(el) {
  const node = typeof el === 'string' ? document.getElementById(el) : el;
  if (!node) return;
  node.hidden = true;
  syncLock();
}
$$(OVERLAY_SELECTOR).forEach((overlay) => {
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeModal(overlay);
  });
});
$$('[data-close-modal]').forEach((btn) =>
  btn.addEventListener('click', () => closeModal(btn.closest('.modal')))
);

/* ============================================================
   NAV
   ============================================================ */
const navShell = $('#navShell');
const navToggle = $('#navToggle');
const mobileNav = $('#mobileNav');

const onScroll = () => navShell?.classList.toggle('is-stuck', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

function setMobileNav(open) {
  if (!mobileNav || !navToggle) return;
  mobileNav.hidden = !open;
  navToggle.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
navToggle?.addEventListener('click', () => setMobileNav(mobileNav.hidden));
$$('[data-mobile-link]').forEach((link) => link.addEventListener('click', () => setMobileNav(false)));

/* scroll spy */
const navLinks = $$('.nav-links a[data-nav]');
const spyTargets = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
if ('IntersectionObserver' in window && spyTargets.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) =>
          link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`)
        );
      });
    },
    { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
  );
  spyTargets.forEach((section) => spy.observe(section));
}

/* ============================================================
   PRODUCTS
   ============================================================ */
const PRODUCTS = [
  {
    id: 'pre',
    name: 'Ironic Pre-Workout',
    desc: '300 g · blue raspberry · 30 servings. Tastes like a slushie, hits like a truck.',
    price: 1499,
    old: 1899,
    img: 'assets/product-preworkout.jpg',
    badge: 'Best seller',
  },
  {
    id: 'db20',
    name: 'Hex Dumbbell · 20 kg',
    desc: 'Rubber-coated hex head, knurled chrome handle. Sold singly, re-rack it yourself.',
    price: 3999,
    old: null,
    img: 'assets/gallery-dumbbells.jpg',
    badge: '',
  },
  {
    id: 'tee',
    name: '“Stay Ironic” Tee',
    desc: '240 GSM combed cotton, oversized unisex fit. Quietly smug, very comfortable.',
    price: 899,
    old: 1199,
    img: 'assets/product-tee.jpg',
    badge: 'New drop',
  },
  {
    id: 'kb16',
    name: 'Kettlebell · 16 kg',
    desc: 'Single-cast powder-coated bell with a wide handle for swings and carries.',
    price: 2499,
    old: null,
    img: 'assets/gallery-kettlebell.jpg',
    badge: '',
  },
];

const productById = (id) => PRODUCTS.find((product) => product.id === id);

function renderProducts() {
  const grid = $('#productGrid');
  if (!grid) return;
  grid.innerHTML = PRODUCTS.map(
    (product) => `
    <article class="product-card tilt reveal">
      <div class="product-media">
        <img src="${product.img}" alt="${product.name}" loading="lazy">
        ${product.badge ? `<span class="badge">${product.badge}</span>` : ''}
      </div>
      <div class="product-body">
        <h3>${product.name}</h3>
        <p>${product.desc}</p>
        <div class="product-foot">
          <div class="price">${money(product.price)}${product.old ? `<s>${money(product.old)}</s>` : ''}</div>
          <button class="btn btn-primary btn-sm" type="button" data-add="${product.id}">Add to cart</button>
        </div>
      </div>
    </article>`
  ).join('');
}

/* ============================================================
   CART
   ============================================================ */
let cart = store.get('cart', []).filter((line) => productById(line.id));
let session = store.get('session', null);

const cartCountEl = $('#cartCount');
const cartDrawer = $('#cartDrawer');

function cartTotals() {
  const subtotal = cart.reduce((sum, line) => sum + productById(line.id).price * line.qty, 0);
  const discount = session ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal === 0 || subtotal >= 2000 ? 0 : 99;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function saveCart() {
  store.set('cart', cart);
  renderCart();
}

function addToCart(id) {
  const product = productById(id);
  if (!product) return;
  const line = cart.find((item) => item.id === id);
  if (line) line.qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart();
  toast(`${product.name} added to your cart`, 'ok');
  cartCountEl?.classList.remove('is-bump');
  requestAnimationFrame(() => cartCountEl?.classList.add('is-bump'));
}

function changeQty(id, delta) {
  const line = cart.find((item) => item.id === id);
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) cart = cart.filter((item) => item.id !== id);
  saveCart();
}

function removeLine(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
}

function renderCart() {
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  if (cartCountEl) cartCountEl.textContent = String(count);
  const label = $('#cartQtyLabel');
  if (label) label.textContent = `(${count})`;

  const totals = cartTotals();
  const itemsHost = $('#cartItems');
  if (itemsHost) {
    if (!cart.length) {
      itemsHost.innerHTML = `
        <div class="cart-empty">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 4h2.2l2.4 11.2h10.1L20 7H6"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>
          <p>Nothing in here yet.<br>Chalk, kettlebells and the tee are waiting.</p>
          <button class="btn btn-ghost btn-sm" type="button" data-close-cart>Browse the shop</button>
        </div>`;
    } else {
      itemsHost.innerHTML = cart
        .map((line) => {
          const product = productById(line.id);
          return `
          <div class="cart-item">
            <img src="${product.img}" alt="${product.name}">
            <div class="cart-item-info">
              <strong>${product.name}</strong>
              <em>${money(product.price)} each</em>
              <div class="cart-item-row">
                <div class="qty">
                  <button type="button" data-qty="${product.id}" data-delta="-1" aria-label="Decrease quantity">−</button>
                  <span>${line.qty}</span>
                  <button type="button" data-qty="${product.id}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>
                <button class="cart-remove" type="button" data-remove="${product.id}">Remove</button>
              </div>
            </div>
            <strong>${money(product.price * line.qty)}</strong>
          </div>`;
        })
        .join('');
    }
  }

  if ($('#cartSubtotal')) $('#cartSubtotal').textContent = money(totals.subtotal);
  if ($('#cartShipping')) $('#cartShipping').textContent = totals.subtotal === 0 ? '—' : totals.shipping === 0 ? 'Free' : money(totals.shipping);
  if ($('#cartTotal')) $('#cartTotal').textContent = money(totals.total);
  const checkoutBtn = $('#checkoutBtn');
  if (checkoutBtn) {
    checkoutBtn.disabled = cart.length === 0;
    checkoutBtn.textContent = cart.length ? `Checkout · ${money(totals.total)}` : 'Cart is empty';
  }
}

$('#cartBtn')?.addEventListener('click', () => {
  cartDrawer.hidden = false;
  $('#cartBtn')?.setAttribute('aria-expanded', 'true');
  syncLock();
  renderCart();
});
$$('[data-close-cart]').forEach((btn) =>
  btn.addEventListener('click', () => {
    cartDrawer.hidden = true;
    $('#cartBtn')?.setAttribute('aria-expanded', 'false');
    syncLock();
  })
);

document.addEventListener('click', (event) => {
  const add = event.target.closest('[data-add]');
  if (add) {
    addToCart(add.dataset.add);
    return;
  }
  const qty = event.target.closest('[data-qty]');
  if (qty) {
    changeQty(qty.dataset.qty, Number(qty.dataset.delta));
    return;
  }
  const remove = event.target.closest('[data-remove]');
  if (remove) removeLine(remove.dataset.remove);
});

/* ============================================================
   AUTH + PROFILE + DASHBOARD
   ============================================================ */
function hashPassword(value) {
  let hash = 2166136261;
  const input = `ironic:${value}`;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function setFieldError(input, message) {
  if (!input) return;
  const field = input.closest('.field, .checkline');
  field?.classList.toggle('has-error', Boolean(message));
  const errorEl = document.querySelector(`[data-error-for="${input.id}"]`);
  if (errorEl) errorEl.textContent = message || '';
}
function clearErrors(form) {
  $$('[data-error-for]', form).forEach((el) => {
    el.textContent = '';
  });
  $$('.has-error', form).forEach((el) => el.classList.remove('has-error'));
}

function paintSession() {
  const loginBtn = $('#loginBtn');
  const chip = $('#accountChip');
  if (session) {
    if (loginBtn) loginBtn.hidden = true;
    if (chip) chip.hidden = false;
    const name = $('#accountName');
    if (name) name.textContent = session.name.split(' ')[0];
    const initials = $('#avatarInitials');
    if (initials) initials.textContent = initialsOf(session.name);
  } else {
    if (loginBtn) loginBtn.hidden = false;
    if (chip) chip.hidden = true;
  }
  renderCart();
}

function openAuth(mode = 'login') {
  openModal('authModal');
  switchAuthTab(mode);
  clearErrors($('#loginForm'));
  clearErrors($('#signupForm'));
}

function switchAuthTab(mode) {
  const loginTab = $('[data-auth-tab="login"]');
  const signupTab = $('[data-auth-tab="signup"]');
  $$('.tab').forEach((tab) => {
    const active = tab.dataset.authTab === mode;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  if (loginTab) loginTab.setAttribute('aria-selected', String(mode === 'login'));
  if (signupTab) signupTab.setAttribute('aria-selected', String(mode === 'signup'));
  if ($('#loginForm')) $('#loginForm').hidden = mode !== 'login';
  if ($('#signupForm')) $('#signupForm').hidden = mode !== 'signup';
  if ($('#authTitle')) $('#authTitle').textContent = mode === 'signup' ? 'Welcome to the iron side.' : 'Welcome back, lifter.';
}

document.addEventListener('click', (event) => {
  const opener = event.target.closest('[data-open-auth]');
  if (opener) {
    event.preventDefault();
    openAuth(opener.dataset.openAuth || 'login');
    return;
  }
  const tab = event.target.closest('[data-auth-tab]');
  if (tab) {
    event.preventDefault();
    switchAuthTab(tab.dataset.authTab);
  }
});

$('#signupForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);
  const name = $('#signupName');
  const email = $('#signupEmail');
  const password = $('#signupPassword');
  const terms = $('#signupTerms');
  let valid = true;

  if (name.value.trim().length < 2) {
    setFieldError(name, 'Tell us your name — at least 2 characters.');
    valid = false;
  }
  if (!emailOk(email.value)) {
    setFieldError(email, 'That email doesn’t look right. Try again?');
    valid = false;
  }
  if (password.value.length < 8) {
    setFieldError(password, 'Passwords need at least 8 characters.');
    valid = false;
  }
  if (!terms.checked) {
    setFieldError(terms, 'Tick the box so we can set up your trial.');
    valid = false;
  }
  if (!valid) return;

  const accounts = store.get('accounts', []);
  if (accounts.some((account) => account.email.toLowerCase() === email.value.trim().toLowerCase())) {
    setFieldError(email, 'An account already exists with this email — log in instead.');
    return;
  }

  const account = {
    name: name.value.trim(),
    email: email.value.trim(),
    hash: hashPassword(password.value),
    plan: $('#signupPlan')?.value || 'Floor',
    joined: new Date().toISOString(),
  };
  accounts.push(account);
  store.set('accounts', accounts);
  session = { name: account.name, email: account.email, plan: account.plan, joined: account.joined };
  store.set('session', session);
  paintSession();
  form.reset();
  closeModal('authModal');
  toast(`Welcome to IronIc, ${account.name.split(' ')[0]}. Trial started.`, 'ok');
  addNotification('Trial started', `Your 7-day ${account.plan} trial is active. First assessment on the house.`);
});

$('#loginForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);
  const email = $('#loginEmail');
  const password = $('#loginPassword');
  let valid = true;

  if (!emailOk(email.value)) {
    setFieldError(email, 'Enter the email you signed up with.');
    valid = false;
  }
  if (password.value.length < 8) {
    setFieldError(password, 'Password must be at least 8 characters.');
    valid = false;
  }
  if (!valid) return;

  const accounts = store.get('accounts', []);
  const account = accounts.find((item) => item.email.toLowerCase() === email.value.trim().toLowerCase());
  if (!account) {
    setFieldError(email, 'No account on this browser with that email. Sign up first.');
    return;
  }
  if (account.hash !== hashPassword(password.value)) {
    setFieldError(password, 'Wrong password. Try again.');
    return;
  }

  session = { name: account.name, email: account.email, plan: account.plan, joined: account.joined };
  store.set('session', session);
  paintSession();
  form.reset();
  closeModal('authModal');
  toast(`Logged in. Go lift something, ${account.name.split(' ')[0]}.`, 'ok');
});

function openProfile() {
  if (!session) {
    openAuth('login');
    return;
  }
  const nameParts = session.name.split(' ');
  if ($('#profileName')) $('#profileName').textContent = session.name;
  if ($('#profileEmail')) $('#profileEmail').textContent = session.email;
  if ($('#profilePlan')) $('#profilePlan').textContent = `${session.plan} plan`;
  if ($('#profileSince'))
    $('#profileSince').textContent = new Date(session.joined).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
  if ($('#profileInitials')) $('#profileInitials').textContent = initialsOf(nameParts.join(' '));
  openModal('profileModal');
}

$('#accountChip')?.addEventListener('click', openProfile);
$('#profileModal')?.addEventListener('click', (event) => {
  if (event.target.closest('#logoutBtn')) {
    session = null;
    store.del('session');
    paintSession();
    closeModal('profileModal');
    toast('Logged out. Your cart is still here.', '');
  }
});

$('#openDashboard')?.addEventListener('click', () => {
  if (!session) return;
  closeModal('profileModal');
  if ($('#dashName')) $('#dashName').textContent = session.name.split(' ')[0];
  openModal('dashModal');
  $$('#dashBars span').forEach((bar, index) => {
    bar.style.height = '0%';
    setTimeout(() => {
      bar.style.height = ['52%', '68%', '44%', '79%', '63%', '91%', '74%'][index];
    }, 90 + index * 60);
  });
});

paintSession();

/* ============================================================
   NOTIFICATIONS
   ============================================================ */
const DEFAULT_NOTIFS = [
  { id: 'n1', title: 'Welcome to IronIc', body: 'Your free assessment is waiting. Walk in any day after 7am.', time: 'Today' },
  { id: 'n2', title: 'New class: Strength 101', body: 'Mon / Wed / Fri at 6am with Coach Adi. Six spots per class.', time: 'Yesterday' },
  { id: 'n3', title: 'Shop drop: “Stay Ironic” tee', body: 'Members get 10% off automatically at checkout.', time: '2 days ago' },
];

let notifications = store.get('notifs', null);
if (!Array.isArray(notifications)) {
  notifications = DEFAULT_NOTIFS;
  store.set('notifs', notifications);
}

function renderNotifications() {
  const list = $('#notifList');
  const dot = $('#notifDot');
  if (dot) dot.hidden = notifications.length === 0;
  if (!list) return;
  if (!notifications.length) {
    list.innerHTML = '<li class="notif-empty">You’re all caught up. Go lift.</li>';
    return;
  }
  list.innerHTML = notifications
    .map(
      (item) => `<li><span class="n-dot"></span><div><strong>${item.title}</strong>${item.body}<br><em style="opacity:.65">${item.time}</em></div></li>`
    )
    .join('');
}

function addNotification(title, body) {
  notifications.unshift({ id: `n${Date.now()}`, title, body, time: 'Just now' });
  notifications = notifications.slice(0, 10);
  store.set('notifs', notifications);
  renderNotifications();
}

$('#notifBtn')?.addEventListener('click', (event) => {
  event.stopPropagation();
  const panel = $('#notifPanel');
  if (!panel) return;
  panel.hidden = !panel.hidden;
  $('#notifBtn').setAttribute('aria-expanded', String(!panel.hidden));
});
$('#notifClear')?.addEventListener('click', () => {
  notifications = [];
  store.set('notifs', notifications);
  renderNotifications();
  toast('Notifications cleared');
});
document.addEventListener('click', (event) => {
  const panel = $('#notifPanel');
  if (!panel || panel.hidden) return;
  if (!event.target.closest('#notifPanel') && !event.target.closest('#notifBtn')) {
    panel.hidden = true;
    $('#notifBtn')?.setAttribute('aria-expanded', 'false');
  }
});
renderNotifications();

/* ============================================================
   SEARCH
   ============================================================ */
const SEARCH_INDEX = [
  { group: 'Sections', title: 'About IronIc Gym', desc: '8,200 sq ft strength club in Indiranagar, founded 2019, 18 coaches.', target: '#about' },
  { group: 'Sections', title: 'Facilities & features', desc: '24/7 access, 3D form-check, sauna, cold plunge, guest passes, member app.', target: '#features' },
  { group: 'Sections', title: 'Member reviews', desc: '4.9 stars from 1,240 members. Strength, boxing and recovery stories.', target: '#testimonials' },
  { group: 'Sections', title: 'Gallery', desc: 'Look around the strength floor, dumbbell wall, kettlebell corner and boxing bay.', target: '#gallery' },
  { group: 'Sections', title: 'Contact & address', desc: 'Unit 7, Ironworks Lane, Indiranagar, Bengaluru 560038. Open 24/7 for members.', target: '#contact' },
  { group: 'Services', title: 'Strength coaching', desc: '1:1 barbell coaching for squat, bench, deadlift and press. From ₹4,200/month.', target: '#services' },
  { group: 'Services', title: 'Hypertrophy lab', desc: 'Four-day upper/lower splits with tracked volume. From ₹3,600/month.', target: '#services' },
  { group: 'Services', title: 'Boxing & conditioning', desc: 'Bag work, footwork and conditioning circuits, 45 minutes. From ₹2,900/month.', target: '#services' },
  { group: 'Services', title: 'Mobility & recovery', desc: 'Guided stretch, sauna and compression sessions. From ₹1,800/month.', target: '#services' },
  { group: 'Services', title: 'Nutrition coaching', desc: 'Food-first plans with monthly check-ins. From ₹2,400/month.', target: '#services' },
  { group: 'Services', title: 'Small-group classes', desc: 'Six people, one coach, 32 classes a week. From ₹2,400/month.', target: '#services' },
  { group: 'Shop', title: 'Ironic Pre-Workout', desc: '300 g blue raspberry, 30 servings. ₹1,499.', target: '#products', product: 'pre' },
  { group: 'Shop', title: 'Hex Dumbbell 20 kg', desc: 'Rubber-coated hex head with knurled chrome handle. ₹3,999.', target: '#products', product: 'db20' },
  { group: 'Shop', title: '“Stay Ironic” Tee', desc: '240 GSM oversized unisex tee. ₹899.', target: '#products', product: 'tee' },
  { group: 'Shop', title: 'Kettlebell 16 kg', desc: 'Single-cast powder-coated kettlebell. ₹2,499.', target: '#products', product: 'kb16' },
  { group: 'FAQ', title: 'Membership price', desc: 'Floor plan ₹2,400/month. Coached from ₹3,600. No joining fee, no lock-in.', target: '#faq' },
  { group: 'FAQ', title: 'Opening hours', desc: '24/7 for members. Staffed 5:30am–10pm weekdays, 7am–7pm weekends.', target: '#faq' },
  { group: 'FAQ', title: 'Beginners welcome', desc: 'Free 45-minute assessment plus a two-week starter programme.', target: '#faq' },
  { group: 'FAQ', title: 'Freeze or cancel', desc: 'Pause up to 8 weeks a year or cancel in two taps from your dashboard.', target: '#faq' },
  { group: 'FAQ', title: 'Parking & showers', desc: '12 two-wheeler and 6 car spots, 8 showers with towels included.', target: '#faq' },
];

const searchOverlay = $('#searchOverlay');
const searchInput = $('#searchInput');
const searchResults = $('#searchResults');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function highlight(text, query) {
  const safe = escapeHtml(text);
  if (!query) return safe;
  return safe.replace(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>');
}

function renderSearch(query) {
  const q = query.trim().toLowerCase();
  if (!searchResults) return;
  if (!q) {
    searchResults.innerHTML = `<p class="search-hint">Try “membership”, “dumbbell”, “boxing”, “hours” or “parking”.</p>`;
    return;
  }
  const hits = SEARCH_INDEX.filter(
    (item) => item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
  ).slice(0, 9);

  if (!hits.length) {
    searchResults.innerHTML = `<p class="search-empty">Nothing for “${escapeHtml(query)}”. Try “membership”, “boxing” or “parking”.</p>`;
    return;
  }
  let html = '';
  let lastGroup = '';
  hits.forEach((hit, index) => {
    if (hit.group !== lastGroup) {
      html += `<p class="search-group-label">${escapeHtml(hit.group)}</p>`;
      lastGroup = hit.group;
    }
    html += `
      <button class="search-result${index === 0 ? ' is-first' : ''}" type="button" data-search-target="${hit.target}" data-search-product="${hit.product || ''}">
        <span class="sr-ico">${escapeHtml(hit.group[0])}</span>
        <span><strong>${highlight(hit.title, query)}</strong><em>${highlight(hit.desc, query)}</em></span>
      </button>`;
  });
  searchResults.innerHTML = html;
}

function openSearch() {
  if (!searchOverlay) return;
  searchOverlay.hidden = false;
  syncLock();
  renderSearch(searchInput.value || '');
  setTimeout(() => searchInput.focus(), 40);
}
function closeSearch() {
  if (!searchOverlay) return;
  searchOverlay.hidden = true;
  syncLock();
}

$('#searchBtn')?.addEventListener('click', openSearch);
$('#searchClose')?.addEventListener('click', closeSearch);
searchInput?.addEventListener('input', (event) => renderSearch(event.target.value));
searchInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    const first = $('.search-result', searchResults);
    if (first) first.click();
  }
});
searchResults?.addEventListener('click', (event) => {
  const result = event.target.closest('[data-search-target]');
  if (!result) return;
  const target = document.querySelector(result.dataset.searchTarget);
  closeSearch();
  if (!target) return;
  window.scrollTo({ top: target.offsetTop - 84, behavior: REDUCED ? 'auto' : 'smooth' });
  const productId = result.dataset.searchProduct;
  if (productId) {
    setTimeout(() => {
      const card = $(`[data-add="${productId}"]`)?.closest('.product-card');
      card?.animate(
        [
          { boxShadow: '0 0 0 0 rgba(255,90,31,0)' },
          { boxShadow: '0 0 0 3px rgba(255,90,31,.65)' },
          { boxShadow: '0 0 0 0 rgba(255,90,31,0)' },
        ],
        { duration: 1600, easing: 'ease-out' }
      );
    }, 500);
  }
});

document.addEventListener('keydown', (event) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '');
  if ((event.key === '/' && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
    event.preventDefault();
    openSearch();
    return;
  }
  if (event.key !== 'Escape') return;
  if (!$('#lightbox')?.hidden) return closeLightbox();
  if (!searchOverlay?.hidden) return closeSearch();
  if (!cartDrawer?.hidden) {
    cartDrawer.hidden = true;
    $('#cartBtn')?.setAttribute('aria-expanded', 'false');
    syncLock();
    return;
  }
  if (!$('#notifPanel')?.hidden) {
    $('#notifPanel').hidden = true;
    return;
  }
  if (mobileNav && !mobileNav.hidden) return setMobileNav(false);
  const open = $$('.modal').find((modal) => !modal.hidden);
  if (open) closeModal(open);
});

/* ============================================================
   CONTACT + NEWSLETTER VALIDATION
   ============================================================ */
function validateContact(event) {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);
  const name = $('#contactName');
  const email = $('#contactEmail');
  const message = $('#contactMessage');
  const consent = $('#contactConsent');
  let valid = true;

  if (name.value.trim().length < 2) {
    setFieldError(name, 'Please add your name.');
    valid = false;
  }
  if (!emailOk(email.value)) {
    setFieldError(email, 'Enter a valid email so we can reply.');
    valid = false;
  }
  if (message.value.trim().length < 10) {
    setFieldError(message, 'A little more detail helps — at least 10 characters.');
    valid = false;
  }
  if (!consent.checked) {
    setFieldError(consent, 'We need your okay to get back to you.');
    valid = false;
  }
  if (!valid) {
    toast('Check the highlighted fields.', 'err');
    return;
  }

  const requester = name.value.trim();
  const success = $('#contactSuccess');
  if (success) success.hidden = false;
  form.reset();
  toast('Request sent — we’ll be in touch within a day.', 'ok');
  addNotification('Trial request received', `We’ve got ${requester}’s request and will reply by email.`);
}
$('#contactForm')?.addEventListener('submit', validateContact);

$('#newsForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);
  const email = $('#newsEmail');
  if (!emailOk(email.value)) {
    setFieldError(email, 'That email doesn’t look right.');
    return;
  }
  toast('You’re on the list. Friday mornings, no spam.', 'ok');
  form.reset();
});

/* ============================================================
   CHECKOUT (demo payment)
   ============================================================ */
const checkoutModal = $('#checkoutModal');

function luhnValid(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function openCheckout() {
  if (!cart.length) return;
  closeModal('cartDrawer');
  const totals = cartTotals();
  if ($('#payTotal')) $('#payTotal').textContent = money(totals.total);
  if ($('#checkoutView')) $('#checkoutView').hidden = false;
  if ($('#payDone')) $('#payDone').hidden = true;
  if (session) {
    if ($('#payName') && !$('#payName').value) $('#payName').value = session.name;
    if ($('#payEmail') && !$('#payEmail').value) $('#payEmail').value = session.email;
  }
  openModal(checkoutModal);
}

$('#checkoutBtn')?.addEventListener('click', openCheckout);

$('#payCard')?.addEventListener('input', (event) => {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 19);
  event.target.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
});
$('#payExp')?.addEventListener('input', (event) => {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
  event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});
$('#payCvc')?.addEventListener('input', (event) => {
  event.target.value = event.target.value.replace(/\D/g, '').slice(0, 4);
});

$('#checkoutForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);
  const name = $('#payName');
  const email = $('#payEmail');
  const card = $('#payCard');
  const exp = $('#payExp');
  const cvc = $('#payCvc');
  let valid = true;

  if (name.value.trim().length < 2) {
    setFieldError(name, 'Add the name on the card.');
    valid = false;
  }
  if (!emailOk(email.value)) {
    setFieldError(email, 'We need a valid email for the receipt.');
    valid = false;
  }
  if (!luhnValid(card.value)) {
    setFieldError(card, 'That card number doesn’t check out.');
    valid = false;
  }
  const expMatch = exp.value.match(/^(\d{2})\/(\d{2})$/);
  if (!expMatch || Number(expMatch[1]) < 1 || Number(expMatch[1]) > 12) {
    setFieldError(exp, 'Use MM/YY.');
    valid = false;
  } else {
    const month = Number(expMatch[1]);
    const year = 2000 + Number(expMatch[2]);
    const now = new Date();
    const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
    if (expired) {
      setFieldError(exp, 'That card has expired.');
      valid = false;
    }
  }
  if (!/^\d{3,4}$/.test(cvc.value)) {
    setFieldError(cvc, '3 or 4 digits.');
    valid = false;
  }
  if (!valid) return;

  const submit = $('#paySubmit');
  submit.disabled = true;
  submit.textContent = 'Talking to the bank…';
  setTimeout(() => {
    const orderId = `IG-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    if ($('#orderId')) $('#orderId').textContent = orderId;
    if ($('#checkoutView')) $('#checkoutView').hidden = true;
    if ($('#payDone')) $('#payDone').hidden = false;
    submit.disabled = false;
    submit.textContent = 'Pay now';
    form.reset();
    cart = [];
    saveCart();
    addNotification('Order placed', `Order ${orderId} confirmed. Demo only — no money moved.`);
    toast('Order placed — demo checkout, nothing charged.', 'ok');
  }, 1200);
});

/* ============================================================
   LIGHTBOX
   ============================================================ */
const lightbox = $('#lightbox');
function openLightbox(src, caption) {
  if (!lightbox) return;
  const img = $('#lightboxImg');
  if (img) {
    img.src = src;
    img.alt = caption || 'IronIc Gym photo';
  }
  if ($('#lightboxCaption')) $('#lightboxCaption').textContent = caption || '';
  lightbox.hidden = false;
  syncLock();
}
function closeLightbox() {
  if (!lightbox) return;
  lightbox.hidden = true;
  syncLock();
}
$$('[data-lightbox]').forEach((tile) =>
  tile.addEventListener('click', () => openLightbox(tile.dataset.lightbox, tile.dataset.caption))
);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
$('.lightbox-close')?.addEventListener('click', closeLightbox);

/* ============================================================
   CHAT BOT
   ============================================================ */
const chat = $('#chatWidget');
const chatPanel = $('#chatPanel');
const chatLog = $('#chatLog');
const chatToggle = $('#chatToggle');
let chatGreeted = false;

function chatMessage(text, who = 'bot') {
  if (!chatLog) return null;
  const el = document.createElement('div');
  el.className = `msg msg--${who}`;
  el.textContent = text;
  chatLog.appendChild(el);
  chatLog.scrollTop = chatLog.scrollHeight;
  return el;
}

function botAnswer(raw) {
  const text = raw.toLowerCase();
  if (/(price|cost|fee|membership|plan|₹|rupee)/.test(text)) {
    return 'Membership is ₹2,400/month for the full floor (24/7 access, sauna, 2 guest passes).\n\nCoached programmes start at ₹3,600 and 1:1 strength coaching is ₹4,200. No joining fee, no lock-in.';
  }
  if (/(hour|open|close|time|timing)/.test(text)) {
    return 'Members get in 24/7 with smart access. Staffed hours are 5:30am–10pm on weekdays and 7am–7pm on weekends. Classes run 6am–8pm, Mon–Sat.';
  }
  if (/(trial|book|tour|visit|join|start)/.test(text)) {
    return 'Free 7-day trial, no card needed. Hit “Start 7-day free trial" up top, or send the contact form below and we’ll book your assessment.';
  }
  if (/(coach|trainer|staff|who)/.test(text)) {
    return '18 certified coaches, and every strength class runs at 1:6 or better. Coach Adi handles Strength 101, Coach Neha runs boxing, and Coach Vik handles the 5am crowd.';
  }
  if (/(box|class|schedule|timetable|conditioning)/.test(text)) {
    return '32 classes a week: Strength 101, kettlebell circuits, boxing conditioning and mobility. Six people max per class, book from your dashboard up to 7 days ahead.';
  }
  if (/(park|location|address|where|reach)/.test(text)) {
    return 'Unit 7, Ironworks Lane, Indiranagar, Bengaluru 560038. 12 two-wheeler spots, 6 car spots, overflow parking next door after 7pm.';
  }
  if (/(shop|buy|order|card|refund|shipping|delivery)/.test(text)) {
    return 'Everything in the shop ships free over ₹2,000 and returns within 7 days. Heads up — checkout here is a demo, so no card is ever charged.';
  }
  if (/(human|person|call|phone|email|contact|whatsapp)/.test(text)) {
    return 'Real humans: +91 80 4112 2334 or hello@ironicgym.in. WhatsApp works too, and someone replies between 7am and 9pm.';
  }
  if (/(hi|hello|hey|yo|sup)/.test(text)) {
    return 'Yo. Ask me about pricing, timings, classes, coaches or parking. I’m a bot, but I’m a helpful bot.';
  }
  if (/(beginner|new|scared|nervous|first)/.test(text)) {
    return 'You’ll be fine — about 40% of members had never squatted before joining. Your first 45-minute assessment is free, and the starter programme is two weeks of very manageable work.';
  }
  return 'I don’t have that one yet. Try asking about pricing, opening hours, classes, coaches, parking or the shop — or tap “Talk to a human” and I’ll hand you the phone number.';
}

function replyTo(text) {
  const typing = document.createElement('div');
  typing.className = 'msg msg--bot msg--typing';
  typing.innerHTML = '<i></i><i></i><i></i>';
  chatLog?.appendChild(typing);
  if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
  setTimeout(() => {
    typing.remove();
    chatMessage(botAnswer(text), 'bot');
  }, 620);
}

function openChat() {
  if (!chatPanel || !chat) return;
  chatPanel.hidden = false;
  chat.classList.add('is-open');
  chatToggle?.setAttribute('aria-expanded', 'true');
  if (!chatGreeted) {
    chatGreeted = true;
    chatMessage('Yo — I’m Rusty, IronIc’s gym bot. Ask me about prices, timings, classes or the shop.', 'bot');
  }
  setTimeout(() => $('#chatInput')?.focus({ preventScroll: true }), 100);
}
function closeChat() {
  if (!chatPanel) return;
  chatPanel.hidden = true;
  chat.classList.remove('is-open');
  chatToggle?.setAttribute('aria-expanded', 'false');
}
chatToggle?.addEventListener('click', () => (chatPanel.hidden ? openChat() : closeChat()));
$('#chatClose')?.addEventListener('click', closeChat);
$$('[data-open-chat]').forEach((btn) => btn.addEventListener('click', openChat));

$('#chatForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('#chatInput');
  const value = input.value.trim();
  if (!value) return;
  chatMessage(value, 'user');
  input.value = '';
  replyTo(value);
});
$('#chatChips')?.addEventListener('click', (event) => {
  const chip = event.target.closest('button');
  if (!chip) return;
  chatMessage(chip.textContent, 'user');
  replyTo(chip.textContent);
});

/* ============================================================
   3D TILT / REVEAL / COUNTERS / PARALLAX
   ============================================================ */
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
function enhanceTilt(rootEl = document) {
  if (!canHover || REDUCED) return;
  $$('.tilt:not([data-tilt])', rootEl).forEach((el) => {
    el.dataset.tilt = 'on';
    let raf = 0;
    el.addEventListener('pointermove', (event) => {
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.classList.add('is-tilting');
        el.style.setProperty('--ry', `${px * 11}deg`);
        el.style.setProperty('--rx', `${-py * 11}deg`);
        el.style.setProperty('--lift', '-4px');
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--lift', '0px');
    });
  });
}

function observeReveal() {
  const targets = $$('.reveal:not([data-revealed])');
  if (!('IntersectionObserver' in window) || REDUCED) {
    targets.forEach((el) => {
      el.dataset.revealed = 'on';
      el.classList.add('is-in');
    });
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.dataset.revealed = 'on';
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );
  targets.forEach((el, index) => {
    el.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
    observer.observe(el);
  });
}

function animateCounters() {
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    if (!target || REDUCED) {
      el.textContent = target ? target.toLocaleString('en-IN') : el.textContent;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN');
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function heroParallax() {
  const bg = $('#heroBg');
  const hero = $('#home');
  if (!bg || !hero || !canHover || REDUCED) return;
  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    bg.style.transform = `scale(1.1) translate3d(${x * -14}px, ${y * -12}px, 0)`;
  });
  hero.addEventListener('pointerleave', () => {
    bg.style.transform = 'scale(1.08)';
  });
}

/* ============================================================
   BOOT
   ============================================================ */
renderProducts();
renderCart();
enhanceTilt();
observeReveal();
animateCounters();
heroParallax();

$('#year') && ($('#year').textContent = String(new Date().getFullYear()));

/* live 3D hero — loaded separately so a WebGL hiccup can't break the page */
const heroContainer = $('#heroCanvas');
if (heroContainer && !REDUCED) {
  import('./hero3d.js')
    .then((module) => module.initHero3D(heroContainer))
    .catch(() => {
      heroContainer.style.background = 'radial-gradient(circle at 50% 40%, rgba(255,90,31,.25), transparent 70%)';
    });
}
