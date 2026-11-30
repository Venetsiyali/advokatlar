/**
 * Alohida SEO matni yozilgan hududlar (messages: regionSeo, districtSeo).
 * Faqat shular uchun shahar va “viloyat + yoʻnalish” sahifalari indekslanadi va sitemap'ga kiradi —
 * matnsiz shablon sahifalar Google tomonidan “doorway” deb jazolanmasin.
 */
export const SEO_REGIONS: ReadonlySet<string> = new Set(["fargona"]);

export const SEO_DISTRICTS: Readonly<Record<string, readonly string[]>> = {
  fargona: ["fargona-sh", "qoqon-sh", "margilon-sh", "quvasoy-sh"],
};

export const hasDistrictSeo = (region: string, district: string) => SEO_DISTRICTS[region]?.includes(district) ?? false;

/** Sitemap uchun: indekslanadigan shahar sahifalari */
export const seoDistrictPaths = () => Object.entries(SEO_DISTRICTS).flatMap(([r, ds]) => ds.map((d) => `/advokatlar/${r}/${d}`));
