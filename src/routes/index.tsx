import { createFileRoute } from "@tanstack/react-router";
import { SpringLab } from "@/components/spring-lab/spring-lab";

const title = "Spring Lab: CSS spring animation generator";
const description =
  "Free CSS spring animation generator. Pull a card, sheet or toggle, tune stiffness, damping and mass, then copy the motion as CSS linear() or JavaScript.";
const siteUrl = "https://spring-lab.sahilsiddiqui.xyz/";
const image = `${siteUrl}og.jpg`;
const imageAlt = "Spring Lab: a blue card hanging from a coil spring, beside its spring settings";

/** Tells search engines and AI assistants what this is and who made it. */
const STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Spring Lab",
  description: description,
  url: siteUrl,
  image: image,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  sameAs: "https://github.com/funnyBonesWare/spring-lab",
  author: {
    "@type": "Person",
    "@id": "https://sahilsiddiqui.xyz/#person",
    name: "Sahil Siddiqui",
    jobTitle: "Senior Frontend Developer",
    url: "https://sahilsiddiqui.xyz/",
  },
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: title },
      { name: "description", content: description },
      { name: "theme-color", content: "#FFB8CE" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: siteUrl },
      { property: "og:image", content: image },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: siteUrl }],
    scripts: [{ type: "application/ld+json", children: STRUCTURED_DATA }],
  }),
  component: SpringLab,
});
