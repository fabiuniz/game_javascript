#!/usr/bin/env bash
# skill: repo_architect
set -euo pipefail

SRC_PATH="${BASH_SOURCE[0]:-$0}"
SCRIPT_DIR="$(cd "$(dirname "$SRC_PATH")" && pwd)"
PROJECT_DIR="${1:-anime_source}"
ROTEIROS_SCRIPT="${SCRIPT_DIR}/anime_roteiros.sh"
ROTEIRO_DIR="${2:-roteiros}"

PYTHON_BIN=""
for cand in python python3 py "/c/Python313/python.exe" "/c/Python312/python.exe" "/c/Python311/python.exe" "/c/Python310/python.exe"; do
  if command -v "$cand" >/dev/null 2>&1; then
    if "$cand" -c "import sys" >/dev/null 2>&1; then
      PYTHON_BIN="$cand"
      break
    fi
  fi
done

if [ -z "$PYTHON_BIN" ]; then
  echo "[ERRO] Nenhum interpretador Python real encontrado no PATH."
  exit 1
fi

echo "[INFO] Usando Python em: ${PYTHON_BIN}"
echo "[INFO] Criando estrutura do projeto em: ${PROJECT_DIR}"
mkdir -p "${PROJECT_DIR}/output" "assets"
cd "${PROJECT_DIR}"

# 1. Gera o roteiro JSON a partir do roteiros.sh na pasta do anime
if [ -f "${ROTEIROS_SCRIPT}" ]; then
  bash "${ROTEIROS_SCRIPT}" "${ROTEIRO_DIR}"
else
  echo "[ERRO] anime_roteiros.sh nao encontrado em: ${ROTEIROS_SCRIPT}"
  exit 1
fi

# 2. Gerador de animacao orientado pelo roteiro JSON
cat <<'EOF' > animar.py
import io
import importlib.util
import json
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path
from PIL import Image, ImageDraw

try:
    import cairosvg  # type: ignore
except ImportError:
    cairosvg = None

try:
    import vtracer  # type: ignore
except ImportError:
    vtracer = None


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * max(0.0, min(1.0, t))


def lerp_cor(c1: list[int], c2: list[int], t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(lerp(c1[0], c2[0], t)),
        int(lerp(c1[1], c2[1], t)),
        int(lerp(c1[2], c2[2], t)),
    )

def spritesheet_para_svg_e_pillow(
    caminho_png: Path,
    frame_largura: float,
    frame_altura: float,
    colunas: int,
    total_quadros: int,
    largura_saida: int | None = None,
    altura_saida: int | None = None,
) -> list[Image.Image]:
    if vtracer is None or cairosvg is None:
        return []

    sheet = Image.open(caminho_png).convert("RGBA")
    cols = max(1, int(colunas))
    quadros_pil: list[Image.Image] = []

    for i in range(int(total_quadros)):
        col = i % cols
        lin = i // cols
        x0 = int(round(col * frame_largura))
        y0 = int(round(lin * frame_altura))
        x1 = int(round((col + 1) * frame_largura))
        y1 = int(round((lin + 1) * frame_altura))

        recorte = sheet.crop((x0, y0, x1, y1))
        buf_png = io.BytesIO()
        recorte.save(buf_png, format="PNG")

        svg_str = vtracer.convert_bytes(buf_png.getvalue())
        kwargs: dict[str, object] = {"bytestring": svg_str.encode("utf-8")}
        if largura_saida is not None:
            kwargs["output_width"] = int(largura_saida)
        if altura_saida is not None:
            kwargs["output_height"] = int(altura_saida)

        raster_bytes = cairosvg.svg2png(**kwargs)
        quadros_pil.append(Image.open(io.BytesIO(raster_bytes)).convert("RGBA"))

    return quadros_pil

def png_para_svg_e_pillow(
    caminho_png: Path,
    largura_saida: int | None = None,
    altura_saida: int | None = None,
) -> Image.Image | None:
    if vtracer is None or cairosvg is None:
        print("[AVISO] 'vtracer' ou 'cairosvg' nao disponivel; usando desenho padrao.")
        return None

    png_bytes = caminho_png.read_bytes()
    svg_str = vtracer.convert_bytes(png_bytes)

    kwargs: dict[str, object] = {"bytestring": svg_str.encode("utf-8")}
    if largura_saida is not None:
        kwargs["output_width"] = largura_saida
    if altura_saida is not None:
        kwargs["output_height"] = altura_saida

    raster_bytes = cairosvg.svg2png(**kwargs)
    return Image.open(io.BytesIO(raster_bytes)).convert("RGBA")

def gerar_efeito_wav(caminho_wav: Path, freq_hz: float, duracao_seg: float, volume: float = 0.22) -> None:
    taxa = 44100
    duracao_seg = max(0.05, duracao_seg)
    total = int(taxa * duracao_seg)
    with wave.open(str(caminho_wav), "w") as wav_out:
        wav_out.setnchannels(1)
        wav_out.setsampwidth(2)
        wav_out.setframerate(taxa)
        buf = bytearray()
        for i in range(total):
            t = i / taxa
            env = 1.0 - (i / max(1, total))
            amostra = volume * env * math.sin(2.0 * math.pi * freq_hz * t)
            buf.extend(struct.pack("<h", int(max(-1.0, min(1.0, amostra)) * 32767)))
        wav_out.writeframes(buf)


def gerar_silencio_wav(caminho_wav: Path, duracao_seg: float) -> None:
    taxa = 44100
    duracao_seg = max(0.05, duracao_seg)
    total = int(taxa * duracao_seg)
    with wave.open(str(caminho_wav), "w") as wav_out:
        wav_out.setnchannels(1)
        wav_out.setsampwidth(2)
        wav_out.setframerate(taxa)
        wav_out.writeframes(b"\x00\x00" * total)


def obter_duracao_wav(caminho_wav: Path) -> float:
    if not caminho_wav.exists():
        return 0.0
    try:
        with wave.open(str(caminho_wav), "r") as wav_in:
            frames = wav_in.getnframes()
            rate = wav_in.getframerate()
            return frames / float(max(1, rate))
    except Exception:
        return 0.0


def resolver_audio_externo(base_dir: Path, audio_dir: Path, arquivo_externo: str) -> Path | None:
    nome = str(arquivo_externo or "").strip()
    if not nome:
        return None
    candidatos = [
        Path(nome),
        base_dir.parent / nome,
        base_dir / nome,
        audio_dir / nome,
    ]
    for cand in candidatos:
        if cand.exists() and cand.is_file():
            return cand.resolve()
    print(f"[AVISO] arquivo_externo '{nome}' nao encontrado; seguindo com audio automatico.")
    return None


def gerar_audio_cenas(
    cenas: list[dict],
    duracao_total: float,
    audio_dir: Path,
    usar_voz: bool = True,
    usar_efeito: bool = True,
) -> Path | None:
    audio_dir.mkdir(parents=True, exist_ok=True)
    trilha_final = audio_dir / "trilha_gerada.wav"
    tem_pyttsx3 = usar_voz and (importlib.util.find_spec("pyttsx3") is not None)

    tts_engine = None
    if tem_pyttsx3:
        try:
            import pyttsx3
            tts_engine = pyttsx3.init()
            tts_engine.setProperty("rate", 170)
        except Exception:
            tts_engine = None

    partes_wav: list[Path] = []
    for idx, cena in enumerate(cenas, start=1):
        ini = float(cena.get("tempo_inicio", 0.0))
        fim = float(cena.get("tempo_fim", ini + 1.0))
        trecho_dur = max(0.2, fim - ini)
        fala = str(cena.get("fala", "")).strip()
        acao = str(cena.get("acao", ""))

        fala_wav = audio_dir / f"cena_{idx:02d}_fala.wav"
        efeito_wav = audio_dir / f"cena_{idx:02d}_efeito.wav"
        bloco_wav = audio_dir / f"cena_{idx:02d}_bloco.wav"

        if usar_efeito:
            freq = 780.0 if acao == "pular_comemorar" else 520.0
            gerar_efeito_wav(efeito_wav, freq_hz=freq, duracao_seg=min(0.25, trecho_dur), volume=0.18)
        else:
            gerar_silencio_wav(efeito_wav, trecho_dur)

        gerou_fala = False
        if usar_voz and tts_engine is not None and fala:
            try:
                tts_engine.save_to_file(fala, str(fala_wav))
                tts_engine.runAndWait()
                if obter_duracao_wav(fala_wav) > 0.15:
                    gerou_fala = True
            except Exception:
                gerou_fala = False

        if not gerou_fala:
            gerar_silencio_wav(fala_wav, trecho_dur)

        if shutil.which("ffmpeg"):
            cmd_mix = [
                "ffmpeg", "-y",
                "-i", str(efeito_wav),
                "-i", str(fala_wav),
                "-filter_complex", f"[0:a][1:a]amix=inputs=2:duration=longest:dropout_transition=0,apad,atrim=duration={trecho_dur}",
                "-ac", "1", "-ar", "44100",
                str(bloco_wav),
            ]
            subprocess.run(cmd_mix, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            partes_wav.append(bloco_wav)
        else:
            partes_wav.append(efeito_wav if usar_efeito else fala_wav)

    if not partes_wav:
        return None

    if shutil.which("ffmpeg"):
        lista_txt = audio_dir / "concat_audio.txt"
        lista_txt.write_text("\n".join(f"file '{p.name}'" for p in partes_wav), encoding="utf-8")
        cmd_concat = [
            "ffmpeg", "-y",
            "-f", "concat", "-safe", "0",
            "-i", str(lista_txt),
            "-t", str(duracao_total),
            "-ac", "1", "-ar", "44100",
            str(trilha_final),
        ]
        subprocess.run(cmd_concat, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        lista_txt.unlink(missing_ok=True)
        for p in partes_wav:
            p.unlink(missing_ok=True)
        for f in audio_dir.glob("cena_*_*.wav"):
            f.unlink(missing_ok=True)
        return trilha_final

    with wave.open(str(trilha_final), "w") as out_wav:
        out_wav.setnchannels(1)
        out_wav.setsampwidth(2)
        out_wav.setframerate(44100)
        for p in partes_wav:
            if p.exists():
                with wave.open(str(p), "r") as in_wav:
                    if in_wav.getframerate() == 44100 and in_wav.getsampwidth() == 2 and in_wav.getnchannels() == 1:
                        out_wav.writeframes(in_wav.readframes(in_wav.getnframes()))
    for p in partes_wav:
        p.unlink(missing_ok=True)
    for f in audio_dir.glob("cena_*_*.wav"):
        f.unlink(missing_ok=True)
    return trilha_final


def obter_personagens(dados: dict) -> list[dict]:
    if "personagens" in dados and isinstance(dados["personagens"], list) and dados["personagens"]:
        return dados["personagens"]
    if "personagem" in dados and isinstance(dados["personagem"], dict):
        p = dict(dados["personagem"])
        p.setdefault("id", str(p.get("nome", "p1")).lower())
        return [p]
    raise KeyError("O roteiro JSON precisa conter 'personagens' (lista) ou 'personagem' (objeto).")


def desenhar_ceu(img: Image.Image, cor_topo: list[int], cor_baixo: list[int], altura_horizonte: int) -> None:
    largura, _ = img.size
    draw = ImageDraw.Draw(img)
    for y in range(altura_horizonte):
        t = y / max(1, altura_horizonte - 1)
        cor = lerp_cor(cor_topo, cor_baixo, t)
        draw.line([(0, y), (largura, y)], fill=cor)


def desenhar_nuvem(draw: ImageDraw.ImageDraw, cx: float, cy: float, escala: float = 1.0) -> None:
    r = 14 * escala
    cor_nuvem = (250, 252, 255)
    draw.ellipse([cx - 24 * escala, cy - 4 * escala, cx + 24 * escala, cy + 16 * escala], fill=cor_nuvem)
    draw.ellipse([cx - 16 * escala, cy - r, cx + 4 * escala, cy + 12 * escala], fill=cor_nuvem)
    draw.ellipse([cx - 2 * escala, cy - r * 1.15, cx + 18 * escala, cy + 12 * escala], fill=cor_nuvem)


def desenhar_arvore(draw: ImageDraw.ImageDraw, base_x: float, base_y: float, escala: float = 1.0) -> None:
    tronco_w = 14 * escala
    tronco_h = 56 * escala
    draw.rectangle(
        [base_x - tronco_w / 2, base_y - tronco_h, base_x + tronco_w / 2, base_y],
        fill=(108, 66, 38),
    )
    copa_y = base_y - tronco_h
    draw.ellipse([base_x - 36 * escala, copa_y - 26 * escala, base_x + 36 * escala, copa_y + 12 * escala], fill=(34, 118, 52))
    draw.ellipse([base_x - 26 * escala, copa_y - 42 * escala, base_x + 26 * escala, copa_y - 4 * escala], fill=(48, 148, 66))
    draw.ellipse([base_x - 14 * escala, copa_y - 52 * escala, base_x + 14 * escala, copa_y - 18 * escala], fill=(68, 174, 80))


def desenhar_flor(draw: ImageDraw.ImageDraw, x: float, y: float, cor_petala: tuple[int, int, int]) -> None:
    draw.line([(x, y), (x, y + 7)], fill=(30, 110, 45), width=2)
    for dx, dy in ((-3, -2), (3, -2), (-2, 2), (2, 2)):
        draw.ellipse([x + dx - 2, y + dy - 2, x + dx + 2, y + dy + 2], fill=cor_petala)
    draw.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 220, 60))


def desenhar_cenario_roteiro(
    draw: ImageDraw.ImageDraw,
    largura: int,
    altura: int,
    horizonte: int,
    cor_chao: tuple[int, int, int],
    cenario_cfg: dict,
    tempo_atual: float,
) -> None:
    mostrar_sol = bool(cenario_cfg.get("sol", False))
    mostrar_nuvens = bool(cenario_cfg.get("nuvens", False))
    mostrar_lago = bool(cenario_cfg.get("lago", False))
    mostrar_flores = bool(cenario_cfg.get("flores", False))
    mostrar_duas_arvores = bool(cenario_cfg.get("duas_arvores", False))

    if mostrar_sol:
        sol_x, sol_y = 95, 58
        draw.ellipse([sol_x - 34, sol_y - 34, sol_x + 34, sol_y + 34], fill=(255, 232, 145))
        draw.ellipse([sol_x - 24, sol_y - 24, sol_x + 24, sol_y + 24], fill=(255, 210, 64))

    if mostrar_nuvens:
        nuvem1_x = ((170 + tempo_atual * 14) % (largura + 120)) - 60
        nuvem2_x = ((430 + tempo_atual * 10) % (largura + 120)) - 60
        desenhar_nuvem(draw, nuvem1_x, 54, escala=1.0)
        desenhar_nuvem(draw, nuvem2_x, 76, escala=0.85)

    draw.rectangle([0, horizonte, largura, altura], fill=cor_chao)
    draw.line([(0, horizonte), (largura, horizonte)], fill=(95, 185, 95), width=2)

    if mostrar_lago:
        lago_x0 = largura * 0.31
        lago_x1 = largura * 0.69
        lago_y0 = horizonte + 12
        lago_y1 = horizonte + 62
        draw.ellipse([lago_x0 - 8, lago_y0 - 4, lago_x1 + 8, lago_y1 + 4], fill=(82, 152, 86))
        draw.ellipse([lago_x0, lago_y0, lago_x1, lago_y1], fill=(54, 152, 225))
        draw.ellipse([lago_x0 + 18, lago_y0 + 8, lago_x1 - 18, lago_y1 - 8], fill=(88, 184, 245))

        onda_shift = math.sin(tempo_atual * 4.0) * 8.0
        centro_lago_x = (lago_x0 + lago_x1) / 2.0
        centro_lago_y = (lago_y0 + lago_y1) / 2.0
        draw.line(
            [(centro_lago_x - 36 + onda_shift, centro_lago_y - 4), (centro_lago_x + 12 + onda_shift, centro_lago_y - 4)],
            fill=(210, 245, 255),
            width=2,
        )
        draw.line(
            [(centro_lago_x - 16 - onda_shift, centro_lago_y + 8), (centro_lago_x + 34 - onda_shift, centro_lago_y + 8)],
            fill=(210, 245, 255),
            width=2,
        )

    if mostrar_duas_arvores:
        desenhar_arvore(draw, base_x=68, base_y=horizonte + 16, escala=1.05)
        desenhar_arvore(draw, base_x=largura - 68, base_y=horizonte + 16, escala=1.05)

    if mostrar_flores:
        cores_flores = [
            (255, 95, 145),
            (255, 235, 95),
            (215, 130, 255),
            (255, 155, 90),
        ]
        pos_flores = [
            (165, horizonte + 36),
            (182, horizonte + 54),
            (218, horizonte + 22),
            (422, horizonte + 24),
            (456, horizonte + 48),
            (478, horizonte + 32),
            (295, horizonte + 68),
            (345, horizonte + 72),
        ]
        for i, (fx, fy) in enumerate(pos_flores):
            desenhar_flor(draw, fx, fy, cores_flores[i % len(cores_flores)])


def desenhar_elementos_roteiro(
    draw: ImageDraw.ImageDraw,
    elementos: list[dict],
    largura: int,
    tempo_atual: float,
) -> None:
    for elem in elementos:
        mov = str(elem.get("movimento", "estatico"))
        vel_x = float(elem.get("velocidade_x", 100.0))
        x_base = float(elem.get("x_base", 0.0))
        y_base = float(elem.get("y_base", 50.0))
        amp_y = float(elem.get("amplitude_y", 0.0))
        freq_y = float(elem.get("frequencia_y", 3.0))

        if mov == "cruzar_x":
            cx = ((x_base + tempo_atual * vel_x) % (largura + 160)) - 80
            cy = y_base + math.sin(tempo_atual * freq_y) * amp_y
        elif mov == "flutuar":
            cx = x_base + math.cos(tempo_atual * 1.5) * 6.0
            cy = y_base + math.sin(tempo_atual * freq_y) * max(2.0, amp_y)
        else:
            cx = x_base
            cy = y_base

        for parte in elem.get("partes", []):
            tipo = str(parte.get("tipo", ""))
            cor = tuple(parte.get("cor", [255, 255, 255]))
            if tipo == "poligono":
                pts = [(cx + float(px), cy + float(py)) for px, py in parte.get("pontos", [])]
                if len(pts) >= 3:
                    draw.polygon(pts, fill=cor)
            elif tipo == "retangulo":
                x0 = cx + float(parte.get("x", 0.0))
                y0 = cy + float(parte.get("y", 0.0))
                x1 = x0 + float(parte.get("w", 10.0))
                y1 = y0 + float(parte.get("h", 10.0))
                draw.rectangle([x0, y0, x1, y1], fill=cor)
            elif tipo == "elipse":
                x0 = cx + float(parte.get("x", 0.0))
                y0 = cy + float(parte.get("y", 0.0))
                x1 = x0 + float(parte.get("w", 10.0))
                y1 = y0 + float(parte.get("h", 10.0))
                draw.ellipse([x0, y0, x1, y1], fill=cor)
            elif tipo == "linha":
                x0 = cx + float(parte.get("x0", 0.0))
                y0 = cy + float(parte.get("y0", 0.0))
                x1 = cx + float(parte.get("x1", 10.0))
                y1 = cy + float(parte.get("y1", 0.0))
                larg_linha = int(parte.get("largura", 2))
                draw.line([(x0, y0), (x1, y1)], fill=cor, width=larg_linha)


def desenhar_personagem_anime(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    cor_cabelo: tuple[int, int, int],
    cor_roupa: tuple[int, int, int],
    cor_detalhe: tuple[int, int, int],
    fase_passo: float,
    aceno: float,
) -> None:
    draw.ellipse([x - 24, y + 36, x + 24, y + 48], fill=(15, 18, 30))

    balanco_perna = math.sin(fase_passo) * 10
    draw.line([(x - 8, y + 12), (x - 10 - balanco_perna, y + 40)], fill=cor_detalhe, width=5)
    draw.line([(x + 8, y + 12), (x + 10 + balanco_perna, y + 40)], fill=cor_detalhe, width=5)

    draw.rounded_rectangle([x - 16, y - 16, x + 16, y + 14], radius=6, fill=cor_roupa)
    draw.polygon([(x - 6, y - 16), (x + 6, y - 16), (x, y - 2)], fill=cor_detalhe)

    draw.line([(x - 16, y - 10), (x - 28, y + 6)], fill=cor_roupa, width=5)
    ang_aceno = math.sin(aceno * 10.0) * 0.65
    mao_x = x + 20 + math.cos(ang_aceno) * 14
    mao_y = y - 8 - abs(math.sin(ang_aceno)) * 18
    draw.line([(x + 16, y - 10), (mao_x, mao_y)], fill=cor_roupa, width=5)
    draw.ellipse([mao_x - 4, mao_y - 4, mao_x + 4, mao_y + 4], fill=(255, 214, 185))

    cabeca_y = y - 34
    draw.ellipse([x - 17, cabeca_y - 17, x + 17, cabeca_y + 17], fill=(255, 214, 185))

    draw.ellipse([x - 9, cabeca_y - 4, x - 3, cabeca_y + 5], fill=(25, 28, 45))
    draw.ellipse([x + 3, cabeca_y - 4, x + 9, cabeca_y + 5], fill=(25, 28, 45))
    draw.ellipse([x - 8, cabeca_y - 3, x - 6, cabeca_y - 1], fill=(255, 255, 255))
    draw.ellipse([x + 4, cabeca_y - 3, x + 6, cabeca_y - 1], fill=(255, 255, 255))

    draw.pieslice([x - 19, cabeca_y - 22, x + 19, cabeca_y + 6], start=180, end=360, fill=cor_cabelo)
    for dx in (-12, -4, 4, 12):
        draw.polygon(
            [(x + dx - 4, cabeca_y - 8), (x + dx + 4, cabeca_y - 8), (x + dx, cabeca_y + 4)],
            fill=cor_cabelo,
        )
    draw.rectangle([x - 19, cabeca_y - 6, x - 14, cabeca_y + 12], fill=cor_cabelo)
    draw.rectangle([x + 14, cabeca_y - 6, x + 19, cabeca_y + 12], fill=cor_cabelo)


def renderizar_projeto(roteiro_path: Path, base_dir: Path, frames_dir: Path, output_dir: Path) -> None:
    dados = json.loads(roteiro_path.read_text(encoding="utf-8"))
    largura, altura = dados["resolucao"]
    fps = int(dados["fps"])
    duracao = float(dados["duracao_seg"])
    total_frames = int(fps * duracao)

    frames_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)
    audio_dir = output_dir / "audio"

    def resolver_caminho_asset(arq: str) -> Path:
        caminho = Path(arq)
        if caminho.is_absolute():
            return caminho
        partes = caminho.parts
        if partes and partes[0].lower() == "assets":
            return base_dir.parent / caminho
        return base_dir / caminho
    
    cache_imagens_cenario: dict[tuple[str, int, int], Image.Image] = {}

    def carregar_imagem_cenario(chave_campo: str, larg_alvo: int, alt_alvo: int) -> Image.Image | None:
        arq = str(cenario_cfg.get(chave_campo, "") or "").strip()
        if not arq or larg_alvo <= 0 or alt_alvo <= 0:
            return None

        caminho = resolver_caminho_asset(arq)
        if not caminho.exists() or not caminho.is_file():
            emitir_aviso_unico(
                f"cenario_img_nao_encontrada_{chave_campo}",
                f"[AVISO] '{chave_campo}' configurado, mas imagem nao encontrada em: {caminho}",
            )
            return None

        chave_cache = (str(caminho.resolve()), larg_alvo, alt_alvo)
        if chave_cache not in cache_imagens_cenario:
            try:
                img_orig = Image.open(caminho).convert("RGBA")
                cache_imagens_cenario[chave_cache] = img_orig.resize(
                    (larg_alvo, alt_alvo),
                    Image.Resampling.LANCZOS,
                )
            except Exception as exc:
                emitir_aviso_unico(
                    f"cenario_img_erro_{chave_campo}",
                    f"[AVISO] Falha ao carregar '{chave_campo}' ({caminho}): {exc}",
                )
                return None

        return cache_imagens_cenario[chave_cache]

    for antigo in frames_dir.glob("frame_*.png"):
        antigo.unlink()

    horizonte = int(altura * 0.66)
    cenario_cfg = dados.get("cenario", {})
    elementos = dados.get("elementos", [])
    personagens = obter_personagens(dados)
    por_id = {str(p.get("id", p.get("nome", idx))): p for idx, p in enumerate(personagens)}
    cenas = dados["cenas"]

    cfg_sprite_global = dados.get("sprite_svg", {})
    cache_sprites_svg: dict[tuple[str, int | None, int | None], Image.Image] = {}
    cache_sheets_svg: dict[tuple[str, float, float, int, int, int | None, int | None], list[Image.Image]] = {}

    avisos_emitidos: set[tuple[str, str]] = set()

    def emitir_aviso_unico(codigo: str, mensagem: str) -> None:
        chave_aviso = (codigo, mensagem)
        if chave_aviso not in avisos_emitidos:
            avisos_emitidos.add(chave_aviso)
            print(mensagem)

    def obter_sprite_svg(
        cfg: dict,
        acao_pers: str = "caminhar_e_acenar",
        frame_global: int = 0,
        offset_fase: int = 0,
    ) -> Image.Image | None:
        if not isinstance(cfg, dict) or not bool(cfg.get("ativo", False)):
            return None
        arq = str(cfg.get("arquivo_png", "")).strip()
        if not arq:
            emitir_aviso_unico("png_vazio", "[AVISO] sprite_svg ativo, mas 'arquivo_png' esta vazio.")
            return None

        caminho = resolver_caminho_asset(arq)
        if not caminho.exists():
            emitir_aviso_unico(
                "png_nao_encontrado",
                f"[AVISO] sprite_svg ativo, mas PNG nao encontrado em: {caminho}",
            )
            return None

        w = cfg.get("largura")
        h = cfg.get("altura")
        w_int = int(w) if w is not None else None
        h_int = int(h) if h is not None else None
        chave_base = str(caminho.resolve())

        ss = cfg.get("spritesheet")
        if isinstance(ss, dict) and bool(ss.get("ativa", False)):
            fw = float(ss.get("frame_largura", 157))
            fh = float(ss.get("frame_altura", 467 / 4))
            cols = max(1, int(ss.get("colunas", 4)))
            total_q = max(1, int(ss.get("total_quadros", 19)))
            chave_sheet = (chave_base, fw, fh, cols, total_q, w_int, h_int)

            if chave_sheet not in cache_sheets_svg:
                try:
                    cache_sheets_svg[chave_sheet] = spritesheet_para_svg_e_pillow(
                        caminho_png=caminho,
                        frame_largura=fw,
                        frame_altura=fh,
                        colunas=cols,
                        total_quadros=total_q,
                        largura_saida=w_int,
                        altura_saida=h_int,
                    )
                except Exception as exc:
                    emitir_aviso_unico(
                        "erro_sheet_svg",
                        f"[AVISO] Falha ao converter spritesheet '{caminho}' via SVG: {exc}",
                    )
                    return None

            quadros = cache_sheets_svg[chave_sheet]
            if not quadros:
                emitir_aviso_unico(
                    "sheet_vazia",
                    "[AVISO] 'vtracer' ou 'cairosvg' nao disponivel para spritesheet; usando desenho padrao.",
                )
                return None

            frames_map = ss.get("frames", {})
            if not isinstance(frames_map, dict):
                frames_map = {}

            lista_frames = (
                frames_map.get(acao_pers)
                or frames_map.get("padrao")
                or list(range(len(quadros)))
            )
            if not isinstance(lista_frames, list) or not lista_frames:
                lista_frames = [0]

            passo = max(1, int(ss.get("passo_animacao", 2)))
            pos_seq = (frame_global // passo + offset_fase) % len(lista_frames)
            idx_quadro = int(lista_frames[pos_seq])
            return quadros[idx_quadro % len(quadros)]

        chave_img = (chave_base, w_int, h_int)
        if chave_img not in cache_sprites_svg:
            try:
                convertida = png_para_svg_e_pillow(caminho, w_int, h_int)
                if convertida is None:
                    return None
                cache_sprites_svg[chave_img] = convertida
            except Exception as exc:
                emitir_aviso_unico(
                    "erro_png_svg",
                    f"[AVISO] Falha ao converter '{caminho}' via SVG: {exc}",
                )
                return None
        return cache_sprites_svg[chave_img]

    for idx in range(total_frames):
        t = idx / max(1, total_frames - 1)
        tempo_atual = idx / fps

        img = Image.new("RGB", (largura, altura), (0, 0, 0))
        desenhar_ceu(img, dados["fundo"]["ceu_topo"], dados["fundo"]["ceu_baixo"], horizonte)

        img = Image.new("RGB", (largura, altura), (0, 0, 0))

        img_fundo = carregar_imagem_cenario("imagem_fundo", largura, horizonte)
        if img_fundo is not None:
            fundo_base = img.convert("RGBA")
            fundo_base.paste(img_fundo, (0, 0), img_fundo)
            img = fundo_base.convert("RGB")
        else:
            desenhar_ceu(img, dados["fundo"]["ceu_topo"], dados["fundo"]["ceu_baixo"], horizonte)

        draw = ImageDraw.Draw(img)
        desenhar_cenario_roteiro(
            draw=draw,
            largura=largura,
            altura=altura,
            horizonte=horizonte,
            cor_chao=tuple(dados["fundo"]["chao"]),
            cenario_cfg=cenario_cfg,
            tempo_atual=tempo_atual,
        )

        img_chao = carregar_imagem_cenario("imagem_chao", largura, altura - horizonte)
        if img_chao is not None:
            chao_base = img.convert("RGBA")
            chao_base.paste(img_chao, (0, horizonte), img_chao)
            img = chao_base.convert("RGB")
        desenhar_cenario_roteiro(
            draw=draw,
            largura=largura,
            altura=altura,
            horizonte=horizonte,
            cor_chao=tuple(dados["fundo"]["chao"]),
            cenario_cfg=cenario_cfg,
            tempo_atual=tempo_atual,
        )

        if elementos:
            desenhar_elementos_roteiro(
                draw=draw,
                elementos=elementos,
                largura=largura,
                tempo_atual=tempo_atual,
            )

        cena_ativa = cenas[-1]
        for cena in cenas:
            if cena["tempo_inicio"] <= tempo_atual < cena["tempo_fim"]:
                cena_ativa = cena
                break

        frame_rgba = img.convert("RGBA")
        draw_rgba = ImageDraw.Draw(frame_rgba)

        for p_idx, pers in enumerate(personagens):
            x = lerp(float(pers["pos_x_inicial"]), float(pers["pos_x_final"]), t)
            y_base = float(pers["pos_y_base"])

            acoes_cena = cena_ativa.get("acoes", {})
            acao_pers = acoes_cena.get(str(pers.get("id", "")), cena_ativa.get("acao", "caminhar_e_acenar"))

            if acao_pers == "pular_comemorar":
                progresso_pulo = (tempo_atual - cena_ativa["tempo_inicio"]) / max(
                    0.01, cena_ativa["tempo_fim"] - cena_ativa["tempo_inicio"]
                )
                salto = abs(math.sin(progresso_pulo * math.pi * 2)) * 28.0
                y = y_base - salto
                aceno = 1.0
            else:
                bob = abs(math.sin(idx * 0.55 + p_idx)) * 5.0
                y = y_base - bob
                aceno = 0.6

            usar_na_cena = cena_ativa.get("usar_sprite_svg", True)
            cfg_pers = pers.get("sprite_svg")
            cfg_efetiva = cfg_pers if isinstance(cfg_pers, dict) else cfg_sprite_global
            sprite_obj = (
                obter_sprite_svg(
                    cfg=cfg_efetiva,
                    acao_pers=str(acao_pers),
                    frame_global=idx,
                    offset_fase=p_idx,
                )
                if bool(usar_na_cena)
                else None
            )

            if sprite_obj is not None:
                dest_x = int(x - sprite_obj.width / 2)
                dest_y = int((y + 40) - sprite_obj.height)
                frame_rgba.paste(sprite_obj, (dest_x, dest_y), sprite_obj)
            else:
                desenhar_personagem_anime(
                    draw=draw_rgba,
                    x=x,
                    y=y,
                    cor_cabelo=tuple(pers["cor_cabelo"]),
                    cor_roupa=tuple(pers["cor_roupa"]),
                    cor_detalhe=tuple(pers["cor_detalhe"]),
                    fase_passo=idx * 0.65 + p_idx,
                    aceno=aceno,
                )

        img = frame_rgba.convert("RGB")
        draw = ImageDraw.Draw(img)

        quem_fala_id = str(cena_ativa.get("quem_fala", ""))
        falante = por_id.get(quem_fala_id, personagens[0])
        nome_falante = str(falante.get("nome", "Personagem"))

        draw.rectangle([24, altura - 48, largura - 24, altura - 14], fill=(18, 22, 36), outline=(255, 78, 128), width=1)
        draw.text((36, altura - 38), f"[{nome_falante}] {cena_ativa['fala']}", fill=(255, 255, 255))

        frame_path = frames_dir / f"frame_{idx:04d}.png"
        img.save(frame_path)
        
    nome_base = roteiro_path.stem
    gif_path = output_dir / f"{nome_base}.gif"
    imagens = [Image.open(p) for p in sorted(frames_dir.glob("frame_*.png"))]
    if imagens:
        duracao_ms = int(1000 / fps)
        imagens[0].save(
            gif_path,
            save_all=True,
            append_images=imagens[1:],
            duration=duracao_ms,
            loop=0,
        )
        print(f"[OK] GIF gerado em: {gif_path}")

    audio_cfg = dados.get("audio", {})
    gerar_som = bool(audio_cfg.get("gerar_som_automatico", True))
    usar_voz = bool(audio_cfg.get("usar_voz", True))
    usar_efeito = bool(audio_cfg.get("usar_efeito", True))
    arquivo_externo = str(audio_cfg.get("arquivo_externo", ""))
    volume = float(audio_cfg.get("volume", 1.0))

    trilha_audio = resolver_audio_externo(base_dir, audio_dir, arquivo_externo)
    if trilha_audio is None and gerar_som:
        trilha_audio = gerar_audio_cenas(
            cenas=cenas,
            duracao_total=duracao,
            audio_dir=audio_dir,
            usar_voz=usar_voz,
            usar_efeito=usar_efeito,
        )

    mp4_path = output_dir / f"{nome_base}.mp4"
    if shutil.which("ffmpeg"):
        cmd = [
            "ffmpeg",
            "-y",
            "-framerate",
            str(fps),
            "-i",
            str(frames_dir / "frame_%04d.png"),
        ]
        if trilha_audio is not None and trilha_audio.exists():
            cmd.extend([
                "-i",
                str(trilha_audio),
                "-filter:a",
                f"volume={volume}",
                "-t",
                str(duracao),
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
            ])
            print(f"[OK] Audio embutido de: {trilha_audio}")
        else:
            cmd.extend([
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
            ])

        cmd.append(str(mp4_path))
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print(f"[OK] MP4 com som gerado em: {mp4_path}")
    else:
        print("[AVISO] ffmpeg nao encontrado; GIF gerado com sucesso e MP4 ignorado.")


if __name__ == "__main__":
    base = Path(__file__).resolve().parent
    output_dir = base / "output"
    renderizar_projeto(
        base / "roteiros/roteiro_campo_aberto_sem_lago_svg.json",
        base,
        output_dir / "frames",
        output_dir,
    )
EOF


# 4. Script auxiliar (.sh) para gerar/editar o roteiro JSON a qualquer momento
cat <<'EOF' > construir_roteiro.sh
#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Uso: $0 <caminho/do/roteiro.json> [pasta_do_projeto]"
  exit 1
fi

JSON_ORIGEM="$1"
SRC_PATH="${BASH_SOURCE[0]:-$0}"
SCRIPT_DIR="$(cd "$(dirname "$SRC_PATH")" && pwd)"
PROJECT_DIR="$(cd "${2:-$SCRIPT_DIR}" && pwd)"
DESTINO_JSON="${PROJECT_DIR}/roteiro_hello_anime.json"

if [ ! -f "$JSON_ORIGEM" ]; then
  echo "[ERRO] Arquivo JSON nao encontrado: $JSON_ORIGEM"
  exit 1
fi

PYTHON_BIN=""
for cand in python python3 py "/c/Python313/python.exe" "/c/Python312/python.exe" "/c/Python311/python.exe" "/c/Python310/python.exe"; do
  if command -v "$cand" >/dev/null 2>&1; then
    if "$cand" -c "import sys" >/dev/null 2>&1; then
      PYTHON_BIN="$cand"
      break
    fi
  fi
done

if [ -z "$PYTHON_BIN" ]; then
  echo "[ERRO] Nenhum interpretador Python real encontrado."
  exit 1
fi

mkdir -p "$PROJECT_DIR"
cp "$JSON_ORIGEM" "$DESTINO_JSON"
echo "[OK] Roteiro aplicado em: $DESTINO_JSON"

"$PYTHON_BIN" "${PROJECT_DIR}/animar.py"
EOF

chmod +x construir_roteiro.sh

# 3. Verificacao e execucao do primeiro build
"$PYTHON_BIN" - <<'PYEOF'
import importlib.util
import sys

if importlib.util.find_spec("PIL") is None:
    print("[ERRO] Biblioteca 'Pillow' nao encontrada. Instale com: pip install pillow")
    sys.exit(1)
PYEOF

"$PYTHON_BIN" animar.py
echo "[CONCLUIDO] Projeto montado em: $(pwd)"