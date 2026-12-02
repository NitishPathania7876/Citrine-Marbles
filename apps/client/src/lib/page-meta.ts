import { useEffect } from "react";

export function usePageMeta(input: {
  title: string;
  description: string;
  robots?: "index,follow" | "noindex,nofollow";
  image?: string;
}) {
  useEffect(() => {
    document.title = input.title;
    const setMeta = (selector: string, attribute: "name" | "property", key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = content;
    };
    setMeta('meta[name="description"]', "name", "description", input.description);
    setMeta('meta[name="robots"]', "name", "robots", input.robots ?? "index,follow");
    setMeta('meta[property="og:title"]', "property", "og:title", input.title);
    setMeta('meta[property="og:description"]', "property", "og:description", input.description);
    setMeta('meta[property="og:type"]', "property", "og:type", "website");
    setMeta('meta[property="og:url"]', "property", "og:url", window.location.href);
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", input.title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", input.description);
    const shareImage = new URL(input.image || "/assets/slots/home.hero.jpg", window.location.origin).href;
    setMeta('meta[property="og:image"]', "property", "og:image", shareImage);
    setMeta('meta[property="og:image:alt"]', "property", "og:image:alt", input.title);
    setMeta('meta[name="twitter:image"]', "name", "twitter:image", shareImage);
  }, [input.description, input.image, input.robots, input.title]);
}
