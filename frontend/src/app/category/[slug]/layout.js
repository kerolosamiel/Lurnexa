import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import { categories, findCategory } from "../categories";

export default async function CategoryLayout({ children, params }) {
  const { slug } = await params;
  const category = findCategory(slug);
  if (!category) notFound();

  return (
    <>
      <Header
        activeCategoryHref={category.href}
        cartCount={null}
        categories={categories}
      />
      {children}
    </>
  );
}
