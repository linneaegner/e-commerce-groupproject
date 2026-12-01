// Orderbekräftelse: visar en sparad order-snapshot från localStorage.

import { getOrderById } from "./storage.js";

const missingBox = document.getElementById("confirmation-missing");
const contentBox = document.getElementById("confirmation-content");
const orderIdEl = document.getElementById("confirmation-order-id");
const dateEl = document.getElementById("confirmation-date");
const itemsEl = document.getElementById("confirmation-items");
const shippingMethodEl = document.getElementById("confirmation-shipping-method");
const addressEl = document.getElementById("confirmation-address");
const contactEl = document.getElementById("confirmation-contact");
const subtotalEl = document.getElementById("confirmation-subtotal");
const discountEl = document.getElementById("confirmation-discount");
const shippingEl = document.getElementById("confirmation-shipping");
const totalEl = document.getElementById("confirmation-total");

function formatMoney(amount) {
  return `${Number(amount).toFixed(2)} kr`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("sv-SE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showMissing() {
  missingBox.hidden = false;
  contentBox.hidden = true;
  document.title = "Order not found – ELLUNE";
}

function renderOrder(order) {
  missingBox.hidden = true;
  contentBox.hidden = false;

  orderIdEl.textContent = order.id;
  dateEl.textContent = formatDate(order.createdAt);
  document.title = `Order ${order.id} – ELLUNE`;

  itemsEl.innerHTML = "";
  order.items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "summary-item";
    li.innerHTML = `
      <img src="${item.thumbnail ?? ""}" alt="" width="56" height="56" class="summary-item-image">
      <div class="summary-item-info">
        <p class="summary-item-title">${item.title}</p>
        <p class="summary-item-meta">Qty ${item.quantity} · ${formatMoney(item.price)}</p>
      </div>
      <p class="summary-item-total">${formatMoney(item.lineTotal)}</p>
    `;
    itemsEl.appendChild(li);
  });

  const shipPrice =
    order.shippingMethod.price === 0
      ? "Free"
      : formatMoney(order.shippingMethod.price);
  shippingMethodEl.textContent = `${order.shippingMethod.label} · ${shipPrice}`;

  const address = order.shippingAddress;
  addressEl.innerHTML = `
    ${address.street}<br>
    ${address.postalCode} ${address.city}<br>
    ${address.country}
  `;

  const contact = order.contact;
  contactEl.textContent = `${contact.firstName} ${contact.lastName} · ${contact.email} · ${contact.phone}`;

  subtotalEl.textContent = formatMoney(order.subtotal);
  discountEl.textContent =
    order.discountAmount > 0
      ? `−${formatMoney(order.discountAmount)}${order.discount?.code ? ` (${order.discount.code})` : ""}`
      : formatMoney(0);
  shippingEl.textContent =
    order.shipping === 0 ? "Free" : formatMoney(order.shipping);
  totalEl.textContent = formatMoney(order.total);
}

const orderId = new URLSearchParams(window.location.search).get("id");

if (!orderId) {
  showMissing();
} else {
  const order = getOrderById(orderId);
  if (!order) {
    showMissing();
  } else {
    renderOrder(order);
  }
}
