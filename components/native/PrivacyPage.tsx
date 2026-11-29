import { LegalDoc } from "./LegalDoc";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export function PrivacyPage({ content, config, path }: { content: PageContent; config: SiteConfig; path?: string }) {
  // The privacy policy is the longest legal page: it gets the anchor list.
  return <LegalDoc content={content} config={config} path={path} anchors />;
}
