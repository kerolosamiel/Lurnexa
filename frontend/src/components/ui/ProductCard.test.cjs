const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { JSDOM } = require("jsdom");
const { transformSync } = require("next/dist/compiled/babel/core");
const transformModules = require("next/dist/compiled/babel/plugin-transform-modules-commonjs");
const jsx = require("next/dist/compiled/babel/preset-react");
const { act, createElement } = require("react");
const { createRoot } = require("react-dom/client");
const { renderToStaticMarkup } = require("react-dom/server");

// Load the actual JSX and shared components with the installed Next.js Babel.
const previousLoader = require.extensions[".jsx"];
let ProductCard;
try {
  require.extensions[".jsx"] = (module, filename) => {
    const source = new TextDecoder("utf-8", { fatal: true }).decode(
      readFileSync(filename),
    );
    const { code } = transformSync(source, {
      babelrc: false,
      configFile: false,
      filename,
      plugins: [transformModules],
      presets: [[jsx, { runtime: "automatic" }]],
    });
    module._compile(code, filename);
  };
  ProductCard = require("./ProductCard.jsx").default;
} finally {
  if (previousLoader) require.extensions[".jsx"] = previousLoader;
  else delete require.extensions[".jsx"];
}

const details = {
  name: "Test product",
  price: 1234.5,
  currency: "EUR",
  rating: 4.25,
};

function renderCard(t, props) {
  const dom = new JSDOM(
    renderToStaticMarkup(createElement(ProductCard, { ...details, ...props })),
  );
  t.after(() => dom.window.close());
  return dom.window.document;
}

test("an invalid locale falls back to English for price and rating", (t) => {
  for (const locale of ["not_a_locale", null]) {
    const doc = renderCard(t, { locale });
    assert.match(doc.body.textContent, /€1,234\.50/);
    assert.match(doc.body.textContent, /Rating: 4\.25 \/ 5/);
  }
});

test("an invalid currency shows the price fallback and retains the rating", (t) => {
  for (const currency of ["EU", Symbol("EUR")]) {
    const doc = renderCard(t, { currency, locale: "de-DE" });
    assert.match(doc.body.textContent, /Price unavailable/);
    assert.match(doc.body.textContent, /Rating: 4,25 \/ 5/);
  }
});

test("formats valid price and rating and connects the heading and stock badge", (t) => {
  const doc = renderCard(t, { locale: "de-DE", inStock: false });
  assert.match(doc.body.textContent, /1\.234,50\s€/);
  assert.match(doc.body.textContent, /Rating: 4,25 \/ 5/);
  const article = doc.querySelector("article");
  const heading = doc.getElementById(article.getAttribute("aria-labelledby"));
  assert.equal(heading.textContent, details.name);
  const cart = article.querySelector("button");
  const badge = doc.getElementById(cart.getAttribute("aria-describedby"));
  assert.equal(badge.textContent, "Out of Stock");
  assert(badge.classList.contains("text-12px"));
  assert(cart.disabled);
});

test("pending actions ignore repeat clicks and announce confirmed outcomes", async (t) => {
  const dom = new JSDOM('<div id="root"></div>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const container = dom.window.document.getElementById("root");
  const root = createRoot(container);
  t.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  const cartResult = Promise.withResolvers();
  const wishlistResult = Promise.withResolvers();
  const onAddToCart = t.mock.fn(() => cartResult.promise);
  const onWishlistChange = t.mock.fn(() => wishlistResult.promise);
  const props = { ...details, inStock: true, onAddToCart, onWishlistChange };
  await act(() => root.render(createElement(ProductCard, props)));
  const [cart, wishlist] = container.querySelectorAll("button");
  await act(() => {
    cart.click();
    cart.click();
    wishlist.click();
    wishlist.click();
  });
  assert.equal(onAddToCart.mock.callCount(), 1);
  assert.equal(onWishlistChange.mock.callCount(), 1);
  assert.deepEqual(onWishlistChange.mock.calls[0].arguments, [true]);
  for (const button of [cart, wishlist]) {
    assert.equal(button.getAttribute("aria-disabled"), "true");
    assert.equal(button.getAttribute("aria-busy"), "true");
    assert(button.querySelector('[aria-hidden="true"] .size-16px'));
    assert.equal(button.querySelector('[role="status"]'), null);
  }
  assert.match(container.textContent, /Adding to cart…/);
  assert.match(container.textContent, /Updating wishlist…/);
  assert.doesNotMatch(container.textContent, /Added to /);
  assert.equal(wishlist.getAttribute("aria-pressed"), "false");

  await act(async () => {
    cartResult.resolve();
    wishlistResult.resolve();
  });
  const statuses = [...container.querySelectorAll('[role="status"]')];
  assert.deepEqual(
    statuses.map((status) => status.textContent),
    ["Added to cart.", "Added to wishlist."],
  );
  assert.equal(wishlist.getAttribute("aria-pressed"), "false");
  await act(() =>
    root.render(
      createElement(ProductCard, {
        ...props,
        wishlisted: true,
        onAddToCart: () => Promise.reject(new Error("Cart error")),
        onWishlistChange: () => Promise.reject(new Error("Wishlist error")),
      }),
    ),
  );
  assert.equal(wishlist.getAttribute("aria-pressed"), "true");
  await act(async () => {
    cart.click();
    wishlist.click();
  });
  const alerts = [...container.querySelectorAll('[role="alert"]')];
  assert.deepEqual(
    alerts.map((alert) => alert.textContent),
    [
      "Couldn’t add to cart. Try again.",
      "Couldn’t update wishlist. Try again.",
    ],
  );
  assert.equal(wishlist.getAttribute("aria-pressed"), "true");
  assert.equal(cart.hasAttribute("aria-busy"), false);
  assert.equal(wishlist.hasAttribute("aria-busy"), false);
});
