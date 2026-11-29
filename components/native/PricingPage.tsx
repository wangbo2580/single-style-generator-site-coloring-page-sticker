// Pricing: tier cards side by side with the billing toggle (monthly default),
// the approved comparison table and FAQ below. The cards' figures are the
// contract prices: the big number is what a buyer pays today — the monthly
// price on monthly view, the monthly equivalent on yearly view beside its
// "billed yearly" total and the two free months. The approved "plans"
// section's who-it's-for text becomes each card's blurb, so the plan copy
// renders once, on the card.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Section, FaqList, RichText } from "./Section";
import BillingPlans, { type PlanCard } from "./BillingPlans";
import { uiStringsFor } from "../../lib/ui-strings";

const creatorFeatures = [
  "200 cloud-drawn pages a month",
  "A stronger drawing model for cleaner, more detailed pages",
  "Unused pages don't roll over — the count restarts each month",
  "No watermark on anything you make",
];

const sellerFeatures = [
  "800 cloud-drawn pages a month",
  "Batch book PDF — bind up to 100 pages per book",
  "Commercial license for everything you make",
  "Everything in Creator",
];

const freeFeatures = [
  "Photo conversions on your own device, no stated cap",
  "PNG, PDF and direct print — A4 at 300 DPI",
  "No sign-up, no watermark",
  "Personal use",
];

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const freeCta = content.ctas?.[0];
  const sections = content.sections ?? [];
  const plansSection = sections.find((section) => section.id === "plans");
  const blurbs = new Map((plansSection?.items ?? []).map((item) => [item.title, item.body]));
  // The approved questions live in the schema FAQPage (pricing.json has no
  // top-level faq array); render them so "the questions below" is real copy.
  type SchemaNode = { "@type"?: string; mainEntity?: { name?: string; acceptedAnswer?: { text?: string } }[] };
  const schema = content.schema as { "@graph"?: SchemaNode[] } | undefined;
  const schemaFaq = (schema?.["@graph"] ?? [])
    .filter((node) => node["@type"] === "FAQPage")
    .flatMap((node) => node.mainEntity ?? [])
    .map((entry) => ({ question: entry.name ?? "", answer: entry.acceptedAnswer?.text ?? "" }))
    .filter((entry) => entry.question && entry.answer);
  const faq = content.faq?.length ? content.faq : schemaFaq;
  const plans: PlanCard[] = [
    {
      id: "free",
      name: "Free",
      billing: "monthly",
      both: true,
      blurb: blurbs.get("Free"),
      priceLine: "$0",
      priceNote: "free forever",
      features: freeFeatures,
      ctaHref: freeCta?.href ?? "/photo-to-coloring-page/",
      ctaLabel: freeCta?.label ?? "Try the free converter",
    },
    {
      id: "creator",
      name: "Creator",
      billing: "monthly",
      blurb: blurbs.get("Creator"),
      priceLine: "$9",
      priceNote: "per month",
      flag: "Most popular",
      features: creatorFeatures,
      comingSoon: true,
    },
    {
      id: "seller",
      name: "Seller",
      billing: "monthly",
      blurb: blurbs.get("Seller"),
      priceLine: "$24",
      priceNote: "per month",
      features: sellerFeatures,
      comingSoon: true,
    },
    {
      id: "creator-yearly",
      name: "Creator",
      billing: "yearly",
      blurb: blurbs.get("Creator yearly"),
      priceLine: "$7.50",
      priceNote: "per month",
      billedLine: "Billed $90 yearly",
      saveLine: s.pricing.saveLine,
      features: creatorFeatures,
      comingSoon: true,
    },
    {
      id: "seller-yearly",
      name: "Seller",
      billing: "yearly",
      blurb: blurbs.get("Seller yearly"),
      priceLine: "$20",
      priceNote: "per month",
      billedLine: "Billed $240 yearly",
      saveLine: s.pricing.saveLine,
      features: sellerFeatures,
      comingSoon: true,
    },
  ];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lede"><RichText text={content.heroText} /></p> : null}
        </section>

        <section id="plans" className="section">
          <div className="container">
          <BillingPlans plans={plans} lang={config.language} />
          <p className="plans-fineprint">
            Paid plans renew monthly or yearly until you cancel. Refunds follow the{" "}
            <a href="/refund-policy/">refund policy</a>, and questions go to the{" "}
            <a href="/contact/">contact page</a>.
          </p>
          </div>
        </section>

        <div className="sections">
          {sections.map((section) =>
            section.id === "plans" ? null : <Section key={section.id} section={section} />,
          )}
        </div>

        {faq?.length ? (
          <section className="section" id="faq">
            <div className="container">
              <div className="faq-col">
                <h2>Frequently asked questions</h2>
                <FaqList entries={faq} />
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
