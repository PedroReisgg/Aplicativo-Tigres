"use client";

import Link from "next/link";
import { ChevronRight, Shirt } from "lucide-react";
import { Card } from "@/components/ui";
import { SeloUniforme } from "./resultado";
import { useData } from "@/lib/use-data";
import { getInspecoesDe } from "@/lib/uniforme-api";
import { dataHora } from "@/lib/format";

/** Atalho na ficha do desbravador para a folha do uniforme. */
export function UniformeCard({ desbravadorId }: { desbravadorId: string }) {
  const { data, loading } = useData(() => getInspecoesDe("desbravador", desbravadorId), [desbravadorId]);
  if (loading || !data) return null;
  const i = data[0];
  return (
    <Link href={`/uniformes/desbravador/${desbravadorId}`} className="group mb-6 block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tiger-500">
      <Card className="flex items-center gap-3 p-4 group-hover:bg-ink-50">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-tiger-50 text-tiger-700">
          <Shirt className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-ink-900">Uniforme de gala</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
            <SeloUniforme i={i} />
            {i && (
              <span>
                {dataHora(i.feita_em).split(" às ")[0]}
                {i.autor_nome && `, por ${i.autor_nome.split(" ")[0]}`}
              </span>
            )}
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-ink-400" aria-hidden />
      </Card>
    </Link>
  );
}
