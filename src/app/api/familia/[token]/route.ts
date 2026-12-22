import { NextResponse } from "next/server";
import { admin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

/**
 * Vaquinhas abertas para a página da família (/acompanhar/<token>).
 * Só responde para um link válido de um desbravador ativo.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const vazio = NextResponse.json({ vaquinhas: [] }, { headers: { "Cache-Control": "no-store" } });
  if (!/^[0-9a-f-]{36}$/i.test(token)) return NextResponse.json({ error: "Link inválido." }, { status: 404 });
  try {
    const db = admin();
    const { data: link } = await db.from("acompanhamento_links").select("desbravador_id, desbravadores!inner(ativo)").eq("token", token).maybeSingle();
    const ativo = (link as { desbravadores?: { ativo?: boolean } | { ativo?: boolean }[] } | null)?.desbravadores;
    if (!link || !(Array.isArray(ativo) ? ativo[0]?.ativo : ativo?.ativo)) return NextResponse.json({ error: "Link inválido." }, { status: 404 });

    const [vaqR, entR] = await Promise.all([
      db.from("vaquinhas").select("id, titulo, descricao, meta, prazo, pix_chave, pix_nome, pix_cidade").eq("encerrada", false).order("created_at", { ascending: false }),
      db.from("vaquinha_entradas").select("vaquinha_id, valor"),
    ]);
    if (vaqR.error) return vazio; // banco ainda sem o SQL 0005

    const soma = new Map<string, { total: number; n: number }>();
    (entR.data || []).forEach((e) => {
      const t = soma.get(e.vaquinha_id) || { total: 0, n: 0 };
      soma.set(e.vaquinha_id, { total: t.total + Number(e.valor), n: t.n + 1 });
    });

    return NextResponse.json(
      {
        vaquinhas: (vaqR.data || []).map((v) => ({ ...v, meta: Number(v.meta), arrecadado: soma.get(v.id)?.total || 0, contribuicoes: soma.get(v.id)?.n || 0 })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("familia", e);
    return vazio;
  }
}
