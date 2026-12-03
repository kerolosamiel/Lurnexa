import HomeBrandsStrip from "@/components/home/HomeBrandsStrip";
import HomeCategoryCards from "@/components/home/HomeCategoryCards";
import HomeFeaturedProducts from "@/components/home/HomeFeaturedProducts";
import HomeNewArrivals from "@/components/home/HomeNewArrivals";
import HeroBanner from "@/components/home/HeroBanner";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import Card from "@/components/ui/Card";

const title = "Lurnexa Dental Store | Dental Supplies for Your Practice";
const description =
  "Explore dental instruments, consumables, and infection control supplies for your practice with Lurnexa Dental Store’s supply guide.";

export const metadata = {
  title,
  description,
  openGraph: {
    type: "website",
    siteName: "Lurnexa Dental Store",
    title,
    description,
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export default function Home() {
  return (
    <main className="mx-auto grid max-w-[128rem] gap-24px px-16px py-24px sm:px-24px sm:py-48px">
      <HeroBanner
        title="Dental supplies for your practice"
        description="Lurnexa Dental Store is for dental teams sourcing instruments, consumables, and supplies for everyday care."
        action={{ href: "#supply-guide", label: "Explore the supply guide" }}
      />
      <HomeCategoryCards />
      <HomeFeaturedProducts />
      <HomeNewArrivals />
      <HomeBrandsStrip />
      <WhyChooseUs />
      <Card
        id="supply-guide"
        tabIndex={-1}
        variant="outline"
        title="Dental supply guide"
        className="scroll-mbs-24px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <ul className="grid gap-16px md:grid-cols-3">
          <li>
            <h3 className="font-semibold">Instruments</h3>
            <p>Check instrument sizes and compatibility with your setup.</p>
          </li>
          <li>
            <h3 className="font-semibold">Consumables</h3>
            <p>Review pack sizes against your practice’s typical usage.</p>
          </li>
          <li>
            <h3 className="font-semibold">Infection control</h3>
            <p>Match protective supplies to your practice’s protocols.</p>
          </li>
        </ul>
      </Card>
    </main>
  );
}
