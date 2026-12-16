import assert from "node:assert/strict";
import test from "node:test";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { PROJETO_DEMO } from "../src/demo.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const porta = (servidor.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.close();
  }
}

test("página é o camarim com espelho de lâmpadas e bancada de pincéis", async () => {
  await comServidor(async (base) => {
    const resposta = await fetch(base + "/");
    assert.equal(resposta.status, 200);
    const html = await resposta.text();
    for (const trecho of ["camarim", "espelho", "lâmpada", "bancada de pincéis",
      "face chart", "não substitui dermatologista"]) {
      assert.ok(html.includes(trecho), `página sem ${trecho}`);
    }
    assert.equal(resposta.headers.get("cache-control"), "no-store");
  });
});

test("health e demo JSON com porta 8550", async () => {
  await comServidor(async (base) => {
    const health = (await (await fetch(base + "/api/health")).json()) as Record<string, unknown>;
    assert.deepEqual(
      [health.ok, health.agente, health.porta], [true, "ara855", 8550]);
    const demo = (await (await fetch(base + "/api/demo")).json()) as {
      analise: { tempoTotalMin: number; problemas: unknown[]; faceChartSvg: string };
    };
    assert.equal(demo.analise.tempoTotalMin, 50);
    assert.equal(demo.analise.problemas.length, 0);
    assert.match(demo.analise.faceChartSvg, /Face chart/);
  });
});

test("facechart SVG e ficha Markdown em texto", async () => {
  await comServidor(async (base) => {
    const svg = await (await fetch(base + "/api/facechart")).text();
    assert.match(svg, /^<svg /);
    const ficha = await (await fetch(base + "/api/ficha")).text();
    assert.match(ficha, /Ficha de caracterização/);
  });
});

test("POST /api/analisar detecta alergia e 404 no resto", async () => {
  await comServidor(async (base) => {
    const projeto = JSON.parse(JSON.stringify(PROJETO_DEMO)) as typeof PROJETO_DEMO;
    projeto.produtos.push({ nome: "Látex líquido", categoria: "efeito", tags: ["látex"] });
    const resposta = await fetch(base + "/api/analisar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(projeto),
    });
    assert.equal(resposta.status, 200);
    const dados = (await resposta.json()) as {
      problemas: { nivel: string; mensagem: string }[];
      ressalva: string;
    };
    assert.ok(dados.problemas.some((p) => p.nivel === "erro" && p.mensagem.includes("alergia")));
    assert.match(dados.ressalva, /dermatologista/);
    const invalido = await fetch(base + "/api/analisar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ efeito: "zumbi" }),
    });
    assert.equal(invalido.status, 400);
    assert.equal((await fetch(base + "/nada")).status, 404);
  });
});
