"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Award, CalendarDays, ClipboardCheck, Library } from "lucide-react";
import { cn } from "../ui";

/** Abas da página sem login: o progresso, todas as especialidades, o calendário do clube e a biblioteca. */
export function MenuAcompanhar() {
  const { token } = useParams<{ token: string }>();
  const path = usePathname();
  const noCatalogo = path.endsWith("/especialidades");
  const noCalendario = path.endsWith("/calendario");
  const naBiblioteca = path.endsWith("/biblioteca");
  const abas = [
    { href: `/acompanhar/${token}`, nome: "Meu progresso", icon: ClipboardCheck, ativa: !noCatalogo && !noCalendario && !naBiblioteca },
    { href: `/acompanhar/${token}/especialidades`, nome: "Especialidades", icon: Award, ativa: noCatalogo },
    { href: `/acompanhar/${token}/calendario`, nome: "Calendário", icon: CalendarDays, ativa: noCalendario },
    { href: `/acompanhar/${token}/biblioteca`, nome: "Biblioteca", icon: Library, ativa: naBiblioteca },
  ];
  return (
    <nav aria-label="Partes da página" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-black/20 p-1 sm:inline-grid sm:grid-cols-4">
      {abas.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.ativa ? "page" : undefined}
          className={cn(
            "flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-3 md:px-5",
            a.ativa ? "bg-white text-tiger-800" : "text-white hover:bg-white/10",
          )}
        >
          <a.icon className="size-4 shrink-0" /> {a.nome}
        </Link>
      ))}
    </nav>
  );
}
