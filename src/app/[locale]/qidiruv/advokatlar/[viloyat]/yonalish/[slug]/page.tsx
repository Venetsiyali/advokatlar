import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogRegionSpec, regionSpecMetadata, type SP } from "@/components/lawyers/catalog-routes";

// Ichki marshrut: /advokatlar/[viloyat]/yonalish/[slug]?filtrlar (middleware orqali)
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; viloyat: string; slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, viloyat, slug } = await params;
  return regionSpecMetadata(locale, viloyat, slug, true);
}

export default async function FilteredRegionSpecPage({ params, searchParams }: Props) {
  const { locale, viloyat, slug } = await params;
  setRequestLocale(locale);
  return <CatalogRegionSpec locale={locale} regionSlug={viloyat} specSlug={slug} sp={await searchParams} />;
}
