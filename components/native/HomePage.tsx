// The home page: the first screen is the photo converter itself, ported from
// the approved first-screen comp (.shipsite/plan/approved-drafts/home.html):
// headline + one lede, the tool and its aside, then the approved sections.
// The approved heroText is split: its first sentence is the hero lede, the
// rest sits under the tool in the same column.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, Section, splitLead } from "./Section";
import PhotoColoringTool from "./PhotoColoringTool";
import { uiStringsFor } from "../../lib/ui-strings";

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const [lead, follow] = splitLead(content.heroText ?? "");
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main">
        <section className="hero container">
          <h1>{content.h1}</h1>
          <p className="lede">{lead}</p>
        </section>

        <div className="tool-row container">
          <div>
            <PhotoColoringTool
              s={s}
              privacy={
                <>
                  Photos never leave your device — conversion runs in your browser, so nothing is
                  uploaded. Cloud-drawn text pages are part of the paid plans.{" "}
                  <a href="/pricing/">See what the plans include</a>.
                </>
              }
            />
            {follow ? <p className="tool-follow">{follow}</p> : null}
          </div>
          <aside className="aside-card">
            <h2>What you get</h2>
            <ul className="aside-list">
              <li>
                <strong>A clean black-and-white page</strong> — extracted lines on white, no gray
                mess
              </li>
              <li>
                <strong>Print-ready files</strong> — A4 PNG and PDF at 300 DPI, or print straight
                away
              </li>
              <li>
                <strong>Nothing uploaded</strong> — the conversion runs entirely on your device
              </li>
            </ul>
            {content.ctas?.map((cta) => (
              <a key={cta.href} className="alt-link" href={cta.href}>
                {cta.label}
              </a>
            ))}
          </aside>
        </div>

        <div className="sections">
          {(content.sections ?? []).map((section) => (
            <Section key={section.id} section={section} />
          ))}
        </div>

        {content.faq?.length ? (
          <section className="section" id="faq">
            <div className="container">
              <div className="faq-col">
                <h2>Frequently asked questions</h2>
                <FaqList entries={content.faq} />
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
