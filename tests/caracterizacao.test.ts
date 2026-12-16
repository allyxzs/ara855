import assert from "node:assert/strict";
import test from "node:test";
import {
  analisar, checklistSeguranca, cronograma, custoTotal, faceChartSvg,
  fichaMarkdown, mesesEntre, produtoVencido, projetoDeJson,
  tempoPorZona, tempoTotalMin, validarProjeto,
} from "../src/caracterizacao.ts";
import type { Projeto } from "../src/caracterizacao.ts";
import { PROJETO_DEMO } from "../src/demo.ts";

function copia(): Projeto {
  return JSON.parse(JSON.stringify(PROJETO_DEMO)) as Projeto;
}

test("demo: tempo, folga, custo e zonas conferem", () => {
  assert.equal(tempoTotalMin(PROJETO_DEMO), 50);
  assert.equal(analisar(PROJETO_DEMO).folgaMin, 10);
  assert.equal(custoTotal(PROJETO_DEMO), 380);
  const zonas = tempoPorZona(PROJETO_DEMO);
  assert.equal(zonas[0].zona, "geral");
  assert.equal(zonas[0].minutos, 15);
  assert.equal(zonas.reduce((s, z) => s + z.minutos, 0), 50);
});

test("cronograma acumula janelas na ordem dos passos", () => {
  const c = cronograma(PROJETO_DEMO);
  assert.equal(c.length, 9);
  assert.deepEqual([c[0].inicioMin, c[0].fimMin], [0, 4]);
  assert.equal(c[c.length - 1].fimMin, 50);
  for (let i = 1; i < c.length; i++) assert.equal(c[i].inicioMin, c[i - 1].fimMin);
});

test("demo valida limpa mesmo com alergia a látex declarada", () => {
  assert.deepEqual(validarProjeto(PROJETO_DEMO), []);
});

test("alergia cruzada com tag de produto é erro", () => {
  const p = copia();
  p.produtos.push({ nome: "Látex líquido", categoria: "efeito", tags: ["Látex"] });
  const problemas = validarProjeto(p);
  assert.ok(problemas.some((x) => x.nivel === "erro" && x.mensagem.includes("alergia")));
});

test("produto vencido pelo prazo após aberto gera aviso", () => {
  assert.equal(produtoVencido(
    { nome: "X", categoria: "base", abertoEm: "2025-01-01", validadeMeses: 12 },
    "2026-12-16"), true);
  assert.equal(mesesEntre("2026-01-15", "2026-12-15"), 11);
  const p = copia();
  p.produtos[0].abertoEm = "2024-01-01";
  assert.ok(validarProjeto(p).some((x) => x.mensagem.includes("vencido")));
});

test("passo com produto não cadastrado, ordem duplicada e estouro de tempo", () => {
  const p = copia();
  p.passos.push({ ordem: 9, zona: "queixo", produto: "Inexistente", tecnica: "x", minutos: 30 });
  const mensagens = validarProjeto(p).map((x) => x.mensagem).join(" | ");
  assert.match(mensagens, /ordem de passo duplicada/);
  assert.match(mensagens, /não cadastrado/);
  assert.match(mensagens, /estoura/);
});

test("sem removedor e intensidade fora da faixa são sinalizados", () => {
  const p = copia();
  p.produtos = p.produtos.filter((x) => x.categoria !== "removedor");
  p.intensidade = 7;
  const mensagens = validarProjeto(p).map((x) => x.mensagem).join(" | ");
  assert.match(mensagens, /removedor/);
  assert.match(mensagens, /intensidade 7/);
});

test("glitter perto dos olhos e ferimento fictício geram avisos honestos", () => {
  const p = copia();
  p.efeito = "ferimento-teatral";
  p.produtos.push({ nome: "Glitter solto", categoria: "sombra", tags: ["glitter"] });
  p.passos.push({ ordem: 10, zona: "olhos", produto: "Glitter solto", tecnica: "x", minutos: 2 });
  const mensagens = validarProjeto(p).map((x) => x.mensagem).join(" | ");
  assert.match(mensagens, /perto dos olhos/);
  assert.match(mensagens, /fictício e teatral/);
});

test("face chart SVG tem rosto, marcadores, legenda e overlay do efeito", () => {
  const svg = faceChartSvg(PROJETO_DEMO);
  assert.match(svg, /^<svg /);
  assert.match(svg, /Face chart · Dona Cida, 82 anos/);
  assert.match(svg, /Envelhecimento teatral, intensidade 4\/5/);
  assert.match(svg, /PASSOS NO ROSTO/);
  assert.match(svg, /total 50 min · camarim 60 min/);
  assert.equal(faceChartSvg(PROJETO_DEMO), svg, "determinístico");
});

test("face chart muda com o efeito (ferimento marca fictício)", () => {
  const p = copia();
  p.efeito = "ferimento-teatral";
  assert.match(faceChartSvg(p), /fictício/);
  const q = copia();
  q.efeito = "fantasia";
  assert.notEqual(faceChartSvg(q), faceChartSvg(PROJETO_DEMO));
});

test("checklist cobre patch test, alergia e látex quando presente", () => {
  const base = checklistSeguranca(PROJETO_DEMO).join(" | ");
  assert.match(base, /patch test/);
  assert.match(base, /Alergias declaradas \(látex\)/);
  const p = copia();
  p.alergias = [];
  p.produtos.push({ nome: "Látex líquido", categoria: "efeito", tags: ["látex"] });
  assert.match(checklistSeguranca(p).join(" | "), /pele íntegra/);
});

test("ficha Markdown traz tabelas, checklist e ressalva dermatológica", () => {
  const ficha = fichaMarkdown(PROJETO_DEMO);
  assert.match(ficha, /# Ficha de caracterização — Dona Cida/);
  assert.match(ficha, /\| 3 \| 12–19 \| testa \|/);
  assert.match(ficha, /não substitui dermatologista/);
  assert.match(ficha, /R\$ 380\.00/);
});

test("projetoDeJson aceita válido e rejeita efeito/campos inválidos", () => {
  const p = projetoDeJson(JSON.parse(JSON.stringify(PROJETO_DEMO)));
  assert.equal(p.personagem, PROJETO_DEMO.personagem);
  assert.throws(() => projetoDeJson({ efeito: "zumbi" }), /efeito inválido/);
  assert.throws(() => projetoDeJson(null), /objeto JSON/);
  assert.throws(
    () => projetoDeJson({ ...PROJETO_DEMO, passos: [{ ordem: 1 }] }),
    /passos\[0\]\.zona/);
});
