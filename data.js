// ---------- Menu data (array of objects) ----------
const menu = [
  { category: "Burger",   options: [ {name:"Zinger",price:450},   {name:"Beef",price:550},     {name:"Chicken",price:350}, {name:"None",price:0} ] },
  { category: "Pizza",    options: [ {name:"Small",price:600},    {name:"Medium",price:950},   {name:"Large",price:1400},  {name:"None",price:0} ] },
  { category: "Fries",    options: [ {name:"Regular",price:150},  {name:"Loaded",price:350},   {name:"Cheese",price:300},  {name:"None",price:0} ] },
  { category: "Beverage", options: [ {name:"Pepsi",price:100},    {name:"Juice",price:200},    {name:"Shake",price:300},   {name:"None",price:0} ] },
  { category: "Dessert",  options: [ {name:"Ice Cream",price:250},{name:"Brownie",price:300},  {name:"Cake",price:350},    {name:"None",price:0} ] },
  { category: "Sauce",    options: [ {name:"Garlic",price:50},    {name:"Mayo",price:40},      {name:"BBQ",price:60},      {name:"None",price:0} ] }
];

const DELIVERY_CHARGE = 200;
let customer = {};

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const fmt = n => "Rs. " + n.toLocaleString("en-US");
const num = n => n.toLocaleString("en-US");

function getQty() {
  const q = parseInt($("qty").value, 10);
  return (Number.isInteger(q) && q >= 1 && q <= 10) ? q : null;
}

// Selected items per category (reads the checked radio buttons)
function getSelections() {
  const items = [];
  menu.forEach((cat, ci) => {
    const checked = document.querySelector('input[name="cat' + ci + '"]:checked');
    const opt = cat.options[parseInt(checked.value, 10)];
    items.push({ category: cat.category, name: opt.name, price: opt.price });
  });
  return items;
}

function calcSubtotal() {
  const qty = getQty();
  if (qty === null) return 0;
  let sum = 0;
  getSelections().forEach(item => { sum += item.price; });
  return sum * qty;
}

// Part C rules
function calcBill(subtotal, orderType) {
  let rate = 0;
  if (subtotal >= 4000) rate = 15;
  else if (subtotal >= 2000) rate = 10;
  const discount = Math.round(subtotal * rate / 100);
  const delivery = orderType === "Home Delivery" ? DELIVERY_CHARGE : 0;
  return { rate, discount, delivery, total: subtotal - discount + delivery };
}

// ---------- Build menu dynamically ----------
function buildMenu() {
  const box = $("menuContainer");
  box.innerHTML = "";
  menu.forEach((cat, ci) => {
    const row = document.createElement("div");
    row.className = "cat row align-items-center";
    let html = '<div class="col-md-2 cat-name">' + cat.category + '</div><div class="col-md-10 d-flex flex-wrap gap-3">';
    cat.options.forEach((opt, oi) => {
      const id = "cat" + ci + "_" + oi;
      const checked = (opt.name === "None") ? "checked" : "";
      html += '<div class="form-check">' +
        '<input class="form-check-input" type="radio" name="cat' + ci + '" id="' + id + '" value="' + oi + '" ' + checked + '>' +
        '<label class="form-check-label" for="' + id + '">' + opt.name + ' (' + num(opt.price) + ')</label></div>';
    });
    html += "</div>";
    row.innerHTML = html;
    box.appendChild(row);
  });
}

function updateSubtotal() {
  const qty = getQty();
  $("qtyError").textContent = qty === null ? "Quantity must be a whole number from 1 to 10." : "";
  $("liveSubtotal").textContent = fmt(calcSubtotal());
  $("menuError").textContent = "";
}

// ---------- Part A: validation ----------
function setValid(el, ok) {
  el.classList.toggle("is-invalid", !ok);
  el.classList.toggle("is-valid", ok);
  return ok;
}

$("infoForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = $("custName").value.trim();
  const phone = $("custPhone").value.trim();
  const type = $("orderType").value;

  const okName  = setValid($("custName"),  /^[A-Za-z][A-Za-z .'-]{2,}$/.test(name));
  const okPhone = setValid($("custPhone"), /^(03\d{2}-?\d{7}|\+923\d{9})$/.test(phone));
  const okType  = setValid($("orderType"), type !== "");
  if (!(okName && okPhone && okType)) return;

  customer = { name: name, phone: phone, type: type };
  $("menuSection").classList.remove("d-none");
  $("confirmMsg").classList.add("d-none");
  updateSubtotal();
  $("menuSection").scrollIntoView({ behavior: "smooth" });
});

// ---------- Part B events ----------
$("menuContainer").addEventListener("change", updateSubtotal);
$("qty").addEventListener("input", updateSubtotal);

$("resetBtn").addEventListener("click", function () {
  buildMenu();
  $("qty").value = 1;
  updateSubtotal();
});

// ---------- Part C + D: place order and modal ----------
$("placeBtn").addEventListener("click", function () {
  const qty = getQty();
  if (qty === null) { $("menuError").textContent = "Enter a quantity from 1 to 10."; return; }

  const items = getSelections().filter(i => i.name !== "None");
  if (items.length === 0) { $("menuError").textContent = "Select at least one item. Every category is set to None."; return; }

  const subtotal = calcSubtotal();
  const bill = calcBill(subtotal, customer.type);

  let rows = "";
  items.forEach((item, idx) => {
    rows += "<tr><td>" + (idx + 1) + "</td><td>" + item.category + "</td><td>" + item.name +
            '</td><td class="text-end">' + num(item.price) + '</td><td class="text-end">' + num(item.price * qty) + "</td></tr>";
  });

  const discountLabel = bill.rate > 0 ? "Discount (" + bill.rate + "%)" : "Discount";
  $("modalBody").innerHTML =
    '<div class="row mb-3"><div class="col-sm-6"><strong>Customer:</strong> ' + escapeHtml(customer.name) + '</div>' +
    '<div class="col-sm-6"><strong>Contact:</strong> ' + escapeHtml(customer.phone) + '</div>' +
    '<div class="col-sm-6"><strong>Order Type:</strong> ' + customer.type + '</div>' +
    '<div class="col-sm-6"><strong>Meals:</strong> ' + qty + '</div></div>' +
    '<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>#</th><th>Category</th><th>Selected Item</th>' +
    '<th class="text-end">Unit Price</th><th class="text-end">Total Price</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
    '<table class="table table-borderless w-auto ms-auto mb-0"><tbody>' +
    '<tr><td>Subtotal</td><td class="text-end">' + num(subtotal) + "</td></tr>" +
    "<tr><td>" + discountLabel + '</td><td class="text-end">&minus;' + num(bill.discount) + "</td></tr>" +
    '<tr><td>Delivery Charges</td><td class="text-end">' + num(bill.delivery) + "</td></tr>" +
    '<tr class="fw-bold border-top"><td>Final Payable Amount</td><td class="text-end">' + fmt(bill.total) + "</td></tr></tbody></table>";

  bootstrap.Modal.getOrCreateInstance($("orderModal")).show();
});

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

// Confirm Order: show message, close modal, restart
$("confirmBtn").addEventListener("click", function () {
  bootstrap.Modal.getInstance($("orderModal")).hide();
  const msg = $("confirmMsg");
  msg.textContent = "Thank you, " + customer.name + "! Your order has been confirmed.";
  msg.classList.remove("d-none");
  $("menuSection").classList.add("d-none");
  $("infoForm").reset();
  document.querySelectorAll("#infoForm .is-valid, #infoForm .is-invalid").forEach(el => el.classList.remove("is-valid", "is-invalid"));
  buildMenu();
  $("qty").value = 1;
  msg.scrollIntoView({ behavior: "smooth" });
});

buildMenu();
updateSubtotal();