/* eslint-disable @next/next/no-img-element */
import { getLocale, getTranslations } from "next-intl/server";
import { Award, BadgeCheck, Briefcase, Building2, Globe, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { RatingStars } from "./rating-stars";
import { lawyerBio, lawyerName, lname } from "@/lib/localized";
import { cn } from "@/lib/utils";
import type { LawyerCardData } from "@/server/lawyers";

/**
 * Bosh sahifadagi “Sizga tavsiya qilamiz” bloki: reytingi eng yuqori (yoki tavsiya etilgan) advokat —
 * katta rasm, toʻq koʻk fon, oltin ramka. Telefonda rasm tepada, katta ekranda yonma-yon.
 */
export async function LawyerSpotlight({ lawyer, rated }: { lawyer: LawyerCardData; rated: boolean }) {
  const [t, tc, tp, locale] = await Promise.all([
    getTranslations("top"),
    getTranslations("common"),
    getTranslations("profile"),
    getLocale(),
  ]);
  const name = lawyerName(lawyer, locale);
  const bio = (lawyerBio(lawyer, locale) ?? "").split(/\n+/).filter(Boolean).slice(0, 2).join(" ");
  const placeName = [lawyer.district && lname(lawyer.district, locale), lname(lawyer.region, locale)].filter(Boolean).join(", ");
  const specs = lawyer.specializations.map((s) => s.specialization);
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const profileHref = `/advokat/${lawyer.slug}`;

  return (
    <article
      className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white shadow-lift ring-1 ring-brand-400/30 sm:mt-8"
      data-testid="lawyer-spotlight"
    >
      {/* Fon: oltin yogʻdu va ustunlar naqshi */}
      <div className="art-glow pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-brand-400/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-brand-600/10 blur-3xl" aria-hidden />
      <div className="bg-columns pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden />

      <div className="relative grid gap-6 p-5 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10 lg:p-10">
        {/* Rasm — oltin ramkada */}
        <div className="relative mx-auto w-48 sm:w-56 lg:w-64">
          <div className="rounded-[1.75rem] bg-gradient-to-br from-brand-200 via-brand-500 to-brand-800 p-1 shadow-gold">
            <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-navy-700">
              {/* Rasm yuklanmasa — bosh harflar koʻrinib qoladi */}
              <span className="absolute inset-0 flex items-center justify-center font-display text-5xl font-bold text-brand-200" aria-hidden>
                {initials}
              </span>
              {lawyer.avatarUrl && (
                <img src={lawyer.avatarUrl} alt="" className="relative size-full object-cover" loading="eager" fetchPriority="high" />
              )}
            </div>
          </div>
          <span className="absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-b from-brand-200 to-brand-500 px-3.5 py-1.5 text-xs font-bold text-navy-950 shadow-soft ring-4 ring-navy-900">
            <Award className="size-4" aria-hidden /> {rated ? t("badgeTop") : t("badgeRecommended")}
          </span>
        </div>

        <div className="min-w-0 text-center md:text-left">
          <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-300 md:justify-start">
            <span className="hidden h-px w-6 bg-brand-400 md:block" aria-hidden />
            {rated ? t("bestRated") : t("recommended")}
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl lg:text-[2.25rem]">
            <Link href={profileHref} className="hover:text-brand-200">
              {name}
            </Link>
          </h3>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm md:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <RatingStars value={lawyer.rating} />
              <span className="font-semibold">{lawyer.rating > 0 ? lawyer.rating.toFixed(1) : ""}</span>
              <span className="text-navy-200">({tc("reviews", { count: lawyer.reviewCount })})</span>
            </span>
            {lawyer.licenseVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-400/15 px-2.5 py-1 text-xs font-semibold text-brand-200 ring-1 ring-brand-400/30">
                <BadgeCheck className="size-3.5" aria-hidden /> {tc("verified")}
              </span>
            )}
            {lawyer.servesAllRegions && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20">
                <Globe className="size-3.5" aria-hidden /> {tc("nationwide")}
              </span>
            )}
          </div>

          <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-navy-100 md:justify-start">
            {lawyer.workplace && (
              <li className="flex items-center gap-1.5">
                <Building2 className="size-4 shrink-0 text-brand-300" aria-hidden /> {lawyer.workplace}
              </li>
            )}
            {placeName && (
              <li className="flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0 text-brand-300" aria-hidden /> {placeName}
              </li>
            )}
            {lawyer.experienceYears > 0 && (
              <li className="flex items-center gap-1.5">
                <Briefcase className="size-4 shrink-0 text-brand-300" aria-hidden />
                {tc("experience", { years: tc("years", { count: lawyer.experienceYears }) })}
              </li>
            )}
          </ul>

          {bio && <p className="mx-auto mt-4 line-clamp-3 max-w-2xl text-[0.95rem] leading-relaxed text-navy-100/90 md:mx-0">{bio}</p>}

          {specs.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 md:justify-start">
              {specs.map((s) => (
                <span key={s.id} className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-navy-50">
                  {lname(s, locale)}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center md:justify-start">
            <Link href={{ pathname: "/murojaat", query: { advokat: lawyer.slug } }} className={buttonVariants({ size: "lg" })}>
              {t("contact")}
            </Link>
            <Link href={profileHref} className={buttonVariants({ variant: "glass", size: "lg" })}>
              {tc("viewProfile")}
            </Link>
            {lawyer.publicPhone && (
              <a href={`tel:${lawyer.publicPhone}`} className={cn(buttonVariants({ variant: "glass", size: "lg" }), "gap-2")}>
                <Phone className="size-4" aria-hidden /> {tp("call")}
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
