// caracterizacao.ts — núcleo do ARA 855 Maquiagem & Caracterização.
// Face chart SVG, produtos/passos, cronograma, custo, validação de
// alergias/validade e checklist de segurança de pele. Tudo local e
// determinístico; nenhuma orientação aqui substitui um dermatologista.

export type Efeito = "beleza" | "envelhecimento" | "ferimento-teatral" | "fantasia";

export interface Produto {
  nome: string;
  categoria: string;
  cor?: string;
  tags?: string[]; // ex.: "látex", "glitter", "cola", "fragrância"
  preco?: number;
  quantidade?: number;
  abertoEm?: string; // AAAA-MM-DD
  validadeMeses?: number; // meses após aberto (PAO)
}

export interface Passo {
  ordem: number;
  zona: string;
  produto: string;
  tecnica: string;
  ferramenta?: string;
  minutos: number;
}

export interface Projeto {
  personagem: string;
  producao: string;
  efeito: Efeito;
  intensidade: number; // 1 (sutil) a 5 (palco distante)
  tomDePele?: string;
  alergias?: string[];
  tempoDisponivelMin: number;
  dataReferencia?: string; // AAAA-MM-DD, para validade determinística
  produtos: Produto[];
  passos: Passo[];
}

export interface Problema {
  nivel: "erro" | "aviso";
  mensagem: string;
}

export const EFEITOS: Record<Efeito, string> = {
  beleza: "Beleza / social",
  envelhecimento: "Envelhecimento teatral",
  "ferimento-teatral": "Ferimento teatral (fictício)",
  fantasia: "Fantasia / artística",
};

export const ZONAS = [
  "geral", "testa", "sobrancelhas", "olhos", "nariz",
  "bochechas", "sulcos", "boca", "queixo", "pescoco",
] as const;

export const RESSALVA_PELE =
  "Segurança de pele aqui é orientação geral de bastidor: não substitui dermatologista, " +
  "não diagnostica nem trata. Teste cada produto novo numa área pequena 24–48h antes, " +
  "suspenda ao primeiro sinal de ardor/coceira/vermelhidão e procure atendimento se persistir.";

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

export function escaparSvg(texto: string): string {
  return texto
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function ehRegistro(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function textoObrigatorio(v: unknown, campo: string): string {
  if (typeof v !== "string" || v.trim() === "") throw new Error(`campo "${campo}" deve ser texto não vazio`);
  return v;
}

function numeroObrigatorio(v: unknown, campo: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`campo "${campo}" deve ser número`);
  return v;
}

export function projetoDeJson(dados: unknown): Projeto {
  if (!ehRegistro(dados)) throw new Error("projeto deve ser um objeto JSON");
  const efeito = textoObrigatorio(dados.efeito, "efeito");
  if (!(efeito in EFEITOS)) {
    throw new Error(`efeito inválido: ${efeito} (use ${Object.keys(EFEITOS).join(", ")})`);
  }
  if (!Array.isArray(dados.produtos)) throw new Error('campo "produtos" deve ser lista');
  if (!Array.isArray(dados.passos)) throw new Error('campo "passos" deve ser lista');
  const produtos: Produto[] = dados.produtos.map((p, i) => {
    if (!ehRegistro(p)) throw new Error(`produtos[${i}] deve ser objeto`);
    return {
      nome: textoObrigatorio(p.nome, `produtos[${i}].nome`),
      categoria: textoObrigatorio(p.categoria, `produtos[${i}].categoria`),
      cor: typeof p.cor === "string" ? p.cor : undefined,
      tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === "string") : undefined,
      preco: typeof p.preco === "number" ? p.preco : undefined,
      quantidade: typeof p.quantidade === "number" ? p.quantidade : undefined,
      abertoEm: typeof p.abertoEm === "string" ? p.abertoEm : undefined,
      validadeMeses: typeof p.validadeMeses === "number" ? p.validadeMeses : undefined,
    };
  });
  const passos: Passo[] = dados.passos.map((p, i) => {
    if (!ehRegistro(p)) throw new Error(`passos[${i}] deve ser objeto`);
    return {
      ordem: numeroObrigatorio(p.ordem, `passos[${i}].ordem`),
      zona: textoObrigatorio(p.zona, `passos[${i}].zona`),
      produto: textoObrigatorio(p.produto, `passos[${i}].produto`),
      tecnica: textoObrigatorio(p.tecnica, `passos[${i}].tecnica`),
      ferramenta: typeof p.ferramenta === "string" ? p.ferramenta : undefined,
      minutos: numeroObrigatorio(p.minutos, `passos[${i}].minutos`),
    };
  });
  return {
    personagem: textoObrigatorio(dados.personagem, "personagem"),
    producao: textoObrigatorio(dados.producao, "producao"),
    efeito: efeito as Efeito,
    intensidade: numeroObrigatorio(dados.intensidade, "intensidade"),
    tomDePele: typeof dados.tomDePele === "string" ? dados.tomDePele : undefined,
    alergias: Array.isArray(dados.alergias)
      ? dados.alergias.filter((a): a is string => typeof a === "string") : undefined,
    tempoDisponivelMin: numeroObrigatorio(dados.tempoDisponivelMin, "tempoDisponivelMin"),
    dataReferencia: typeof dados.dataReferencia === "string" ? dados.dataReferencia : undefined,
    produtos,
    passos,
  };
}

export function ordenarPassos(projeto: Projeto): Passo[] {
  return [...projeto.passos].sort((a, b) => a.ordem - b.ordem);
}

export function tempoTotalMin(projeto: Projeto): number {
  return projeto.passos.reduce((soma, p) => soma + p.minutos, 0);
}

export interface PassoCronograma extends Passo {
  inicioMin: number;
  fimMin: number;
}

export function cronograma(projeto: Projeto): PassoCronograma[] {
  let relogio = 0;
  return ordenarPassos(projeto).map((passo) => {
    const inicioMin = relogio;
    relogio += passo.minutos;
    return { ...passo, inicioMin, fimMin: relogio };
  });
}

export function tempoPorZona(projeto: Projeto): { zona: string; minutos: number; passos: number }[] {
  const mapa = new Map<string, { zona: string; minutos: number; passos: number }>();
  for (const passo of projeto.passos) {
    const atual = mapa.get(passo.zona) ?? { zona: passo.zona, minutos: 0, passos: 0 };
    atual.minutos += passo.minutos;
    atual.passos += 1;
    mapa.set(passo.zona, atual);
  }
  return [...mapa.values()].sort((a, b) => b.minutos - a.minutos || a.zona.localeCompare(b.zona));
}

export function custoTotal(projeto: Projeto): number {
  const total = projeto.produtos.reduce(
    (soma, p) => soma + (p.preco ?? 0) * (p.quantidade ?? 1), 0);
  return Math.round(total * 100) / 100;
}

/** Meses decorridos entre duas datas AAAA-MM-DD (negativo se invertido). */
export function mesesEntre(inicio: string, fim: string): number {
  const [a1, m1, d1] = inicio.split("-").map(Number);
  const [a2, m2, d2] = fim.split("-").map(Number);
  if ([a1, m1, d1, a2, m2, d2].some((n) => !Number.isFinite(n))) {
    throw new Error(`data inválida (use AAAA-MM-DD): ${inicio} / ${fim}`);
  }
  return (a2 - a1) * 12 + (m2 - m1) + (d2 - d1) / 30;
}

export function produtoVencido(produto: Produto, dataReferencia: string): boolean {
  if (!produto.abertoEm || produto.validadeMeses === undefined) return false;
  return mesesEntre(produto.abertoEm, dataReferencia) > produto.validadeMeses;
}

export function validarProjeto(projeto: Projeto): Problema[] {
  const problemas: Problema[] = [];
  const erro = (mensagem: string) => problemas.push({ nivel: "erro", mensagem });
  const aviso = (mensagem: string) => problemas.push({ nivel: "aviso", mensagem });
  const referencia = projeto.dataReferencia ?? "2026-12-16";

  if (!Number.isInteger(projeto.intensidade) || projeto.intensidade < 1 || projeto.intensidade > 5) {
    erro(`intensidade ${projeto.intensidade} fora de 1–5`);
  }
  if (projeto.tempoDisponivelMin <= 0) erro("tempoDisponivelMin deve ser positivo");
  if (projeto.passos.length === 0) erro("nenhum passo de maquiagem definido");
  if (projeto.produtos.length === 0) erro("nenhum produto cadastrado");

  const nomes = new Set<string>();
  for (const produto of projeto.produtos) {
    if (nomes.has(normalizar(produto.nome))) aviso(`produto duplicado: ${produto.nome}`);
    nomes.add(normalizar(produto.nome));
    if (produtoVencido(produto, referencia)) {
      aviso(`produto vencido pelo prazo após aberto: ${produto.nome} (aberto em ${produto.abertoEm}, validade ${produto.validadeMeses} meses) — não use na pele`);
    }
  }

  const alergias = new Set((projeto.alergias ?? []).map(normalizar));
  for (const produto of projeto.produtos) {
    for (const tag of produto.tags ?? []) {
      if (alergias.has(normalizar(tag))) {
        erro(`alergia declarada a "${tag}" e o produto ${produto.nome} contém esse item — troque o produto`);
      }
    }
  }

  const ordens = new Set<number>();
  const porNome = new Map(projeto.produtos.map((p) => [normalizar(p.nome), p]));
  for (const passo of projeto.passos) {
    if (ordens.has(passo.ordem)) erro(`ordem de passo duplicada: ${passo.ordem}`);
    ordens.add(passo.ordem);
    if (passo.minutos <= 0) erro(`passo ${passo.ordem} com minutos não positivos`);
    if (!(ZONAS as readonly string[]).includes(passo.zona)) {
      aviso(`passo ${passo.ordem}: zona desconhecida "${passo.zona}" (conhecidas: ${ZONAS.join(", ")})`);
    }
    const produto = porNome.get(normalizar(passo.produto));
    if (!produto) {
      erro(`passo ${passo.ordem} usa produto não cadastrado: ${passo.produto}`);
    } else if (passo.zona === "olhos") {
      const tags = (produto.tags ?? []).map(normalizar);
      if (tags.includes("glitter") || tags.includes("cola")) {
        aviso(`passo ${passo.ordem}: ${produto.nome} perto dos olhos — só produto próprio para a área dos olhos, sem esfregar`);
      }
    }
  }

  const total = tempoTotalMin(projeto);
  if (total > projeto.tempoDisponivelMin) {
    aviso(`cronograma de ${total} min estoura os ${projeto.tempoDisponivelMin} min de camarim (faltam ${total - projeto.tempoDisponivelMin} min)`);
  }
  const categorias = projeto.produtos.map((p) => normalizar(p.categoria));
  if (!categorias.some((c) => c.includes("removedor") || c.includes("limpeza") || c.includes("demaquilante"))) {
    aviso("nenhum removedor/demaquilante na lista — a retirada faz parte da caracterização");
  }
  if (projeto.efeito === "envelhecimento" && projeto.intensidade >= 4) {
    const zonas = new Set(projeto.passos.map((p) => p.zona));
    if (!zonas.has("sulcos") && !zonas.has("testa")) {
      aviso("envelhecimento forte sem trabalho em testa/sulcos — o efeito pode não ler da plateia");
    }
  }
  if (projeto.efeito === "ferimento-teatral") {
    aviso("ferimento é fictício e teatral: nunca aplique sobre pele lesionada de verdade nem use material não cosmético");
  }
  return problemas;
}

export function checklistSeguranca(projeto: Projeto): string[] {
  const itens = [
    "Lavar as mãos e higienizar pincéis/esponjas antes; não compartilhar produto que toca mucosa (rímel, batom).",
    "Teste de contato (patch test) de cada produto novo 24–48h antes, em área pequena.",
    "Pele limpa e hidratada antes; barreira/primer quando o produto for pigmento forte.",
    "Conferir validade e prazo após aberto de cada item; descartar o que mudou cheiro/textura.",
    "Retirar tudo ao fim com removedor adequado, sem esfregar; hidratar depois.",
    "Ardor, coceira, inchaço ou vermelhidão: parar, retirar com água e procurar orientação médica se persistir.",
  ];
  const alergias = projeto.alergias ?? [];
  if (alergias.length > 0) {
    itens.splice(2, 0, `Alergias declaradas (${alergias.join(", ")}): conferir o rótulo de cada produto contra essa lista.`);
  }
  const tags = new Set(projeto.produtos.flatMap((p) => (p.tags ?? []).map(normalizar)));
  if (tags.has("latex")) {
    itens.push("Látex líquido: só sobre pele íntegra, longe dos olhos, e com removedor próprio; alternativa sem látex para quem tem sensibilidade.");
  }
  if (tags.has("cola")) {
    itens.push("Cola de cílios/prótese: produto cosmético próprio, teste antes e removedor específico — nunca cola comum.");
  }
  if (projeto.efeito === "ferimento-teatral") {
    itens.push("Sangue/ferimento cenográfico é fictício: aplicar só sobre pele íntegra, avisar a equipe e sinalizar no figurino para não alarmar ninguém.");
  }
  if (projeto.intensidade >= 4) {
    itens.push("Intensidade alta de palco: fotografar o teste sob a luz da cena e conferir de longe antes de fechar o desenho.");
  }
  return itens;
}

// Âncoras das zonas no rosto do face chart (viewBox 0 0 640 520).
const ANCORAS: Record<string, { x: number; y: number; rx: number; ry: number; cor: string }> = {
  geral: { x: 210, y: 255, rx: 118, ry: 150, cor: "#d9a05b" },
  testa: { x: 210, y: 150, rx: 88, ry: 34, cor: "#c98a4b" },
  sobrancelhas: { x: 210, y: 205, rx: 86, ry: 16, cor: "#7a5c3e" },
  olhos: { x: 210, y: 232, rx: 84, ry: 22, cor: "#5b7d8a" },
  nariz: { x: 210, y: 285, rx: 24, ry: 44, cor: "#b06a4a" },
  bochechas: { x: 210, y: 305, rx: 104, ry: 36, cor: "#c96f5e" },
  sulcos: { x: 210, y: 340, rx: 62, ry: 34, cor: "#8a5a44" },
  boca: { x: 210, y: 368, rx: 46, ry: 18, cor: "#a83e4e" },
  queixo: { x: 210, y: 408, rx: 52, ry: 24, cor: "#c98a4b" },
  pescoco: { x: 210, y: 468, rx: 58, ry: 26, cor: "#d9a05b" },
};

function overlayEfeito(projeto: Projeto): string {
  const n = projeto.intensidade;
  if (projeto.efeito === "envelhecimento") {
    const linhas: string[] = [];
    for (let i = 0; i < n; i++) {
      const y = 132 + i * 13;
      linhas.push(`<path d="M140 ${y} Q210 ${y + 9} 280 ${y}" fill="none" stroke="#6e4a2f" stroke-width="2.4" opacity="0.75"/>`);
    }
    linhas.push(
      `<path d="M168 318 Q158 352 176 372" fill="none" stroke="#6e4a2f" stroke-width="3" opacity="0.8"/>`,
      `<path d="M252 318 Q262 352 244 372" fill="none" stroke="#6e4a2f" stroke-width="3" opacity="0.8"/>`,
      `<path d="M128 238 l-22 -8 M128 248 l-22 2 M292 238 l22 -8 M292 248 l22 2" stroke="#6e4a2f" stroke-width="2.2" opacity="0.7"/>`,
    );
    return linhas.join("\n    ");
  }
  if (projeto.efeito === "ferimento-teatral") {
    return [
      `<ellipse cx="272" cy="302" rx="${26 + n * 5}" ry="${18 + n * 4}" fill="#7d4a63" opacity="0.45"/>`,
      `<path d="M246 282 l18 14 l-8 10 l20 16 l-6 12" fill="none" stroke="#8e2434" stroke-width="${2 + n}" stroke-linecap="round"/>`,
      `<path d="M258 300 q4 26 -3 40" fill="none" stroke="#8e2434" stroke-width="3" opacity="0.65"/>`,
      `<text x="300" y="262" font-family="monospace" font-size="11" fill="#8e2434">fictício</text>`,
    ].join("\n    ");
  }
  if (projeto.efeito === "fantasia") {
    const estrelas: string[] = [];
    for (let i = 0; i < 4 + n; i++) {
      const x = 128 + ((i * 47) % 170);
      const y = 128 + ((i * 61) % 240);
      estrelas.push(`<path d="M${x} ${y - 8} l2.6 5.6 6 .8 -4.4 4.2 1.1 6 -5.3 -3 -5.3 3 1.1 -6 -4.4 -4.2 6 -.8z" fill="#2e6f6a" opacity="0.85"/>`);
    }
    return estrelas.join("\n    ");
  }
  return [
    `<ellipse cx="142" cy="308" rx="30" ry="16" fill="#d97b6c" opacity="0.5"/>`,
    `<ellipse cx="278" cy="308" rx="30" ry="16" fill="#d97b6c" opacity="0.5"/>`,
    `<path d="M178 368 Q210 352 242 368 Q210 386 178 368z" fill="#a83e4e" opacity="0.85"/>`,
  ].join("\n    ");
}

export function faceChartSvg(projeto: Projeto): string {
  const passos = ordenarPassos(projeto);
  const zonasUsadas = [...new Set(passos.map((p) => p.zona))].filter((z) => z in ANCORAS);
  const manchas = zonasUsadas
    .map((zona) => {
      const a = ANCORAS[zona];
      return `    <ellipse cx="${a.x}" cy="${a.y}" rx="${a.rx}" ry="${a.ry}" fill="${a.cor}" opacity="${zona === "geral" ? 0.16 : 0.3}"/>`;
    })
    .join("\n");
  const marcadores = passos
    .map((passo, i) => {
      const a = ANCORAS[passo.zona] ?? ANCORAS.geral;
      const lado = i % 2 === 0 ? -1 : 1;
      const x = a.x + lado * (a.rx * 0.72);
      const y = a.y + ((i % 3) - 1) * 12;
      return `    <g><circle cx="${x.toFixed(0)}" cy="${y}" r="11" fill="#fff7ea" stroke="#7a2e3a" stroke-width="2"/><text x="${x.toFixed(0)}" y="${y + 4}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" fill="#7a2e3a">${passo.ordem}</text></g>`;
    })
    .join("\n");
  const legenda = passos
    .slice(0, 12)
    .map((passo, i) => {
      const y = 118 + i * 30;
      const rotulo = `${passo.ordem}. ${passo.zona} — ${passo.produto} (${passo.minutos} min)`;
      const curto = rotulo.length > 44 ? rotulo.slice(0, 43) + "…" : rotulo;
      return `    <text x="386" y="${y}" font-family="Georgia, serif" font-size="14.5" fill="#3d2b23">${escaparSvg(curto)}</text>`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="520" viewBox="0 0 640 520" role="img" aria-label="Face chart de ${escaparSvg(projeto.personagem)}">
  <rect width="640" height="520" fill="#fff7ea"/>
  <text x="32" y="42" font-family="Georgia, serif" font-size="24" font-weight="bold" fill="#5b2330">Face chart · ${escaparSvg(projeto.personagem)}</text>
  <text x="32" y="66" font-family="Georgia, serif" font-size="14.5" fill="#7a5c4a">${escaparSvg(projeto.producao)} — ${escaparSvg(EFEITOS[projeto.efeito])}, intensidade ${projeto.intensidade}/5${projeto.tomDePele ? `, pele ${escaparSvg(projeto.tomDePele)}` : ""}</text>
  <ellipse cx="210" cy="262" rx="122" ry="158" fill="#f3d9bd" stroke="#8a5a44" stroke-width="2.5"/>
  <path d="M168 420 h84 v52 q-42 18 -84 0z" fill="#f3d9bd" stroke="#8a5a44" stroke-width="2.5"/>
${manchas}
    ${overlayEfeito(projeto)}
  <path d="M138 204 Q164 192 190 202 M230 202 Q256 192 282 204" fill="none" stroke="#4a3226" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="164" cy="232" rx="17" ry="9" fill="#fffdf8" stroke="#4a3226" stroke-width="2"/>
  <ellipse cx="256" cy="232" rx="17" ry="9" fill="#fffdf8" stroke="#4a3226" stroke-width="2"/>
  <circle cx="164" cy="232" r="4.5" fill="#33241c"/><circle cx="256" cy="232" r="4.5" fill="#33241c"/>
  <path d="M210 248 Q200 292 192 306 Q210 316 228 306" fill="none" stroke="#8a5a44" stroke-width="2.4"/>
  <path d="M176 368 Q210 354 244 368 Q210 388 176 368z" fill="none" stroke="#8e4453" stroke-width="2.6"/>
${marcadores}
  <text x="386" y="92" font-family="monospace" font-size="12" letter-spacing="2" fill="#7a2e3a">PASSOS NO ROSTO</text>
${legenda}
  <text x="386" y="${118 + Math.min(passos.length, 12) * 30 + 14}" font-family="monospace" font-size="12.5" fill="#7a5c4a">total ${tempoTotalMin(projeto)} min · camarim ${projeto.tempoDisponivelMin} min</text>
</svg>
`;
}

export function fichaMarkdown(projeto: Projeto): string {
  const problemas = validarProjeto(projeto);
  const linhas: string[] = [
    `# Ficha de caracterização — ${projeto.personagem}`,
    "",
    `- Produção: ${projeto.producao}`,
    `- Efeito: ${EFEITOS[projeto.efeito]} · intensidade ${projeto.intensidade}/5${projeto.tomDePele ? ` · tom de pele: ${projeto.tomDePele}` : ""}`,
    `- Alergias declaradas: ${(projeto.alergias ?? []).join(", ") || "nenhuma"}`,
    `- Tempo: ${tempoTotalMin(projeto)} min de aplicação / ${projeto.tempoDisponivelMin} min de camarim`,
    `- Custo dos produtos listados: R$ ${custoTotal(projeto).toFixed(2)}`,
    "",
    "## Produtos na bancada",
    "",
    "| Produto | Categoria | Cor | Tags |",
    "|---|---|---|---|",
    ...projeto.produtos.map((p) =>
      `| ${p.nome} | ${p.categoria} | ${p.cor ?? "—"} | ${(p.tags ?? []).join(", ") || "—"} |`),
    "",
    "## Passos (na ordem do espelho)",
    "",
    "| # | Janela | Zona | Produto | Técnica | Ferramenta | Min |",
    "|---|---|---|---|---|---|---|",
    ...cronograma(projeto).map((p) =>
      `| ${p.ordem} | ${p.inicioMin}–${p.fimMin} | ${p.zona} | ${p.produto} | ${p.tecnica} | ${p.ferramenta ?? "—"} | ${p.minutos} |`),
    "",
    "## Checklist de segurança de pele",
    "",
    ...checklistSeguranca(projeto).map((item) => `- [ ] ${item}`),
    "",
    "## Alertas",
    "",
    ...(problemas.length === 0
      ? ["Nenhum alerta."]
      : problemas.map((p) => `- **${p.nivel}**: ${p.mensagem}`)),
    "",
    `> ${RESSALVA_PELE}`,
    "",
  ];
  return linhas.join("\n");
}

export function analisar(projeto: Projeto) {
  return {
    personagem: projeto.personagem,
    efeito: projeto.efeito,
    efeitoRotulo: EFEITOS[projeto.efeito],
    intensidade: projeto.intensidade,
    tempoTotalMin: tempoTotalMin(projeto),
    tempoDisponivelMin: projeto.tempoDisponivelMin,
    folgaMin: projeto.tempoDisponivelMin - tempoTotalMin(projeto),
    custoTotal: custoTotal(projeto),
    cronograma: cronograma(projeto),
    tempoPorZona: tempoPorZona(projeto),
    problemas: validarProjeto(projeto),
    checklist: checklistSeguranca(projeto),
    ressalva: RESSALVA_PELE,
    faceChartSvg: faceChartSvg(projeto),
  };
}
