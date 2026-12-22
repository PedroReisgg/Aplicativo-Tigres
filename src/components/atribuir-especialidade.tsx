"use client";

import { useMemo, useState } from "react";
import { Check, Clock, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./auth-provider";
import { AnexosPicker } from "./anexos";
import { EspIcon } from "./domain";
import { QuandoFez, quandoValido } from "./quando-fez";
import { Avatar, Badge, Button, Checkbox, SearchInput, Sheet, cn } from "./ui";
import { salvarEspecialidade, type Marca } from "@/lib/lancamentos";
import { hojeLocal, normalize, plural } from "@/lib/format";
import type { DesbEsp, Desbravador, Especialidade } from "@/lib/types";

/** Registra a especialidade para um ou mais desbravadores escolhidos pelo nome, com o comprovante. */
export function AtribuirEspSheet({
  open,
  onClose,
  esp,
  desbravadores,
  feitos,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  esp: Especialidade;
  /** só os que a pessoa pode registrar */
  desbravadores: Desbravador[];
  feitos: DesbEsp[];
  onSaved: () => void;
}) {
  const auth = useAuth();
  const [q, setQ] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [dia, setDia] = useState(hojeLocal());
  const [hora, setHora] = useState("");
  const [tentou, setTentou] = useState(false);
  const [saving, setSaving] = useState(false);

  const registro = useMemo(() => new Map(feitos.map((f) => [f.desbravador_id, f])), [feitos]);
  const porId = useMemo(() => new Map(desbravadores.map((d) => [d.id, d])), [desbravadores]);
  const lista = useMemo(() => {
    const n = normalize(q);
    return desbravadores.filter((d) => !n || normalize(d.nome).includes(n));
  }, [desbravadores, q]);
  const faltaProva = !auth.isAdmin && !files.length && !links.length;

  function fechar() {
    setQ("");
    setIds([]);
    setFiles([]);
    setLinks([]);
    setDia(hojeLocal());
    setHora("");
    setTentou(false);
    onClose();
  }
  const alternar = (id: string) => setIds((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  async function salvar() {
    setTentou(true);
    if (!ids.length || faltaProva || !quandoValido(dia)) return;
    setSaving(true);
    try {
      const initial = new Map<string, Marca>();
      ids.forEach((id) => registro.get(id)?.status === "refazer" && initial.set(id, "refazer"));
      const r = await salvarEspecialidade({
        codigo: esp.codigo,
        nome: esp.nome,
        estado: new Map(ids.map((id) => [id, "feito" as Marca])),
        initial,
        mensagem: "",
        files,
        links,
        userId: auth.userId!,
        isAdmin: auth.isAdmin,
        desbravadores,
        quando: { dia, hora },
      });
      toast.success(r.pendentes ? "Enviado para a validação do diretor." : `Especialidade registrada para ${plural(r.concluidos, "desbravador", "desbravadores")}.`);
      onSaved();
      fechar();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={fechar}
      title="Escolher desbravadores"
      description="Para quem fez sozinho, com a unidade ou em outra ocasião."
      footer={
        <>
          <Button variant="secondary" onClick={fechar}>
            Cancelar
          </Button>
          <Button onClick={salvar} loading={saving} icon={<Check className="size-4" />}>
            {auth.isAdmin ? "Registrar" : "Enviar para validação"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
          <EspIcon esp={esp} size={44} />
          <div className="min-w-0 text-sm">
            <div className="font-semibold">{esp.nome}</div>
            <div className="text-ink-500">{auth.isAdmin ? "Você é da diretoria: o registro já sai aprovado." : "O diretor confere o comprovante e valida."}</div>
          </div>
        </div>

        <SearchInput value={q} onChange={setQ} placeholder="Escreva o nome do desbravador…" />
        {ids.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Escolhidos">
            {ids.map((id) => (
              <li key={id}>
                <button
                  onClick={() => alternar(id)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-tiger-100 py-1 pl-3 pr-2 text-sm font-semibold text-tiger-800 hover:bg-tiger-200"
                  aria-label={`Tirar ${porId.get(id)?.nome}`}
                >
                  {porId.get(id)?.nome.split(" ").slice(0, 2).join(" ")} <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {tentou && !ids.length && (
          <p className="text-sm text-red-600" role="alert">
            Escolha pelo menos um desbravador.
          </p>
        )}
        <ul className="max-h-72 divide-y divide-ink-100 overflow-y-auto rounded-2xl border border-ink-200">
          {lista.map((d) => {
            const r = registro.get(d.id);
            const tem = r?.status === "concluida";
            const sel = ids.includes(d.id);
            return (
              <li key={d.id} className={cn("flex items-center gap-3 px-3 py-2.5", sel && "bg-tiger-50/60")}>
                {!tem && <Checkbox checked={sel} onChange={() => alternar(d.id)} />}
                <Avatar nome={d.nome} color={d.classe_cor} size={32} />
                <button className="min-w-0 flex-1 text-left disabled:cursor-default" disabled={tem} onClick={() => alternar(d.id)}>
                  <div className={cn("truncate text-sm font-medium", tem ? "text-ink-500" : "text-ink-900")}>{d.nome}</div>
                  <div className="truncate text-xs text-ink-500">{[d.classe_nome, d.unidade].filter(Boolean).join(" · ")}</div>
                </button>
                {tem ? (
                  r?.validacao === "pendente" ? (
                    <Badge tone="amber">
                      <Clock className="size-3" /> Aguardando
                    </Badge>
                  ) : (
                    <Badge tone="green">
                      <Check className="size-3" /> Já tem
                    </Badge>
                  )
                ) : r ? (
                  <Badge tone="red">
                    <RotateCcw className="size-3" /> Refazer
                  </Badge>
                ) : null}
              </li>
            );
          })}
          {!lista.length && <li className="px-3 py-6 text-center text-sm text-ink-500">Nenhum desbravador com “{q}”.</li>}
        </ul>

        <QuandoFez dia={dia} hora={hora} onDia={setDia} onHora={setHora} titulo={ids.length > 1 ? "Dia em que fizeram" : "Dia em que fez"} />
        <AnexosPicker
          files={files}
          onChange={setFiles}
          links={links}
          onLinks={setLinks}
          obrigatorio={!auth.isAdmin}
          erro={tentou && faltaProva ? "Coloque pelo menos um comprovante para o diretor conferir." : null}
        />
        {ids.length > 1 && <p className="text-xs text-ink-500">O mesmo comprovante fica guardado para todos os escolhidos.</p>}
      </div>
    </Sheet>
  );
}
