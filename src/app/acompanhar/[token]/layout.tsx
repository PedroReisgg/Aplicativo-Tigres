import type { Metadata } from "next";
import { ClawMarks } from "@/components/ui";
import { MenuAcompanhar } from "@/components/acompanhar/menu";

export const metadata: Metadata = {
  title: "Acompanhamento do desbravador",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Moldura da página sem login: progresso do desbravador, catálogo de especialidades, calendário e biblioteca do clube. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-ink-50">
      <header className="relative overflow-hidden bg-gradient-to-br from-tiger-600 via-tiger-700 to-[#7a2a08] pb-20 pt-[max(1.5rem,env(safe-area-inset-top))] text-white">
        <ClawMarks className="pointer-events-none absolute -right-10 -top-6 h-[260px] w-[260px] rotate-[18deg] text-black/10" />
        <div className="relative mx-auto max-w-3xl px-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.webp" alt="Tigres do Riacho" width={56} height={56} className="size-14 drop-shadow-lg" />
            <div>
              <div className="font-display text-xl font-semibold uppercase leading-none tracking-wide">Tigres do Riacho</div>
              <div className="mt-1 text-sm text-white/80">Acompanhamento do desbravador</div>
            </div>
          </div>
          <MenuAcompanhar />
        </div>
      </header>
      <div className="relative mx-auto -mt-14 max-w-3xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">{children}</div>
    </main>
  );
}
