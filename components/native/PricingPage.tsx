import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionBody, SectionList, renderInline } from "./PageBody";
import { PricingPlans } from "./PricingPlans";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The pricing page: cards with the price a buyer pays today, one comparison
// table, and the approved sections in their approved order.

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

type Cell = string | { text?: string; href?: string };
type TableRow = {
  cells?: ReadonlyArray<Cell>;
  sourceUrl?: string;
  lastCheckedAt?: string;
};
type LooseTable = { caption?: string; columns?: ReadonlyArray<string>; rows?: ReadonlyArray<TableRow>; lastCheckedAt?: string };

function SectionTable({ table, withSources }: { table: LooseTable; withSources?: boolean }) {
  const columns = table.columns ?? [];
  const rows = table.rows ?? [];
  return (
    <div className="compare-scroll">
      <table className="table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th scope="col" key={i}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {(row.cells ?? []).map((cell, ci) => {
                const text = typeof cell === "string" ? cell : (cell.text ?? "");
                const linked = withSources && ci === 1 && row.sourceUrl;
                return (
                  <td key={ci}>
                    {linked ? (
                      <a href={row.sourceUrl} target="_blank" rel="noreferrer">
                        {text}
                      </a>
                    ) : (
                      text
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CheckedLine({ table, prefix }: { table: LooseTable; prefix: string }) {
  const at = table.lastCheckedAt;
  if (!at) return null;
  return (
    <p className="aside-note">
      {prefix}
      <time dateTime={at}>{formatDate(at)}</time>
    </p>
  );
}

function PlanSection({ sec, s }: { sec: PageSection; s: ReturnType<typeof uiStringsFor> }) {
  return (
    <section id={sec.id} className="section">
      <h2>{sec.title}</h2>
      <SectionBody body={sec.body} />
      <PricingPlans strings={s} items={sec.items} />
      {sec.table ? (
        <>
          <SectionTable table={(sec.table ?? {}) as LooseTable} />
          <CheckedLine table={(sec.table ?? {}) as LooseTable} prefix={s.pricing.checkedLine.split("{date}")[0]} />
        </>
      ) : null}
    </section>
  );
}

function ComparisonSection({ sec, s }: { sec: PageSection; s: ReturnType<typeof uiStringsFor> }) {
  return (
    <section id={sec.id} className="section compare-section">
      <h2>{sec.title}</h2>
      <SectionBody body={sec.body} />
      {sec.table ? (
        <>
          <SectionTable table={(sec.table ?? {}) as LooseTable} withSources />
          <CheckedLine table={(sec.table ?? {}) as LooseTable} prefix={s.pricing.comparedLine.split("{date}")[0]} />
        </>
      ) : null}
    </section>
  );
}

function FaqSection({ sec, content }: { sec: PageSection; content: PageContent }) {
  return (
    <section id={sec.id} className="section">
      <h2>{sec.title}</h2>
      <SectionBody body={sec.body} />
      {(content.faq ?? []).map((item, i) => (
        <details className="faq-item" key={item.question}>
          <summary>{item.question}</summary>
          <p className="faq-body">{renderInline(item.answer, `pricing-faq-${i}`)}</p>
        </details>
      ))}
    </section>
  );
}

export function PricingPage({ content, config, path }: { content: PageContent; config: SiteConfig; path?: string }) {
  const s = uiStringsFor(config.language);
  const route = path ?? "/pricing/";
  const sections = content.sections ?? [];
  return (
    <div className="site-page">
      <SiteHeader config={config} path={route} />
      <main id="main">
        <div className="container">
          <section className="section pricing-hero">
            <h1>{content.h1}</h1>
            <p className="hero-lede">{renderInline(content.heroText, "pricing-lede")}</p>
            {content.ctas?.length ? (
              <p className="hero-ctas">
                {content.ctas.map((cta) => (
                  <a key={cta.href} className={cta.primary ? "btn-outline" : "quiet-link"} href={cta.href}>
                    {cta.label}
                  </a>
                ))}
              </p>
            ) : null}
          </section>
          {sections.map((sec) => {
            if (sec.id === "plans") return <PlanSection sec={sec} s={s} key={sec.id} />;
            if (sec.id === "comparison") return <ComparisonSection sec={sec} s={s} key={sec.id} />;
            if (sec.id === "faq") return <FaqSection sec={sec} content={content} key={sec.id} />;
            return <SectionList sections={[sec]} key={sec.id} />;
          })}
        </div>
      </main>
      <SiteFooter config={config} path={route} />
    </div>
  );
}
