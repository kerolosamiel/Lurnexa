// Temporary fixtures shaped for ProductGrid. They do not describe an API.
const sampleBrands = new Map([
  [
    "sample-audio",
    {
      name: "Sample Audio",
      products: [
        { id: "sample-headphones", name: "Studio Headphones" },
        { id: "sample-earbuds", name: "Wireless Earbuds" },
        { id: "sample-speaker", name: "Portable Speaker" },
        { id: "sample-microphone", name: "USB Microphone" },
      ],
    },
  ],
  [
    "sample-office",
    {
      name: "Sample Office",
      products: [{ id: "sample-keyboard", name: "Compact Keyboard" }],
    },
  ],
  ["sample-empty", { name: "Sample Home", products: [] }],
]);

// Replace this lookup with the confirmed brand-products request and normalize
// successful responses to { name, products }. Return null for a missing brand
// and reject for request failures.
export async function getBrandProducts(id) {
  return sampleBrands.get(id) ?? null;
}
