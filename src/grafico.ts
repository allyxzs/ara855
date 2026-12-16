// grafico.ts — SVG determinístico: minutos por zona do rosto na demo,
// com a marca do tempo de camarim. Gerado pelo próprio código; o
// `make check` confere byte a byte contra assets/grafico.svg.
import { tempoPorZona, tempoTotalMin, escaparSvg } from "./caracterizacao.ts";
import { PROJETO_DEMO } from "./demo.ts";

const CORES = ["#a83e4e", "#c98a4b", "#5b7d8a", "#7a5c3e", "#2e6f6a", "#c96f5e", "#8a5a44"];

export function gerarGrafico(): string {
  const projeto = PROJETO_DEMO;
  const zonas = tempoPorZona(projeto);
  const total = tempoTotalMin(projeto);
  const largura = 820;
  const altura = 460;
  const x0 = 190;
  const util = 520;
  const maximo = Math.max(...zonas.map((z) => z.minutos));
  const barras = zonas.map((zona, i) => {
    const y = 128 + i * 40;
    const w = Math.max((zona.minutos / maximo) * util, 6);
    return [
      `  <text x="${x0 - 14}" y="${y + 19}" text-anchor="end" font-family="Georgia, serif" font-size="15" fill="#3d2b23">${escaparSvg(zona.zona)}</text>`,
      `  <rect x="${x0}" y="${y}" width="${w.toFixed(1)}" height="26" rx="13" fill="${CORES[i % CORES.length]}"/>`,
      `  <text x="${(x0 + w + 12).toFixed(1)}" y="${y + 19}" font-family="monospace" font-size="13" fill="#7a5c4a">${zona.minutos} min · ${zona.passos} passo${zona.passos > 1 ? "s" : ""}</text>`,
    ].join("\n");
  }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Minutos por zona do rosto na demonstração do ARA 855">
  <rect width="${largura}" height="${altura}" fill="#fff7ea"/>
  <text x="48" y="52" font-family="Georgia, serif" font-size="27" font-weight="bold" fill="#5b2330">ARA 855 · Maquiagem &amp; Caracterização</text>
  <text x="48" y="80" font-family="Georgia, serif" font-size="16" fill="#7a5c4a">“${escaparSvg(projeto.personagem)}” — minutos por zona do rosto (${total} min de aplicação, camarim de ${projeto.tempoDisponivelMin} min)</text>
${barras}
  <text x="48" y="${altura - 34}" font-family="monospace" font-size="12.5" fill="#7a5c4a">face chart completo: ./bin/ara855 facechart · segurança de pele é orientação geral, não substitui dermatologista</text>
</svg>
`;
}
