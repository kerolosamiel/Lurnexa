import { notFound } from "next/navigation";
import { findCategory } from "../categories";

export default async function CategoryLayout({ children, params }) {
  const { slug } = await params;
  if (!findCategory(slug)) notFound();

  return children;
}
