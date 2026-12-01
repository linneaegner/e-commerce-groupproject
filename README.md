# ELLUNE

Vanilla HTML, CSS and JavaScript store for beauty and style products. Product data comes from the [DummyJSON Products API](https://dummyjson.com/docs/products).

This repository is a further development of a school group project.

In the group project I built the API and storage layer, the product catalog with filtering and sorting, and the product detail page, including create, update and delete.

In this version I reworked every page. The largest changes are the navigation (search, with separate mobile and desktop layouts), the home page, checkout and the CSS. I decided what to change, wrote a plan for the behavior, and used an agent in Grok Build to implement it. I then reviewed the code against that plan. Accessibility was tested with keyboard access through the flow, visible focus, and manual checks in WAVE.

**This version:** [linneaegner.github.io/e-commerce-groupproject](https://linneaegner.github.io/e-commerce-groupproject/)

**Original group project:** [ellan13.github.io/ecommerce-groupproject](https://ellan13.github.io/ecommerce-groupproject/)

## Features

- Home page with hero, category tiles and featured products
- Product catalog with API search, category filter, price sort, Load more and Create
- Product detail page with Update / Delete (CRUD continues there)
- Favorites and cart stored in `localStorage`
- Guest checkout in three steps (details → delivery → payment) with order summary
- Demo card payment (no real charges; card data is never stored)
- Order confirmation with a saved product snapshot
- Responsive layout and keyboard-friendly navigation

## Checkout

- Open **Checkout** from the cart (empty cart cannot continue)
- Progress: Details → Delivery → Payment
- Discount codes: `ELLUNE10` (10% off), `WELCOME50` (50 kr off)
- Free standard shipping when subtotal is at least 500 kr
- Form draft is kept in `sessionStorage` while the tab is open
- Completed orders are saved in `localStorage` as snapshots
- Demo payment can succeed or fail on purpose; a failed payment keeps cart and form data

## Storage keys

| Key | Where | Purpose |
| --- | --- | --- |
| `cart` | localStorage | Cart items and quantities |
| `favorites` | localStorage | Favorite product ids |
| `productCache` | localStorage | Products seen from the API (fallback search) |
| `localProducts` | localStorage | Created or edited products (`isLocalCreated: true` for new ones) |
| `deletedProductIds` | localStorage | Ids removed by the user so they do not reappear from the API |
| `orders` | localStorage | Completed orders (product snapshot + contact/shipping for confirmation) |
| `checkoutDraft` | sessionStorage | In-progress checkout form (never includes card/CVC) |

Locally created products get a unique id from `Date.now()` because DummyJSON always returns id `195` for create.

## Run locally

```bash
npx serve .
```

Open the URL shown in the terminal (ES modules need `http://`, not `file://`).

## Image credits

Hero and category images are from [Unsplash](https://unsplash.com) and used under the [Unsplash License](https://unsplash.com/license).
