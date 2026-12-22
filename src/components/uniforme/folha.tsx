"use client";

import { useId } from "react";
import { FOLHAS, FOLHA_A, FOLHA_L, TEXTO_MARCA, type ItemUniforme, type Marcacao, type Marcacoes, type ModeloUniforme } from "@/lib/uniforme";

const COR: Record<Marcacao | "vazio", string> = { ok: "#047857", falta: "#DC2626", na: "#7A6656", vazio: "#2F6FC4" };

/** Área do item inteiro (caixa + rótulo + figura), para o toque e para o círculo. */
function areaDo(i: ItemUniforme) {
  const topo = i.rotulo[0][1] - 24;
  // a faixa é uma figura só para dois itens: o círculo pega apenas o rótulo
  const usaFigura = i.figura[3] < 70 && Math.abs(i.figura[1] + i.figura[3] / 2 - (topo + i.linha[2]) / 2) < 45;
  const xs = [i.caixa[0] - 18, i.caixa[0] + 18, i.linha[0], i.linha[1]];
  const ys = [i.caixa[1] - 18, i.caixa[1] + 18, topo, i.linha[2]];
  if (usaFigura) {
    xs.push(i.figura[0], i.figura[0] + i.figura[2]);
    ys.push(i.figura[1], i.figura[1] + i.figura[3]);
  }
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Círculo "de caneta" em volta do item que falta, como no papel. */
function Circulo({ x, y, w, h, grosso = 5 }: { x: number; y: number; w: number; h: number; grosso?: number }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2 + 16;
  const ry = h / 2 + 13;
  const k = 0.62;
  return (
    <path
      d={`M${cx - rx * 0.7} ${cy - ry * 0.86} C${cx - rx * 1.12} ${cy - ry * 0.5} ${cx - rx * 1.1} ${cy + ry * k} ${cx - rx * 0.5} ${cy + ry * 0.94} C${cx} ${cy + ry * 1.1} ${cx + rx * 1.08} ${cy + ry * 0.95} ${cx + rx} ${cy} C${cx + rx * 0.96} ${cy - ry * 0.95} ${cx - rx * 0.2} ${cy - ry * 1.12} ${cx - rx * 0.86} ${cy - ry * 0.66}`}
      fill="none"
      stroke={COR.falta}
      strokeWidth={grosso}
      strokeLinecap="round"
    />
  );
}

/** Espaço até a figura ou a caixinha que vem depois do rótulo; texto maior que isso é apertado, como no papel. */
function ajuste(i: ItemUniforme, x: number, y: number, texto: string) {
  const barreiras = [i.caixa[0] - 22, i.figura[1] - 6 < y && i.figura[1] + i.figura[3] > y - 18 ? i.figura[0] - 4 : Infinity].filter((b) => b > x);
  const espaco = Math.min(...barreiras, Infinity) - x;
  return Number.isFinite(espaco) && texto.length * 11.7 > espaco ? { textLength: espaco, lengthAdjust: "spacingAndGlyphs" as const } : {};
}

function Caixa({ i, m }: { i: ItemUniforme; m?: Marcacao }) {
  const [x, y] = i.caixa;
  return (
    <g>
      <rect x={x - 15} y={y - 15} width={30} height={30} rx={6} fill={m === "ok" ? COR.ok : "#fff"} stroke={m ? COR[m] : "#1C130E"} strokeWidth={5} />
      {m === "ok" && <path d={`M${x - 8} ${y + 1} l6 6 l11 -13`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      {m === "falta" && <path d={`M${x - 7} ${y - 7} l14 14 M${x + 7} ${y - 7} l-14 14`} stroke={COR.falta} strokeWidth={5} strokeLinecap="round" />}
      {m === "na" && <path d={`M${x - 7} ${y} h14`} stroke={COR.na} strokeWidth={5} strokeLinecap="round" />}
    </g>
  );
}

function Ponto({ i, m }: { i: ItemUniforme; m?: Marcacao }) {
  if (!i.ponto) return null;
  const [x, y] = i.ponto;
  return (
    <g>
      <circle cx={x} cy={y} r={10.5} fill={m ? COR[m] : COR.vazio} stroke="#fff" strokeWidth={1.5} />
      {m === "ok" && <path d={`M${x - 5} ${y + 0.5} l3.5 3.8 l6.5 -8`} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
      {m === "falta" && <path d={`M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8`} stroke="#fff" strokeWidth={3} strokeLinecap="round" />}
      {m === "na" && <path d={`M${x - 4.5} ${y} h9`} stroke="#fff" strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

function acoes(i: ItemUniforme, m: Marcacao | undefined, onTocar?: (id: string) => void) {
  if (!onTocar) return {};
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": `${i.nome}: ${m ? TEXTO_MARCA[m] : "sem marcar"}`,
    onClick: () => onTocar(i.id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onTocar(i.id);
      }
    },
    className: "cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-tiger-500 [&:hover>rect:first-child]:fill-tiger-500/10",
  };
}

/** A folha inteira, igual à do papel. Com onTocar, cada item vira um botão. */
export function FolhaUniforme({
  modelo,
  itens,
  onTocar,
  nome,
  data,
  avaliador,
  className,
}: {
  modelo: ModeloUniforme;
  itens: Marcacoes;
  onTocar?: (id: string) => void;
  nome?: string | null;
  data?: string | null;
  avaliador?: string | null;
  className?: string;
}) {
  const f = FOLHAS[modelo];
  const campos: [string, string | null | undefined, number][] = [
    [modelo.endsWith("_f") ? "Nome da Desbravadora" : "Nome do Desbravador", nome, 314],
    ["Data", data, 396],
    ["Avaliador(a)", avaliador, 478],
  ];
  if (modelo.startsWith("diretoria")) campos[0][0] = "Nome";
  return (
    <svg viewBox={`40 20 ${FOLHA_L - 80} ${FOLHA_A - 20}`} className={className} role={onTocar ? "group" : "img"} aria-label={`Folha de inspeção: ${f.curto}`} fontFamily="'Inter Variable', Inter, system-ui, sans-serif">
      <image href={f.imagem} x={0} y={0} width={FOLHA_L} height={FOLHA_A} />
      <g fill="#1C130E" textAnchor="middle">
        <text x={390} y={88} fontSize={28} fill="#5A4636">
          Checklist
        </text>
        <text x={390} y={152} fontSize={50} fontWeight={500}>
          {f.titulo}
        </text>
        <text x={390} y={212} fontSize={50} fontWeight={500}>
          {f.subtitulo}
        </text>
        {campos.map(([rotulo, valor, y]) => (
          <g key={rotulo}>
            {valor && (
              <text x={348} y={y - 11} fontSize={valor.length > 26 ? 24 : 30} fontWeight={600} fill="#B54210">
                {valor.length > 32 ? valor.slice(0, 31) + "…" : valor}
              </text>
            )}
            <path d={`M160 ${y} H536`} stroke="#1C130E" strokeWidth={3} />
            <text x={348} y={y + 28} fontSize={22} fill="#5A4636">
              {rotulo}
            </text>
          </g>
        ))}
        <text x={340} y={572} fontSize={32} fontWeight={800}>
          Itens Opcionais
        </text>
      </g>
      {f.itens.map((i) => (
        <g key={i.id} aria-hidden>
          {i.guia && <path d={`M${i.guia[0]} ${i.guia[1]} L${i.guia[2]} ${i.guia[3]}`} stroke="#7F93B8" strokeWidth={2} strokeDasharray="4 5" fill="none" />}
          {i.seta && (
            <g stroke="#2F6FC4" fill="#2F6FC4">
              <path d={`M${i.seta[0]} ${i.seta[2]} H${i.seta[1] - 10}`} strokeWidth={2} strokeDasharray="5 5" />
              <path d={`M${i.seta[1]} ${i.seta[2]} l-14 -7 v14 z`} stroke="none" />
            </g>
          )}
        </g>
      ))}
      {f.itens.map((i) => {
        const m = itens[i.id];
        const a = areaDo(i);
        return (
          <g key={i.id} {...acoes(i, m, onTocar)}>
            <rect x={a.x - 6} y={a.y - 4} width={a.w + 12} height={a.h + 8} rx={10} fill="transparent" stroke="transparent" strokeWidth={4} />
            {i.rotulo.map(([x, y, t], n) => (
              <text key={n} x={x} y={y} fontSize={23} {...ajuste(i, x, y, t)} fill={m === "falta" ? "#B91C1C" : m === "na" ? "#9C8B7D" : "#1C130E"} fontWeight={m === "falta" ? 600 : 400}>
                {t}
              </text>
            ))}
            <path d={`M${i.linha[0]} ${i.linha[2]} H${i.linha[1]}`} stroke="#1C130E" strokeWidth={3} />
            <Caixa i={i} m={m} />
            {m === "falta" && <Circulo {...a} />}
          </g>
        );
      })}
      {f.itens.map((i) => i.ponto && (
        <g key={i.id} onClick={onTocar ? () => onTocar(i.id) : undefined} className={onTocar ? "cursor-pointer" : undefined} aria-hidden>
          <Ponto i={i} m={itens[i.id]} />
        </g>
      ))}
    </svg>
  );
}

/** Só o uniforme com os pontos: a versão que cabe bem no celular. */
export function CorpoUniforme({ modelo, itens, onTocar, className }: { modelo: ModeloUniforme; itens: Marcacoes; onTocar?: (id: string) => void; className?: string }) {
  const f = FOLHAS[modelo];
  const [x, y, w, h] = f.corpo;
  const clip = useId();
  // tira do recorte o pedaço da lupa (acima do ombro) e o da faixa, que na folha encostam no uniforme
  const ombro = [[217, -8], [217, 41], [267, 43], [289, 59], [301, 85], [w + 4, 115], [w + 4, -8]].map(([a, b]) => `${x + a},${y + b}`).join(" ");
  const faixa = modelo.startsWith("diretoria") ? [x - 2, y + 215, 20, h] : [x + (modelo.endsWith("_f") ? 309 : 296), y + 537, 60, h];
  return (
    <svg viewBox={`${x - 22} ${y - 12} ${w + 44} ${h + 20}`} className={className} role={onTocar ? "group" : "img"} aria-label={`Uniforme: ${f.curto}`}>
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <image href={f.imagem} x={0} y={0} width={FOLHA_L} height={FOLHA_A} clipPath={`url(#${clip})`} />
      <polygon points={ombro} fill="#fff" />
      <rect x={faixa[0]} y={faixa[1]} width={faixa[2]} height={faixa[3]} fill="#fff" />
      {f.itens.map(
        (i) =>
          i.ponto && (
            <g key={i.id} {...acoes(i, itens[i.id], onTocar)}>
              <circle cx={i.ponto[0]} cy={i.ponto[1]} r={12} fill="transparent" />
              <Ponto i={i} m={itens[i.id]} />
              {itens[i.id] === "falta" && <circle cx={i.ponto[0]} cy={i.ponto[1]} r={17} fill="none" stroke={COR.falta} strokeWidth={3} />}
            </g>
          ),
      )}
    </svg>
  );
}

/** Figura de um item (recorte da folha). */
export function FiguraItem({ modelo, item, className }: { modelo: ModeloUniforme; item: ItemUniforme; className?: string }) {
  const [x, y, w, h] = item.figura;
  const id = useId();
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className={className} aria-hidden>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <image href={FOLHAS[modelo].imagem} x={0} y={0} width={FOLHA_L} height={FOLHA_A} clipPath={`url(#${id})`} />
    </svg>
  );
}
