#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
REAL de `./bin/ara855 demo` — passos, tempo, folga e custo desenhados
são os que o programa imprime, parseados na hora. A cena é o camarim:
espelho cercado de lâmpadas com o rosto da Dona Cida ganhando as linhas
de envelhecimento, ficha ao lado e bancada de pincéis embaixo. No GIF
as lâmpadas acendem em sequência e as linhas aparecem passo a passo."""
import math
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"


def fonte(nome, tam):
    return ImageFont.truetype(FD + nome, tam)


SANS = lambda t: fonte("DejaVuSans.ttf", t)            # noqa: E731
SANS_B = lambda t: fonte("DejaVuSans-Bold.ttf", t)     # noqa: E731
MONO = lambda t: fonte("DejaVuSansMono.ttf", t)        # noqa: E731


def ler_demo():
    saida = subprocess.run(
        [str(RAIZ / "bin" / "ara855"), "demo"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    ).stdout
    passos = re.search(r"passos: (\d+) · produtos: (\d+) · tempo de aplicação: (\d+) min "
                       r"\(camarim de (\d+) min, folga de (\d+) min\)", saida)
    custo = re.search(r"custo dos produtos listados: R\$ ([\d.]+)", saida)
    zonas = re.search(r"tempo por zona: (.+)", saida)
    if not passos or not custo or not zonas:
        sys.exit("demo inesperada: não consegui parsear passos/custo/zonas")
    return {"passos": passos.group(1), "produtos": passos.group(2),
            "tempo": passos.group(3), "camarim": passos.group(4),
            "folga": passos.group(5), "custo": custo.group(1),
            "zonas": zonas.group(1)}


def cena(dados, progresso=1.0):
    img = Image.new("RGB", (L, A), (43, 26, 32))
    d = ImageDraw.Draw(img, "RGBA")
    for x in range(0, L, 92):  # papel de parede listrado do camarim
        d.rectangle([x, 0, x + 46, A], fill=(58, 34, 43))
    d.text((34, 16), "ARA 855 — Maquiagem & Caracterização",
           font=SANS_B(23), fill=(243, 223, 194))
    d.text((786, 24), "camarim · 127.0.0.1:8550", font=MONO(12),
           fill=(216, 180, 143), anchor="ra")

    # espelho com moldura
    ex, ey, ew, eh = 70, 62, 330, 322
    d.rounded_rectangle([ex, ey, ex + ew, ey + eh], 26, fill=(91, 35, 48),
                        outline=(122, 74, 43), width=9)
    d.rounded_rectangle([ex + 34, ey + 30, ex + ew - 34, ey + eh - 30], 14,
                        fill=(255, 247, 234))
    # lâmpadas ao redor (acendem com o progresso)
    posicoes = []
    for x in range(ex + 22, ex + ew - 8, 52):
        posicoes += [(x, ey + 15), (x, ey + eh - 15)]
    for y in range(ey + 66, ey + eh - 50, 52):
        posicoes += [(ex + 16, y), (ex + ew - 16, y)]
    acesas = int(progresso * len(posicoes)) + 1
    for i, (x, y) in enumerate(posicoes):
        if i < acesas:
            d.ellipse([x - 20, y - 20, x + 20, y + 20], fill=(255, 205, 110, 70))
            d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=(255, 217, 138),
                      outline=(217, 154, 61), width=2)
        else:
            d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=(120, 92, 74))

    # rosto da Dona Cida no vidro + linhas de envelhecimento por progresso
    cx, cy = ex + ew // 2, ey + 178
    d.ellipse([cx - 82, cy - 108, cx + 82, cy + 108], fill=(243, 217, 189),
              outline=(138, 90, 68), width=3)
    d.arc([cx - 58, cy - 62, cx - 14, cy - 34], 200, 340, fill=(74, 50, 38), width=5)
    d.arc([cx + 14, cy - 62, cx + 58, cy - 34], 200, 340, fill=(74, 50, 38), width=5)
    for dx in (-36, 36):
        d.ellipse([cx + dx - 13, cy - 34, cx + dx + 13, cy - 18],
                  fill=(255, 253, 248), outline=(74, 50, 38), width=2)
        d.ellipse([cx + dx - 4, cy - 30, cx + dx + 4, cy - 22], fill=(51, 36, 28))
    d.line([(cx, cy - 14), (cx - 9, cy + 22), (cx + 10, cy + 28)],
           fill=(138, 90, 68), width=3)
    d.arc([cx - 28, cy + 38, cx + 28, cy + 72], 15, 165, fill=(142, 68, 83), width=4)
    linhas = int(progresso * 4)
    for i in range(linhas):  # testa
        y = cy - 88 + i * 11
        d.arc([cx - 52, y - 8, cx + 52, y + 14], 25, 155, fill=(110, 74, 47), width=3)
    if progresso > 0.45:  # sulcos
        d.arc([cx - 56, cy + 8, cx - 8, cy + 66], 100, 210, fill=(110, 74, 47), width=3)
        d.arc([cx + 8, cy + 8, cx + 56, cy + 66], -30, 80, fill=(110, 74, 47), width=3)
    if progresso > 0.7:  # pés de galinha + marcadores numerados
        for s in (-1, 1):
            for dy in (-6, 3):
                d.line([(cx + s * 52, cy - 26 + dy), (cx + s * 70, cy - 30 + dy * 2)],
                       fill=(110, 74, 47), width=2)
        for n, (mx, my) in enumerate([(cx - 66, cy - 80), (cx + 62, cy - 26),
                                      (cx - 60, cy + 34), (cx + 58, cy + 52)], 1):
            d.ellipse([mx - 11, my - 11, mx + 11, my + 11], fill=(255, 247, 234),
                      outline=(122, 46, 58), width=2)
            d.text((mx, my), str(n), font=MONO(11), fill=(122, 46, 58), anchor="mm")
    d.text((cx, ey + 40), "Dona Cida · envelhecimento 4/5",
           font=SANS(13), fill=(91, 35, 48), anchor="ma")

    # ficha pregada ao lado do espelho
    fx, fy = 448, 66
    d.rounded_rectangle([fx, fy, 786, fy + 322], 8, fill=(255, 247, 234))
    d.text((fx + 20, fy + 16), "Ficha no espelho", font=SANS_B(19), fill=(91, 35, 48))
    linhas_ficha = [
        f"{dados['passos']} passos · {dados['produtos']} produtos na bancada",
        f"aplicação {dados['tempo']} min · camarim {dados['camarim']} min",
        f"folga de {dados['folga']} min · produtos R$ {dados['custo']}",
        "alergia declarada: látex",
        "nenhum produto com látex ✓",
        "",
        "tempo por zona:",
    ]
    y = fy + 52
    for linha in linhas_ficha:
        d.text((fx + 20, y), linha, font=SANS(15), fill=(61, 43, 35))
        y += 26
    partes = dados["zonas"].split(" · ")
    for i in range(0, len(partes), 2):
        d.text((fx + 36, y), "· " + "   · ".join(partes[i:i + 2]),
               font=MONO(13), fill=(122, 92, 74))
        y += 21

    # bancada de pincéis
    d.rectangle([0, 398, L, A], fill=(110, 69, 37))
    d.rectangle([0, 398, L, 406], fill=(169, 116, 63))
    for i, altura in enumerate([64, 50, 76, 44, 58, 70]):
        x = 92 + i * 30
        d.rectangle([x, 398 - altura, x + 10, 398], fill=(122, 46, 58))
        d.rectangle([x, 398 - altura, x + 10, 398 - altura + 12], fill=(61, 43, 35))
        d.rectangle([x, 398 - altura + 12, x + 10, 398 - altura + 22], fill=(201, 162, 77))
    for i, cor in enumerate([(243, 223, 194), (232, 183, 160), (201, 111, 94)]):
        x = 300 + i * 62
        d.rounded_rectangle([x, 368, x + 46, 398], 6, fill=cor, outline=(122, 46, 58), width=3)
    d.text((786, 414), "bancada de pincéis · face chart · checklist de pele",
           font=SANS(14), fill=(247, 231, 203), anchor="ra")
    d.text((786, 436), "orientação geral — não substitui dermatologista",
           font=MONO(12), fill=(216, 180, 143), anchor="ra")
    return img


def main():
    dados = ler_demo()
    destino = RAIZ / "assets"
    cena(dados, 1.0).save(destino / "print.png")
    quadros = [cena(dados, p / 11) for p in range(12)]
    quadros += [cena(dados, 1.0)] * 4
    quadros[0].save(destino / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=140, loop=0)
    print("assets/print.png e assets/demo.gif gerados da demo real:",
          dados["tempo"], "min,", dados["passos"], "passos")


if __name__ == "__main__":
    main()
