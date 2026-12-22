import { NextResponse } from "next/server";
import { desbravadorDoLink, linkInvalido, nomeCurto, nomesDe, SEM_CACHE } from "@/lib/server/acompanhar";

export const dynamic = "force-dynamic";

/**
 * Uma especialidade por dentro, para o desbravador e os pais: requisitos e, se já foi lançada para ele,
 * situação, motivo do refazer, comprovantes (links temporários de 1 hora) e histórico.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; codigo: string }> }) {
  const { token, codigo } = await params;
  try {
    const link = await desbravadorDoLink(token);
    if (!link) return linkInvalido();
    const { db, id } = link;
    const [espR, regR, anexosR, logR] = await Promise.all([
      db.from("especialidades").select("codigo, nome, categoria_slug, nivel, ano, origem, imagem, requisitos").eq("codigo", codigo).maybeSingle(),
      db.from("desbravador_especialidades").select("*").eq("desbravador_id", id).eq("especialidade_codigo", codigo).maybeSingle(),
      db.from("especialidade_anexos").select("id, caminho, nome_arquivo, tipo, tamanho, created_at").eq("desbravador_id", id).eq("especialidade_codigo", codigo).order("created_at", { ascending: false }),
      db.from("registro_atividades").select("id, acao, autor_nome, detalhe, created_at").eq("desbravador_id", id).eq("tipo", "especialidade").eq("alvo", codigo).order("created_at", { ascending: false }).limit(60),
    ]);
    if (espR.error || regR.error) throw new Error(espR.error?.message || regR.error?.message);
    if (!espR.data) return NextResponse.json({ error: "Especialidade não encontrada." }, { status: 404, headers: SEM_CACHE });

    const r = regR.data;
    const anexos = r ? anexosR.data || [] : [];
    const bucket = db.storage.from("anexos");
    const [nomes, prontos] = await Promise.all([
      nomesDe(db, [r?.registrado_por, r?.validado_por]),
      Promise.all(
        anexos.map(async (a) => {
          const base = { id: a.id as string, nome_arquivo: a.nome_arquivo as string, tipo: a.tipo as string | null, tamanho: a.tamanho as number | null, created_at: a.created_at as string };
          if (a.tipo === "link") return { ...base, ver: a.caminho as string, baixar: null };
          const [ver, baixar] = await Promise.all([bucket.createSignedUrl(a.caminho, 3600), bucket.createSignedUrl(a.caminho, 3600, { download: a.nome_arquivo })]);
          return { ...base, ver: ver.data?.signedUrl || null, baixar: baixar.data?.signedUrl || null };
        }),
      ),
    ]);

    return NextResponse.json(
      {
        esp: espR.data,
        registro: r
          ? {
              status: r.status,
              validacao: r.validacao,
              motivo: r.status === "refazer" ? r.observacao : null,
              concluida_em: r.concluida_em,
              concluida_hora: r.concluida_hora || null,
              registrado_em: r.registrado_em || r.created_at || null,
              registrado_por: nomes.get(r.registrado_por) || null,
              validado_em: r.validado_em,
              validado_por: nomes.get(r.validado_por) || null,
            }
          : null,
        anexos: prontos,
        historico: r ? (logR.data || []).map((h) => ({ ...h, autor_nome: nomeCurto(h.autor_nome) })) : [],
      },
      { headers: SEM_CACHE },
    );
  } catch (e) {
    console.error("acompanhar/especialidade", e);
    return NextResponse.json({ error: "Não foi possível carregar agora." }, { status: 500, headers: SEM_CACHE });
  }
}
