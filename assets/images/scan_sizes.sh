#!/usr/bin/env bash
set -eo pipefail
export GIT_PS1_SHOWCONFLICTSTATE=""

PASTA_PNG="${1:-.}"

if [ ! -d "$PASTA_PNG" ]; then
  echo "[ERRO] Pasta nao encontrada: $PASTA_PNG"
  return 1 2>/dev/null || exit 1
fi

shopt -s nullglob nocaseglob
arquivos=("$PASTA_PNG"/*.png)
shopt -u nullglob nocaseglob

if [ "${#arquivos[@]}" -eq 0 ]; then
  echo "[AVISO] Nenhum arquivo .png encontrado em: $PASTA_PNG"
  exit 0
fi

PYTHON_BIN=""
for cand in python python3 py "/c/Python313/python.exe" "/c/Python312/python.exe" "/c/Python311/python.exe" "/c/Python310/python.exe"; do
  if command -v "$cand" >/dev/null 2>&1; then
    if "$cand" -c "from PIL import Image" >/dev/null 2>&1; then
      PYTHON_BIN="$cand"
      break
    fi
  fi
done

if [ -n "$PYTHON_BIN" ]; then
  "$PYTHON_BIN" - "${arquivos[@]}" <<'EOF'
import sys
from pathlib import Path
from PIL import Image

for arg in sys.argv[1:]:
    p = Path(arg)
    try:
        with Image.open(p) as img:
            largura, altura = img.size
            print(f"{p.name}: {largura}x{altura} ({img.mode})")
    except Exception as exc:
        print(f"{p.name}: [ERRO] {exc}")
EOF
  exit 0
fi

# Fallback 1: ffprobe (se ffmpeg/ffprobe estiver no PATH)
if command -v ffprobe >/dev/null 2>&1; then
  for arq in "${arquivos[@]}"; do
    res=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$arq" 2>/dev/null || true)
    echo "$(basename "$arq"): ${res:-erro}"
  done
  exit 0
fi

# Fallback 2: utilitario 'file' (comum no Git Bash / Linux)
if command -v file >/dev/null 2>&1; then
  for arq in "${arquivos[@]}"; do
    echo "$(basename "$arq"): $(file -b "$arq")"
  done
  exit 0
fi

echo "[ERRO] Nenhuma ferramenta encontrada para ler PNG (Pillow, ffprobe ou file)."
exit 1