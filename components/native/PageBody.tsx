import type { ReactNode } from "react";
import { imageDerivatives } from "@/lib/images";

/** SmartImg: a <picture> carrying the build's AVIF/WebP derivatives when the
 *  image manifest has them for src, falling back to the original file. */
export function SmartImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const der = imageDerivatives(src);
  if (!der) return <img src={src} alt={alt} className={className} loading="lazy" />;
  return (
    <picture>
      {der.sources.map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes="(min-width: 760px) 462px, calc(100vw - 40px)" />
      ))}
      <img src={src} alt={alt} width={der.width} height={der.height} className={className} loading="lazy" />
    </picture>
  );
}

/** Minimal structural shape of an approved section; content.* sections are
 *  structurally compatible with this. */
export type SectionLike = {
  id: string;
  title: string;
  body?: string;
  items?: ReadonlyArray<string | { title?: string; body?: string }>;
  steps?: ReadonlyArray<{ title?: string; body?: string }>;
  image?: { src: string; alt: string; caption?: string; credit?: string; sourceUrl?: string; fit?: "cover" | "contain" };
  video?: { src: string; title: string };
  table?: {
    caption?: string;
    columns: ReadonlyArray<string>;
    rows: ReadonlyArray<{ cells: ReadonlyArray<string> }>;
  };
};

/** Renders **bold**, [text](href) and `code` spans of the approved copy. */
export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${keyPrefix}-${k++}`}>{m[1]}</strong>);
    else if (m[2]) out.push(<a key={`${keyPrefix}-${k++}`} href={m[3]}>{m[2]}</a>);
    else if (m[4]) out.push(<code key={`${keyPrefix}-${k++}`}>{m[4]}</code>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** A page's last-updated marker, fed by the page's schema.dateModified. */
export function UpdatedLine({ date, label }: { date?: string; label: string }) {
  if (!date) return null;
  return (
    <p className="updated-line">
      {label}{" "}
      <time dateTime={date}>
        {new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
      </time>
    </p>
  );
}

export function SectionBody({ body }: { body: string }) {
  const paras = (body ?? "").split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <>
      {paras.map((p, i) => (
        <p key={i}>{renderInline(p, `p${i}`)}</p>
      ))}
    </>
  );
}

/** Renders the page's approved sections in the array's order. */
export function SectionList({ sections }: { sections: ReadonlyArray<SectionLike> }) {
  return (
    <>
      {sections.map((sec) => {
        const items = sec.items ?? [];
        const allPlain = items.length > 0 && items.every((it) => typeof it === "string");
        return (
          <section key={sec.id} id={sec.id} className={`section sec-${sec.id}`}>
            <h2>{sec.title}</h2>
            {sec.body ? (
              <div className="prose">
                <SectionBody body={sec.body} />
              </div>
            ) : null}
            {sec.steps && sec.steps.length > 0 ? (
              <div className="steps-grid">
                {sec.steps.map((st, i) => (
                  <div className="outline-card" key={i}>
                    <h3>
                      <span className="step-no">{i + 1}.</span>
                      {st.title}
                    </h3>
                    <SectionBody body={st.body ?? ""} />
                  </div>
                ))}
              </div>
            ) : null}
            {items.length > 0 ? (
              allPlain ? (
                <ul className="item-list">
                  {items.map((it, i) => (
                    <li key={i}>{renderInline(String(it), `i${sec.id}-${i}`)}</li>
                  ))}
                </ul>
              ) : (
                <div className="item-cards">
                  {items.map((it, i) => {
                    const obj = typeof it === "string" ? { title: "", body: it } : it;
                    return (
                      <div className="outline-card" key={i}>
                        {obj.title ? <h3>{obj.title}</h3> : null}
                        <SectionBody body={obj.body ?? ""} />
                      </div>
                    );
                  })}
                </div>
              )
            ) : null}
            {sec.video ? (
              <figure className="section-figure">
                <video controls preload="none" src={sec.video.src} />
                <figcaption>{sec.video.title}</figcaption>
              </figure>
            ) : null}
            {sec.image ? (
              <figure className="section-figure">
                <img
                  src={sec.image.src}
                  alt={sec.image.alt}
                  loading="lazy"
                  style={sec.image.fit === "contain" ? { objectFit: "contain" } : undefined}
                />
                {sec.image.caption ? <figcaption>{sec.image.caption}</figcaption> : null}
                {sec.image.credit ? (
                  <figcaption className="figure-credit">
                    {sec.image.sourceUrl ? (
                      <a href={sec.image.sourceUrl} rel="noopener noreferrer" target="_blank">
                        {sec.image.credit}
                      </a>
                    ) : (
                      sec.image.credit
                    )}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
            {sec.table ? (
              <div className="compare-scroll">
                <table className="table">
                  {sec.table.caption ? <caption>{sec.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {sec.table.columns.map((c, i) => (
                        <th key={i} scope="col">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sec.table.rows.map((row, r) => (
                      <tr key={r}>
                        {row.cells.map((cell, c) =>
                          c === 0 ? <th key={c} scope="row">{cell}</th> : <td key={c}>{renderInline(cell, `c${r}-${c}`)}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        );
      })}
    </>
  );
}
