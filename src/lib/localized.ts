import { latinToCyrillic, latinToCyrillicKeep } from "./translit";
// DB dagi uch tilli nomlardan joriy tilga mosini tanlash
export type Named = { nameUz: string; nameUzCyrl: string; nameRu: string };

export function lname(item: Named | null | undefined, locale: string): string {
  if (!item) return "";
  if (locale === "ru") return item.nameRu;
  if (locale === "uz-Cyrl") return item.nameUzCyrl;
  return item.nameUz;
}

export function ltitle(
  item: { title: string; titleUzCyrl?: string | null; titleRu?: string | null },
  locale: string,
) {
  if (locale === "ru") return item.titleRu || item.title;
  if (locale === "uz-Cyrl") return item.titleUzCyrl || item.title;
  return item.title;
}

/** Mavzu sahifasi matni: rus — contentRu (boʻlmasa oʻzbekcha), kirill — lotinchadan transliteratsiya */
type TopicText = { summary?: string | null; summaryRu?: string | null; content: string; contentRu?: string | null };

export function topicSummary(tp: TopicText, locale: string) {
  if (locale === "ru") return tp.summaryRu || null;
  if (locale === "uz-Cyrl") return tp.summary ? latinToCyrillic(tp.summary) : null;
  return tp.summary || null;
}

export function topicContent(tp: TopicText, locale: string) {
  if (locale === "ru") return tp.contentRu || tp.content;
  if (locale === "uz-Cyrl") return latinToCyrillic(tp.content);
  return tp.content;
}

/** Maqola: lotin oʻzbekcha maqola kirill sahifada transliteratsiya qilinadi */
export function articleText<T extends { locale: string; title: string; excerpt: string | null; content: string }>(a: T, locale: string) {
  const cyr = locale === "uz-Cyrl" && a.locale === "uz";
  return {
    title: cyr ? latinToCyrillic(a.title) : a.title,
    excerpt: a.excerpt ? (cyr ? latinToCyrillic(a.excerpt) : a.excerpt) : null,
    content: cyr ? latinToCyrillic(a.content) : a.content,
  };
}

/** Advokat ismi joriy tilda: rus — fullNameRu (boʻlmasa lotincha), kirill — transliteratsiya */
export function lawyerName(l: { fullName: string; fullNameRu?: string | null }, locale: string) {
  if (locale === "ru") return l.fullNameRu || l.fullName;
  if (locale === "uz-Cyrl") return latinToCyrillic(l.fullName);
  return l.fullName;
}

/** Advokat haqida matn: rus — bioRu, kirill — transliteratsiya (qoʻshtirnoqdagi brend nomlari oʻzgarmaydi) */
export function lawyerBio(l: { bio?: string | null; bioRu?: string | null }, locale: string) {
  if (locale === "ru") return l.bioRu || l.bio || null;
  if (!l.bio) return null;
  if (locale === "uz-Cyrl") return latinToCyrillicKeep(l.bio, l.bio.match(/“[^”]+”/g) ?? []);
  return l.bio;
}

/** Ofis manzili joriy tilda: rus — officeAddressRu (boʻlmasa lotincha), kirill — transliteratsiya */
export function lawyerAddress(l: { officeAddress?: string | null; officeAddressRu?: string | null }, locale: string) {
  if (!l.officeAddress) return null;
  if (locale === "ru") return l.officeAddressRu || l.officeAddress;
  if (locale === "uz-Cyrl") return latinToCyrillic(l.officeAddress);
  return l.officeAddress;
}
