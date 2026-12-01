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

    const image = document.createElement("img");
    image.className = "summary-item-image";
    // INFO: samma URL-regel som i checkout – blockera javascript:/data:
    const thumb = String(item.thumbnail ?? "").trim();
    image.src =
      thumb.startsWith("https://") || thumb.startsWith("http://") || thumb.startsWith("/")
        ? thumb
        : "";
    image.alt = "";
    image.width = 56;
    image.height = 56;

    const info = document.createElement("div");
    info.className = "summary-item-info";

    const title = document.createElement("p");
    title.className = "summary-item-title";
    title.textContent = item.title ?? "Product";

    const meta = document.createElement("p");
    meta.className = "summary-item-meta";
    meta.textContent = `Qty ${item.quantity} · ${formatMoney(item.price)}`;

    info.append(title, meta);

    const lineTotal = document.createElement("p");
    lineTotal.className = "summary-item-total";
    lineTotal.textContent = formatMoney(item.lineTotal);

    li.append(image, info, lineTotal);
    itemsEl.appendChild(li);
  });

  const shipPrice =
    order.shippingMethod.price === 0
      ? "Free"
      : formatMoney(order.shippingMethod.price);
  shippingMethodEl.textContent = `${order.shippingMethod.label} · ${shipPrice}`;

  // INFO: textContent + <br> i stället för innerHTML – undvik XSS från formulärdata
  const address = order.shippingAddress;
  addressEl.replaceChildren();
  addressEl.append(
    document.createTextNode(address.street ?? ""),
    document.createElement("br"),
    document.createTextNode(`${address.postalCode ?? ""} ${address.city ?? ""}`),
    document.createElement("br"),
    document.createTextNode(address.country ?? "")
  );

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
