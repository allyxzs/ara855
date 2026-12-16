# ARA 855 · Maquiagem & Caracterização

![Demonstração do camarim: lâmpadas acendendo e linhas de envelhecimento aparecendo no rosto](assets/demo.gif)

<img src="assets/logo.svg" alt="Logo: espelho de camarim com lâmpadas e pincel" width="120" align="right">

**O camarim acende, o personagem aparece.**

Agente local e privado de maquiagem artística e caracterização: desenha o
**face chart em SVG** com os passos numerados sobre o rosto, organiza
**produtos e passos por zona** (testa, olhos, sulcos, boca…), monta o
**cronograma de camarim**, soma o **custo da bancada** e confere **alergias
declaradas, validade dos produtos e checklist de segurança de pele** antes
de a atriz sentar na cadeira. Efeitos de **beleza, envelhecimento teatral,
ferimento teatral (fictício) e fantasia**, com intensidade de 1 a 5
refletida no desenho.

> ⚠️ **Ressalva honesta:** segurança de pele aqui é orientação geral de
> bastidor — **não substitui dermatologista**, não diagnostica nem trata.
> Teste cada produto novo numa área pequena 24–48h antes (patch test),
> confira alergias no rótulo, respeite a validade e suspenda ao primeiro
> sinal de ardor, coceira ou vermelhidão, procurando atendimento se
> persistir. Ferimento teatral é **fictício**: nunca aplique material sobre
> pele lesionada de verdade.

## O camarim

![Print do camarim: espelho de lâmpadas com a Dona Cida, ficha e bancada de pincéis](assets/print.png)

A interface web é um camarim de teatro: espelho cercado de lâmpadas com o
face chart refletido no vidro, ficha da personagem pregada ao lado e
bancada de pincéis embaixo. Troque efeito, intensidade, tempo de camarim e
alergia a látex e confira no espelho — alertas e checklist atualizam na hora.

## Demonstração conferida

`./bin/ara855 demo` — personagem fictícia, saída real e determinística:

```text
ARA 855 — Maquiagem & Caracterização · camarim de demonstração
Personagem fictícia "Dona Cida, 82 anos" em Peça fictícia “A varanda das violetas”.

efeito: envelhecimento teatral · intensidade 4/5 · alergia declarada: látex (nenhum produto com látex na bancada)
passos: 9 · produtos: 8 · tempo de aplicação: 50 min (camarim de 60 min, folga de 10 min)
tempo por zona: geral 15min · olhos 8min · sulcos 7min · testa 7min · boca 5min · bochechas 4min · sobrancelhas 4min
custo dos produtos listados: R$ 380.00
validação: nenhum problema

checklist de pele (resumo):
  - Lavar as mãos e higienizar pincéis/esponjas antes; não compartilhar produto que toca mucosa (rímel, batom).
  - Teste de contato (patch test) de cada produto novo 24–48h antes, em área pequena.
  - Alergias declaradas (látex): conferir o rótulo de cada produto contra essa lista.
  - Pele limpa e hidratada antes; barreira/primer quando o produto for pigmento forte.

Segurança de pele aqui é orientação geral de bastidor: não substitui dermatologista, não diagnostica nem trata. Teste cada produto novo numa área pequena 24–48h antes, suspenda ao primeiro sinal de ardor/coceira/vermelhidão e procure atendimento se persistir.
```

## Minutos por zona do rosto

![Gráfico de minutos por zona gerado pelo próprio código](assets/grafico.svg)

## Como rodar

Requer Node.js 22+ (type stripping nativo). Zero dependências, sem build.

```sh
./bin/ara855 demo                          # demonstração determinística
./bin/ara855 serve                         # camarim em http://127.0.0.1:8550/
./bin/ara855 facechart rosto.svg           # face chart SVG da demo
./bin/ara855 ficha exemplo/projeto-demo.json
./bin/ara855 validar exemplo/projeto-demo.json
./bin/ara855 checklist                     # checklist de segurança de pele
./bin/ara855 grafico assets/grafico.svg
make check                                 # testes + gráfico byte a byte + demo
```

Sem arquivo, `facechart`/`ficha`/`validar`/`checklist` usam a Dona Cida da
demo. O exemplo em `exemplo/projeto-demo.json` é um ferimento teatral
fictício (cicatriz de capitão pirata, com látex cosmético) — o `validar`
responde só com o aviso teatral.

### Formato do projeto (JSON)

```json
{
  "personagem": "Dona Cida, 82 anos",
  "producao": "Peça fictícia",
  "efeito": "envelhecimento",
  "intensidade": 4,
  "tomDePele": "médio quente",
  "alergias": ["látex"],
  "tempoDisponivelMin": 60,
  "dataReferencia": "2026-12-16",
  "produtos": [
    { "nome": "Lápis marrom macio", "categoria": "lápis", "cor": "marrom",
      "tags": [], "preco": 24, "abertoEm": "2026-10-01", "validadeMeses": 18 },
    { "nome": "Demaquilante bifásico", "categoria": "removedor", "preco": 36 }
  ],
  "passos": [
    { "ordem": 1, "zona": "testa", "produto": "Lápis marrom macio",
      "tecnica": "linhas seguindo a mímica, esfumar",
      "ferramenta": "pincel chanfrado", "minutos": 7 }
  ]
}
```

- `efeito`: `beleza`, `envelhecimento`, `ferimento-teatral` ou `fantasia`.
- `zona`: `geral`, `testa`, `sobrancelhas`, `olhos`, `nariz`, `bochechas`,
  `sulcos`, `boca`, `queixo`, `pescoco`.
- `tags` dos produtos (ex.: `látex`, `glitter`, `cola`, `fragrância`) são
  cruzadas com `alergias` — coincidência é **erro** de validação.
- `abertoEm` + `validadeMeses` (prazo após aberto) geram aviso de produto
  vencido na `dataReferencia`.

## O que a validação confere

- alergia declarada × tags dos produtos; produto vencido pelo prazo após aberto;
- passo com produto não cadastrado, ordem duplicada, zona desconhecida;
- cronograma que estoura o tempo de camarim; bancada sem removedor;
- glitter/cola perto dos olhos; envelhecimento forte sem testa/sulcos;
- lembrete de que ferimento teatral é fictício e só vai sobre pele íntegra.

## API local (127.0.0.1:8550)

| Rota | Resposta |
|---|---|
| `GET /` | camarim (espelho de lâmpadas + bancada de pincéis) |
| `GET /api/health` | `{"ok":true,"agente":"ara855","porta":8550,...}` |
| `GET /api/demo` | projeto da demo + análise completa (com face chart SVG) |
| `GET /api/facechart` | face chart SVG da demo |
| `GET /api/ficha` | ficha da demo em Markdown |
| `POST /api/analisar` | projeto JSON → cronograma, zonas, custo, alertas, checklist, face chart |

## Testes

```sh
node --test tests/*.test.ts   # núcleo, demo/gráfico determinísticos, servidor
make check                    # o mesmo + diff do gráfico + demo + exemplo
```

## Privacidade

Tudo roda **só nesta máquina**: servidor apenas em `127.0.0.1:8550`, sem
rede externa, sem CDN, sem telemetria, sem conta. Fichas de personagem,
alergias e fotos de referência não saem do seu computador.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
