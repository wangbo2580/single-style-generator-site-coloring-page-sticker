// Photo to Coloring Page: the dedicated tool page. The visitor came to convert,
// so the tool sits alone at full column width right under the headline; the
// approved sections follow. The long hero copy is split so the first screen
// keeps one short line above the tool and the rest below it.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, RichText, Section, splitLead } from "./Section";
import PhotoColoringTool from "./PhotoColoringTool";
import { uiStringsFor } from "../../lib/ui-strings";

export default function PhotoToColoringPagePage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const [lead, follow] = splitLead(content.heroText ?? "");
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          <p className="lede"><RichText text={lead} /></p>
        </section>

        <div className="container">
          <div className="tool-col">
            <PhotoColoringTool
              s={s}
              privacy={
                <>
                  Runs entirely in your browser — your photo is never uploaded. The cloud-drawn text
                  generator is separate.{" "}
                  <a href="/text-to-coloring-page/">See how text pages work</a>.
                </>
              }
            />
            {follow ? <p className="tool-follow"><RichText text={follow} /></p> : null}
          </div>
        </div>

        <article>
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
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
