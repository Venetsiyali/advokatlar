import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { cached } from "./cache";

export const lawyerCardInclude = {
  region: true,
  district: true,
  specializations: { include: { specialization: true } },
} satisfies Prisma.LawyerProfileInclude;

export type LawyerCardData = Prisma.LawyerProfileGetPayload<{ include: typeof lawyerCardInclude }>;

export const PAGE_SIZE = 12;

export type CatalogFilters = {
  region?: string;
  district?: string;
  spec?: string;
  exp?: number;
  rating?: number;
  lang?: string;
  q?: string;
  sort?: "rating" | "experience" | "reviews";
  page?: number;
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) || undefined;
  const num = (k: string) => {
    const v = Number(one(k));
    return Number.isFinite(v) && v > 0 ? v : undefined;
  };
  const sort = one("sort");
  return {
    region: one("viloyat"),
    district: one("tuman"),
    spec: one("yonalish"),
    exp: num("tajriba"),
    rating: num("reyting"),
    lang: one("til"),
    q: one("q")?.slice(0, 80),
    sort: sort === "experience" || sort === "reviews" ? sort : "rating",
    page: num("sahifa") ?? 1,
  };
}

/** Qidiruv soʻzlari: kichik harf, apostroflar (ʻ ' ’ `) olib tashlanadi — "Toʻlanboʻy" = "tolanboy" */
export function searchWords(q?: string) {
  return (q ?? "")
    .toLowerCase()
    .replace(/[ʻ'‘`ʼ’]/g, "")
    .split(/[\s,.;]+/)
    .filter((w) => w.length >= 2)
    .slice(0, 6);
}

/** Butun Oʻzbekiston boʻylab xizmat koʻrsatadigan tasdiqlangan advokatlar (boʻsh qidiruv natijasi oʻrniga taklif) */
export const getNationwideLawyers = cached(
  "getNationwideLawyers",
  () =>
    prisma.lawyerProfile.findMany({
      where: { status: "TASDIQLANGAN", user: { isBlocked: false }, servesAllRegions: true },
      include: lawyerCardInclude,
      orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { createdAt: "asc" }],
      take: 6,
    }),
  60,
);

/**
 * Viloyat sahifasining “Tavsiya etilgan advokat” bloki: shu viloyatdagi yoki butun respublika boʻylab
 * ishlaydigan, reytingi eng yuqori tasdiqlangan advokat.
 */
export const getRegionTopLawyer = cached(
  "getRegionTopLawyer",
  async (regionSlug: string, specSlug?: string) =>
    (
      await prisma.lawyerProfile.findMany({
        where: {
          status: "TASDIQLANGAN",
          user: { isBlocked: false },
          OR: [{ region: { slug: regionSlug } }, { servesAllRegions: true }],
          ...(specSlug && { specializations: { some: { specialization: { slug: specSlug } } } }),
        },
        include: lawyerCardInclude,
        orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { licenseVerified: "desc" }, { createdAt: "asc" }],
        take: 1,
      })
    )[0] ?? null,
  60,
);

/** Katalog qidiruvi — 60 soniya keshlanadi (filtrlar kalitning bir qismi) */
export const searchLawyers = cached("searchLawyers", searchLawyersUncached, 60);

async function searchLawyersUncached(f: CatalogFilters) {
  // Butun Oʻzbekiston boʻylab xizmat koʻrsatadiganlar har qanday viloyat/tuman filtrida ham chiqadi
  const and: Prisma.LawyerProfileWhereInput[] = [];
  if (f.region) and.push({ OR: [{ region: { slug: f.region } }, { servesAllRegions: true }] });
  if (f.district) and.push({ OR: [{ district: { slug: f.district } }, { servesAllRegions: true }] });
  const words = searchWords(f.q);
  if (words.length > 0) {
    and.push({
      OR: [
        { fullName: { contains: f.q, mode: "insensitive" } },
        { fullNameRu: { contains: f.q, mode: "insensitive" } },
        { workplace: { contains: f.q, mode: "insensitive" } },
        // Lotin, kirill va rus yozilishlari (apostrofsiz): har bir soʻz topilishi kerak
        { AND: words.map((w) => ({ searchText: { contains: w } })) },
      ],
    });
  }
  const where: Prisma.LawyerProfileWhereInput = {
    status: "TASDIQLANGAN",
    user: { isBlocked: false },
    ...(f.spec && { specializations: { some: { specialization: { slug: f.spec } } } }),
    ...(f.exp && { experienceYears: { gte: f.exp } }),
    ...(f.rating && { rating: { gte: f.rating } }),
    ...(f.lang && { languages: { has: f.lang } }),
    ...(and.length > 0 && { AND: and }),
  };
  const orderBy: Prisma.LawyerProfileOrderByWithRelationInput[] =
    f.sort === "experience"
      ? [{ experienceYears: "desc" }, { rating: "desc" }]
      : f.sort === "reviews"
        ? [{ reviewCount: "desc" }, { rating: "desc" }]
        : [{ rating: "desc" }, { reviewCount: "desc" }];
  const page = Math.max(1, f.page ?? 1);

  const [total, items] = await Promise.all([
    prisma.lawyerProfile.count({ where }),
    prisma.lawyerProfile.findMany({
      where,
      orderBy: [...orderBy, { id: "asc" }],
      include: lawyerCardInclude,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { total, items, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getLawyerBySlug(slug: string) {
  return prisma.lawyerProfile.findUnique({
    where: { slug },
    include: {
      ...lawyerCardInclude,
      user: { select: { isBlocked: true } },
      reviews: { where: { status: "TASDIQLANGAN" }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
}

/**
 * Oyning TOP advokatlari: shu oy olingan baholar (koʻp boʻlsa — ustun) va umumiy reyting asosida.
 * Bayes-oʻrtacha: kam izohli advokat tasodifan yuqoriga chiqib ketmasligi uchun.
 */
export const getTopLawyers = cached(
  "getTopLawyers",
  (opts: { limit?: number; from?: Date; regionId?: string } = {}) => getTopLawyersUncached(opts),
  300,
);

async function getTopLawyersUncached({ limit = 5, from, regionId }: { limit?: number; from?: Date; regionId?: string } = {}) {
  const lawyers = await prisma.lawyerProfile.findMany({
    where: { status: "TASDIQLANGAN", user: { isBlocked: false }, reviewCount: { gt: 0 }, ...(regionId && { regionId }) },
    include: {
      ...lawyerCardInclude,
      reviews: {
        where: { status: "TASDIQLANGAN", ...(from && { createdAt: { gte: from } }) },
        select: { rating: true },
      },
    },
  });
  const C = 3; // ishonch vazni
  const M = 4.5; // oʻrtacha baho
  return lawyers
    .map((l) => {
      const n = l.reviews.length;
      const sum = l.reviews.reduce((a, r) => a + r.rating, 0);
      const score = (C * M + sum) / (C + n) + n * 0.01;
      return { lawyer: l, score, periodReviews: n };
    })
    .filter((x) => !from || x.periodReviews > 0)
    .sort((a, b) => b.score - a.score || b.lawyer.rating - a.lawyer.rating)
    .slice(0, limit);
}

/**
 * Bosh sahifa uchun tasdiqlangan advokatlar (reyting yetarli boʻlmaganda toʻldirish):
 * avval baholanganlar, keyin tajribasi koʻproqlari.
 */
export const getFeaturedLawyers = cached(
  "getFeaturedLawyers",
  (limit: number) =>
    prisma.lawyerProfile.findMany({
      where: { status: "TASDIQLANGAN", user: { isBlocked: false } },
      include: lawyerCardInclude,
      orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { experienceYears: "desc" }],
      take: limit,
    }),
  300,
);

/**
 * Har bir viloyat va yoʻnalishdagi koʻrinadigan advokatlar soni (id → son).
 * Boʻsh katalog sahifalari indekslanmaydi va sitemap'ga kirmaydi — Google ularni
 * "yupqa"/soft 404 deb baholab, butun sayt sifatini pasaytirmasin.
 */
export const getCatalogCounts = cached("getCatalogCounts", getCatalogCountsUncached, 60);

async function getCatalogCountsUncached() {
  const visible = { status: "TASDIQLANGAN", user: { isBlocked: false } } satisfies Prisma.LawyerProfileWhereInput;
  const [byRegion, bySpec, nationwide, allRegions] = await Promise.all([
    prisma.lawyerProfile.groupBy({ by: ["regionId"], where: { ...visible, servesAllRegions: false }, _count: { _all: true } }),
    prisma.lawyerSpecialization.groupBy({ by: ["specializationId"], where: { lawyer: visible }, _count: { _all: true } }),
    prisma.lawyerProfile.count({ where: { ...visible, servesAllRegions: true } }),
    prisma.region.findMany({ select: { id: true } }),
  ]);
  // Butun Oʻzbekiston boʻylab ishlaydiganlar har bir viloyat sahifasida koʻrinadi
  const regions: Record<string, number> = {};
  if (nationwide > 0) for (const r of allRegions) regions[r.id] = nationwide;
  for (const r of byRegion) if (r.regionId) regions[r.regionId] = (regions[r.regionId] ?? 0) + r._count._all;
  const specs: Record<string, number> = {};
  for (const s of bySpec) specs[s.specializationId] = s._count._all;
  return { regions, specs };
}

export const getHomeStats = cached("getHomeStats", getHomeStatsUncached, 300);

async function getHomeStatsUncached() {
  const [lawyers, requests, regions] = await Promise.all([
    prisma.lawyerProfile.count({ where: { status: "TASDIQLANGAN" } }),
    prisma.request.count({ where: { status: { in: ["QABUL_QILINDI", "JARAYONDA", "YOPILDI"] } } }),
    prisma.region.count(),
  ]);
  return { lawyers, requests, regions };
}

// Maʼlumotnomalar deyarli oʻzgarmaydi — 1 soat keshlanadi
export const getRegions = cached(
  "getRegions",
  () => prisma.region.findMany({ orderBy: { sortOrder: "asc" }, include: { districts: { orderBy: { nameUz: "asc" } } } }),
  3600,
);

export const getSpecializations = cached("getSpecializations", () => prisma.specialization.findMany({ orderBy: { sortOrder: "asc" } }), 3600);

const getSettingRow = cached("getSetting", (key: string) => prisma.setting.findUnique({ where: { key } }), 300);

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await getSettingRow(key).catch(() => null);
  return (row?.value as T) ?? fallback;
}

/** Footer va mavzular roʻyxati — har bir sahifada koʻrsatiladi, shuning uchun keshlanadi */
export const getPublishedTopics = cached(
  "getPublishedTopics",
  () => prisma.topicPage.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
  3600,
);

/** Navbatchi advokatlar: faqat murojaat qabul qila oladiganlar (tasdiqlangan + obunasi faol) — 60 s kesh */
export const getDutyLawyers = cached(
  "getDutyLawyers",
  (regionId: string | null) => {
    const now = new Date();
    return prisma.lawyerProfile.findMany({
      where: {
        isOnDuty: true,
        status: "TASDIQLANGAN",
        user: { isBlocked: false },
        subscription: { status: { in: ["SINOV", "FAOL"] }, endsAt: { gt: now } },
        ...(regionId && { regionId }),
      },
      include: lawyerCardInclude,
      orderBy: [{ avgResponseMins: { sort: "asc", nulls: "last" } }, { rating: "desc" }],
      take: 30,
    });
  },
  60,
);

/** Maqolalar roʻyxati: rus sahifada — ruscha, oʻzbek (lotin/kirill) sahifada — oʻzbekcha; boʻlmasa hammasi */
export const getArticlesPage = cached(
  "getArticlesPage",
  async (locale: string, page: number, pageSize: number) => {
    let where: Prisma.ArticleWhereInput = { published: true, locale: { in: locale === "ru" ? ["ru"] : ["uz", "uz_Cyrl"] } };
    if ((await prisma.article.count({ where })) === 0) where = { published: true };
    const [rows, total] = await Promise.all([
      prisma.article.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.article.count({ where }),
    ]);
    return { rows, total };
  },
  300,
);
