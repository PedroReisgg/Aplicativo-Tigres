"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Award, CalendarDays, ClipboardCheck } from "lucide-react";
import { cn } from "../ui";

/** Abas da página sem login: o progresso, todas as especialidades e o calendário do clube. */
export function MenuAcompanhar() {
  const { token } = useParams<{ token: string }>();
  const path = usePathname();
  const noCatalogo = path.endsWith("/especialidades");
  const noCalendario = path.endsWith("/calendario");
  const abas = [
    { href: `/acompanhar/${token}`, nome: "Meu progresso", icon: ClipboardCheck, ativa: !noCatalogo && !noCalendario },
    { href: `/acompanhar/${token}/especialidades`, nome: "Especialidades", icon: Award, ativa: noCatalogo },
    { href: `/acompanhar/${token}/calendario`, nome: "Calendário", icon: CalendarDays, ativa: noCalendario },
  ];
  return (
    <nav aria-label="Partes da página" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-black/20 p-1 sm:inline-grid">
      {abas.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.ativa ? "page" : undefined}
          className={cn(
            "flex h-14 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-0.5 text-xs max-[359px]:text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-11 sm:flex-row sm:gap-2 sm:px-5 sm:text-sm",
            a.ativa ? "bg-white text-tiger-800" : "text-white hover:bg-white/10",
          )}
        >
          <a.icon className="size-4 shrink-0" /> {a.nome}
        </Link>
      ))}
    </nav>
  );
}
