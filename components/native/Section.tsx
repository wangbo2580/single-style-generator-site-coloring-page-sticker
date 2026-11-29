// The shared section renderer: every page maps its approved copy's sections
// in array order through this component, so the owner can reorder sections
// from the Studio without touching code. Rich bodies carry [text](href)
// links, which render as real anchors.
//
// Layout: a section with a figure AND real content beside it (steps or an
// item list) is a true two-column split — text left, picture right, both
// columns full. A text-only section centres its heading and prose on the
// page's reading column, so no screen is a narrow column at one edge.
// Stand-alone item lists render as cards; a list beside its figure renders
// as a plain stack of entries so the page doesn't stack card grid on card
// grid.
import type { ReactNode } from "react";
import type { PageContent } from "../../lib/content";

type Section = NonNullable<PageContent["sections"]>[number];

/** Split an approved heroText into its first sentence and the rest. */
export function splitLead(heroText: string): [string, string] {
  const m = heroText.match(/^.*?[.!?](?:\s|$)/);
  if (!m) return [heroText, ""];
  return [m[0].trim(), heroText.slice(m[0].length).trim()];
}

/** Render [text](href) links inside an approved body string. */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const href = match[2];
    const external = /^https?:\/\//i.test(href);
    parts.push(
      <a key={key++} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {match[1]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function SectionFigure({ image }: { image: NonNullable<Section["image"]> }) {
  return (
    <figure className="print-frame">
      <img src={image.src} alt={image.alt} />
      <figcaption>
        {image.credit ? `${image.credit}. ` : ""}
        {image.sourceUrl ? <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a> : null}
      </figcaption>
    </figure>
  );
}

function Steps({ steps }: { steps: NonNullable<Section["steps"]> }) {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title}>
          <strong>{step.title}</strong>
          <p><RichText text={step.body} /></p>
        </li>
      ))}
    </ol>
  );
}

function Cards({ items, stack }: { items: NonNullable<Section["items"]>; stack?: boolean }) {
  return (
    <div className={`cards${stack ? " stack" : ""}`}>
      {items.map((item) => (
        <div className="card" key={item.title}>
          <h3>{item.title}</h3>
          <p>
            <RichText text={item.body} />
          </p>
        </div>
      ))}
    </div>
  );
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  if (!y || !m || !d) return iso;
  return `${d} ${months[m - 1]} ${y}`;
}

export function Section({ section }: { section: Section }) {
  const hasSteps = Boolean(section.steps?.length);
  const items = section.items ?? [];
  const hasImg = Boolean(section.image);
  const sideBySide = hasImg && (hasSteps || items.length > 0);
  return (
    <section className="section" id={section.id}>
      <div className="container">
        {sideBySide ? (
          <div className="split">
            <div>
              <div className="section-head">
                <h2>{section.title}</h2>
                {section.body ? (
                  <p className="standfirst">
                    <RichText text={section.body} />
                  </p>
                ) : null}
              </div>
              {hasSteps && section.steps ? <Steps steps={section.steps} /> : null}
              {items.length ? (
                <div className="stack-list">
                  {items.map((item) => (
                    <div key={item.title} className="stack-entry">
                      <h3>{item.title}</h3>
                      <p><RichText text={item.body} /></p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            {section.image ? <SectionFigure image={section.image} /> : null}
          </div>
        ) : (
          <>
            <div className="section-head">
              <h2>{section.title}</h2>
              {section.body ? (
                <p className="standfirst">
                  <RichText text={section.body} />
                </p>
              ) : null}
              {items.length === 1 ? (
                <div className="section-body">
                  <p>
                    <strong>{items[0].title}.</strong> <RichText text={items[0].body} />
                  </p>
                </div>
              ) : null}
            </div>
            {hasSteps && section.steps ? (
              <div className="flow-col">
                <Steps steps={section.steps} />
              </div>
            ) : null}
            {items.length > 1 ? <Cards items={items} /> : null}
          </>
        )}
        {section.table ? (
          <>
            <div className="table-wrap" style={{ marginTop: 22 }}>
              <table className="sheet-table">
                <caption>{section.table.caption}</caption>
                <thead>
                  <tr>
                    {section.table.columns.map((column) => (
                      <th key={column} scope="col">{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map((row) => (
                    <tr key={row.recordKey ?? row.cells.join("|")}>
                      {row.cells.map((cell, index) =>
                        index === 0 ? (
                          <th key={index} scope="row">{cell}</th>
                        ) : (
                          <td key={index}>
                            <RichText text={cell} />
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {section.table.lastCheckedAt ? (
              <p className="table-checked">
                Checked{" "}
                <time dateTime={section.table.lastCheckedAt}>
                  {formatDate(section.table.lastCheckedAt)}
                </time>
              </p>
            ) : null}
          </>
        ) : null}
        {!sideBySide && hasImg && section.image ? (
          <div style={{ marginTop: 22, maxWidth: 560 }}>
            <SectionFigure image={section.image} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function FaqList({ entries }: { entries: NonNullable<PageContent["faq"]> }) {
  return (
    <ul className="faq">
      {entries.map((entry) => (
        <li key={entry.question}>
          <details>
            <summary>{entry.question}</summary>
            <div className="faq-a">
              <RichText text={entry.answer} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
