import { NextResponse } from "next/server";
import { desbravadorDoLink, linkInvalido, nomeCurto, SEM_CACHE } from "@/lib/server/acompanhar";

export const dynamic = "force-dynamic";

/**
 * Complemento da página de acompanhar: o comentário de quem mandou refazer (caderno e especialidades)
 * e quantos comprovantes cada especialidade tem, e a última inspeção do uniforme de gala.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const link = await desbravadorDoLink(token);
    if (!link) return linkInvalido();
    const { db, id } = link;
    const [espR, itemR, anexoR, logR, uniR] = await Promise.all([
      db.from("desbravador_especialidades").select("especialidade_codigo, observacao").eq("desbravador_id", id).eq("status", "refazer"),
      db.from("caderno_progresso").select("item_id, observacao, caderno_itens(codigo)").eq("desbravador_id", id).eq("status", "refazer"),
      db.from("especialidade_anexos").select("especialidade_codigo").eq("desbravador_id", id),
      db.from("registro_atividades").select("tipo, alvo, autor_nome, created_at").eq("desbravador_id", id).eq("acao", "devolveu").order("created_at", { ascending: false }).limit(300),
      db.from("uniforme_inspecoes").select("modelo, itens, comentario, feita_em, autor_nome, alterado_em, alterado_por_nome").eq("desbravador_id", id).order("feita_em", { ascending: false }).limit(1),
    ]);
    if (espR.error || itemR.error) throw new Error(espR.error?.message || itemR.error?.message);

    // o registro mais novo de cada item/especialidade diz quem devolveu e quando
    const quem = new Map<string, { por: string | null; em: string }>();
    (logR.data || []).forEach((l) => {
      const k = `${l.tipo}:${l.alvo}`;
      if (!quem.has(k)) quem.set(k, { por: nomeCurto(l.autor_nome), em: l.created_at });
    });
    const comprovantes: Record<string, number> = {};
    (anexoR.data || []).forEach((a) => (comprovantes[a.especialidade_codigo] = (comprovantes[a.especialidade_codigo] || 0) + 1));

    const uni = uniR.data?.[0];
    return NextResponse.json(
      {
        especialidades: Object.fromEntries(
          (espR.data || []).map((e) => [e.especialidade_codigo, { motivo: e.observacao, ...(quem.get(`especialidade:${e.especialidade_codigo}`) || { por: null, em: null }) }]),
        ),
        itens: Object.fromEntries(
          (itemR.data || []).map((p) => {
            const it = p.caderno_itens as unknown as { codigo: string } | { codigo: string }[] | null;
            const codigo = Array.isArray(it) ? it[0]?.codigo : it?.codigo;
            return [p.item_id, { motivo: p.observacao, ...(quem.get(`caderno:${codigo}`) || { por: null, em: null }) }];
          }),
        ),
        comprovantes,
        // sem o SQL 0009 a consulta falha e a parte do uniforme só não aparece
        uniforme: uni ? { ...uni, autor_nome: nomeCurto(uni.autor_nome), alterado_por_nome: nomeCurto(uni.alterado_por_nome) } : null,
      },
      { headers: SEM_CACHE },
    );
  } catch (e) {
    console.error("acompanhar", e);
    return NextResponse.json({ error: "Não foi possível carregar agora." }, { status: 500, headers: SEM_CACHE });
  }
}
