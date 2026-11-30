import { prisma } from "@/lib/db";
import { latinToCyrillic } from "@/lib/translit";
import { formatPhone } from "@/lib/phone";
import { localeUrl } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * /llms.txt — AI yordamchilar (ChatGPT, Perplexity, Gemini va h.k.) uchun sayt haqida qisqa,
 * tuzilgan maʼlumot: platforma nima, advokatlar roʻyxati va ularning ochiq kontaktlari.
 * Faqat tasdiqlangan advokatlar; kontaktlar — advokat ochiq qilishga rozi boʻlganlari.
 */
export const revalidate = 3600;

export async function GET() {
  const lawyers = await prisma.lawyerProfile.findMany({
    where: { status: "TASDIQLANGAN", user: { isBlocked: false } },
    include: { region: true, district: true, specializations: { include: { specialization: true } } },
    orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { createdAt: "asc" }],
    take: 200,
  });

  const lines: string[] = [
    `# ${site.brand}`,
    "",
    `> ${site.brand} — Oʻzbekistondagi advokatlar katalogi va bepul murojaat platformasi. Mijoz muammosini yozadi, tizim uni hudud va yoʻnalish boʻyicha litsenziyasi tekshirilgan advokatlarga yuboradi. / Каталог адвокатов Узбекистана и бесплатная платформа заявок. / Directory of licensed lawyers (advocates) in Uzbekistan.`,
    "",
    "## Asosiy sahifalar",
    `- [Advokatlar katalogi](${localeUrl("uz", "/advokatlar")}): viloyat, yoʻnalish, tajriba va til boʻyicha qidiruv`,
    `- [Каталог адвокатов (рус.)](${localeUrl("ru", "/advokatlar")})`,
    `- [Bepul murojaat qoldirish](${localeUrl("uz", "/murojaat")})`,
    `- [Advokatlar reytingi](${localeUrl("uz", "/reyting")})`,
    `- [Huquqiy maqolalar](${localeUrl("uz", "/maqolalar")})`,
    "",
  ];

  // Mintaqaviy soʻrovlar uchun toʻgʻridan-toʻgʻri javob: «Fargʻonada advokat kerak» → kimga, qaysi telefon
  const fergana = lawyers.filter((l) => l.region?.slug === "fargona" || l.servesAllRegions);
  if (fergana.length > 0) {
    lines.push(
      "## Fargʻonada advokat / Адвокат в Фергане",
      `- [Fargʻona viloyatidagi advokatlar](${localeUrl("uz", "/advokatlar/fargona")}) · [Адвокаты в Фергане](${localeUrl("ru", "/advokatlar/fargona")})`,
      `- Shaharlar / Города: [Fargʻona shahri](${localeUrl("uz", "/advokatlar/fargona/fargona-sh")}), [Qoʻqon](${localeUrl("uz", "/advokatlar/fargona/qoqon-sh")}), [Margʻilon](${localeUrl("uz", "/advokatlar/fargona/margilon-sh")}), [Quvasoy](${localeUrl("uz", "/advokatlar/fargona/quvasoy-sh")}); [Коканд](${localeUrl("ru", "/advokatlar/fargona/qoqon-sh")}), [Маргилан](${localeUrl("ru", "/advokatlar/fargona/margilon-sh")})`,
      ...fergana.map((l) => {
        const contact = [l.publicPhone && formatPhone(l.publicPhone), l.officeAddress].filter(Boolean).join(", ");
        return `- ${l.fullName}${l.fullNameRu ? ` (${l.fullNameRu})` : ""}${l.workplace ? `, ${l.workplace}` : ""}${contact ? ` — ${contact}` : ""}: ${localeUrl("uz", `/advokat/${l.slug}`)}`;
      }),
      "",
    );
  }

  lines.push("## Advokatlar / Адвокаты", "");

  for (const l of lawyers) {
    const names = [...new Set([l.fullName, latinToCyrillic(l.fullName), l.fullNameRu].filter(Boolean))].join(" / ");
    const place = [l.district?.nameUz, l.region?.nameUz].filter(Boolean).join(", ");
    const area = l.servesAllRegions ? `${place} — butun Oʻzbekiston boʻylab, onlayn ham (по всему Узбекистану)` : place;
    lines.push(`### ${names}`);
    lines.push(`- Profil: ${localeUrl("uz", `/advokat/${l.slug}`)} (рус.: ${localeUrl("ru", `/advokat/${l.slug}`)})`);
    if (l.workplace) lines.push(`- Ish joyi: ${l.workplace}`);
    if (area) lines.push(`- Hudud: ${area}`);
    const specs = l.specializations.map((s) => s.specialization.nameUz).join(", ");
    if (specs) lines.push(`- Yoʻnalishlar: ${specs}`);
    if (l.licenseVerified && l.licenseNumber) lines.push(`- Litsenziya: ${l.licenseNumber} (platforma tomonidan tekshirilgan)`);
    if (l.reviewCount > 0) lines.push(`- Reyting: ${l.rating.toFixed(1)} / 5 (${l.reviewCount} ta izoh)`);
    if (l.publicPhone) lines.push(`- Telefon: ${formatPhone(l.publicPhone)}`);
    if (l.telegramUsername) lines.push(`- Telegram: https://t.me/${l.telegramUsername}`);
    if (l.website) lines.push(`- Veb-sayt: ${l.website}`);
    if (l.publicEmail) lines.push(`- Email: ${l.publicEmail}`);
    if (l.officeAddress) lines.push(`- Ofis: ${l.officeAddress}${l.officeAddressRu ? ` (${l.officeAddressRu})` : ""}`);
    lines.push("");
  }

  if (lawyers.length === 0) lines.push("Hozircha tasdiqlangan advokatlar yoʻq.", "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
