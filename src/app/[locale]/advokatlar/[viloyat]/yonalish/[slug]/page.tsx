import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogRegionSpec, regionSpecMetadata } from "@/components/lawyers/catalog-routes";

// Viloyat + yoʻnalish sahifasi (masalan, Fargʻonada jinoiy ishlar advokati) — statik (ISR)
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; viloyat: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, viloyat, slug } = await params;
  return regionSpecMetadata(locale, viloyat, slug, false);
}

export default async function RegionSpecPage({ params }: Props) {
  const { locale, viloyat, slug } = await params;
  setRequestLocale(locale);
  return <CatalogRegionSpec locale={locale} regionSlug={viloyat} specSlug={slug} sp={{}} />;
}
