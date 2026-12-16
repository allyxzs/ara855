import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { projetoDeJson, validarProjeto } from "../src/caracterizacao.ts";

const RAIZ = new URL("..", import.meta.url).pathname;

test("relatório da demo é determinístico e traz a ressalva", () => {
  const relatorio = relatorioDemo();
  assert.equal(relatorioDemo(), relatorio);
  assert.match(relatorio, /Dona Cida, 82 anos/);
  assert.match(relatorio, /tempo de aplicação: 50 min/);
  assert.match(relatorio, /validação: nenhum problema/);
  assert.match(relatorio, /não substitui dermatologista/);
});

test("gráfico é determinístico e bate com assets/grafico.svg", () => {
  assert.equal(gerarGrafico(), gerarGrafico());
  assert.equal(readFileSync(RAIZ + "assets/grafico.svg", "utf-8"), gerarGrafico());
  assert.match(gerarGrafico(), /minutos por zona do rosto \(50 min/);
});

test("exemplo JSON (ferimento fictício) valida só com o aviso teatral", () => {
  const projeto = projetoDeJson(
    JSON.parse(readFileSync(RAIZ + "exemplo/projeto-demo.json", "utf-8")));
  const problemas = validarProjeto(projeto);
  assert.equal(problemas.length, 1);
  assert.equal(problemas[0].nivel, "aviso");
  assert.match(problemas[0].mensagem, /fictício/);
});

test("CLI: --version, demo, validar exemplo e facechart", () => {
  const rodar = (args: string[]) =>
    execFileSync(RAIZ + "bin/ara855", args, { encoding: "utf-8" });
  assert.match(rodar(["--version"]), /ara855-maquiagem-e-caracterizacao 1\.0\.0/);
  assert.match(rodar(["demo"]), /ARA 855/);
  assert.match(rodar(["validar", RAIZ + "exemplo/projeto-demo.json"]), /aviso: ferimento/);
  assert.match(rodar(["facechart"]), /<svg /);
  assert.match(rodar(["checklist"]), /patch test/);
});
