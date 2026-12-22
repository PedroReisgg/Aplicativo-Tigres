/**
 * Folha de inspeção do uniforme de gala: os quatro modelos usados pelo clube.
 * As medidas estão no sistema da folha impressa (1988 x 1090) e valem tanto para
 * o desenho (public/uniforme/<modelo>.webp) quanto para as caixas e pontos.
 */
export type ModeloUniforme = "diretoria_m" | "diretoria_f" | "desbravador_m" | "desbravador_f";
/** ok = está certo · falta = falta ou precisa arrumar · na = esta pessoa não usa */
export type Marcacao = "ok" | "falta" | "na";
export type Marcacoes = Record<string, Marcacao>;

export interface ItemUniforme {
  id: string;
  nome: string;
  opcional?: boolean;
  /** linhas do rótulo: [x, y da base, texto] */
  rotulo: [number, number, string][];
  /** linha embaixo do rótulo: x1, x2, y */
  linha: [number, number, number];
  /** centro da caixinha */
  caixa: [number, number];
  /** figura do item: x, y, largura, altura */
  figura: [number, number, number, number];
  /** onde o item fica no uniforme */
  ponto?: [number, number];
  /** linha pontilhada até o uniforme: x1, y1, x2, y2 */
  guia?: [number, number, number, number];
  /** seta de sequência: x1, x2, y */
  seta?: [number, number, number];
}

export interface FolhaUniforme {
  titulo: string;
  subtitulo: string;
  curto: string;
  imagem: string;
  /** área do corpo (camisa + calça/saia) */
  corpo: [number, number, number, number];
  /** lupa que mostra a platina no ombro */
  lupa: [number, number, number, number];
  itens: ItemUniforme[];
}

export const FOLHA_L = 1988;
export const FOLHA_A = 1090;

type Base = Omit<ItemUniforme, "nome" | "id" | "opcional" | "rotulo"> & { t: [number, number][] };
const NOMES: Record<string, string[]> = {
  prendedor: ["Prendedor Lenço"],
  clube: ["Nome do Clube"],
  cargo: ["Tira de Cargo"],
  d1: ["Emblema D1"],
  funcao: ["Tira de Função"],
  nome: ["Tira de Nome"],
  faixa_ld1: ["Faixa Padronizada com LD1"],
  faixa_d2: ["Faixa Padronizada com D2"],
  especialidades: ["Especialidades Agrupadas", "por Cor e Categoria"],
  fivela: ["Fivela Cinto com D1"],
  meias_pretas: ["Meias", "Pretas"],
  meias_brancas: ["Meias Soquete Brancas"],
  sapato: ["Sapato Preto ou Tênis", "Preto sem detalhes"],
  lenco_branco: ["Lenço (Globo Branco)"],
  lenco_caqui: ["Lenço (Globo Caqui)"],
  campo: ["Emblema de Campo", "Local (Borda Verde)"],
  d2: ["Emblema D2"],
  divisa: ["Divisa de Classe"],
  excelencia: ["Insígnia de Excelência"],
  avancadas: ["Classes Avançadas"],
  regulares: ["Classes Regulares"],
  batismo: ["Distintivo de Batismo"],
  bone: ["Boné Desbravadores"],
  meia_calca: ["Meia calça fina cor da pele"],
  torcal: ["Torçal"],
  estrela: ["Estrela Tempo Serviço", "Embaixo do D1 na manga", "direita"],
};
const OPCIONAIS = ["batismo", "bone", "meia_calca", "torcal", "estrela"];
const it = (id: string, b: Base): ItemUniforme => {
  const { t, ...resto } = b;
  return { id, nome: NOMES[id].join(" "), opcional: OPCIONAIS.includes(id), rotulo: t.map(([x, y], i) => [x, y, NOMES[id][i]]), ...resto };
};

const DIRETORIA_M: ItemUniforme[] = [
  it("lenco_branco", { t: [[1242, 133]], linha: [1240, 1483, 147], caixa: [1499, 120], figura: [1532, 65, 320, 165], ponto: [1251, 338], guia: [1245, 150, 1250, 328] }),
  it("prendedor", { t: [[833, 198]], linha: [820, 1065, 212], caixa: [795, 192], figura: [1030, 145, 165, 72], ponto: [1255, 399], guia: [1067, 214, 1250, 393] }),
  it("clube", { t: [[741, 282]], linha: [733, 978, 292], caixa: [700, 273], figura: [915, 243, 77, 44], ponto: [1136, 404], guia: [980, 294, 1130, 399] }),
  it("cargo", { t: [[725, 338]], linha: [718, 962, 348], caixa: [684, 328], figura: [873, 308, 92, 36], ponto: [1124, 428], guia: [962, 350, 1117, 424] }),
  it("d1", { t: [[721, 397]], linha: [713, 958, 407], caixa: [679, 388], figura: [883, 352, 58, 53], ponto: [1116, 452], guia: [960, 403, 1108, 448] }),
  it("nome", { t: [[709, 481]], linha: [705, 988, 490], caixa: [682, 472], figura: [872, 455, 118, 33], ponto: [1192, 436], guia: [988, 474, 1184, 437] }),
  it("campo", { t: [[1553, 257], [1553, 285]], linha: [1538, 1783, 301], caixa: [1814, 282], figura: [1468, 235, 80, 54], ponto: [1366, 393], guia: [1536, 303, 1374, 388] }),
  it("d2", { t: [[1638, 373]], linha: [1541, 1785, 386], caixa: [1814, 359], figura: [1534, 317, 80, 63], ponto: [1383, 428], guia: [1535, 392, 1392, 420] }),
  it("divisa", { t: [[1603, 455]], linha: [1524, 1771, 472], caixa: [1800, 444], figura: [1530, 396, 64, 74], ponto: [1396, 461], guia: [1516, 464, 1405, 456] }),
  it("excelencia", { t: [[1566, 553]], linha: [1524, 1772, 562], caixa: [1804, 539], figura: [1484, 530, 78, 30], ponto: [1315, 416], guia: [1482, 530, 1323, 421] }),
  it("avancadas", { t: [[1547, 661]], linha: [1508, 1755, 676], caixa: [1788, 650], figura: [1620, 603, 142, 37], ponto: [1315, 438], guia: [1505, 672, 1321, 445], seta: [1538, 1770, 588] }),
  it("regulares", { t: [[1553, 746]], linha: [1503, 1750, 761], caixa: [1777, 736], figura: [1503, 790, 288, 52], ponto: [1315, 460], guia: [1503, 758, 1319, 468], seta: [1507, 1738, 785] }),
  it("faixa_ld1", { t: [[714, 582]], linha: [712, 1006, 598], caixa: [681, 580], figura: [1015, 557, 95, 152] }),
  it("especialidades", { t: [[713, 627], [727, 656]], linha: [710, 1000, 664], caixa: [681, 643], figura: [1015, 557, 95, 152] }),
  it("fivela", { t: [[730, 813]], linha: [728, 985, 822], caixa: [697, 808], figura: [1224, 670, 56, 44], ponto: [1230, 673], guia: [1000, 815, 1155, 722] }),
  it("meias_pretas", { t: [[704, 1009], [704, 1039]], linha: [692, 765, 1052], caixa: [673, 1014], figura: [672, 865, 98, 110] }),
  it("sapato", { t: [[832, 1000], [832, 1028]], linha: [822, 1090, 1049], caixa: [787, 1014], figura: [825, 870, 252, 95] }),
  it("batismo", { t: [[216, 650]], linha: [213, 460, 660], caixa: [182, 640], figura: [462, 612, 52, 50] }),
  it("bone", { t: [[218, 736]], linha: [213, 460, 744], caixa: [180, 725], figura: [466, 666, 108, 82] }),
  it("torcal", { t: [[214, 799]], linha: [213, 328, 814], caixa: [180, 796], figura: [345, 758, 115, 88] }),
  it("estrela", { t: [[212, 889], [212, 918], [212, 945]], linha: [213, 490, 956], caixa: [180, 932], figura: [517, 880, 68, 68] }),
];

const DIRETORIA_F: ItemUniforme[] = [
  it("lenco_branco", { t: [[1228, 137]], linha: [1227, 1467, 154], caixa: [1482, 128], figura: [1513, 68, 313, 162], ponto: [1241, 342], guia: [1232, 156, 1240, 332] }),
  it("prendedor", { t: [[825, 199]], linha: [815, 1056, 216], caixa: [788, 192], figura: [1022, 147, 162, 70], ponto: [1245, 403], guia: [1058, 220, 1239, 397] }),
  it("clube", { t: [[737, 283]], linha: [730, 970, 293], caixa: [696, 273], figura: [908, 244, 75, 44], ponto: [1129, 404], guia: [972, 296, 1123, 399] }),
  it("cargo", { t: [[721, 339]], linha: [715, 957, 350], caixa: [681, 329], figura: [866, 309, 92, 36], ponto: [1117, 428], guia: [960, 354, 1109, 424] }),
  it("d1", { t: [[718, 398]], linha: [712, 953, 408], caixa: [677, 388], figura: [879, 354, 56, 52], ponto: [1109, 452], guia: [955, 403, 1101, 448] }),
  it("nome", { t: [[709, 483]], linha: [705, 983, 497], caixa: [681, 473], figura: [868, 456, 118, 35], ponto: [1183, 436], guia: [985, 474, 1175, 437] }),
  it("campo", { t: [[1537, 260], [1537, 287]], linha: [1522, 1761, 307], caixa: [1789, 286], figura: [1453, 238, 80, 54], ponto: [1355, 398], guia: [1520, 308, 1363, 393] }),
  it("d2", { t: [[1620, 376]], linha: [1524, 1763, 392], caixa: [1790, 367], figura: [1518, 320, 80, 62], ponto: [1373, 432], guia: [1518, 398, 1382, 424] }),
  it("divisa", { t: [[1586, 458]], linha: [1511, 1750, 478], caixa: [1776, 453], figura: [1516, 400, 62, 76], ponto: [1385, 464], guia: [1503, 468, 1394, 460] }),
  it("excelencia", { t: [[1552, 555]], linha: [1511, 1752, 567], caixa: [1782, 541], figura: [1472, 532, 76, 28], ponto: [1305, 420], guia: [1478, 532, 1313, 425] }),
  it("avancadas", { t: [[1535, 662]], linha: [1496, 1738, 680], caixa: [1769, 651], figura: [1606, 604, 138, 37], ponto: [1305, 442], guia: [1494, 676, 1311, 449], seta: [1526, 1752, 589] }),
  it("regulares", { t: [[1542, 746]], linha: [1495, 1734, 765], caixa: [1760, 740], figura: [1495, 789, 280, 51], ponto: [1305, 464], guia: [1493, 762, 1309, 472], seta: [1498, 1724, 784] }),
  it("faixa_ld1", { t: [[715, 573]], linha: [713, 1002, 587], caixa: [683, 569], figura: [1012, 547, 95, 150] }),
  it("especialidades", { t: [[715, 618], [729, 647]], linha: [711, 998, 655], caixa: [683, 634], figura: [1012, 547, 95, 150] }),
  it("fivela", { t: [[734, 812]], linha: [730, 985, 821], caixa: [702, 807], figura: [1220, 670, 56, 43], ponto: [1225, 672], guia: [1000, 815, 1148, 722] }),
  it("sapato", { t: [[739, 999], [739, 1026]], linha: [730, 990, 1047], caixa: [704, 1011], figura: [685, 862, 285, 104] }),
  it("batismo", { t: [[225, 649]], linha: [222, 466, 658], caixa: [190, 639], figura: [467, 611, 52, 50] }),
  it("bone", { t: [[228, 733]], linha: [222, 466, 741], caixa: [189, 722], figura: [472, 663, 108, 82] }),
  it("meia_calca", { t: [[225, 810]], linha: [222, 466, 823], caixa: [190, 802], figura: [530, 750, 56, 82] }),
  it("torcal", { t: [[227, 873]], linha: [226, 340, 887], caixa: [192, 871], figura: [355, 833, 115, 85] }),
  it("estrela", { t: [[226, 943], [226, 972], [226, 999]], linha: [226, 500, 1010], caixa: [193, 987], figura: [525, 934, 68, 66] }),
];

const DESBRAVADOR_M: ItemUniforme[] = [
  it("lenco_caqui", { t: [[1250, 132]], linha: [1241, 1486, 149], caixa: [1501, 122], figura: [1533, 66, 316, 162], ponto: [1252, 340], guia: [1246, 152, 1252, 330] }),
  it("prendedor", { t: [[827, 195]], linha: [816, 1064, 212], caixa: [788, 186], figura: [1030, 143, 165, 72], ponto: [1258, 401], guia: [1066, 216, 1252, 395] }),
  it("clube", { t: [[735, 279]], linha: [727, 975, 289], caixa: [693, 267], figura: [912, 241, 76, 43], ponto: [1137, 403], guia: [977, 292, 1131, 398] }),
  it("d1", { t: [[716, 394]], linha: [709, 957, 405], caixa: [674, 384], figura: [880, 348, 58, 55], ponto: [1116, 452], guia: [960, 401, 1108, 448] }),
  it("funcao", { t: [[702, 520]], linha: [700, 984, 534], caixa: [678, 508], figura: [872, 497, 122, 34], ponto: [1200, 414], guia: [994, 516, 1192, 418] }),
  it("nome", { t: [[707, 642]], linha: [705, 988, 655], caixa: [678, 632], figura: [858, 614, 135, 38], ponto: [1187, 440], guia: [992, 628, 1181, 446] }),
  it("campo", { t: [[1557, 255], [1557, 282]], linha: [1544, 1793, 302], caixa: [1821, 280], figura: [1471, 233, 80, 54], ponto: [1369, 396], guia: [1542, 304, 1377, 391] }),
  it("d2", { t: [[1645, 371]], linha: [1547, 1796, 386], caixa: [1825, 359], figura: [1537, 315, 82, 63], ponto: [1386, 431], guia: [1540, 394, 1395, 423] }),
  it("divisa", { t: [[1608, 454]], linha: [1530, 1781, 473], caixa: [1810, 446], figura: [1534, 391, 64, 80], ponto: [1399, 463], guia: [1522, 466, 1408, 458] }),
  it("excelencia", { t: [[1572, 552]], linha: [1530, 1784, 565], caixa: [1812, 539], figura: [1488, 530, 80, 28], ponto: [1317, 418], guia: [1488, 533, 1325, 423] }),
  it("avancadas", { t: [[1553, 660]], linha: [1515, 1765, 678], caixa: [1797, 650], figura: [1628, 602, 142, 37], ponto: [1318, 441], guia: [1513, 676, 1324, 448], seta: [1545, 1778, 587] }),
  it("regulares", { t: [[1561, 745]], linha: [1512, 1762, 763], caixa: [1789, 738], figura: [1511, 787, 292, 52], ponto: [1318, 462], guia: [1511, 758, 1322, 470], seta: [1513, 1748, 783] }),
  it("faixa_d2", { t: [[1503, 910]], linha: [1500, 1798, 925], caixa: [1823, 907], figura: [1398, 875, 95, 152] }),
  it("especialidades", { t: [[1503, 956], [1517, 985]], linha: [1506, 1802, 993], caixa: [1822, 972], figura: [1398, 875, 95, 152] }),
  it("fivela", { t: [[730, 811]], linha: [727, 988, 821], caixa: [697, 807], figura: [1230, 670, 56, 43], ponto: [1234, 672], guia: [1002, 815, 1160, 720] }),
  it("meias_pretas", { t: [[704, 1007], [704, 1037]], linha: [692, 768, 1050], caixa: [677, 1010], figura: [672, 863, 98, 110] }),
  it("sapato", { t: [[834, 999], [834, 1026]], linha: [825, 1094, 1047], caixa: [802, 1013], figura: [825, 868, 255, 95] }),
  it("batismo", { t: [[207, 647]], linha: [205, 456, 657], caixa: [171, 636], figura: [457, 608, 54, 50] }),
  it("bone", { t: [[210, 733]], linha: [204, 456, 741], caixa: [170, 721], figura: [460, 662, 112, 83] }),
];

const DESBRAVADOR_F: ItemUniforme[] = [
  it("lenco_caqui", { t: [[1271, 132]], linha: [1260, 1506, 149], caixa: [1522, 121], figura: [1555, 65, 318, 162], ponto: [1268, 338], guia: [1265, 152, 1268, 328] }),
  it("prendedor", { t: [[847, 194]], linha: [835, 1083, 211], caixa: [808, 184], figura: [1048, 142, 166, 72], ponto: [1271, 400], guia: [1085, 214, 1265, 394] }),
  it("clube", { t: [[752, 277]], linha: [744, 993, 288], caixa: [711, 265], figura: [929, 239, 76, 43], ponto: [1150, 401], guia: [995, 291, 1144, 396] }),
  it("d1", { t: [[730, 391]], linha: [722, 971, 403], caixa: [689, 379], figura: [896, 346, 58, 55], ponto: [1129, 450], guia: [974, 399, 1121, 446] }),
  it("funcao", { t: [[713, 517]], linha: [710, 996, 531], caixa: [689, 504], figura: [884, 493, 122, 34], ponto: [1213, 413], guia: [1007, 512, 1205, 417] }),
  it("nome", { t: [[715, 637]], linha: [711, 998, 651], caixa: [686, 628], figura: [866, 611, 136, 37], ponto: [1199, 439], guia: [1003, 621, 1193, 445] }),
  it("campo", { t: [[1573, 254], [1573, 281]], linha: [1560, 1810, 300], caixa: [1838, 278], figura: [1487, 232, 80, 54], ponto: [1382, 395], guia: [1558, 302, 1390, 390] }),
  it("d2", { t: [[1658, 370]], linha: [1561, 1811, 385], caixa: [1840, 357], figura: [1551, 314, 82, 63], ponto: [1399, 430], guia: [1556, 392, 1408, 422] }),
  it("divisa", { t: [[1620, 452]], linha: [1542, 1794, 472], caixa: [1823, 444], figura: [1546, 390, 64, 80], ponto: [1411, 461], guia: [1535, 464, 1420, 457] }),
  it("excelencia", { t: [[1581, 550]], linha: [1540, 1792, 562], caixa: [1822, 537], figura: [1497, 528, 80, 28], ponto: [1330, 417], guia: [1498, 531, 1338, 422] }),
  it("avancadas", { t: [[1560, 657]], linha: [1522, 1773, 675], caixa: [1804, 646], figura: [1636, 600, 142, 37], ponto: [1330, 440], guia: [1520, 672, 1336, 447], seta: [1552, 1786, 584] }),
  it("regulares", { t: [[1566, 742]], linha: [1517, 1769, 760], caixa: [1796, 734], figura: [1515, 784, 292, 51], ponto: [1330, 461], guia: [1516, 756, 1334, 469], seta: [1518, 1752, 779] }),
  it("faixa_d2", { t: [[1505, 899]], linha: [1503, 1800, 914], caixa: [1838, 900], figura: [1402, 868, 93, 152] }),
  it("especialidades", { t: [[1503, 945], [1517, 975]], linha: [1498, 1795, 982], caixa: [1836, 965], figura: [1402, 868, 93, 152] }),
  it("fivela", { t: [[732, 808]], linha: [727, 992, 816], caixa: [699, 803], figura: [1236, 667, 56, 43], ponto: [1241, 669], guia: [1006, 810, 1164, 716] }),
  it("meias_brancas", { t: [[527, 1014]], linha: [523, 810, 1029], caixa: [492, 999], figura: [577, 853, 197, 128] }),
  it("sapato", { t: [[869, 987], [869, 1014]], linha: [866, 1136, 1026], caixa: [830, 1001], figura: [825, 850, 280, 102] }),
  it("batismo", { t: [[209, 642]], linha: [207, 460, 652], caixa: [173, 630], figura: [463, 605, 54, 50] }),
  it("bone", { t: [[210, 727]], linha: [204, 457, 736], caixa: [168, 716], figura: [464, 657, 112, 83] }),
];

export const FOLHAS: Record<ModeloUniforme, FolhaUniforme> = {
  desbravador_m: { titulo: "Uniforme Masculino", subtitulo: "Desbravador", curto: "Desbravador masculino", imagem: "/uniforme/desbravador_m.webp", corpo: [1095, 325, 330, 747], lupa: [1290, 176, 175, 245], itens: DESBRAVADOR_M },
  desbravador_f: { titulo: "Uniforme Feminino", subtitulo: "Desbravadora", curto: "Desbravadora feminino", imagem: "/uniforme/desbravador_f.webp", corpo: [1107, 325, 330, 618], lupa: [1307, 176, 176, 245], itens: DESBRAVADOR_F },
  diretoria_m: { titulo: "Uniforme Masculino", subtitulo: "Diretoria", curto: "Diretoria masculino", imagem: "/uniforme/diretoria_m.webp", corpo: [1095, 325, 325, 750], lupa: [1264, 160, 160, 235], itens: DIRETORIA_M },
  diretoria_f: { titulo: "Uniforme Feminino", subtitulo: "Diretoria", curto: "Diretoria feminino", imagem: "/uniforme/diretoria_f.webp", corpo: [1090, 328, 320, 690], lupa: [1252, 164, 158, 230], itens: DIRETORIA_F },
};

export const TEXTO_MARCA: Record<Marcacao, string> = { ok: "Certo", falta: "Falta", na: "Não usa" };

export function modelosDe(tipo: "desbravador" | "diretoria"): ModeloUniforme[] {
  return tipo === "desbravador" ? ["desbravador_m", "desbravador_f"] : ["diretoria_m", "diretoria_f"];
}

/** Resumo de uma inspeção. Item opcional sem marcação não conta como pendente. */
export function resumoUniforme(modelo: ModeloUniforme, itens: Marcacoes) {
  const lista = FOLHAS[modelo].itens;
  const faltas = lista.filter((i) => itens[i.id] === "falta");
  const semMarcar = lista.filter((i) => !i.opcional && !itens[i.id]);
  const certos = lista.filter((i) => itens[i.id] === "ok");
  return { faltas, semMarcar, certos, completo: !faltas.length && !semMarcar.length };
}

/** Toque na folha: vazio -> certo -> falta -> vazio. */
export function proximaMarca(m?: Marcacao): Marcacao | undefined {
  return m === "ok" ? "falta" : m === "falta" ? undefined : "ok";
}

/** Marca como certo o que ainda está vazio; os opcionais ficam como estão. */
export function marcarRestante(modelo: ModeloUniforme, itens: Marcacoes): Marcacoes {
  const novo = { ...itens };
  FOLHAS[modelo].itens.forEach((i) => {
    if (!i.opcional && !novo[i.id]) novo[i.id] = "ok";
  });
  return novo;
}

export interface InspecaoUniforme {
  id: string;
  desbravador_id: string | null;
  membro_id: string | null;
  modelo: ModeloUniforme;
  itens: Marcacoes;
  comentario: string | null;
  feita_em: string;
  autor_id: string | null;
  autor_nome: string | null;
  alterado_em: string | null;
  alterado_por_nome: string | null;
}
