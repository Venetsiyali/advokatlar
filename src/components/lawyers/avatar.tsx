/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

const PALETTE = ["bg-navy-600", "bg-navy-800", "bg-navy-500", "bg-brand-700", "bg-navy-700"];

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const parts = name.split(" ");
  const initials = ((parts[1]?.[0] ?? "") + (parts[0]?.[0] ?? "")).toUpperCase();
  const color = PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  // Rasm ustma-ust qoʻyiladi: yuklanmasa (alt boʻsh) — ostidagi bosh harflar koʻrinib qoladi, buzilgan rasm belgisi chiqmaydi
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden rounded-2xl font-bold text-white", color, className)} aria-hidden>
      {initials}
      {src && <img src={src} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
    </div>
  );
}
