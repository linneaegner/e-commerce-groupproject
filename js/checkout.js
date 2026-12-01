// Guest checkout i tre steg: Details → Delivery → Payment.
//
// INFO: formulärdata sparas i sessionStorage (checkoutDraft) så Back och sidladdning
// behåller ifyllda fält. Kortnummer/CVC sparas aldrig.
// INFO: vid lyckat köp sparas en order-snapshot i localStorage innan varukorgen töms.

import { getProductById } from "./productData.js";
import {
  getCart,
  clearCart,
  removeFromCart,
  getCheckoutDraft,
  saveCheckoutDraft,
  clearCheckoutDraft,
  saveOrder,
  createOrderId,
} from "./storage.js";
import {
  validateContact,
  validateAddress,
  validatePaymentDemo,
} from "./validation.js";
import { updateCartBadge } from "./navigation.js";

// ---- Constants ----
const FREE_SHIPPING_LIMIT = 500;
const SHIPPING_METHODS = {
  standard: { id: "standard", label: "Standard", basePrice: 49 },
  express: { id: "express", label: "Express", basePrice: 99 },
  pickup: { id: "pickup", label: "Pickup point", basePrice: 29 },
};
const VALID_SHIPPING_IDS = Object.keys(SHIPPING_METHODS);
const DISCOUNT_CODES = {
  ELLUNE10: { type: "percent", value: 10 },
  WELCOME50: { type: "fixed", value: 50 },
};

// ---- DOM ----
const checkoutStatus = document.getElementById("checkout-status");
const summaryLoading = document.getElementById("summary-loading");
const summaryItems = document.getElementById("summary-items");
const summarySubtotal = document.getElementById("summary-subtotal");
const summaryDiscount = document.getElementById("summary-discount");
const summaryShipping = document.getElementById("summary-shipping");
const summaryTotal = document.getElementById("summary-total");
const discountInput = document.getElementById("discount-code");
const discountMessage = document.getElementById("discount-message");
const applyDiscountBtn = document.getElementById("apply-discount-btn");
const placeOrderBtn = document.getElementById("place-order-btn");
const paymentError = document.getElementById("payment-error");

const contactForm = document.getElementById("contact-form");
const deliveryForm = document.getElementById("delivery-form");
const paymentForm = document.getElementById("payment-form");

// ---- State ----
let currentStep = 1;
let cartLines = []; // INFO: produkter med pris/namn för översikt och order-snapshot
let subtotal = 0;
let discountCode = "";
let discountAmount = 0;
let shippingMethodId = "";
let isPlacingOrder = false;
// INFO: fält som användaren redan rört (blur) – fel visas bara för dessa + vid Continue
let touchedFields = {};

// ---- Helpers ----
function formatMoney(amount) {
  return `${Number(amount).toFixed(2)} kr`;
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getShippingPrice() {
  if (!shippingMethodId || !SHIPPING_METHODS[shippingMethodId]) {
    return null;
  }

  const method = SHIPPING_METHODS[shippingMethodId];
  // INFO: fri frakt gäller bara standard när delsumman är minst 500 kr
  if (method.id === "standard" && subtotal >= FREE_SHIPPING_LIMIT) {
    return 0;
  }
  return method.basePrice;
}

function getDiscountAmount(code, currentSubtotal) {
  const rule = DISCOUNT_CODES[code.toUpperCase()];
  if (!rule) return null;

  if (rule.type === "percent") {
    return Math.round(currentSubtotal * (rule.value / 100) * 100) / 100;
  }

  return Math.min(rule.value, currentSubtotal);
}

function getOrderTotal() {
  const shipping = getShippingPrice() ?? 0;
  return Math.max(0, subtotal - discountAmount + shipping);
}

function setStatus(message, isError = false) {
  if (!message) {
    checkoutStatus.hidden = true;
    checkoutStatus.textContent = "";
    checkoutStatus.classList.remove("status-message--error");
    return;
  }
  checkoutStatus.hidden = false;
  checkoutStatus.textContent = message;
  checkoutStatus.classList.toggle("status-message--error", isError);
}

function clearFieldError(fieldName) {
  const input = document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);
  const errorEl = document.getElementById(`${fieldName}-error`);
  if (errorEl) {
    errorEl.hidden = true;
    errorEl.textContent = "";
  }
  if (input && input.setAttribute) {
    input.removeAttribute("aria-invalid");
  }
  // radiogrupper: ta bort aria-invalid från alla
  document.querySelectorAll(`input[name="${fieldName}"]`).forEach((el) => {
    el.removeAttribute("aria-invalid");
  });
}

function showFieldError(fieldName, message) {
  const errorEl = document.getElementById(`${fieldName}-error`);
  const input = document.getElementById(fieldName);
  if (errorEl) {
    errorEl.hidden = false;
    errorEl.textContent = message;
  }
  if (input) {
    input.setAttribute("aria-invalid", "true");
  }
  document.querySelectorAll(`input[name="${fieldName}"]`).forEach((el) => {
    el.setAttribute("aria-invalid", "true");
  });
}

function showErrors(errors) {
  Object.keys(errors).forEach((fieldName) => {
    showFieldError(fieldName, errors[fieldName]);
  });
}

function clearErrorsForFields(fieldNames) {
  fieldNames.forEach(clearFieldError);
}

// ---- Draft ----
function readFormIntoDraft() {
  const draft = getCheckoutDraft() ?? {};
  draft.step = currentStep;
  draft.email = contactForm.email.value.trim();
  draft.firstName = contactForm.firstName.value.trim();
  draft.lastName = contactForm.lastName.value.trim();
  draft.phone = contactForm.phone.value.trim();
  draft.street = deliveryForm.street.value.trim();
  draft.postalCode = deliveryForm.postalCode.value.trim();
  draft.city = deliveryForm.city.value.trim();
  draft.country = deliveryForm.country.value.trim();
  draft.shippingMethodId = shippingMethodId;
  draft.discountCode = discountCode;
  draft.discountAmount = discountAmount;
  // INFO: ingen kortinfo sparas här
  saveCheckoutDraft(draft);
}

function fillFormsFromDraft(draft) {
  if (!draft) return;

  contactForm.email.value = draft.email ?? "";
  contactForm.firstName.value = draft.firstName ?? "";
  contactForm.lastName.value = draft.lastName ?? "";
  contactForm.phone.value = draft.phone ?? "";
  deliveryForm.street.value = draft.street ?? "";
  deliveryForm.postalCode.value = draft.postalCode ?? "";
  deliveryForm.city.value = draft.city ?? "";
  deliveryForm.country.value = draft.country ?? "Sweden";

  if (VALID_SHIPPING_IDS.includes(draft.shippingMethodId)) {
    const radio = deliveryForm.querySelector(
      `input[name="shippingMethodId"][value="${draft.shippingMethodId}"]`
    );
    if (radio) {
      radio.checked = true;
      shippingMethodId = draft.shippingMethodId;
    }
  }

  if (draft.discountCode) {
    discountCode = draft.discountCode;
    discountAmount = Number(draft.discountAmount) || 0;
    discountInput.value = draft.discountCode;
  }

  if (draft.step >= 1 && draft.step <= 3) {
    currentStep = draft.step;
  }
}

// INFO: tillåt bara http(s) eller relativa bild-URL:er (blockera javascript:/data:)
function getSafeImageUrl(url) {
  const text = String(url ?? "").trim();
  if (!text) return "";
  if (text.startsWith("https://") || text.startsWith("http://") || text.startsWith("/")) {
    return text;
  }
  return "";
}

// ---- Summary UI ----
function renderSummary() {
  summaryItems.innerHTML = "";

  cartLines.forEach((line) => {
    // INFO: bygg DOM med textContent – undvik XSS via produktnamn/thumbnail (innerHTML)
    const li = document.createElement("li");
    li.className = "summary-item";

    const image = document.createElement("img");
    image.className = "summary-item-image";
    image.src = getSafeImageUrl(line.thumbnail);
    image.alt = "";
    image.width = 56;
    image.height = 56;

    const info = document.createElement("div");
    info.className = "summary-item-info";

    const title = document.createElement("p");
    title.className = "summary-item-title";
    title.textContent = line.title ?? "Product";

    const meta = document.createElement("p");
    meta.className = "summary-item-meta";
    meta.textContent = `Qty ${line.quantity} · ${formatMoney(line.price)}`;

    info.append(title, meta);

    const lineTotal = document.createElement("p");
    lineTotal.className = "summary-item-total";
    lineTotal.textContent = formatMoney(line.lineTotal);

    li.append(image, info, lineTotal);
    summaryItems.appendChild(li);
  });

  summarySubtotal.textContent = formatMoney(subtotal);
  summaryDiscount.textContent =
    discountAmount > 0 ? `−${formatMoney(discountAmount)}` : formatMoney(0);

  const shipping = getShippingPrice();
  if (shipping === null) {
    summaryShipping.textContent = "Calculated at delivery";
  } else if (shipping === 0) {
    summaryShipping.textContent = "Free";
  } else {
    summaryShipping.textContent = formatMoney(shipping);
  }

  const shippingForTotal = shipping ?? 0;
  summaryTotal.textContent = formatMoney(
    Math.max(0, subtotal - discountAmount + shippingForTotal)
  );
}

// ---- Steps ----
function updateProgress() {
  document.querySelectorAll(".checkout-progress-step").forEach((stepEl) => {
    const step = Number(stepEl.dataset.step);
    stepEl.classList.toggle("is-active", step === currentStep);
    stepEl.classList.toggle("is-done", step < currentStep);
    if (step === currentStep) {
      stepEl.setAttribute("aria-current", "step");
    } else {
      stepEl.removeAttribute("aria-current");
    }
  });
}

function showStep(step, { focusHeading = true } = {}) {
  currentStep = step;

  document.getElementById("step-1").hidden = step !== 1;
  document.getElementById("step-2").hidden = step !== 2;
  document.getElementById("step-3").hidden = step !== 3;

  updateProgress();
  readFormIntoDraft();

  if (focusHeading) {
    const heading = document.getElementById(`step-${step}-heading`);
    heading?.focus();
  }
}

// ---- Load cart lines ----
async function loadCartLines() {
  const cart = getCart();

  if (cart.length === 0) {
    window.location.href = "cart.html";
    return false;
  }

  summaryLoading.hidden = false;
  setStatus("");
  cartLines = [];

  try {
    for (const item of cart) {
      let product = null;
      try {
        product = await getProductById(item.id);
      } catch (error) {
        // INFO: ett misslyckat produktanrop ska inte stoppa hela kassan
        console.error(error);
      }

      // INFO: samma som cart.js – ta bort produkter som inte går att visa
      if (!product) {
        removeFromCart(item.id);
        continue;
      }

      const quantity = item.quantity;
      const price = Number(product.price) || 0;
      cartLines.push({
        id: product.id,
        title: product.title ?? "Product",
        thumbnail: product.thumbnail ?? "",
        price,
        quantity,
        lineTotal: price * quantity,
      });
    }

    updateCartBadge();

    if (cartLines.length === 0) {
      window.location.href = "cart.html";
      return false;
    }

    subtotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);

    // INFO: räkna om rabatt om delsumman ändrats (t.ex. varukorgen ändrades i annan flik)
    if (discountCode) {
      const amount = getDiscountAmount(discountCode, subtotal);
      discountAmount = amount ?? 0;
      if (amount === null) {
        discountCode = "";
        discountAmount = 0;
        discountInput.value = "";
      }
    }

    summaryLoading.hidden = true;
    renderSummary();
    return true;
  } catch (error) {
    console.error(error);
    summaryLoading.hidden = true;
    setStatus("Could not load your cart. Please go back and try again.", true);
    return false;
  }
}

// ---- Build order snapshot ----
function buildOrder() {
  const method = SHIPPING_METHODS[shippingMethodId];
  if (!method) {
    throw new Error("Invalid shipping method");
  }

  const shippingPrice = getShippingPrice() ?? 0;

  return {
    id: createOrderId(),
    createdAt: new Date().toISOString(),
    items: cartLines.map((line) => ({
      id: line.id,
      title: line.title,
      thumbnail: line.thumbnail,
      price: line.price,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    })),
    contact: {
      email: contactForm.email.value.trim(),
      firstName: contactForm.firstName.value.trim(),
      lastName: contactForm.lastName.value.trim(),
      phone: contactForm.phone.value.trim(),
    },
    shippingAddress: {
      street: deliveryForm.street.value.trim(),
      postalCode: deliveryForm.postalCode.value.trim(),
      city: deliveryForm.city.value.trim(),
      country: deliveryForm.country.value.trim(),
    },
    shippingMethod: {
      id: method.id,
      label: method.label,
      price: shippingPrice,
    },
    discount: discountCode
      ? { code: discountCode.toUpperCase(), amount: discountAmount }
      : null,
    subtotal,
    shipping: shippingPrice,
    discountAmount,
    total: getOrderTotal(),
    paymentStatus: "paid",
  };
}

// ---- Events: blur validation ----
function setupBlurValidation(form, getData, validateFn) {
  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("blur", () => {
      const name = input.name;
      if (!name || name === "paymentOutcome") return;

      touchedFields[name] = true;
      const result = validateFn(getData());
      clearFieldError(name);
      if (result.errors[name]) {
        showFieldError(name, result.errors[name]);
      }
    });
  });
}

function getContactData() {
  return {
    email: contactForm.email.value,
    firstName: contactForm.firstName.value,
    lastName: contactForm.lastName.value,
    phone: contactForm.phone.value,
  };
}

function getSelectedShippingMethodId() {
  const selected = deliveryForm.querySelector('input[name="shippingMethodId"]:checked');
  return selected?.value ?? "";
}

function getDeliveryData() {
  // INFO: läs alltid från DOM så draft-restore och manuellt val håller samma värde
  shippingMethodId = getSelectedShippingMethodId();

  return {
    street: deliveryForm.street.value,
    postalCode: deliveryForm.postalCode.value,
    city: deliveryForm.city.value,
    country: deliveryForm.country.value,
    shippingMethodId,
  };
}

function getPaymentData() {
  const outcome = paymentForm.querySelector('input[name="paymentOutcome"]:checked');
  return {
    cardName: paymentForm.cardName.value,
    cardNumber: paymentForm.cardNumber.value,
    cardExpiry: paymentForm.cardExpiry.value,
    cardCvc: paymentForm.cardCvc.value,
    paymentOutcome: outcome?.value ?? "",
  };
}

setupBlurValidation(contactForm, getContactData, validateContact);
setupBlurValidation(deliveryForm, getDeliveryData, validateAddress);
setupBlurValidation(paymentForm, getPaymentData, validatePaymentDemo);

// ---- Form submits ----
contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = validateContact(getContactData());
  clearErrorsForFields(["email", "firstName", "lastName", "phone"]);

  if (!result.valid) {
    showErrors(result.errors);
    return;
  }

  readFormIntoDraft();
  showStep(2);
});

deliveryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = validateAddress(getDeliveryData());
  clearErrorsForFields(["street", "postalCode", "city", "country", "shippingMethodId"]);

  if (!result.valid) {
    showErrors(result.errors);
    return;
  }

  readFormIntoDraft();
  showStep(3);
});

paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isPlacingOrder) return;

  paymentError.hidden = true;
  const result = validatePaymentDemo(getPaymentData());
  clearErrorsForFields([
    "cardName",
    "cardNumber",
    "cardExpiry",
    "cardCvc",
    "paymentOutcome",
  ]);

  if (!result.valid) {
    showErrors(result.errors);
    return;
  }

  // INFO: dubbelköp-skydd – knappen låses tills anropet är klart
  isPlacingOrder = true;
  placeOrderBtn.disabled = true;
  const originalLabel = placeOrderBtn.textContent;
  placeOrderBtn.textContent = "Processing...";

  try {
    await wait(1500);

    const outcome = getPaymentData().paymentOutcome;

    if (outcome === "fail") {
      // INFO: misslyckad betalning – behåll varukorg och formulär
      paymentError.hidden = false;
      paymentError.textContent =
        "Demo payment failed. Your cart and details were kept – you can try again.";
      return;
    }

    // INFO: spara ordern innan varukorgen töms
    try {
      const order = buildOrder();
      saveOrder(order);
      clearCart();
      clearCheckoutDraft();
      updateCartBadge();
      window.location.href = `confirmation.html?id=${encodeURIComponent(order.id)}`;
    } catch (error) {
      console.error(error);
      paymentError.hidden = false;
      paymentError.textContent =
        "Could not complete the order. Check your delivery option and try again.";
    }
  } finally {
    // INFO: om vi fortfarande är kvar på sidan (fail) lås upp knappen igen
    if (document.body.contains(placeOrderBtn)) {
      isPlacingOrder = false;
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = originalLabel;
    }
  }
});

document.getElementById("back-to-details-btn").addEventListener("click", () => {
  readFormIntoDraft();
  showStep(1);
});

document.getElementById("back-to-delivery-btn").addEventListener("click", () => {
  readFormIntoDraft();
  showStep(2);
});

deliveryForm.querySelectorAll('input[name="shippingMethodId"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    shippingMethodId = radio.value;
    clearFieldError("shippingMethodId");
    readFormIntoDraft();
    renderSummary();
  });
});

applyDiscountBtn.addEventListener("click", () => {
  const code = discountInput.value.trim();
  discountMessage.hidden = true;
  discountMessage.classList.remove("discount-success");
  discountMessage.classList.add("field-error");

  if (!code) {
    discountCode = "";
    discountAmount = 0;
    readFormIntoDraft();
    renderSummary();
    return;
  }

  const amount = getDiscountAmount(code, subtotal);
  if (amount === null) {
    discountMessage.hidden = false;
    discountMessage.textContent = "That discount code is not valid.";
    discountCode = "";
    discountAmount = 0;
    readFormIntoDraft();
    renderSummary();
    return;
  }

  discountCode = code.toUpperCase();
  discountAmount = amount;
  discountMessage.hidden = false;
  discountMessage.classList.remove("field-error");
  discountMessage.classList.add("discount-success");
  discountMessage.textContent = `Code ${discountCode} applied.`;
  readFormIntoDraft();
  renderSummary();
});

// ---- Start ----
async function startCheckout() {
  const ok = await loadCartLines();
  if (!ok) return;

  const draft = getCheckoutDraft();
  fillFormsFromDraft(draft);
  renderSummary();
  showStep(currentStep, { focusHeading: false });
}

startCheckout();
