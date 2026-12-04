import {
  BookOpenTextIcon,
  DentalCareIcon,
  PackageIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId } from "react";
import Card from "@/components/ui/Card";

const benefits = [
  {
    icon: DentalCareIcon,
    title: "Focused on dental teams",
    description:
      "A storefront centered on instruments, consumables, and supplies for everyday dental care.",
  },
  {
    icon: BookOpenTextIcon,
    title: "Practical buying guidance",
    description:
      "The supply guide highlights what to check, from instrument compatibility to your practice’s protocols.",
  },
  {
    icon: PackageIcon,
    title: "Help planning restocks",
    description:
      "Use the guide’s pack-size tip to plan consumable orders around your practice’s typical usage.",
  },
];

export default function WhyChooseUs() {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-16px">
      <h2 id={headingId} className="text-30px font-semibold text-primary">
        Why Choose Us
      </h2>
      <ul role="list" className="grid gap-16px md:grid-cols-3">
        {benefits.map(({ icon, title, description }) => (
          <li key={title} className="min-w-0">
            <Card variant="outline" className="h-full content-start">
              <span
                aria-hidden="true"
                className="grid size-48px place-items-center rounded-lg bg-card text-primary"
              >
                <HugeiconsIcon icon={icon} className="size-24px" />
              </span>
              <div className="grid gap-8px">
                <h3 className="text-20px leading-snug font-semibold text-primary">
                  {title}
                </h3>
                <p>{description}</p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
