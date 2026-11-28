# Scarlet FX Studio

Website for handmade prosthetics, wigs, hair pieces and special effects, for production companies, cosplayers and hobbyists, with custom orders.

## Stack

Plain HTML, CSS and JavaScript. There is no build step, and it runs directly on GitHub Pages.

```
index.html        page shell (header, side panel, search, footer)
css/styles.css    all styling (colours/fonts are variables at the top)
js/data.js        categories, products and gallery items  ← edit this
js/app.js         routing, page transitions, side panel, search, pages
images/           logo, favicon, product photos
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

then visit http://localhost:8000

## Editing content

- **Products:** add entries to `PRODUCTS` in `js/data.js` (`price: null` shows "Price on request").
- **Product photos:** put images in `images/products/` and set `image: "images/products/name.jpg"`.
- **Subcategories:** add `subcategories: [{ slug: "ears", name: "Ears" }]` to a category, then set `subcategory: "ears"` on products. The side panel turns them into an expandable list automatically.
- **Logo:** in `index.html`, replace the `.logo` text with `<img src="images/logo.svg" alt="Scarlet FX Studio">`.

## Roadmap

- [ ] Real products, prices and photos
- [ ] Logo
- [ ] Backend: client accounts, admin panel, custom-order inbox, checkout
