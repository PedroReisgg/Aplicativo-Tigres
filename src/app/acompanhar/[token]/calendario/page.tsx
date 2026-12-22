"use client";

import { AgendaCalendario } from "@/components/agenda-calendario";
import { Button, Card, Skeleton } from "@/components/ui";
import { getEventos } from "@/lib/agenda";
import { hojeIso, quando } from "@/lib/agenda-core";
import { useData } from "@/lib/use-data";

/** Calendário de atividades do clube dentro do link do desbravador (só leitura, sem login). */
export default function CalendarioAcompanharPage() {
  const { data, loading, reload } = useData(getEventos, []);

  if (loading)
    return (
      <div className="space-y-5">
        <Skeleton className="h-32" />
        <Skeleton className="h-96" />
      </div>
    );
  if (!data)
    return (
      <Card className="p-6 text-center">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-wide">Não abriu</h1>
        <p className="mt-2 text-sm text-ink-600">Não conseguimos carregar o calendário. Confira a internet e tente de novo.</p>
        <Button className="mt-4" variant="secondary" onClick={() => reload()}>
          Tentar de novo
        </Button>
      </Card>
    );

  const hoje = hojeIso();
  const proxima = data.find((e) => (e.fim || e.inicio) >= hoje);
  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: proxima?.cor || "#F26B1D" }} />
        <h1 className="font-display text-3xl font-semibold uppercase leading-tight tracking-wide">Calendário</h1>
        {proxima ? (
          <div className="mt-2">
            <p className="text-sm text-ink-500">{proxima.inicio <= hoje ? "Acontecendo hoje" : "Próxima atividade"}</p>
            <p className="break-words font-semibold text-ink-900">{proxima.titulo}</p>
            <p className="text-sm text-ink-600">{quando(proxima)}</p>
          </div>
        ) : (
          <p className="mt-1 text-sm text-ink-500">Nenhuma atividade marcada por enquanto. Quando o clube marcar, ela aparece aqui.</p>
        )}
      </Card>
      <AgendaCalendario eventos={data} />
    </div>
  );
}
