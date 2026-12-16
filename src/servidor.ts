// servidor.ts — HTTP local do ARA 855, só em 127.0.0.1:8550.
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { analisar, faceChartSvg, fichaMarkdown, projetoDeJson } from "./caracterizacao.ts";
import { PROJETO_DEMO } from "./demo.ts";
import { PAGINA_HTML } from "./pagina.ts";

export const PORTA_PADRAO = 8550;
const LIMITE_CORPO = 512 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(corpo);
}

function responderTexto(res: ServerResponse, status: number, texto: string, tipo = "text/plain"): void {
  res.writeHead(status, {
    "content-type": `${tipo}; charset=utf-8`,
    "content-length": Buffer.byteLength(texto),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(texto);
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new Error("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  return JSON.parse(Buffer.concat(pedacos).toString("utf-8"));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    void tratar(req, res).catch((erro: Error) => {
      responderJson(res, 400, { ok: false, erro: erro.message });
    });
  });
}

async function tratar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;

  if (caminho === "/" && req.method === "GET") {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'",
    });
    res.end(PAGINA_HTML);
    return;
  }
  if (caminho === "/api/health" && req.method === "GET") {
    responderJson(res, 200, {
      ok: true, agente: "ara855", nome: "Maquiagem & Caracterização",
      versao: "1.0.0", porta: PORTA_PADRAO,
    });
    return;
  }
  if (caminho === "/api/demo" && req.method === "GET") {
    responderJson(res, 200, { projeto: PROJETO_DEMO, analise: analisar(PROJETO_DEMO) });
    return;
  }
  if (caminho === "/api/facechart" && req.method === "GET") {
    responderTexto(res, 200, faceChartSvg(PROJETO_DEMO), "image/svg+xml");
    return;
  }
  if (caminho === "/api/ficha" && req.method === "GET") {
    responderTexto(res, 200, fichaMarkdown(PROJETO_DEMO), "text/markdown");
    return;
  }
  if (caminho === "/api/analisar" && req.method === "POST") {
    const projeto = projetoDeJson(await lerJson(req));
    responderJson(res, 200, analisar(projeto));
    return;
  }
  responderJson(res, 404, { ok: false, erro: "rota não encontrada neste camarim" });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(
      `ARA 855 — camarim aceso em http://127.0.0.1:${porta} (só nesta máquina; Ctrl+C apaga as lâmpadas)`,
    );
  });
  return servidor;
}
