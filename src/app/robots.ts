import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { site } from "@/lib/site";

// Shaxsiy va xizmat sahifalari indekslanmaydi. Staging/test serverda ROBOTS_NOINDEX=1 — butun sayt yopiladi.
// /qidiruv — filtrli katalogning ichki marshruti (ochiq manzil: /advokatlar?…)
const PRIVATE = ["/admin", "/kabinet", "/kirish", "/baho", "/qidiruv", "/api/"];

export default function robots(): MetadataRoute.Robots {
  // Vercel preview deploy'lari ham indekslanmaydi
  if (process.env.ROBOTS_NOINDEX === "1" || process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const prefixes = ["", ...routing.locales.filter((l) => l !== routing.defaultLocale).map((l) => `/${l}`)];
  const disallow = PRIVATE.flatMap((p) => (p.startsWith("/api") ? [p] : prefixes.map((pre) => `${pre}${p}`)));
  return {
    rules: [
      // OAI-SearchBot saytni ChatGPT qidiruv natijalarida manba sifatida ko‘rsatishi uchun.
      // Shaxsiy yo‘llar barcha botlar uchun yopiq qoladi.
      { userAgent: "OAI-SearchBot", allow: "/", disallow },
      // GPTBot qidiruv botidan alohida: model tayyorlash uchun crawl qilishni o‘chirib qo‘yamiz.
      { userAgent: "GPTBot", disallow: "/" },
      { userAgent: "*", allow: "/", disallow },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
