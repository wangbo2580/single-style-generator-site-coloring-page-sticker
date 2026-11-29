import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionList, renderInline } from "./PageBody";
import { AccountClient } from "./AccountClient";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The account page: the sign-in / plan card first, the approved sections
// (plan, usage, manage) below it.

export function AccountPage({ content, config, path }: { content: PageContent; config: SiteConfig; path?: string }) {
  const s = uiStringsFor(config.language);
  const route = path ?? "/account/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={route} />
      <main id="main">
        <div className="container">
          <section className="section account-hero">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="hero-lede">{renderInline(content.heroText, "account-lede")}</p> : null}
          </section>
          <AccountClient strings={s} />
          <SectionList sections={content.sections ?? []} />
        </div>
      </main>
      <SiteFooter config={config} path={route} />
    </div>
  );
}
