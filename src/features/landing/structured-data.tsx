import { env } from "@/server/env";
import type { T } from "./components/shared";

/**
 * Organization + WebSite + SoftwareApplication graph for the home page, so search engines and AI
 * answer engines know what Workatent is and who publishes it.
 */
export function HomeJsonLd({ t }: { t: T }) {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const org = `${base}/#organization`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": org, name: "Workatent", url: `${base}/` },
      { "@type": "WebSite", "@id": `${base}/#website`, name: "Workatent", url: `${base}/`, publisher: { "@id": org } },
      {
        "@type": "SoftwareApplication",
        "@id": `${base}/#app`,
        name: "Workatent",
        url: `${base}/`,
        description: t("meta.description"),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": org },
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />;
}
