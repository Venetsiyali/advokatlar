import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogDistrict, districtMetadata } from "@/components/lawyers/catalog-routes";

// Shahar/tuman sahifasi — statik (ISR): birinchi soʻrovda generatsiya, 60 soniyada yangilanadi
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; viloyat: string; tuman: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, viloyat, tuman } = await params;
  return districtMetadata(locale, viloyat, tuman, false);
}

export default async function DistrictPage({ params }: Props) {
  const { locale, viloyat, tuman } = await params;
  setRequestLocale(locale);
  return <CatalogDistrict locale={locale} regionSlug={viloyat} slug={tuman} sp={{}} />;
}
