import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CatalogPageShell } from "@/components/lawyers/catalog-page";
import { Link } from "@/i18n/navigation";
import { Accordion } from "@/components/ui/accordion";
import { LawyerSpotlight } from "@/components/lawyers/lawyer-spotlight";
import { lawyerAddress, lawyerName, lname } from "@/lib/localized";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { SEO_DISTRICTS, SEO_REGIONS, hasDistrictSeo } from "@/lib/seo-regions";
import { alternates, jsonLd, localeUrl } from "@/lib/seo";
import { getCatalogCounts, getRegions, getRegionTopLawyer, getSpecializations, parseFilters } from "@/server/lawyers";

// Katalog sahifalari ikki koʻrinishda ishlatiladi:
//   • ochiq marshrut (/advokatlar, /advokatlar/[viloyat], /advokatlar/yonalish/[slug]) — filtrsiz, statik (ISR), tez;
//   • ichki marshrut (/qidiruv/advokatlar/...) — filtr parametrlari bilan, har soʻrovda.
// middleware.ts filtrli soʻrovlarni ichki marshrutga yoʻnaltiradi (manzil satri oʻzgarmaydi).

export type SP = Record<string, string | string[] | undefined>;

/**
 * Filtrlangan variantlar indekslanmaydi — kanonik (filtrsiz) sahifa yetarli.
 * Advokatsiz (boʻsh) viloyat/yoʻnalish sahifasi ham indekslanmaydi; havolalar boʻylab yurish (follow) saqlanadi.
 */
const robots = (filtered: boolean, empty = false): Metadata["robots"] => (filtered || empty ? { index: false, follow: true } : undefined);

const chip = "rounded-full border border-navy-100 px-3 py-1.5 text-sm text-navy-700 hover:border-brand-500 hover:text-brand-700";

const getRegion = async (slug: string) => (await getRegions()).find((r) => r.slug === slug) ?? null;
const getSpec = async (slug: string) => (await getSpecializations()).find((s) => s.slug === slug) ?? null;

// ---------- Barcha advokatlar ----------

export async function catalogMetadata(locale: string, filtered: boolean): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("catalogTitle"),
    description: t("catalogDescription"),
    alternates: alternates(locale, "/advokatlar"),
    robots: robots(filtered),
  };
}

export async function CatalogAll({ locale, sp }: { locale: string; sp: SP }) {
  const t = await getTranslations("catalog");
  return (
    <CatalogPageShell
      locale={locale}
      path="/advokatlar"
      title={t("title")}
      intro={t("subtitle")}
      crumbs={[{ label: t("title") }]}
      filters={parseFilters(sp)}
      searchParams={sp}
    />
  );
}

// ---------- Viloyat ----------


export async function regionMetadata(locale: string, slug: string, filtered: boolean): Promise<Metadata> {
  const region = await getRegion(slug);
  if (!region) return {};
  const [t, regionSeo] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    SEO_REGIONS.has(slug) ? getTranslations({ locale, namespace: "regionSeo" }) : null,
  ]);
  const name = lname(region, locale);
  return {
    title: regionSeo ? regionSeo("metaTitle") : t("regionTitle", { region: name }),
    description: regionSeo ? regionSeo("metaDescription") : t("regionDescription", { region: name }),
    alternates: alternates(locale, `/advokatlar/${region.slug}`),
    robots: robots(filtered, !(await getCatalogCounts()).regions[region.id]),
  };
}

export async function CatalogRegion({ locale, slug, sp }: { locale: string; slug: string; sp: SP }) {
  const region = await getRegion(slug);
  if (!region) notFound();
  const [t, regions, seo, top] = await Promise.all([
    getTranslations("catalog"),
    getRegions(),
    getTranslations("regionSeo"),
    getRegionTopLawyer(region.slug),
  ]);
  const name = lname(region, locale);
  const path = `/advokatlar/${region.slug}`;
  const hasSeo = SEO_REGIONS.has(region.slug);

  // Savol-javob: birinchi javobda tavsiya etilgan advokatning ochiq kontaktlari (AI va Google aynan shuni iqtibos qiladi)
  const topName = top && lawyerName(top, locale);
  const topDetails = top
    ? [top.workplace, top.publicPhone && `${seo("phone")} ${formatPhone(top.publicPhone)}`, lawyerAddress(top, locale)].filter(Boolean).join(", ")
    : "";
  const faq = hasSeo
    ? [
        {
          q: seo("faq1q"),
          a: topName ? seo("faq1a", { name: topName, details: topDetails }) : seo("faq1aEmpty"),
        },
        { q: seo("faq2q"), a: seo("faq2a") },
        { q: seo("faq3q"), a: seo("faq3a") },
        { q: seo("faq4q"), a: seo("faq4a") },
        { q: seo("faq5q"), a: seo("faq5a") },
      ]
    : [];

  return (
    <CatalogPageShell
      locale={locale}
      path={path}
      title={hasSeo ? seo("h1") : t("regionHeading", { region: name })}
      intro={t("regionIntro", { region: name })}
      crumbs={[{ href: "/advokatlar", label: t("title") }, { label: name }]}
      filters={{ ...parseFilters(sp), region: region.slug }}
      searchParams={sp}
      hide={["viloyat"]}
      lead={top && <LawyerSpotlight lawyer={top} rated={top.reviewCount > 0} />}
      extra={
        <>
          {hasSeo && (
            <>
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={jsonLd([
                  {
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
                  },
                  ...(top
                    ? [
                        {
                          "@context": "https://schema.org",
                          "@type": "ItemList",
                          name: seo("h1"),
                          itemListElement: [
                            {
                              "@type": "ListItem",
                              position: 1,
                              item: { "@type": "Attorney", "@id": `${localeUrl(locale, `/advokat/${top.slug}`)}#attorney`, name: topName, url: localeUrl(locale, `/advokat/${top.slug}`) },
                            },
                          ],
                        },
                      ]
                    : []),
                ])}
              />
              <section className="mt-14 rounded-2xl border border-navy-100 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-navy-900">{seo("title")}</h2>
                <p className="mt-3 max-w-3xl leading-7 text-slate-600">{seo("intro")}</p>
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="font-semibold text-navy-900">{seo("areasTitle")}</h3>
                    <p className="mt-2 leading-7 text-slate-600">{seo("areasText")}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900">{seo("chooseTitle")}</h3>
                    <p className="mt-2 leading-7 text-slate-600">{seo("chooseText")}</p>
                  </div>
                </div>
                <h3 className="mt-8 font-semibold text-navy-900">{seo("processTitle")}</h3>
                <p className="mt-2 max-w-3xl leading-7 text-slate-600">{seo("processText")}</p>
              </section>
              <section className="mt-10">
                <h2 className="text-xl font-bold text-navy-900">{seo("faqTitle")}</h2>
                <div className="mt-4">
                  <Accordion items={faq} />
                </div>
              </section>
            </>
          )}
          <RegionLinks locale={locale} region={region} />
          <section className="mt-14">
            <h2 className="text-lg font-bold">{t("otherRegions")}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {regions
                .filter((r) => r.id !== region.id)
                .map((r) => (
                  <Link key={r.slug} href={`/advokatlar/${r.slug}`} className={chip}>
                    {lname(r, locale)}
                  </Link>
                ))}
            </div>
          </section>
        </>
      }
    />
  );
}

// ---------- Viloyat ichidagi shahar/tuman va viloyat + yoʻnalish ----------


const getDistrict = async (regionSlug: string, slug: string) => {
  const region = await getRegion(regionSlug);
  const district = region?.districts.find((d) => d.slug === slug);
  return region && district ? { region, district } : null;
};

export async function districtMetadata(locale: string, regionSlug: string, slug: string, filtered: boolean): Promise<Metadata> {
  const found = await getDistrict(regionSlug, slug);
  if (!found) return {};
  const { region, district } = found;
  const seo = hasDistrictSeo(region.slug, district.slug);
  const [t, ds] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getTranslations({ locale, namespace: "districtSeo" })]);
  const place = `${lname(district, locale)}, ${lname(region, locale)}`;
  return {
    title: seo ? ds(`${district.slug}.metaTitle`) : t("regionTitle", { region: place }),
    description: seo ? ds(`${district.slug}.metaDescription`) : t("regionDescription", { region: place }),
    alternates: alternates(locale, `/advokatlar/${region.slug}/${district.slug}`),
    // Matnsiz tuman sahifalari foydalanuvchi uchun ochiq, lekin indekslanmaydi (bir xil sahifalar “doorway” boʻlmasin)
    robots: filtered || !seo ? { index: false, follow: true } : undefined,
  };
}

export async function CatalogDistrict({ locale, regionSlug, slug, sp }: { locale: string; regionSlug: string; slug: string; sp: SP }) {
  const found = await getDistrict(regionSlug, slug);
  if (!found) notFound();
  const { region, district } = found;
  const seo = hasDistrictSeo(region.slug, district.slug);
  const [t, ds, top] = await Promise.all([getTranslations("catalog"), getTranslations("districtSeo"), getRegionTopLawyer(region.slug)]);
  const regionName = lname(region, locale);
  const place = `${lname(district, locale)}, ${regionName}`;
  return (
    <CatalogPageShell
      locale={locale}
      path={`/advokatlar/${region.slug}/${district.slug}`}
      title={seo ? ds(`${district.slug}.h1`) : t("regionHeading", { region: place })}
      intro={seo ? ds(`${district.slug}.intro`) : t("regionIntro", { region: place })}
      crumbs={[
        { href: "/advokatlar", label: t("title") },
        { href: `/advokatlar/${region.slug}`, label: regionName },
        { label: lname(district, locale) },
      ]}
      filters={{ ...parseFilters(sp), region: region.slug, district: district.slug }}
      searchParams={sp}
      hide={["viloyat", "tuman"]}
      lead={top && <LawyerSpotlight lawyer={top} rated={top.reviewCount > 0} />}
      extra={<RegionLinks locale={locale} region={region} currentDistrict={district.slug} />}
    />
  );
}

export async function regionSpecMetadata(locale: string, regionSlug: string, specSlug: string, filtered: boolean): Promise<Metadata> {
  const [region, spec] = await Promise.all([getRegion(regionSlug), getSpec(specSlug)]);
  if (!region || !spec) return {};
  const [t, seo, top] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getTranslations({ locale, namespace: "regionSeo" }),
    getRegionTopLawyer(region.slug, spec.slug),
  ]);
  const hasSeo = SEO_REGIONS.has(region.slug);
  const specName = lname(spec, locale);
  return {
    title: hasSeo ? seo("specMetaTitle", { spec: specName }) : t("specTitle", { spec: `${specName}, ${lname(region, locale)}` }),
    description: hasSeo ? seo("specMetaDescription", { spec: specName }) : t("specDescription", { spec: specName }),
    alternates: alternates(locale, `/advokatlar/${region.slug}/yonalish/${spec.slug}`),
    // Indekslanadi: matni bor viloyat va shu yoʻnalishda kamida bitta advokat bor
    robots: filtered || !hasSeo || !top ? { index: false, follow: true } : undefined,
  };
}

export async function CatalogRegionSpec({ locale, regionSlug, specSlug, sp }: { locale: string; regionSlug: string; specSlug: string; sp: SP }) {
  const [region, spec] = await Promise.all([getRegion(regionSlug), getSpec(specSlug)]);
  if (!region || !spec) notFound();
  const [t, seo, top] = await Promise.all([getTranslations("catalog"), getTranslations("regionSeo"), getRegionTopLawyer(region.slug, spec.slug)]);
  const hasSeo = SEO_REGIONS.has(region.slug);
  const regionName = lname(region, locale);
  const specName = lname(spec, locale);
  return (
    <CatalogPageShell
      locale={locale}
      path={`/advokatlar/${region.slug}/yonalish/${spec.slug}`}
      title={hasSeo ? seo("specH1", { spec: specName }) : `${specName} — ${regionName}`}
      intro={hasSeo ? seo("specIntro", { spec: specName }) : t("specIntro", { spec: specName })}
      crumbs={[
        { href: "/advokatlar", label: t("title") },
        { href: `/advokatlar/${region.slug}`, label: regionName },
        { label: specName },
      ]}
      filters={{ ...parseFilters(sp), region: region.slug, spec: spec.slug }}
      searchParams={sp}
      hide={["viloyat", "yonalish"]}
      lead={top && <LawyerSpotlight lawyer={top} rated={top.reviewCount > 0} />}
      extra={<RegionLinks locale={locale} region={region} currentSpec={spec.slug} />}
    />
  );
}

/** Viloyat ichidagi ichki havolalar: shaharlar va yoʻnalishlar (Google sahifalarni topishi va bogʻlashi uchun) */
async function RegionLinks({
  locale,
  region,
  currentDistrict,
  currentSpec,
}: {
  locale: string;
  region: NonNullable<Awaited<ReturnType<typeof getRegion>>>;
  currentDistrict?: string;
  currentSpec?: string;
}) {
  const [t, specs] = await Promise.all([getTranslations("catalog"), getSpecializations()]);
  const seoDistricts = SEO_DISTRICTS[region.slug] ?? [];
  const districts = [...region.districts].sort((a, b) => Number(seoDistricts.includes(b.slug)) - Number(seoDistricts.includes(a.slug)));
  const inRegion = currentDistrict || currentSpec;
  return (
    <>
      <section className="mt-14">
        <h2 className="text-lg font-bold">{t("district")}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {districts.map((d) => (
            <Link
              key={d.slug}
              href={`/advokatlar/${region.slug}/${d.slug}`}
              aria-current={d.slug === currentDistrict ? "page" : undefined}
              className={cn(chip, d.slug === currentDistrict && "border-brand-500 text-brand-700")}
            >
              {lname(d, locale)}
            </Link>
          ))}
        </div>
      </section>
      {SEO_REGIONS.has(region.slug) && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">{t("specialization")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {specs.map((s) => (
              <Link
                key={s.slug}
                href={`/advokatlar/${region.slug}/yonalish/${s.slug}`}
                aria-current={s.slug === currentSpec ? "page" : undefined}
                className={cn(chip, s.slug === currentSpec && "border-brand-500 text-brand-700")}
              >
                {lname(s, locale)}
              </Link>
            ))}
          </div>
        </section>
      )}
      {inRegion && (
        <p className="mt-10">
          <Link href={`/advokatlar/${region.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
            ← {t("regionHeading", { region: lname(region, locale) })}
          </Link>
        </p>
      )}
    </>
  );
}

// ---------- Yoʻnalish ----------

export async function specMetadata(locale: string, slug: string, filtered: boolean): Promise<Metadata> {
  const spec = await getSpec(slug);
  if (!spec) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const name = lname(spec, locale);
  return {
    title: t("specTitle", { spec: name }),
    description: t("specDescription", { spec: name }),
    alternates: alternates(locale, `/advokatlar/yonalish/${spec.slug}`),
    robots: robots(filtered, !(await getCatalogCounts()).specs[spec.id]),
  };
}

export async function CatalogSpec({ locale, slug, sp }: { locale: string; slug: string; sp: SP }) {
  const spec = await getSpec(slug);
  if (!spec) notFound();
  const [t, specs] = await Promise.all([getTranslations("catalog"), getSpecializations()]);
  const name = lname(spec, locale);
  return (
    <CatalogPageShell
      locale={locale}
      path={`/advokatlar/yonalish/${spec.slug}`}
      title={t("specHeading", { spec: name })}
      intro={t("specIntro", { spec: name })}
      crumbs={[{ href: "/advokatlar", label: t("title") }, { label: name }]}
      filters={{ ...parseFilters(sp), spec: spec.slug }}
      searchParams={sp}
      hide={["yonalish"]}
      extra={
        <section className="mt-14">
          <h2 className="text-lg font-bold">{t("specialization")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {specs
              .filter((s) => s.id !== spec.id)
              .map((s) => (
                <Link key={s.slug} href={`/advokatlar/yonalish/${s.slug}`} className={chip}>
                  {lname(s, locale)}
                </Link>
              ))}
          </div>
        </section>
      }
    />
  );
}
