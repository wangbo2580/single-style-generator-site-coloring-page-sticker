// Text to Coloring Page: the cloud-drawn generator page. Same job-first shape
// as the photo page — describe, generate, print — but the tool is the text one
// and the sections carry the prompt guidance and the free-vs-paid table.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { FaqList, RichText, Section, splitLead } from "./Section";
import TextTool from "./TextTool";
import { uiStringsFor } from "../../lib/ui-strings";

export default function TextToColoringPagePage({ route, content, config }: NativeRouteProps) {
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
            <TextTool s={s} />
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
