// main.ts — CLI do ARA 855 Maquiagem & Caracterização.
//   bin/ara855 demo | serve [--porta N] | grafico [arq] | facechart [arq]
//   bin/ara855 ficha [projeto.json] | validar [projeto.json] | checklist [projeto.json]
// Sem arquivo, os comandos usam a Dona Cida fictícia da demo. Tudo local.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  RESSALVA_PELE, checklistSeguranca, faceChartSvg, fichaMarkdown,
  projetoDeJson, validarProjeto,
} from "./caracterizacao.ts";
import type { Projeto } from "./caracterizacao.ts";
import { PROJETO_DEMO, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 855 · Maquiagem & Caracterização ${VERSAO}
O camarim acende, o personagem aparece.

Face chart SVG, produtos e passos por zona do rosto, cronograma de
camarim, custo da bancada, validação de alergias/validade e checklist
de segurança de pele — 100% local (TypeScript no Node 22+, zero
dependências). Efeitos: beleza, envelhecimento, ferimento teatral
(fictício) e fantasia.

Uso:
  ./bin/ara855 demo                 demonstração com "Dona Cida, 82 anos"
  ./bin/ara855 serve                camarim em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara855 serve --porta 8550
  ./bin/ara855 grafico [arq.svg]    minutos por zona do rosto (SVG)
  ./bin/ara855 facechart [arq.svg]  face chart da demo ou do projeto
  ./bin/ara855 ficha [projeto.json] ficha completa em Markdown
  ./bin/ara855 validar [arquivo]    alergias, validade, tempo, bancada
  ./bin/ara855 checklist [arquivo]  checklist de segurança de pele
  ./bin/ara855 help                 esta ajuda

Sem arquivo, facechart/ficha/validar/checklist usam a demo.
Formato do projeto: veja exemplo/projeto-demo.json.

${RESSALVA_PELE}
`;

function carregarProjeto(args: string[]): Projeto {
  const arquivo = args.find((a) => !a.startsWith("--") && a.endsWith(".json"));
  if (!arquivo) return PROJETO_DEMO;
  return projetoDeJson(JSON.parse(readFileSync(arquivo, "utf-8")));
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "versao":
        console.log(`ara855-maquiagem-e-caracterizacao ${VERSAO}`);
        return 0;
      case "demo":
        process.stdout.write(relatorioDemo());
        return 0;
      case "grafico": {
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, gerarGrafico());
          console.log(`gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(gerarGrafico());
        }
        return 0;
      }
      case "facechart": {
        const projeto = carregarProjeto(args);
        const destino = args.find((a) => a.endsWith(".svg"));
        if (destino) {
          writeFileSync(destino, faceChartSvg(projeto));
          console.log(`face chart gravado em ${destino}`);
        } else {
          process.stdout.write(faceChartSvg(projeto));
        }
        return 0;
      }
      case "serve":
      case "servir": {
        const i = args.indexOf("--porta");
        const porta = i >= 0 ? Number(args[i + 1]) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          console.error("erro: porta inválida");
          return 2;
        }
        servir(porta);
        return 0;
      }
      case "ficha":
        process.stdout.write(fichaMarkdown(carregarProjeto(args)));
        return 0;
      case "checklist": {
        const projeto = carregarProjeto(args);
        console.log(`Checklist de segurança de pele — ${projeto.personagem}`);
        for (const item of checklistSeguranca(projeto)) console.log(`- [ ] ${item}`);
        console.log(`\n${RESSALVA_PELE}`);
        return 0;
      }
      case "validar": {
        const projeto = carregarProjeto(args);
        const problemas = validarProjeto(projeto);
        if (problemas.length === 0) {
          console.log(`"${projeto.personagem}": nenhum problema — pode sentar na cadeira do camarim.`);
          return 0;
        }
        for (const problema of problemas) console.log(`${problema.nivel}: ${problema.mensagem}`);
        return problemas.some((p) => p.nivel === "erro") ? 1 : 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
        return 2;
    }
  } catch (erro) {
    console.error(`erro: ${(erro as Error).message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
