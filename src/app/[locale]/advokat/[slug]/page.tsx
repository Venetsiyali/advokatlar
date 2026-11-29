import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, Briefcase, Building2, Clock, Globe, GraduationCap, Languages, Lock, Mail, MapPin, Phone, Send, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MotifArt } from "@/components/art/court-art";
import { Avatar } from "@/components/lawyers/avatar";
import { RatingStars } from "@/components/lawyers/rating-stars";
import { Breadcrumbs } from "@/components/lawyers/catalog-view";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getLawyerBySlug } from "@/server/lawyers";
import { lawyerBio, lawyerName, lname } from "@/lib/localized";
import { latinToCyrillic } from "@/lib/translit";
import { formatPhone } from "@/lib/phone";
import { site } from "@/lib/site";
import { alternates, jsonLd, localeUrl } from "@/lib/seo";
import { formatUzs } from "@/lib/utils";
import { lawyerParams } from "@/server/static-params";

/** ISR: sahifa keshlanadi; admin tahriri revalidatePath orqali darhol yangilaydi */
export const revalidate = 300;

/** Build vaqtida mavjud yozuvlar oldindan tayyorlanadi; yangilari — birinchi soʻrovda (ISR) */
export function generateStaticParams() {
  return lawyerParams();
}

type Props = { params: Promise<{ locale: string; slug: string }> };

async function load(slug: string) {
  const l = await getLawyerBySlug(slug);
  // Faqat tasdiqlangan va bloklanmagan advokatlar ommaga koʻrinadi
  if (!l || l.status !== "TASDIQLANGAN" || l.user.isBlocked) return null;
  return l;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = await load(slug);
  if (!l) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const region = lname(l.region, locale);
  const specs = l.specializations.map((s) => lname(s.specialization, locale)).join(", ");
  const name = lawyerName(l, locale);
  return {
    title: t("lawyerTitle", { name, region }),
    description: t("lawyerDescription", { name, exp: l.experienceYears, specs }),
    alternates: alternates(locale, `/advokat/${l.slug}`),
    openGraph: { type: "profile", title: name, images: l.avatarUrl ? [l.avatarUrl] : undefined },
  };
}

export default async function LawyerPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const l = await load(slug);
  if (!l) notFound();

  const [t, tc, tl, tcat, format] = await Promise.all([
    getTranslations("profile"),
    getTranslations("common"),
    getTranslations("lang"),
    getTranslations("catalog"),
    getFormatter(),
  ]);
  const specs = l.specializations.map((s) => s.specialization);
  const location = [lname(l.region, locale), l.district && lname(l.district, locale)].filter(Boolean).join(", ");
  const contactHref = { pathname: "/murojaat", query: { advokat: l.slug } } as const;
  const name = lawyerName(l, locale);
  const bio = lawyerBio(l, locale);
  const url = localeUrl(locale, `/advokat/${l.slug}`);
  const abs = (src: string) => (src.startsWith("http") ? src : `${site.url}${src}`);
  // Boshqa yozilishlar (Google va AI qidiruvi ismni istalgan yozuvda tanishi uchun)
  const altNames = [...new Set([l.fullName, l.fullNameRu, latinToCyrillic(l.fullName)].filter((x): x is string => !!x && x !== name))];
  const contacts = {
    phone: l.publicPhone,
    telegram: l.telegramUsername,
    website: l.website,
    email: l.publicEmail,
    address: l.officeAddress,
  };
  const hasContacts = Object.values(contacts).some(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd([
          {
            "@context": "https://schema.org",
            "@type": "Attorney",
            "@id": `${url}#attorney`,
            name,
            ...(altNames.length > 0 && { alternateName: altNames }),
            ...(bio && { description: bio.split(/\n/)[0] }),
            url,
            image: l.avatarUrl ? abs(l.avatarUrl) : undefined,
            areaServed: l.servesAllRegions
              ? [{ "@type": "Country", name: "Uzbekistan" }, ...(l.region ? [{ "@type": "AdministrativeArea", name: lname(l.region, locale) }] : [])]
              : lname(l.region, locale),
            knowsLanguage: l.languages,
            ...(l.publicPhone && { telephone: l.publicPhone }),
            ...(l.publicEmail && { email: l.publicEmail }),
            ...(l.sameAs.length > 0 && { sameAs: l.sameAs }),
            ...(l.workplace && {
              parentOrganization: { "@type": "LegalService", name: l.workplace.replace(/[“”]/g, ""), ...(l.website && { url: l.website }) },
            }),
            ...(l.licenseVerified && l.licenseNumber && {
              hasCredential: { "@type": "EducationalOccupationalCredential", credentialCategory: "license", name: `Advokatlik litsenziyasi ${l.licenseNumber}` },
            }),
            knowsAbout: specs.map((s) => lname(s, locale)),
            address: {
              "@type": "PostalAddress",
              ...(l.officeAddress && { streetAddress: l.officeAddress }),
              ...(l.district && { addressLocality: lname(l.district, locale) }),
              addressRegion: lname(l.region, locale),
              addressCountry: "UZ",
            },
            ...(l.reviewCount > 0 && {
              aggregateRating: { "@type": "AggregateRating", ratingValue: l.rating, reviewCount: l.reviewCount, bestRating: 5 },
            }),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: tc("home"), item: localeUrl(locale, "/") },
              { "@type": "ListItem", position: 2, name: tcat("title"), item: localeUrl(locale, "/advokatlar") },
              { "@type": "ListItem", position: 3, name, item: url },
            ],
          },
        ])}
      />
      <Breadcrumbs
        items={[
          { href: "/", label: tc("home") },
          { href: "/advokatlar", label: tcat("title") },
          ...(l.region ? [{ href: `/advokatlar/${l.region.slug}`, label: lname(l.region, locale) }] : []),
          { label: name },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Sarlavha kartochkasi */}
          <Card className="overflow-hidden">
            {/* Rasmiy “muqova” chizigʻi: toʻq koʻk, ustun naqshi */}
            <div className="relative isolate h-24 overflow-hidden bg-navy-900 sm:h-28" aria-hidden>
              <div className="bg-columns absolute inset-0 -z-10" />
              <MotifArt id="profile-cover" motif="scales" className="absolute -top-3 right-0 h-36 opacity-80 sm:right-8" />
            </div>
            <div className="relative -mt-14 flex flex-col gap-5 px-6 pb-6 sm:flex-row">
              <Avatar name={name} src={l.avatarUrl} className="size-28 shrink-0 text-3xl shadow-lift ring-4 ring-white" />
              <div className="min-w-0 sm:pt-16">
                <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{name}</h1>
                <div className="mt-2 flex flex-wrap gap-2">
                  {l.licenseVerified && (
                    <Badge variant="brand">
                      <BadgeCheck className="size-3.5" /> {tc("verified")}
                    </Badge>
                  )}
                  {l.isOnDuty && <Badge variant="gold">{tc("onDuty")}</Badge>}
                  {l.servesAllRegions && (
                    <Badge variant="neutral">
                      <Globe className="size-3.5" /> {tc("nationwide")}
                    </Badge>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <RatingStars value={l.rating} size="md" />
                  <span className="text-lg font-bold">{l.rating > 0 ? l.rating.toFixed(1) : "—"}</span>
                  <a href="#izohlar" className="text-sm text-slate-500 hover:underline">
                    {tc("reviews", { count: l.reviewCount })}
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {specs.map((s) => (
                    <Link key={s.id} href={`/advokatlar/yonalish/${s.slug}`}>
                      <Badge variant="outline" className="hover:border-brand-500">
                        {lname(s, locale)}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {bio && (
            <Card className="p-6">
              <h2 className="text-lg font-bold">{t("about")}</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{bio}</p>
            </Card>
          )}

          <Card className="p-6">
            <dl className="grid gap-5 sm:grid-cols-2">
              {l.experienceYears > 0 && <Info icon={Briefcase} label={t("experience")} value={tc("years", { count: l.experienceYears })} />}
              <Info icon={MapPin} label={t("location")} value={location} />
              {l.servesAllRegions && <Info icon={Globe} label={t("serviceArea")} value={t("nationwide")} />}
              {l.education && <Info icon={GraduationCap} label={t("education")} value={l.education} />}
              {l.workplace && <Info icon={Building2} label={t("workplace")} value={l.workplace} />}
              <Info
                icon={BadgeCheck}
                label={t("license")}
                value={
                  <span className="flex flex-wrap items-center gap-2">
                    {l.licenseNumber ?? "—"}
                    <Badge variant={l.licenseVerified ? "brand" : "neutral"}>
                      {l.licenseVerified ? t("licenseVerified") : t("licenseNotVerified")}
                    </Badge>
                  </span>
                }
              />
              <Info icon={Languages} label={tc("languages")} value={l.languages.map((x) => (tl.has(x) ? tl(x) : x)).join(", ")} />
              <Info
                icon={Wallet}
                label={t("fee")}
                value={l.consultationFee ? t("feeFrom", { amount: formatUzs(l.consultationFee) }) : t("feeOnRequest")}
              />
              {l.avgResponseMins && <Info icon={Clock} label="" value={t("responseTime", { mins: l.avgResponseMins })} />}
            </dl>
          </Card>

          <Card id="izohlar" className="scroll-mt-24 p-6">
            <h2 className="text-lg font-bold">{t("reviewsTitle")}</h2>
            {l.reviews.length === 0 ? (
              <p className="mt-3 text-slate-500">{t("noReviews")}</p>
            ) : (
              <ul className="mt-4 divide-y divide-navy-100">
                {l.reviews.map((r) => (
                  <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{r.authorName}</span>
                      <time className="text-xs text-slate-500" dateTime={r.createdAt.toISOString()}>
                        {format.dateTime(r.createdAt, { dateStyle: "medium" })}
                      </time>
                    </div>
                    <RatingStars value={r.rating} />
                    {r.comment && <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Murojaat bloki */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {hasContacts && (
            <Card className="p-6" data-testid="lawyer-contacts">
              <h2 className="text-lg font-bold">{t("contactsTitle")}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {contacts.phone && (
                  <ContactRow icon={Phone} label={t("call")} href={`tel:${contacts.phone}`}>
                    {formatPhone(contacts.phone)}
                  </ContactRow>
                )}
                {contacts.telegram && (
                  <ContactRow icon={Send} label={t("telegram")} href={`https://t.me/${contacts.telegram}`} external>
                    @{contacts.telegram}
                  </ContactRow>
                )}
                {contacts.website && (
                  <ContactRow icon={Globe} label={t("website")} href={contacts.website} external>
                    {contacts.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </ContactRow>
                )}
                {contacts.email && (
                  <ContactRow icon={Mail} label={t("email")} href={`mailto:${contacts.email}`}>
                    {contacts.email}
                  </ContactRow>
                )}
                {contacts.address && (
                  <ContactRow
                    icon={MapPin}
                    label={t("address")}
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contacts.address)}`}
                    external
                  >
                    {locale === "uz-Cyrl" ? latinToCyrillic(contacts.address) : contacts.address}
                  </ContactRow>
                )}
              </ul>
            </Card>
          )}
          <Card className="p-6">
            <Link href={contactHref} className={buttonVariants({ size: "lg", className: "w-full" })}>
              {t("contactCta")}
            </Link>
            <p className="mt-4 flex gap-2 text-sm leading-relaxed text-slate-600">
              <Lock className="mt-0.5 size-4 shrink-0 text-navy-500" /> {t("contactNote")}
            </p>
          </Card>
        </aside>
      </div>

      {/* Mobil: pastki yopishqoq tugma */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-navy-100 bg-white/95 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {contacts.phone && (
          <a href={`tel:${contacts.phone}`} aria-label={t("call")} className={buttonVariants({ variant: "navy", size: "lg", className: "shrink-0 px-4" })}>
            <Phone />
          </a>
        )}
        <Link href={contactHref} className={buttonVariants({ size: "lg", className: "flex-1" })}>
          {t("contactCta")}
        </Link>
      </div>
    </div>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
        <Icon className="size-5" />
      </div>
      <div>
        {label && <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>}
        <dd className="mt-0.5 text-sm text-navy-900">{value}</dd>
      </div>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  href,
  external,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
  external?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external && { target: "_blank", rel: "noopener" })}
        className="group flex items-center gap-3 rounded-xl border border-navy-100 p-3 transition-colors hover:border-brand-300 hover:bg-brand-50/50"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-brand-300 transition-colors group-hover:bg-brand-500 group-hover:text-navy-950">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs text-slate-500">{label}</span>
          <span className="block truncate font-semibold text-navy-900">{children}</span>
        </span>
      </a>
    </li>
  );
}
