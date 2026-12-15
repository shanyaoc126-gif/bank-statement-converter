import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { LegalDoc } from "../site/LegalDoc";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

export default function PrivacyPage({
  route,
  content,
  config,
}: {
  route: Route;
  content: PageContent;
  config: SiteConfig;
}) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="ss-page-light">
        <LegalDoc content={content} language={config.language} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
