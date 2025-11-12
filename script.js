// ---------- Data ----------
const MENU = [
  { id: "c1", name: "Peach Latte",    price: 4.75, tag: "Signature", category: "Coffee", desc: "Espresso, steamed milk, peach syrup.", img: "https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=1200&auto=format&fit=crop" },
  { id: "c2", name: "Americano",      price: 3.25, tag: "Hot",       category: "Coffee", desc: "Espresso topped with hot water.",      img: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?q=80&w=1200&auto=format&fit=crop" },
  { id: "t1", name: "Iced Peach Tea", price: 3.95, tag: "Iced",      category: "Tea",    desc: "Black tea, peach nectar, ice.",       img: "https://images.unsplash.com/photo-1525385133512-2f3bdd039054?q=80&w=1200&auto=format&fit=crop" },
  { id: "t2", name: "Matcha Latte",   price: 4.25, tag: "Hot",       category: "Tea",    desc: "Ceremonial matcha with milk.",        img: "https://images.unsplash.com/photo-1485808191679-5f86510681a2?q=80&w=1200&auto=format&fit=crop" },
  { id: "t3", name: "Peach Lemon Spritz",  price: 4.10, tag: "Sparkling", category: "Tea", desc: "Iced peach tea brightened with lemon and bubbles.", img: "https://images.unsplash.com/photo-1437419764061-2473afe69fc2?q=80&w=1200&auto=format&fit=crop" },
  { id: "t4", name: "Vanilla Chai Latte",  price: 4.15, tag: "Hot",        category: "Tea", desc: "Spiced chai brewed with vanilla and steamed milk.", img: "https://images.unsplash.com/photo-1481391032119-d89fee407e44?q=80&w=1200&auto=format&fit=crop" },
  { id: "b1", name: "Peach Tart",     price: 3.45, tag: "Fresh",     category: "Bakery", desc: "Buttery crust with peach slices.",     img: "https://images.unsplash.com/photo-1495214783159-3503fd1b572d?q=80&w=1200&auto=format&fit=crop" },
  { id: "b2", name: "Croissant",      price: 2.95, tag: "Classic",   category: "Bakery", desc: "Flaky, buttery layers.",               img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1200&auto=format&fit=crop" },
  { id: "b3", name: "Peach Scone",    price: 3.15, tag: "Baked AM",  category: "Bakery", desc: "Crumbly scone with diced peaches and cream glaze.", img: "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=1200&auto=format&fit=crop" },
  { id: "c3", name: "Maple Cold Brew", price: 4.85, tag: "Iced", category: "Coffee", desc: "Slow-steeped cold brew with maple-peach foam.", img: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=1200&auto=format&fit=crop" }
];
const CATEGORIES = ["All", ...[...new Set(MENU.map(m => m.category))]];

// Pricing rules
const SIZES = [
  { id: "S", label: "Small",  mul: 1.00 },
  { id: "M", label: "Medium", mul: 1.20 },
  { id: "L", label: "Large",  mul: 1.40 }
];
const MILKS = [
  { id: "whole",  label: "Whole",            add: 0 },
  { id: "almond", label: "Almond (+$0.50)",  add: 0.5 },
  { id: "oat",    label: "Oat (+$0.50)",     add: 0.5 }
];
const TAX_RATE = 0.06;

// ---------- Options Logic ----------
/**
 * Decide which options apply by category:
 * - Coffee: sizes + milk + shot
 * - Tea:    sizes; milk only if the item mentions milk (e.g., "Matcha Latte"); shot: false
 * - Bakery: none
 */
const optionPolicy = (item) => {
  if(item.category === "Coffee"){
    return { sizes: true, milk: true, shot: true };
  }
  if(item.category === "Tea"){
    const milkOk = /milk|latte/i.test(item.name) || /milk|latte/i.test(item.desc);
    return { sizes: true, milk: milkOk, shot: false };
  }
  // Bakery or other
  return { sizes: false, milk: false, shot: false };
};

// ---------- State (line items keyed by uid) ----------
const cart = JSON.parse(localStorage.getItem("peach_cart_v2") || "{}");

// ---------- Helpers ----------
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const fmt = (n) => `$${n.toFixed(2)}`;

const saveCart = () => { localStorage.setItem("peach_cart_v2", JSON.stringify(cart)); updateCartCount(); };
const updateCartCount = () => { $("#cartCount").textContent = Object.values(cart).reduce((s, li)=> s + (li.qty||0), 0); };
const setActive = (id) => { $$("#tabs .tab").forEach(b => b.classList.toggle("active", b.dataset.target === id)); $$(".section").forEach(s => s.classList.toggle("show", s.id === id)); };

// ---------- Modal refs ----------
const modal        = $("#modal");
const mImg         = $("#mImg");
const mName        = $("#mName");
const mDesc        = $("#mDesc");
const mSizeWrap    = $("#mSize").parentElement;   // label wraps
const mSize        = $("#mSize");
const mMilkWrap    = $("#mMilk").parentElement;
const mMilk        = $("#mMilk");
const mShotRow     = $("#mShot").closest(".chkrow");
const mShot        = $("#mShot");
const mPrice       = $("#mPrice");
const mAdd         = $("#mAdd");
const closeModal   = () => modal.classList.add("hidden");
$("#modalClose").onclick    = closeModal;
$("#modalBackdrop").onclick = closeModal;

let modalItem = null;
let modalSel  = { size: "M", milk: "whole", shot: false };
let modalPol  = { sizes: true, milk: true, shot: true };

const openModal = (item) => {
  modalItem = item;
  modalPol  = optionPolicy(item);

  // Default selections (but only if applicable)
  modalSel = {
    size: modalPol.sizes ? "M" : "S",   // S used as neutral when sizes are off; multiplier 1.0 is applied only when sizes on
    milk: modalPol.milk  ? "whole" : "none",
    shot: modalPol.shot  ? false : false
  };

  mImg.src = item.img; mImg.alt = item.name;
  mName.textContent = item.name;
  mDesc.textContent = item.desc;

  // Sizes
  if(modalPol.sizes){
    mSizeWrap.style.display = "";
    mSize.innerHTML = "";
    SIZES.forEach(s=>{
      const b = document.createElement("button");
      b.textContent = s.label;
      if(s.id==="M") b.classList.add("active");
      b.onclick = ()=>{ [...mSize.children].forEach(x=>x.classList.remove("active")); b.classList.add("active"); modalSel.size = s.id; updateModalPrice(); };
      mSize.appendChild(b);
    });
  } else {
    mSizeWrap.style.display = "none";
    mSize.innerHTML = "";
  }

  // Milk
  if(modalPol.milk){
    mMilkWrap.style.display = "";
    mMilk.innerHTML = "";
    MILKS.forEach(m=>{
      const b = document.createElement("button");
      b.textContent = m.label;
      if(m.id==="whole") b.classList.add("active");
      b.onclick = ()=>{ [...mMilk.children].forEach(x=>x.classList.remove("active")); b.classList.add("active"); modalSel.milk = m.id; updateModalPrice(); };
      mMilk.appendChild(b);
    });
  } else {
    mMilkWrap.style.display = "none";
    mMilk.innerHTML = "";
  }

  // Shot
  if(modalPol.shot){
    mShotRow.style.display = "";
    mShot.checked = false;
    mShot.onchange = ()=>{ modalSel.shot = mShot.checked; updateModalPrice(); };
  } else {
    mShotRow.style.display = "none";
    mShot.checked = false;
    mShot.onchange = null;
  }

  updateModalPrice();

  mAdd.onclick = ()=>{
    // Build a unique key by options that actually exist
    const parts = [item.id];
    if(modalPol.sizes) parts.push(modalSel.size);
    if(modalPol.milk)  parts.push(modalSel.milk);
    if(modalPol.shot)  parts.push(modalSel.shot ? "shot" : "nos");
    const uid = parts.join("|");

    if(!cart[uid]){
      cart[uid] = {
        uid, id: item.id, name: item.name, base: item.price, img: item.img,
        size: modalPol.sizes ? modalSel.size : "NA",
        milk: modalPol.milk  ? modalSel.milk  : "NA",
        shot: modalPol.shot  ? modalSel.shot  : false,
        qty: 0
      };
    }
    cart[uid].qty += 1;
    saveCart(); renderCart(); setActive("cart"); closeModal();
  };

  modal.classList.remove("hidden");
};

const unitPriceFrom = (base, sel, pol) => {
  const sizeMul = pol.sizes ? (SIZES.find(s=>s.id===sel.size)?.mul ?? 1.0) : 1.0;
  const milkAdd = pol.milk  ? (MILKS.find(m=>m.id===sel.milk)?.add ?? 0) : 0;
  const shotAdd = pol.shot  ? (sel.shot ? 1.0 : 0) : 0;
  return base * sizeMul + milkAdd + shotAdd;
};
const lineUnitPrice = (li) => {
  const pol = optionPolicy(MENU.find(m=>m.id===li.id));
  const sizeMul = pol.sizes ? (SIZES.find(s=>s.id===li.size)?.mul ?? 1.0) : 1.0;
  const milkAdd = pol.milk  ? (MILKS.find(m=>m.id===li.milk)?.add ?? 0) : 0;
  const shotAdd = pol.shot  ? (li.shot ? 1.0 : 0) : 0;
  return li.base * sizeMul + milkAdd + shotAdd;
};
const updateModalPrice = () => { mPrice.textContent = fmt(unitPriceFrom(modalItem.price, modalSel, modalPol)); };

// ---------- Menu / Cart renderers ----------
const renderCategories = () => {
  const wrap = $("#categories");
  wrap.innerHTML = "";
  CATEGORIES.forEach(cat=>{
    const btn = document.createElement("button");
    btn.textContent = cat;
    if(cat==="All") btn.classList.add("active");
    btn.onclick = ()=>{ $$("#categories button").forEach(b=>b.classList.toggle("active", b===btn)); renderMenu($("#search").value, cat); };
    wrap.appendChild(btn);
  });
};

const renderMenu = (query = "", cat = "All") => {
  const grid = $("#menuGrid");
  const q = query.trim().toLowerCase();
  const filtered = MENU.filter(m =>
    (cat === "All" || m.category === cat) &&
    (m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q))
  );

  grid.innerHTML = filtered.map(m => {
    const pol = optionPolicy(m);
    const btnLabel = (pol.sizes || pol.milk || pol.shot) ? "Customize & Add" : "Add to Cart";
    const btnAttr  = (pol.sizes || pol.milk || pol.shot) ? `data-customize="${m.id}"` : `data-quickadd="${m.id}"`;
    return `
      <article class="card">
        <img src="${m.img}" alt="${m.name}">
        <div class="body">
          <div class="row">
            <div>
              <div class="title">${m.name}</div>
              <div class="muted">${m.category} &middot; ${m.tag}</div>
            </div>
            <div class="price">${fmt(m.price)}</div>
          </div>
          <div class="muted">${m.desc}</div>
          <button class="btn primary" ${btnAttr}>${btnLabel}</button>
        </div>
      </article>
    `;
  }).join("");

  grid.onclick = (e) => {
    const customize = e.target.closest("[data-customize]");
    const quickadd  = e.target.closest("[data-quickadd]");
    if(customize){
      const item = MENU.find(x=>x.id===customize.dataset.customize);
      openModal(item);
    } else if(quickadd){
      const item = MENU.find(x=>x.id===quickadd.dataset.quickadd);
      // Quick add with no options (bakery)
      const uid = item.id; // no options -> simple key
      if(!cart[uid]){
        cart[uid] = { uid, id: item.id, name: item.name, base: item.price, img: item.img, size: "NA", milk: "NA", shot: false, qty: 0 };
      }
      cart[uid].qty += 1;
      saveCart(); renderCart(); setActive("cart");
    }
  };
};

const cartItemsArray = () => Object.values(cart).filter(li => li.qty > 0);

const renderCart = () => {
  const items = cartItemsArray();
  const list = $("#cartItems");
  list.innerHTML = "";
  list.onclick = null;

  if(items.length === 0){
    list.innerHTML = `<p class="muted">Your cart is empty. Explore the menu to add items.</p>`;
    $("#cartSummary").classList.add("hidden");
    return;
  }

  items.forEach(li=>{
    const pol = optionPolicy(MENU.find(m=>m.id===li.id));
    let label = "";
    if(pol.sizes) label += `Size ${li.size}`;
    if(pol.milk)  label += (label ? ", " : "") + li.milk;
    if(pol.shot)  label += li.shot ? (label ? ", +shot" : "+shot") : "";
    if(!label)    label = "Standard";

    const unit = lineUnitPrice(li);
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div class="left">
        <strong>${li.name}</strong>
        <div class="muted">${label}</div>
        <div class="muted">${fmt(unit)} each</div>
      </div>
      <div class="qty">
        <button type="button" data-dec="${li.uid}" aria-label="decrease">&minus;</button>
        <div>${li.qty}</div>
        <button type="button" data-inc="${li.uid}" aria-label="increase">+</button>
      </div>
      <div class="price">${fmt(unit * li.qty)}</div>
    `;
    list.appendChild(div);
  });

  list.onclick = (e) => {
    const dec = e.target.closest("[data-dec]");
    const inc = e.target.closest("[data-inc]");
    if(dec){ cart[dec.dataset.dec].qty = Math.max(0, cart[dec.dataset.dec].qty - 1); if(cart[dec.dataset.dec].qty===0) delete cart[dec.dataset.dec]; saveCart(); renderCart(); }
    if(inc){ cart[inc.dataset.inc].qty += 1; saveCart(); renderCart(); }
  };

  const subtotal = items.reduce((s,li)=> s + lineUnitPrice(li)*li.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const sum = $("#cartSummary");
  sum.classList.remove("hidden");
  sum.innerHTML = `
    <div class="row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
    <div class="row"><span>Estimated tax (${(TAX_RATE*100).toFixed(0)}%)</span><span>${fmt(tax)}</span></div>
    <div class="row" style="font-weight:700"><span>Total</span><span>${fmt(total)}</span></div>
    <button id="goCheckout" class="btn primary" style="margin-top:8px;width:100%">Proceed to Checkout</button>
  `;

  $("#goCheckout").onclick = ()=>{ setActive("checkout"); renderCheckout(); };
};

// ---------- Checkout ----------
const renderCheckout = () => {
  const items = cartItemsArray();
  const sum = $("#checkoutSummary");

  if(items.length === 0){
    sum.innerHTML = `<p class="muted">Your cart is empty.</p>`;
    return;
  }

  const subtotal = items.reduce((s,li)=> s + lineUnitPrice(li)*li.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  sum.innerHTML = `
    ${items.map(li=>{
      const pol = optionPolicy(MENU.find(m=>m.id===li.id));
      let label = "";
      if(pol.sizes) label += `Size ${li.size}`;
      if(pol.milk)  label += (label ? ", " : "") + li.milk;
      if(pol.shot)  label += li.shot ? (label ? ", +shot" : "+shot") : "";
      if(!label)    label = "Standard";
      const unit = lineUnitPrice(li);
      return `<div class="row"><span>${li.name} (${label}) &times; ${li.qty}</span><span>${fmt(unit*li.qty)}</span></div>`;
    }).join("")}
    <hr />
    <div class="row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
    <div class="row"><span>Tax</span><span>${fmt(tax)}</span></div>
    <div class="row" style="font-weight:700"><span>Total</span><span>${fmt(total)}</span></div>
  `;
};

// submit checkout -> show receipt (no alert)
$("#checkoutForm")?.addEventListener("submit", (e)=>{
  e.preventDefault();
  const name   = $("#coName").value.trim();
  const email  = $("#coEmail").value.trim();
  const method = $("#coMethod").value;
  const time   = $("#coTime").value;
  const notes  = $("#coNotes").value.trim();
  const errorBox = $("#formError");

  if(!name || !email){
    errorBox.textContent = "Please enter your name and a valid email.";
    errorBox.classList.remove("hidden");
    return;
  }
  errorBox.classList.add("hidden");

  const items = cartItemsArray();
  const subtotal = items.reduce((s,li)=> s + lineUnitPrice(li)*li.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const orderId = "PC-" + Math.random().toString(36).slice(2,8).toUpperCase();
  const order = {
    orderId, when: new Date().toISOString(), method, time, notes, customer: { name, email },
    items
  };
  localStorage.setItem("peach_last_order", JSON.stringify(order));

  // Clear cart
  Object.keys(cart).forEach(k => delete cart[k]);
  saveCart();
  renderCart();

  // Render receipt page
  const box = $("#receiptBox");
  box.innerHTML = `
    <div class="row"><span><strong>Order ID</strong></span><span>${orderId}</span></div>
    <div class="row"><span><strong>Name</strong></span><span>${name}</span></div>
    <div class="row"><span><strong>Email</strong></span><span>${email}</span></div>
    <div class="row"><span><strong>Method</strong></span><span>${method}</span></div>
    ${time ? `<div class="row"><span><strong>Pickup time</strong></span><span>${time}</span></div>` : ""}
    ${notes ? `<div class="row"><span><strong>Notes</strong></span><span>${notes}</span></div>` : ""}
    <hr />
    ${items.map(li=>{
      const pol = optionPolicy(MENU.find(m=>m.id===li.id));
      let label = "";
      if(pol.sizes) label += `Size ${li.size}`;
      if(pol.milk)  label += (label ? ", " : "") + li.milk;
      if(pol.shot)  label += li.shot ? (label ? ", +shot" : "+shot") : "";
      if(!label)    label = "Standard";
      const unit = lineUnitPrice(li);
      return `<div class="row"><span>${li.name} (${label}) &times; ${li.qty}</span><span>${fmt(unit * li.qty)}</span></div>`;
    }).join("")}
    <hr />
    <div class="row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
    <div class="row"><span>Tax</span><span>${fmt(tax)}</span></div>
    <div class="row" style="font-weight:700"><span>Total</span><span>${fmt(total)}</span></div>
  `;

  setActive("receipt");
});

// ---------- Events / init ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#year").textContent = new Date().toISOString().slice(0,4);

  $("#tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if(!btn) return;
    setActive(btn.dataset.target);
    if(btn.dataset.target === "checkout") renderCheckout();
  });

  document.body.addEventListener("click", (e) => {
    const a = e.target.closest("[data-jump]");
    if(!a) return;
    e.preventDefault();
    setActive(a.dataset.jump);
    if(a.dataset.jump === "menu") $("#search").focus();
  });

  $("#search").addEventListener("input", (e) => {
    const activeCat = [...$("#categories").children].find(b => b.classList.contains("active"))?.textContent || "All";
    renderMenu(e.target.value, activeCat);
  });

  // Receipt actions
  $("#newOrder")?.addEventListener("click", ()=> setActive("home"));
  $("#viewMenu")?.addEventListener("click", ()=> { setActive("menu"); $("#search").focus(); });

  renderCategories();
  renderMenu();
  renderCart();
  updateCartCount();
});
