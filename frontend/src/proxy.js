import { NextResponse } from "next/server";
import { findCategory } from "./app/category/categories";

export const config = {
  matcher: "/category/:slug",
};

export function proxy(request) {
  const slug = request.nextUrl.pathname.split("/")[2];
  try {
    if (findCategory(decodeURIComponent(slug))) return NextResponse.next();
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
  }

  // Reject unsupported slugs before the dynamic route can stream a 200 shell.
  return NextResponse.rewrite(new URL("/_not-found", request.url));
}
