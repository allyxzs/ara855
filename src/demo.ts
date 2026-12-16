// demo.ts — caracterização fictícia determinística: Dona Cida, 82 anos,
// envelhecimento teatral para uma peça de bairro. Data fixa de referência.
import {
  RESSALVA_PELE, checklistSeguranca, custoTotal, tempoPorZona,
  tempoTotalMin, validarProjeto,
} from "./caracterizacao.ts";
import type { Projeto } from "./caracterizacao.ts";

export const PROJETO_DEMO: Projeto = {
  personagem: "Dona Cida, 82 anos",
  producao: "Peça fictícia “A varanda das violetas”",
  efeito: "envelhecimento",
  intensidade: 4,
  tomDePele: "médio quente",
  alergias: ["látex"],
  tempoDisponivelMin: 60,
  dataReferencia: "2026-12-16",
  produtos: [
    { nome: "Primer matificante", categoria: "preparação", preco: 42, abertoEm: "2026-09-01", validadeMeses: 12 },
    { nome: "Base cremosa tom médio", categoria: "base", cor: "médio quente", preco: 68, abertoEm: "2026-08-15", validadeMeses: 12 },
    { nome: "Paleta de sombras terrosas", categoria: "sombra", cor: "marrom/cinza", preco: 95, abertoEm: "2026-03-01", validadeMeses: 24 },
    { nome: "Lápis marrom macio", categoria: "lápis", cor: "marrom", preco: 24, abertoEm: "2026-10-01", validadeMeses: 18 },
    { nome: "Pó translúcido", categoria: "pó", preco: 38, abertoEm: "2026-07-01", validadeMeses: 12 },
    { nome: "Blush apagado", categoria: "blush", cor: "rosa queimado", preco: 45, abertoEm: "2026-05-01", validadeMeses: 18 },
    { nome: "Batom nude seco", categoria: "batom", cor: "nude", preco: 32, abertoEm: "2026-11-01", validadeMeses: 12 },
    { nome: "Demaquilante bifásico", categoria: "removedor", preco: 36, abertoEm: "2026-09-20", validadeMeses: 12 },
  ],
  passos: [
    { ordem: 1, zona: "geral", produto: "Primer matificante", tecnica: "camada fina, esperar assentar", ferramenta: "dedos limpos", minutos: 4 },
    { ordem: 2, zona: "geral", produto: "Base cremosa tom médio", tecnica: "uniformizar sem cobrir a textura", ferramenta: "esponja úmida", minutos: 8 },
    { ordem: 3, zona: "testa", produto: "Lápis marrom macio", tecnica: "linhas horizontais seguindo a mímica, esfumar", ferramenta: "pincel chanfrado", minutos: 7 },
    { ordem: 4, zona: "olhos", produto: "Paleta de sombras terrosas", tecnica: "afundar a órbita e pés de galinha leves", ferramenta: "pincel de esfumar", minutos: 8 },
    { ordem: 5, zona: "sobrancelhas", produto: "Paleta de sombras terrosas", tecnica: "acinzentar e rarefazer o desenho", ferramenta: "pincel fino", minutos: 4 },
    { ordem: 6, zona: "sulcos", produto: "Lápis marrom macio", tecnica: "sulco nasolabial e marionete, esfumar para baixo", ferramenta: "pincel chanfrado", minutos: 7 },
    { ordem: 7, zona: "bochechas", produto: "Blush apagado", tecnica: "cor baixa e murcha, sem brilho", ferramenta: "pincel fofo", minutos: 4 },
    { ordem: 8, zona: "boca", produto: "Batom nude seco", tecnica: "apagar o contorno e linhas verticais finas", ferramenta: "pincel de lábios", minutos: 5 },
    { ordem: 9, zona: "geral", produto: "Pó translúcido", tecnica: "selar só onde brilha sob a luz", ferramenta: "pincel grande", minutos: 3 },
  ],
};

export function relatorioDemo(): string {
  const p = PROJETO_DEMO;
  const problemas = validarProjeto(p);
  const zonas = tempoPorZona(p)
    .map((z) => `${z.zona} ${z.minutos}min`).join(" · ");
  return [
    "ARA 855 — Maquiagem & Caracterização · camarim de demonstração",
    `Personagem fictícia "${p.personagem}" em ${p.producao}.`,
    "",
    `efeito: envelhecimento teatral · intensidade ${p.intensidade}/5 · alergia declarada: látex (nenhum produto com látex na bancada)`,
    `passos: ${p.passos.length} · produtos: ${p.produtos.length} · tempo de aplicação: ${tempoTotalMin(p)} min (camarim de ${p.tempoDisponivelMin} min, folga de ${p.tempoDisponivelMin - tempoTotalMin(p)} min)`,
    `tempo por zona: ${zonas}`,
    `custo dos produtos listados: R$ ${custoTotal(p).toFixed(2)}`,
    `validação: ${problemas.length === 0 ? "nenhum problema" : problemas.map((x) => `${x.nivel}: ${x.mensagem}`).join("; ")}`,
    "",
    "checklist de pele (resumo):",
    ...checklistSeguranca(p).slice(0, 4).map((item) => `  - ${item}`),
    "",
    RESSALVA_PELE,
  ].join("\n") + "\n";
}
