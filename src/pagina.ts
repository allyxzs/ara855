// pagina.ts — o camarim: espelho cercado de lâmpadas, bancada de
// pincéis embaixo, face chart refletido no vidro. Sem CDN, sem fonte
// externa; a página conversa só com a API local deste agente.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 855 · Maquiagem &amp; Caracterização — camarim</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #2b1a20; color: #3d2b23;
         font-family: Georgia, "Times New Roman", serif; }
  .parede { max-width: 1120px; margin: 0 auto; padding: 22px 18px 0;
            background: repeating-linear-gradient(90deg, #3a222b 0 46px, #40262f 46px 92px);
            min-height: 100vh; }
  header { text-align: center; color: #f3dfc2; padding: 6px 0 14px; }
  header h1 { margin: 0; font-size: 30px; letter-spacing: .5px; }
  header p { margin: 4px 0 0; color: #d8b48f; font-style: italic; }
  .camarim { display: grid; grid-template-columns: minmax(340px, 1.25fr) 1fr; gap: 22px; }
  @media (max-width: 820px) { .camarim { grid-template-columns: 1fr; } }
  .espelho { position: relative; background: #5b2330; border: 10px solid #7a4a2b;
             border-radius: 26px; padding: 34px; box-shadow: 0 18px 40px rgba(0,0,0,.5); }
  .lampada { position: absolute; width: 26px; height: 26px; border-radius: 50%;
             background: radial-gradient(circle at 38% 34%, #fffbe8, #ffd98a 55%, #d99a3d);
             box-shadow: 0 0 22px 8px rgba(255,205,110,.55); }
  .vidro { background: #fff7ea; border-radius: 12px; overflow: hidden;
           box-shadow: inset 0 0 0 3px #e6cf9f; }
  .vidro svg { display: block; width: 100%; height: auto; }
  .bancada { margin-top: 0; background: linear-gradient(#8a5a36, #6e4525);
             border-top: 6px solid #a9743f; padding: 14px 22px 26px; color: #f7e7cb;
             display: flex; align-items: flex-end; gap: 26px; flex-wrap: wrap; }
  .pincel { display: inline-block; width: 10px; border-radius: 5px 5px 2px 2px;
            background: linear-gradient(#3d2b23 0 22%, #c9a24d 22% 38%, #7a2e3a 38% 100%);
            margin-right: 7px; vertical-align: bottom; }
  .pote { display: inline-block; width: 44px; height: 30px; border-radius: 6px;
          background: #f3dfc2; border: 3px solid #7a2e3a; margin-right: 8px; vertical-align: bottom; }
  .ficha { background: #fff7ea; border-radius: 8px; padding: 18px 20px;
           box-shadow: 0 10px 26px rgba(0,0,0,.4); transform: rotate(.4deg); }
  .ficha h2 { margin: 0 0 10px; color: #5b2330; font-size: 20px; }
  label { display: block; margin: 12px 0 4px; font-size: 14px; color: #7a2e3a; }
  select, input[type=number] { width: 100%; padding: 8px; font: inherit;
    border: 1.5px solid #c9a24d; border-radius: 6px; background: #fffdf6; }
  input[type=range] { width: 100%; accent-color: #a83e4e; }
  .linha { display: flex; gap: 10px; align-items: center; margin-top: 12px; font-size: 14.5px; }
  button { margin-top: 16px; width: 100%; padding: 12px; font: inherit; font-size: 16px;
           background: #7a2e3a; color: #fff7ea; border: 0; border-radius: 8px; cursor: pointer; }
  button:hover { background: #8e3547; }
  #resultado { margin-top: 14px; font-size: 14.5px; line-height: 1.5; }
  #resultado ul { margin: 6px 0; padding-left: 20px; }
  .alerta-erro { color: #8e2434; font-weight: bold; }
  .alerta-aviso { color: #8a5a1e; }
  .ressalva { margin-top: 16px; padding: 10px 12px; background: #f7e7cb;
              border-left: 4px solid #c9a24d; font-size: 13.5px; }
  footer { text-align: center; color: #d8b48f; padding: 16px; font-size: 13px; }
</style>
</head>
<body>
<div class="parede">
  <header>
    <h1>ARA 855 · Maquiagem &amp; Caracterização</h1>
    <p>o camarim acende, o personagem aparece — tudo nesta máquina, 127.0.0.1:8550</p>
  </header>
  <div class="camarim">
    <section class="espelho" aria-label="Espelho do camarim com o face chart">
      <div class="vidro" id="vidro">acendendo as lâmpadas…</div>
    </section>
    <section class="ficha" aria-label="Ficha da personagem">
      <h2>Ficha no espelho</h2>
      <label for="efeito">Efeito</label>
      <select id="efeito">
        <option value="beleza">Beleza / social</option>
        <option value="envelhecimento" selected>Envelhecimento teatral</option>
        <option value="ferimento-teatral">Ferimento teatral (fictício)</option>
        <option value="fantasia">Fantasia / artística</option>
      </select>
      <label for="intensidade">Intensidade: <span id="intensidade-valor">4</span>/5</label>
      <input type="range" id="intensidade" min="1" max="5" step="1" value="4">
      <label for="tempo">Minutos de camarim</label>
      <input type="number" id="tempo" min="5" max="240" value="60">
      <div class="linha">
        <input type="checkbox" id="alergia-latex" checked>
        <label for="alergia-latex" style="margin:0">alergia declarada a látex</label>
      </div>
      <button id="analisar" type="button">Conferir no espelho</button>
      <div id="resultado" aria-live="polite"></div>
      <p class="ressalva">Segurança de pele aqui é orientação geral de bastidor e
      <strong>não substitui dermatologista</strong>: teste cada produto novo
      24–48h antes, confira alergias no rótulo e suspenda ao primeiro sinal
      de ardor, coceira ou vermelhidão.</p>
    </section>
  </div>
  <div class="bancada" aria-hidden="true">
    <span><span class="pincel" style="height:74px"></span><span class="pincel" style="height:60px"></span><span class="pincel" style="height:84px"></span><span class="pincel" style="height:52px"></span><span class="pincel" style="height:68px"></span></span>
    <span><span class="pote"></span><span class="pote" style="background:#e8b7a0"></span><span class="pote" style="background:#c96f5e"></span></span>
    <span>bancada de pincéis · produtos da demo: primer, base, paleta terrosa, lápis, pó, blush, batom, demaquilante</span>
  </div>
  <footer>local e privado · sem nuvem, sem telemetria · API em /api/health, /api/demo, /api/analisar</footer>
</div>
<script>
  // lâmpadas ao redor do espelho
  const espelho = document.querySelector(".espelho");
  function lampadas() {
    espelho.querySelectorAll(".lampada").forEach((l) => l.remove());
    const w = espelho.clientWidth, h = espelho.clientHeight;
    const posicoes = [];
    for (let x = 18; x < w - 10; x += 58) { posicoes.push([x, 6]); posicoes.push([x, h - 32]); }
    for (let y = 64; y < h - 60; y += 58) { posicoes.push([6, y]); posicoes.push([w - 32, y]); }
    for (const [x, y] of posicoes) {
      const l = document.createElement("span");
      l.className = "lampada"; l.style.left = x + "px"; l.style.top = y + "px";
      espelho.appendChild(l);
    }
  }
  let projetoDemo = null;
  async function carregar() {
    const demo = await (await fetch("/api/demo")).json();
    projetoDemo = demo.projeto;
    document.getElementById("vidro").innerHTML = demo.analise.faceChartSvg;
    mostrar(demo.analise);
    lampadas();
  }
  function mostrar(a) {
    const alertas = a.problemas.length === 0
      ? "<p>Nenhum alerta: bancada e cronograma fecham.</p>"
      : "<ul>" + a.problemas.map((p) =>
          '<li class="alerta-' + p.nivel + '">' + p.nivel + ": " + p.mensagem + "</li>").join("") + "</ul>";
    document.getElementById("resultado").innerHTML =
      "<p><strong>" + a.personagem + "</strong> — " + a.efeitoRotulo +
      ", intensidade " + a.intensidade + "/5<br>aplicação " + a.tempoTotalMin +
      " min · camarim " + a.tempoDisponivelMin + " min · folga " + a.folgaMin +
      " min · produtos R$ " + a.custoTotal.toFixed(2) + "</p>" + alertas +
      "<p><strong>Checklist de pele</strong></p><ul>" +
      a.checklist.map((c) => "<li>" + c + "</li>").join("") + "</ul>";
  }
  document.getElementById("intensidade").addEventListener("input", (e) => {
    document.getElementById("intensidade-valor").textContent = e.target.value;
  });
  document.getElementById("analisar").addEventListener("click", async () => {
    if (!projetoDemo) return;
    const projeto = JSON.parse(JSON.stringify(projetoDemo));
    projeto.efeito = document.getElementById("efeito").value;
    projeto.intensidade = Number(document.getElementById("intensidade").value);
    projeto.tempoDisponivelMin = Number(document.getElementById("tempo").value);
    projeto.alergias = document.getElementById("alergia-latex").checked ? ["látex"] : [];
    const resposta = await fetch("/api/analisar", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(projeto),
    });
    const analise = await resposta.json();
    if (analise.faceChartSvg) {
      document.getElementById("vidro").innerHTML = analise.faceChartSvg;
      mostrar(analise); lampadas();
    } else {
      document.getElementById("resultado").textContent = "erro: " + (analise.erro || resposta.status);
    }
  });
  window.addEventListener("resize", lampadas);
  carregar();
</script>
</body>
</html>
`;
