import { LegalDoc } from "./LegalDoc";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export function RefundPolicyPage({ content, config, path }: { content: PageContent; config: SiteConfig; path?: string }) {
  return <LegalDoc content={content} config={config} path={path} />;
}
