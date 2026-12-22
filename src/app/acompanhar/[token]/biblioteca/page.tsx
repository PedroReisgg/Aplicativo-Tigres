"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { BookOpen, Download, HandHeart } from "lucide-react";
import { Button, Card, Skeleton } from "@/components/ui";
import { carregarBiblioteca, type LivroDoLink } from "@/lib/acompanhamento";
import { tamanhoTexto } from "@/lib/anexos";
import { useData } from "@/lib/use-data";

/** Biblioteca no link do desbravador: o livro do ano, os da classe e os que são de todos (sem login). */
export default function BibliotecaAcompanharPage() {
  const { token } = useParams<{ token: string }>();
  const { data, loading, reload } = useData(() => carregarBiblioteca(token), [token]);

  if (loading)
    return (
      <div className="space-y-5">
        <Skeleton className="h-28" />
        <Skeleton className="h-80" />
      </div>
    );
  if (!data)
    return (
      <Card className="p-6 text-center">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-wide">Não abriu</h1>
        <p className="mt-2 text-sm text-ink-600">Não conseguimos carregar os livros. Confira a internet, ou peça o link novo ao clube se este foi trocado.</p>
        <Button className="mt-4" variant="secondary" onClick={() => reload()}>
          Tentar de novo
        </Button>
      </Card>
    );

  const vazia = !data.ano.length && !data.daClasse.length && !data.outros.length;
  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <span className="absolute inset-x-0 top-0 h-1.5 bg-tiger-500" />
        <h1 className="font-display text-3xl font-semibold uppercase leading-tight tracking-wide">Biblioteca</h1>
        <p className="mt-1 text-sm text-ink-500">
          {vazia ? "Ainda não tem livro por aqui. Quando o clube colocar um, ele aparece nesta página." : "Baixe os livros em PDF para ler no celular ou imprimir."}
        </p>
      </Card>
      <Estante titulo="Livro do ano" livros={data.ano} mostrarAno />
      <Estante titulo={data.classe ? `Classe de ${data.classe}` : "Minha classe"} livros={data.daClasse} />
      <Estante titulo={data.ano.length || data.daClasse.length ? "Outros livros do clube" : "Livros do clube"} livros={data.outros} />
    </div>
  );
}

function Estante({ titulo, livros, mostrarAno }: { titulo: string; livros: LivroDoLink[]; mostrarAno?: boolean }) {
  const [todos, setTodos] = useState(false);
  if (!livros.length) return null;
  const visiveis = todos ? livros : livros.slice(0, 12);
  return (
    <section>
      <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-wide">{titulo}</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {visiveis.map((l) => (
          <li key={l.id} className="flex min-w-0 flex-col">
            <div className="aspect-[2/3] overflow-hidden rounded-lg bg-ink-100 shadow-[0_1px_2px_rgba(0,0,0,.12),0_6px_16px_-6px_rgba(0,0,0,.35)]">
              {l.capa ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.capa} alt={`Capa de ${l.titulo}`} className="size-full object-cover" loading="lazy" />
              ) : (
                <div className="flex size-full flex-col justify-between bg-gradient-to-br from-tiger-700 to-[#1f140d] p-3 text-white" aria-hidden>
                  <BookOpen className="size-5 opacity-70" />
                  <div className="line-clamp-4 break-words font-display text-base font-semibold uppercase leading-tight">{l.titulo}</div>
                </div>
              )}
            </div>
            {mostrarAno && <p className="mt-2 text-xs font-semibold text-tiger-700">{l.livro_do_ano}</p>}
            <h3 className={`${mostrarAno ? "" : "mt-2 "}line-clamp-3 break-words text-sm font-semibold leading-snug`}>{l.titulo}</h3>
            {l.autor && <p className="truncate text-xs text-ink-500">{l.autor}</p>}
            {l.descricao && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-600">{l.descricao}</p>}
            <div className="mt-auto pt-2.5">
              {l.pdf ? (
                <>
                  <a href={l.pdf} aria-label={`Baixar ${l.titulo} em PDF`} className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-tiger-500 px-2 text-sm font-semibold text-white hover:bg-tiger-600">
                    <Download className="size-4 shrink-0" /> Baixar PDF
                  </a>
                  {l.pdf_tamanho ? <div className="mt-1 text-center text-[11px] text-ink-500">{tamanhoTexto(l.pdf_tamanho)}</div> : null}
                </>
              ) : (
                <p className="flex gap-1.5 rounded-xl bg-ink-100 p-2.5 text-xs font-medium text-ink-700">
                  <HandHeart className="size-4 shrink-0" /> Peça emprestado no clube
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {livros.length > visiveis.length && (
        <Button variant="secondary" className="mt-4 w-full" onClick={() => setTodos(true)}>
          Ver todos os livros ({livros.length})
        </Button>
      )}
    </section>
  );
}
