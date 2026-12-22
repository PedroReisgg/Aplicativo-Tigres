import { NextResponse } from "next/server";
import type { BibliotecaDoLink, LivroDoLink } from "@/lib/acompanhamento";
import { desbravadorDoLink, linkInvalido, SEM_CACHE } from "@/lib/server/acompanhar";

export const dynamic = "force-dynamic";

const nomePdf = (titulo: string, nome: string | null) => (nome && /\.pdf$/i.test(nome) ? nome : `${titulo}.pdf`);
const BASE = "id, titulo, autor, descricao, capa_path, pdf_path, pdf_nome, pdf_tamanho, exemplares";

type Linha = {
  id: string;
  titulo: string;
  autor: string | null;
  descricao: string | null;
  capa_path: string | null;
  pdf_path: string | null;
  pdf_nome: string | null;
  pdf_tamanho: number | null;
  exemplares: number;
  livro_do_ano?: number | null;
  classes?: number[] | null;
};

/**
 * Livros para o desbravador do link: o do ano, os da classe dele e os que são de todos.
 * Livro marcado só para outra classe não aparece. Os arquivos saem como links temporários (1 hora).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const link = await desbravadorDoLink(token);
    if (!link) return linkInvalido();
    const { db, id } = link;
    const [desb, completo] = await Promise.all([
      db.from("desbravadores").select("class_id").eq("id", id).maybeSingle(),
      db.from("livros").select(`${BASE}, livro_do_ano, classes`).order("titulo"),
    ]);
    // banco ainda sem o SQL 0010: mostra os livros sem separar
    const r = completo.error ? await db.from("livros").select(BASE).order("titulo") : completo;
    if (desb.error || r.error) throw new Error((desb.error || r.error)!.message);

    const classId = (desb.data?.class_id as number | null) ?? null;
    const classe = classId ? await db.from("classes").select("nome").eq("id", classId).maybeSingle() : null;
    const anoAtual = Number(new Intl.DateTimeFormat("en", { timeZone: "America/Sao_Paulo", year: "numeric" }).format(new Date()));

    const grupo = (l: Linha): "ano" | "daClasse" | "outros" | null => {
      const minha = !!classId && !!l.classes?.includes(classId);
      if (l.classes?.length && !minha) return null; // é só de outra classe
      if ((l.livro_do_ano || 0) >= anoAtual) return "ano";
      return minha ? "daClasse" : "outros";
    };
    const linhas = (r.data as unknown as Linha[]).filter((l) => (l.pdf_path || l.exemplares > 0) && grupo(l));

    const bucket = db.storage.from("biblioteca");
    const capas = linhas.map((l) => l.capa_path).filter(Boolean) as string[];
    const [assinadas, pdfs] = await Promise.all([
      capas.length ? bucket.createSignedUrls(capas, 3600).then((x) => x.data || []) : [],
      Promise.all(linhas.map((l) => (l.pdf_path ? bucket.createSignedUrl(l.pdf_path, 3600, { download: nomePdf(l.titulo, l.pdf_nome) }).then((x) => x.data?.signedUrl || null) : null))),
    ]);
    const capaUrl = new Map(assinadas.filter((a) => a.path && a.signedUrl).map((a) => [a.path as string, a.signedUrl as string]));

    const saida: BibliotecaDoLink = { classe: (classe?.data?.nome as string) || null, ano: [], daClasse: [], outros: [] };
    linhas.forEach((l, i) => {
      if (!pdfs[i] && !(l.exemplares > 0)) return;
      const livro: LivroDoLink = {
        id: l.id,
        titulo: l.titulo,
        autor: l.autor,
        descricao: l.descricao,
        livro_do_ano: l.livro_do_ano ?? null,
        capa: l.capa_path ? capaUrl.get(l.capa_path) || null : null,
        pdf: pdfs[i],
        pdf_tamanho: l.pdf_tamanho,
      };
      saida[grupo(l)!].push(livro);
    });
    saida.ano.sort((a, b) => (a.livro_do_ano || 0) - (b.livro_do_ano || 0));
    return NextResponse.json(saida, { headers: SEM_CACHE });
  } catch (e) {
    console.error("acompanhar/biblioteca", e);
    return NextResponse.json({ error: "Não foi possível carregar agora." }, { status: 500, headers: SEM_CACHE });
  }
}
