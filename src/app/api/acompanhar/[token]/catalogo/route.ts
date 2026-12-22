import { NextResponse } from "next/server";
import { desbravadorDoLink, linkInvalido, SEM_CACHE } from "@/lib/server/acompanhar";

export const dynamic = "force-dynamic";

/** Todas as especialidades e áreas, só para consulta (página do desbravador, sem login). */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const link = await desbravadorDoLink(token);
    if (!link) return linkInvalido();
    const { db } = link;
    const cats = await db.from("especialidade_categorias").select("*").order("ordem");
    if (cats.error) throw new Error(cats.error.message);
    const esps: unknown[] = [];
    // a API limita 1000 linhas por chamada
    for (let de = 0; ; de += 1000) {
      const r = await db.from("especialidades").select("codigo, nome, categoria_slug, tipo, nivel, imagem").order("codigo").range(de, de + 999);
      if (r.error) throw new Error(r.error.message);
      esps.push(...(r.data || []));
      if ((r.data || []).length < 1000) break;
    }
    return NextResponse.json({ categorias: cats.data, especialidades: esps }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    console.error("acompanhar/catalogo", e);
    return NextResponse.json({ error: "Não foi possível carregar agora." }, { status: 500, headers: SEM_CACHE });
  }
}
