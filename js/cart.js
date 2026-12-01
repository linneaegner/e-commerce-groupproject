// Varukorg: visa varor, ändra antal, totalsumma och länk till checkout.

import {
  getCart,
  setQuantityInCart,
  removeFromCart,
} from "./storage.js";
import { getProductById } from "./productData.js";
import { updateCartBadge } from "./navigation.js";

const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const backLink = document.querySelector("#back-link");
const cartEmpty = document.querySelector("#cart-empty");
const cartStatus = document.querySelector("#cart-status");
const checkoutButton = document.querySelector("#checkout-button");

backLink.addEventListener("click", (e) => {
  if (history.length > 1) {
    e.preventDefault();
    history.back();
  }
});

async function showCart() {
  // INFO: läs alltid färsk cart från localStorage (inte en snapshot från sidladdning)
  const cart = getCart();
  cartEmpty.hidden = cart.length > 0;

  cartStatus.textContent = "Loading cart...";
  cartStatus.hidden = false;
  checkoutButton.disabled = true;

  try {
    for (const item of cart) {
      const product = await getProductById(item.id);

      if (!product) {
        removeFromCart(item.id);
        continue;
      }

      const row = document.createElement("tr");
      row.dataset.id = item.id;

      const productCell = document.createElement("td");

      const productBox = document.createElement("div");
      productBox.className = "cart-product";

      const image = document.createElement("img");
      image.className = "cart-image";
      image.src = product.thumbnail;
      image.alt = product.title;

      const imageLink = document.createElement("a");
      imageLink.href = `product.html?id=${product.id}`;
      imageLink.append(image);

      const info = document.createElement("div");
      info.className = "cart-product-info";

      const name = document.createElement("p");
      name.textContent = product.title;

      const nameLink = document.createElement("a");
      nameLink.href = `product.html?id=${product.id}`;
      nameLink.append(name);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = "Remove";

      info.append(nameLink, removeButton);
      productBox.append(imageLink, info);
      productCell.append(productBox);

      const priceCell = document.createElement("td");
      priceCell.textContent = product.price.toFixed(2) + " kr";

      const quantityCell = document.createElement("td");

      const quantityBox = document.createElement("div");
      quantityBox.className = "cart-quantity";

      const minusButton = document.createElement("button");
      minusButton.type = "button";
      minusButton.textContent = "-";
      minusButton.setAttribute("aria-label", "Decrease quantity");

      const quantity = document.createElement("span");
      quantity.textContent = item.quantity;

      const plusButton = document.createElement("button");
      plusButton.type = "button";
      plusButton.textContent = "+";
      plusButton.setAttribute("aria-label", "Increase quantity");

      quantityBox.append(minusButton, quantity, plusButton);
      quantityCell.append(quantityBox);

      const totalCell = document.createElement("td");
      row.dataset.total = product.price * item.quantity;
      totalCell.textContent = (product.price * item.quantity).toFixed(2) + " kr";

      row.append(productCell, priceCell, quantityCell, totalCell);
      cartItems.append(row);
      updateTotalPrice();

      plusButton.addEventListener("click", () => {
        item.quantity = item.quantity + 1;
        setQuantityInCart(item.id, item.quantity);

        quantity.textContent = item.quantity;
        totalCell.textContent = (product.price * item.quantity).toFixed(2) + " kr";

        row.dataset.total = product.price * item.quantity;
        updateTotalPrice();
        updateCartBadge();
      });

      minusButton.addEventListener("click", () => {
        if (item.quantity > 1) {
          item.quantity = item.quantity - 1;
          setQuantityInCart(item.id, item.quantity);

          quantity.textContent = item.quantity;
          totalCell.textContent = (product.price * item.quantity).toFixed(2) + " kr";

          row.dataset.total = product.price * item.quantity;
          updateTotalPrice();
          updateCartBadge();
        }
      });

      removeButton.addEventListener("click", () => {
        removeFromCart(item.id);
        row.remove();
        updateTotalPrice();
        updateCartBadge();

        cartEmpty.hidden = getCart().length > 0;
        checkoutButton.disabled = getCart().length === 0;
      });
    }

    cartStatus.hidden = true;
    cartEmpty.hidden = getCart().length > 0;
    checkoutButton.disabled = getCart().length === 0;
  } catch (error) {
    cartStatus.textContent = "Could not load all cart items. Please reload the page.";
    cartStatus.hidden = false;
    console.error(error);
  }
}

function updateTotalPrice() {
  let total = 0;

  const rows = cartItems.querySelectorAll("tr[data-total]");

  for (const row of rows) {
    total = total + Number(row.dataset.total);
  }
  cartTotal.textContent = total.toFixed(2) + " kr";
}

// INFO: köpet sker i checkout – här går vi bara vidare om varukorgen inte är tom
checkoutButton.addEventListener("click", () => {
  if (getCart().length === 0) {
    return;
  }
  window.location.href = "checkout.html";
});

showCart();
