import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import RouteAwareHeader from "@/components/layout/RouteAwareHeader";
import { AuthProvider } from "@/components/providers/auth-provider.jsx";
import { getSiteOrigin } from "@/lib/site-origin";
import { categories } from "./category/categories";
import "@/styles/tokens.css";
import "@/styles/global.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const storeName = "Lurnexa Dental Store";
const description =
  "Explore Lurnexa, a dental storefront for professional dental supplies.";

export const metadata = {
  title: { default: storeName, template: `%s | ${storeName}` },
  description,
  applicationName: storeName,
  metadataBase: getSiteOrigin(),
  openGraph: {
    title: storeName,
    description,
    siteName: storeName,
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary", title: storeName, description },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <Suspense
            fallback={<Header categories={categories} cartCount={null} />}
          >
            <RouteAwareHeader categories={categories} cartCount={null} />
          </Suspense>
          <div className="flex-1">{children}</div>
          <Footer categories={categories} productsHref="/products" />
        </AuthProvider>
      </body>
    </html>
  );
}
