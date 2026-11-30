import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CatalogDistrict, districtMetadata, type SP } from "@/components/lawyers/catalog-routes";

// Ichki marshrut: /advokatlar/[viloyat]/[tuman]?filtrlar (middleware orqali)
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; viloyat: string; tuman: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, viloyat, tuman } = await params;
  return districtMetadata(locale, viloyat, tuman, true);
}

export default async function FilteredDistrictPage({ params, searchParams }: Props) {
  const { locale, viloyat, tuman } = await params;
  setRequestLocale(locale);
  return <CatalogDistrict locale={locale} regionSlug={viloyat} slug={tuman} sp={await searchParams} />;
}
