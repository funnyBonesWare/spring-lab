import { createFileRoute } from "@tanstack/react-router";
import { SpringLab } from "@/components/spring-lab/spring-lab";

const description = "Pull an interface piece, feel the spring, and copy it as CSS or JavaScript.";
const siteUrl = "https://spring-lab.sahilsiddiqui.xyz/";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Spring Lab: a little physics playground" },
      { name: "description", content: description },
      { name: "theme-color", content: "#FFB8CE" },
      { property: "og:title", content: "Spring Lab" },
      { property: "og:description", content: description },
      { property: "og:url", content: siteUrl },
    ],
    links: [{ rel: "canonical", href: siteUrl }],
  }),
  component: SpringLab,
});
