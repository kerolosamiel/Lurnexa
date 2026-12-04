export const categories = [
  { slug: "restorative", label: "Restorative" },
  { slug: "impression-lab", label: "Impression & Lab" },
  { slug: "whitening", label: "Whitening" },
  { slug: "clinical-essentials", label: "Clinical Essentials" },
].map((category) => ({
  ...category,
  href: `/category/${category.slug}`,
}));

export function findCategory(slug) {
  return categories.find((item) => item.slug === slug);
}
