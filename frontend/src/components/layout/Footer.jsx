import Image from "next/image";
import Link from "next/link";

const focus =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const linkClassName = `text-primary underline underline-offset-2 hover:decoration-2 ${focus}`;
const headingClassName = "text-16px font-semibold text-primary";

export default function Footer({
  storeName = "Lurnexa",
  logo,
  homeHref = "/",
  productsHref = "/products",
  categories = [],
  aboutHref,
  contactHref,
  shippingHref,
  returnsHref,
  termsHref,
  privacyHref,
  email,
  phone,
  address,
  copyrightText = `\u00A9 ${storeName}. All rights reserved.`,
}) {
  const groups = [
    {
      title: "Shop",
      links: [
        ["All Products", productsHref],
        ...categories.map(({ label, href }) => [label, href]),
      ],
    },
    { title: "About", links: [["About Us", aboutHref]] },
    {
      title: "Customer Support",
      links: [
        ["Contact Us", contactHref],
        ["Shipping Information", shippingHref],
        ["Returns and Refunds", returnsHref],
      ],
    },
    {
      title: "Legal",
      links: [
        ["Terms and Conditions", termsHref],
        ["Privacy Policy", privacyHref],
      ],
    },
  ];

  return (
    <footer className="border-t border-border bg-card text-start text-foreground">
      <div className="mx-auto grid max-w-[128rem] gap-24px px-16px py-32px sm:px-24px">
        <div className="grid gap-x-24px gap-y-24px text-14px wrap-anywhere sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <Link
            href={homeHref}
            aria-label={`${storeName} home`}
            className={`flex min-w-0 flex-wrap items-center gap-8px self-start justify-self-start font-heading text-24px font-bold text-primary hover:underline ${focus}`}
          >
            {logo && (
              <Image
                src={logo.src}
                width={logo.width}
                height={logo.height}
                alt=""
                className="h-auto max-h-48px max-w-full object-contain"
              />
            )}
            <bdi>{storeName}</bdi>
          </Link>

          {groups.map(({ title, links }) => {
            const availableLinks = links.filter(([, href]) => href);
            if (!availableLinks.length) return null;

            return (
              <nav key={title} aria-label={title} className="min-w-0">
                <h2 className={headingClassName}>{title}</h2>
                <ul className="mt-8px grid gap-8px">
                  {availableLinks.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className={linkClassName}>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            );
          })}

          {(email || phone || address) && (
            <section className="min-w-0">
              <h2 className={headingClassName}>Contact details</h2>
              <address className="mt-8px grid gap-8px not-italic">
                {email && (
                  <a href={`mailto:${email}`} className={linkClassName}>
                    <bdi dir="ltr">{email}</bdi>
                  </a>
                )}
                {phone && (
                  <a
                    href={`tel:${phone.replace(/[\s().-]/g, "")}`}
                    className={linkClassName}
                  >
                    <bdi dir="ltr">{phone}</bdi>
                  </a>
                )}
                {address && (
                  <p dir="auto" className="whitespace-pre-line">
                    {address}
                  </p>
                )}
              </address>
            </section>
          )}
        </div>

        <p
          className="border-t border-border pt-16px text-14px wrap-anywhere"
          dir="auto"
        >
          {copyrightText}
        </p>
      </div>
    </footer>
  );
}
