# ELLUNE – E-commerce group project

Vanilla HTML, CSS and JavaScript store for beauty and style products. Product data comes from [DummyJSON Products API](https://dummyjson.com/docs/products).

**Live site:** [linneaegner.github.io/e-commerce-groupproject](https://linneaegner.github.io/e-commerce-groupproject/)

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
- Completed orders are saved in `localStorage` as snapshots (for a future order-history UI)
- Demo payment can succeed or fail on purpose; a failed payment keeps cart and form data

## How catalog pagination works

- Each Load more click shows up to 12 cards (`PAGE_SIZE`)
- Each API call asks for 30 products (`FETCH_LIMIT`) with `skip` / `limit`
- Theme filtering happens locally; leftover matching products stay in a buffer for the next click
- `nextSkip` always follows how many products the API returned, not how many were shown

## Sorting limitation

Locally created products are shown first. Edited products show their new price on the card, but their position in the list still follows the API sort order (DummyJSON sorts on its own data). Local fallback search sorts everything in the browser.

## Storage keys

| Key | Where | Purpose |
| --- | --- | --- |
| `cart` | localStorage | Cart items and quantities |
| `favorites` | localStorage | Favorite product ids |
| `productCache` | localStorage | Products seen from the API (fallback search) |
| `localProducts` | localStorage | Created or edited products (`isLocalCreated: true` for new ones) |
| `deletedProductIds` | localStorage | Ids removed by the user so they do not reappear from the API |
| `orders` | localStorage | Completed orders (snapshots with name, qty, price at purchase) |
| `checkoutDraft` | sessionStorage | In-progress checkout form (never includes card/CVC) |

Locally created products get a unique id from `Date.now()` because DummyJSON always returns id `195` for create.

## Run locally

```bash
npx serve .
```

Open the URL shown in the terminal (ES modules need `http://`, not `file://`).

## Image credits

Hero and category images are from [Unsplash](https://unsplash.com) and used under the [Unsplash License](https://unsplash.com/license).

Approximate sources used for the landing page:

- Beauty / makeup lifestyle photography (hero and makeup tile)
- Fragrance bottle photography
- Skincare product photography
- Fashion dress photography
- Handbag photography
- Men’s shirt / fashion photography

If you replace images, keep credit + license notes here.
