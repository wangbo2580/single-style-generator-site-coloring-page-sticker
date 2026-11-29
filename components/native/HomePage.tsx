import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderInline, SmartImg, UpdatedLine } from "./PageBody";
import type { SectionLike } from "./PageBody";
import { TextToColoringTool } from "./TextToColoringTool";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type Strings = ReturnType<typeof uiStringsFor>;
type ItemLike = { title?: string; body?: string };

// The home page, after the approved drawing: the text tool is the first
// screen's working centre with its tips card beside it; the sections follow in
// their given order — steps with the colouring photo, print-ready beside the
// printed pages, the honest limits as a quiet list — and the FAQ comes last,
// in two columns.

function StepsRow({ sec, s }: { sec: SectionLike; s: Strings }) {
  const steps = (sec.steps ?? sec.items ?? []) as ReadonlyArray<ItemLike>;
  return (
    <section id={sec.id} className="section sec-how-it-works">
      <h2>{sec.title}</h2>
      {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
      <div className="steps-row">
        <ol className="steps-list">
          {steps.map((st, i) => (
            <li key={i}>
              <h3>
                <span className="step-no">{i + 1}. </span>
                {st.title}
              </h3>
              <p>{renderInline(st.body ?? "", `${sec.id}-step${i}`)}</p>
            </li>
          ))}
        </ol>
        <figure className="section-figure steps-figure">
          <SmartImg src="/images/hero-coloring-table.png" alt={s.home.stepsFigureAlt} />
          <figcaption>{s.home.stepsFigureCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function MediaRow({ sec, s }: { sec: SectionLike; s: Strings }) {
  const items = (sec.items ?? []) as ReadonlyArray<ItemLike>;
  return (
    <section id={sec.id} className="section sec-print-ready">
      <h2>{sec.title}</h2>
      {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
      <div className="media-row">
        <div className="media-copy">
          {items.length ? (
            <ul className="quiet-list">
              {items.map((it, i) => (
                <li key={i}>
                  {it.title ? <strong>{it.title}</strong> : null}
                  {it.title && it.body ? " " : ""}
                  {renderInline(it.body ?? "", `${sec.id}-item${i}`)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <figure className="section-figure media-figure">
          <SmartImg src="/images/classroom-coloring.png" alt={s.home.printFigureAlt} />
          <figcaption>{s.home.printFigureCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function QuietLimits({ sec }: { sec: SectionLike }) {
  const items = (sec.items ?? []) as ReadonlyArray<ItemLike>;
  return (
    <section id={sec.id} className="section sec-limits">
      <h2>{sec.title}</h2>
      {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
      {items.length ? (
        <ul className="quiet-list">
          {items.map((it, i) => (
            <li key={i}>
              {it.title ? <strong>{it.title}</strong> : null}
              {it.title && it.body ? " " : ""}
              {renderInline(it.body ?? "", `${sec.id}-item${i}`)}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function GenericSection({ sec }: { sec: SectionLike }) {
  const items = (sec.items ?? []) as ReadonlyArray<{ title: string; body: string }>;
  return (
    <section id={sec.id} className={`section sec-${sec.id}`}>
      <h2>{sec.title}</h2>
      {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
      {items.length ? (
        <div className="item-cards">
          {items.map((it, i) => (
            <div className="outline-card item-card" key={i}>
              <h3 className="item-title">{it.title}</h3>
              <p>{renderInline(it.body, `${sec.id}-item${i}`)}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function UseCasesRow({ sec, s }: { sec: SectionLike; s: Strings }) {
  const items = (sec.items ?? []) as ReadonlyArray<ItemLike>;
  return (
    <section id={sec.id} className="section sec-use-cases">
      <h2>{sec.title}</h2>
      {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
      <div className="media-row">
        <div className="media-copy">
          {items.length ? (
            <div className="item-cards usecase-stack">
              {items.map((it, i) => (
                <div className="outline-card item-card" key={i}>
                  <h3 className="item-title">{it.title}</h3>
                  <p>{renderInline(it.body ?? "", `${sec.id}-item${i}`)}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <figure className="section-figure media-figure">
          <SmartImg src="/images/printed-coloring-pages.png" alt={s.home.useCasesFigureAlt} />
          <figcaption>{s.home.useCasesFigureCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function HomePage({
  content,
  config,
  path,
}: {
  content: PageContent;
  config: SiteConfig;
  path?: string;
}) {
  const s = uiStringsFor(config.language);
  const routePath = path ?? "/";
  const sections = (content.sections ?? []) as ReadonlyArray<SectionLike>;
  const ctas = content.ctas ?? [];
  return (
    <div className="site-page">
      <SiteHeader config={config} path={routePath} />
      <main id="main" className="home-main container">
        <section className="hero">
          <h1>{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText, "home-lede")}</p>
          <div className="hero-grid">
            <div className="tool-col">
              <TextToColoringTool strings={s} />
              <div className="hero-ctas">
                {ctas.map((c, i) => (
                  <a
                    key={c.href}
                    className={i === 0 ? "btn-secondary" : "quiet-link"}
                    href={c.href}
                  >
                    {c.label}
                  </a>
                ))}
              </div>
            </div>
            <aside className="example-aside">
              <div className="aside-card">
                <h2>{s.textTool.examplesLabel}</h2>
                <ul className="aside-tips">
                  <li>{s.home.tipScene}</li>
                  <li>
                    {s.home.tipPhotoLead}{" "}
                    <a href="/photo-to-coloring-page/">{s.home.tipPhotoLink}</a>{" "}
                    {s.home.tipPhotoTail}
                  </li>
                </ul>
                <figure className="section-figure aside-figure">
                  <SmartImg src="/images/pet-photo-example.png" alt={s.home.asideFigureAlt} />
                  <figcaption>{s.home.asideFigureCaption}</figcaption>
                </figure>
              </div>
            </aside>
          </div>
        </section>
        {sections.length ? (
          <div className="page-sections">
            {sections.map((sec) =>
              sec.id === "how-it-works" ? (
                <StepsRow sec={sec} s={s} key={sec.id} />
              ) : sec.id === "choosing-photos" ? (
                <section id="choosing-photos" className="section sec-choosing-photos" key={sec.id}>
                <div className="media-row">
                  <div className="media-copy">
                    {sec.body ? <p className="prose">{renderInline(sec.body, `${sec.id}-body`)}</p> : null}
                    <ul className="quiet-list">
                      {(sec.items ?? []).map((it, i) => {
                        const item = it as ItemLike;
                        return (
                          <li key={i}>
                            <strong>{item.title}</strong> — {item.body}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <figure className="section-figure media-figure">
                    <SmartImg src="/images/cat-photo-tips.png" alt={s.home.tipFigureAlt} />
                    <figcaption>{s.home.tipFigureCaption}</figcaption>
                  </figure>
                </div>
                </section>
              ) : sec.id === "print-ready" ? (
                <MediaRow sec={sec} s={s} key={sec.id} />
              ) : sec.id === "limits" ? (
                <QuietLimits sec={sec} key={sec.id} />
              ) : sec.id === "use-cases" ? (
                <UseCasesRow sec={sec} s={s} key={sec.id} />
              ) : (
                <GenericSection sec={sec} key={sec.id} />
              ),
            )}
          </div>
        ) : null}
        {content.faq?.length ? (
          <section className="faq-section" aria-labelledby="home-faq-title">
            <h2 id="home-faq-title">{s.home.faqTitle}</h2>
            <div className="faq-list">
              {content.faq.map((f, i) => (
                <div key={f.question} className="faq-item">
                  <h3>{f.question}</h3>
                  <p>{renderInline(f.answer, `home-faq-${i}`)}</p>
                </div>
              ))}
            </div>
            <UpdatedLine
              date={(content.schema as { dateModified?: string } | undefined)?.dateModified}
              label={s.legal.updatedLine}
            />
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} path={routePath} />
    </div>
  );
}

export default HomePage;
