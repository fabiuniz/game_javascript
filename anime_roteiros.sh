#!/usr/bin/env bash
ROTEIRO_DIR="${1:-roteiros}"
mkdir -p "${ROTEIRO_DIR}"
cd ${ROTEIRO_DIR}

cat <<'EOF' > prompt.txt

Atue como um artista especialista em pixel art retrô/16-bit e assets de jogo.
Use a imagem `.png` anexada no contexto como referência visual de estrutura, composição, pose, silhueta e nível de detalhe, aplicando a solicitação e o contexto fornecidos no prompt.

Regras obrigatórias:
1. Proporção e dimensões: siga a proporção e as dimensões indicadas na instrução ou no arquivo de referência, sem distorcer ou espremer o desenho.
2. Estilo e legibilidade: pixel art nítida, com formas claras, contraste definido e cores coerentes com o tema/ambiente pedido; evite borrões ou microdetalhes difusos.
3. Modo de cor e formato: RGB, `.png`, sem texto ou marcas d'água (e sem canal alfa/transparência quando o modo RGB for exigido).
4. Retorne a imagem final gerada para salvamento em disco.
5. Se a imagem for uma sprite com varios frames considere a imagem de referencia de acordo cada sprite.

----------------------------
Metadados da imagem:
Imagem (alvo): {{TARGET_FILE}} | dimensões={{TARGET_W}}x{{TARGET_H}} | modo={{TARGET_MODE}} | formato={{TARGET_FORMAT}}
Imagem (referência): {{REF_FILE}} | dimensões={{REF_W}}x{{REF_H}} | modo={{REF_MODE}} | formato={{REF_FORMAT}}

Papel: Especialista em pixel art 16-bit e assets de jogo.

Objetivo:
Gerar um novo personagem aplicando as características visuais de {{REF_FILE}} sobre a estrutura de {{TARGET_FILE}}, de acordo com {{EXTRA_CONTEXT}}.

Regras obrigatórias:
1. Dimensões e proporção: priorize estritamente a proporção e o enquadramento de {{TARGET_FILE}} ({{TARGET_W}}x{{TARGET_H}}); ignore a proporção de {{REF_FILE}}.
2. Identidade e sprites: substitua o sujeito original de {{TARGET_FILE}} pela identidade de {{REF_FILE}} em todos os quadros/elementos, mantendo grade, espaçamento, poses e coerência entre sprites (incluindo variações especiais presentes em {{TARGET_FILE}}).
3. Estilo e fundo: pixel art nítida, alto contraste, sem borrões, sem texto ou marcas d'água. Respeite {{BACKGROUND_POLICY}} (ex.: transparente ou sólido).
4. Saída: gere o resultado pronto para pós-processamento determinístico ({{FINAL_W}}x{{FINAL_H}}, {{FINAL_MODE}}, {{FINAL_FORMAT}}).
----------------------------

Crie um asset em pixel art no tema [NOME DO AMBIENTE] (ex.: nuvens, vulcão, caverna de cristal, cyberpunk), usando a imagem anexada como referência visual de estrutura, composição e nível de detalhe.
  Regras obrigatórias:
  Proporção exata do arquivo: siga rigorosamente a proporção da imagem de referência (quadrada, horizontal panorâmica ou vertical estreita), sem distorcer ou espremer o desenho.
  Estilo: pixel art retrô/16-bit nítida, com cores e elementos coerentes com o ambiente [NOME DO AMBIENTE].
  Modo de cor e formato: RGB, .png, sem texto ou marcas d'água.
  Dimensões alvo: [DIMENSÃO EXATA: ex. 32x32, 765x135, 21x65, 800x323].
------------------
Crie uma grade de sprites em pixel art usando o personagem da primeira imagem como referência visual (cores, armadura, detalhes e proporções), substituindo cada sprite da segunda imagem.
Regras obrigatórias:
  Mantenha exatamente a mesma disposição em grade, alinhamento, espaçamento, posições, poses e proporções da segunda imagem.
  Adapte os efeitos (como tiros e o feixe de energia) para combinar com a paleta de cores e o estilo do personagem da primeira imagem.
  Dimensões exatas: 628x603 pixels.
  Formato: .png.
  Fundo: totalmente transparente (sem fundo preto, branco ou qualquer cor sólida).

------------------
Atue como um roteirista técnico e diretor de animação 2D programática.
Crie um roteiro completo para uma animação curta sobre: [DESCREVA AQUI A HISTÓRIA, O AMBIENTE E O QUE O PERSONAGEM FAZ].

Regras obrigatórias de saída:
1. Retorne APENAS um bloco de código JSON válido, sem explicações antes ou depois, seguindo exatamente o esquema abaixo.
2. Mantenha a resolução em [640, 360] e o fps em 12 para renderização rápida.
3. A "duracao_seg" total deve bater exatamente com o "tempo_fim" da última cena.
4. No campo "acao" de cada cena, use exclusivamente uma das ações suportadas pelo motor atual: "caminhar_e_acenar" ou "pular_comemorar" (ou sugira uma nova ação apenas se eu pedir alteração no código Python).
5. Mantenha as falas curtas (máximo de 45 caracteres por cena) para caberem na caixa de legenda sem cortar.

Esquema JSON obrigatório:
{
  "titulo": "Nome do Episódio",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 6,
  "fundo": {
    "ceu_topo": [R, G, B],
    "ceu_baixo": [R, G, B],
    "chao": [R, G, B]
  },
  "personagem": {
    "nome": "Nome",
    "cor_cabelo": [R, G, B],
    "cor_roupa": [R, G, B],
    "cor_detalhe": [R, G, B],
    "pos_x_inicial": 100,
    "pos_x_final": 500,
    "pos_y_base": 245
  },
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 3.0,
      "acao": "caminhar_e_acenar",
      "fala": "Texto curto da fala 1"
    },
    {
      "id": 2,
      "tempo_inicio": 3.0,
      "tempo_fim": 6.0,
      "acao": "pular_comemorar",
      "fala": "Texto curto da fala 2"
    }
  ]
}
EOF

cat <<'EOF' > roteiro_hello_anime.json
{
  "titulo": "Hello Anime - Aviao no Ceu via Roteiro",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 4,
  "audio": {
    "gerar_som_automatico": true,
    "usar_voz": true,
    "usar_efeito": true,
    "arquivo_externo": "",
    "volume": 1.0
  },
  "fundo": {
    "ceu_topo": [38, 92, 185],
    "ceu_baixo": [248, 178, 122],
    "chao": [52, 128, 64]
  },
  "cenario": {
    "sol": true,
    "nuvens": true,
    "lago": true,
    "flores": true,
    "duas_arvores": true
  },
  "elementos": [
    {
      "id": "aviao_1",
      "movimento": "cruzar_x",
      "velocidade_x": 140,
      "y_base": 46,
      "amplitude_y": 3,
      "partes": [
        {
          "tipo": "poligono",
          "pontos": [[-26, -2], [-38, -14], [-16, -2]],
          "cor": [255, 78, 128]
        },
        {
          "tipo": "retangulo",
          "x": -32,
          "y": -7,
          "w": 60,
          "h": 14,
          "cor": [242, 245, 250]
        },
        {
          "tipo": "poligono",
          "pontos": [[-8, 2], [8, 2], [-14, 14], [-22, 14]],
          "cor": [210, 218, 230]
        },
        {
          "tipo": "elipse",
          "x": 12,
          "y": -2,
          "w": 5,
          "h": 5,
          "cor": [45, 135, 215]
        }
      ]
    }
  ],
  "personagens": [
    {
      "id": "aoi",
      "nome": "Aoi",
      "cor_cabelo": [64, 156, 255],
      "cor_roupa": [255, 255, 255],
      "cor_detalhe": [255, 78, 128],
      "pos_x_inicial": 95,
      "pos_x_final": 185,
      "pos_y_base": 252
    },
    {
      "id": "ren",
      "nome": "Ren",
      "cor_cabelo": [255, 195, 60],
      "cor_roupa": [40, 45, 70],
      "cor_detalhe": [64, 210, 180],
      "pos_x_inicial": 545,
      "pos_x_final": 455,
      "pos_y_base": 252
    }
  ],
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 2.0,
      "quem_fala": "aoi",
      "acao": "caminhar_e_acenar",
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "caminhar_e_acenar"
      },
      "fala": "Olha o aviao cruzando o ceu!"
    },
    {
      "id": 2,
      "tempo_inicio": 2.0,
      "tempo_fim": 4.0,
      "quem_fala": "ren",
      "acao": "pular_comemorar",
      "acoes": {
        "aoi": "pular_comemorar",
        "ren": "pular_comemorar"
      },
      "fala": "Agora o roteiro controla os elementos!"
    }
  ]
}
EOF
cat <<'EOF' > roteiro_entardecer_no_lago.json
{
  "titulo": "Entardecer Dourado no Lago",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 6,
  "audio": {
    "gerar_som_automatico": true,
    "usar_voz": true,
    "usar_efeito": true,
    "arquivo_externo": "",
    "volume": 1.0
  },
  "fundo": {
    "ceu_topo": [28, 32, 74],
    "ceu_baixo": [245, 118, 86],
    "chao": [44, 112, 58]
  },
  "cenario": {
    "sol": true,
    "nuvens": true,
    "lago": true,
    "flores": true,
    "duas_arvores": true
  },
  "elementos": [
    {
      "id": "aviao_entardecer",
      "movimento": "cruzar_x",
      "x_base": 0,
      "velocidade_x": 115,
      "y_base": 52,
      "amplitude_y": 2.5,
      "frequencia_y": 2.5,
      "partes": [
        {
          "tipo": "poligono",
          "pontos": [[-26, -2], [-38, -14], [-16, -2]],
          "cor": [255, 78, 128]
        },
        {
          "tipo": "retangulo",
          "x": -32,
          "y": -7,
          "w": 60,
          "h": 14,
          "cor": [242, 245, 250]
        },
        {
          "tipo": "poligono",
          "pontos": [[-8, 2], [8, 2], [-14, 14], [-22, 14]],
          "cor": [210, 218, 230]
        }
      ]
    },
    {
      "id": "barquinho_calmo",
      "movimento": "flutuar",
      "x_base": 320,
      "y_base": 262,
      "amplitude_y": 2.0,
      "frequencia_y": 3.0,
      "partes": [
        {
          "tipo": "linha",
          "x0": 2,
          "y0": 0,
          "x1": 2,
          "y1": -18,
          "largura": 2,
          "cor": [92, 58, 33]
        },
        {
          "tipo": "poligono",
          "pontos": [[3, -17], [17, -4], [3, -4]],
          "cor": [255, 248, 232]
        },
        {
          "tipo": "poligono",
          "pontos": [[-18, 0], [18, 0], [12, 8], [-12, 8]],
          "cor": [165, 88, 42]
        }
      ]
    }
  ],
  "personagens": [
    {
      "id": "aoi",
      "nome": "Aoi",
      "cor_cabelo": [64, 156, 255],
      "cor_roupa": [255, 255, 255],
      "cor_detalhe": [255, 78, 128],
      "pos_x_inicial": 85,
      "pos_x_final": 195,
      "pos_y_base": 252
    },
    {
      "id": "ren",
      "nome": "Ren",
      "cor_cabelo": [255, 195, 60],
      "cor_roupa": [40, 45, 70],
      "cor_detalhe": [64, 210, 180],
      "pos_x_inicial": 555,
      "pos_x_final": 445,
      "pos_y_base": 252
    }
  ],
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 2.0,
      "quem_fala": "aoi",
      "acao": "caminhar_e_acenar",
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "caminhar_e_acenar"
      },
      "fala": "Olha o ceu mudando de cor!"
    },
    {
      "id": 2,
      "tempo_inicio": 2.0,
      "tempo_fim": 4.0,
      "quem_fala": "ren",
      "acao": "caminhar_e_acenar",
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "pular_comemorar"
      },
      "fala": "O barquinho esta balancando devagar!"
    },
    {
      "id": 3,
      "tempo_inicio": 4.0,
      "tempo_fim": 6.0,
      "quem_fala": "aoi",
      "acao": "pular_comemorar",
      "acoes": {
        "aoi": "pular_comemorar",
        "ren": "pular_comemorar"
      },
      "fala": "Que tarde incrivel aqui fora!"
    }
  ]
}
EOF

cat <<'EOF' > roteiro_campo_aberto_sem_lago.json
{
  "titulo": "Caminhada no Campo Aberto",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 4,
  "audio": {
    "gerar_som_automatico": true,
    "usar_voz": true,
    "usar_efeito": true,
    "arquivo_externo": "",
    "volume": 1.0
  },
  "fundo": {
    "ceu_topo": [52, 125, 215],
    "ceu_baixo": [185, 228, 250],
    "chao": [66, 148, 72]
  },
  "cenario": {
    "sol": true,
    "nuvens": true,
    "lago": false,
    "flores": true,
    "duas_arvores": true
  },
  "elementos": [
    {
      "id": "balao_ar_quente",
      "movimento": "flutuar",
      "x_base": 320,
      "y_base": 82,
      "amplitude_y": 5.0,
      "frequencia_y": 2.2,
      "partes": [
        {
          "tipo": "elipse",
          "x": -18,
          "y": -28,
          "w": 36,
          "h": 40,
          "cor": [255, 92, 112]
        },
        {
          "tipo": "retangulo",
          "x": -7,
          "y": 15,
          "w": 14,
          "h": 10,
          "cor": [132, 82, 46]
        }
      ]
    }
  ],
  "personagens": [
    {
      "id": "aoi",
      "nome": "Aoi",
      "cor_cabelo": [64, 156, 255],
      "cor_roupa": [255, 255, 255],
      "cor_detalhe": [255, 78, 128],
      "pos_x_inicial": 120,
      "pos_x_final": 270,
      "pos_y_base": 252
    },
    {
      "id": "ren",
      "nome": "Ren",
      "cor_cabelo": [255, 195, 60],
      "cor_roupa": [40, 45, 70],
      "cor_detalhe": [64, 210, 180],
      "pos_x_inicial": 520,
      "pos_x_final": 360,
      "pos_y_base": 252
    }
  ],
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 2.0,
      "quem_fala": "aoi",
      "acao": "caminhar_e_acenar",
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "caminhar_e_acenar"
      },
      "fala": "Sem lago hoje, so gramado e flores!"
    },
    {
      "id": 2,
      "tempo_inicio": 2.0,
      "tempo_fim": 4.0,
      "quem_fala": "ren",
      "acao": "pular_comemorar",
      "acoes": {
        "aoi": "pular_comemorar",
        "ren": "pular_comemorar"
      },
      "fala": "Olha o balao flutuando la em cima!"
    }
  ]
}
EOF
cat <<'EOF' > roteiro_comemoracao_dupla.json
{
  "titulo": "Festa das Flores com Tres Personagens",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 4,
  "audio": {
    "gerar_som_automatico": true,
    "usar_voz": true,
    "usar_efeito": true,
    "arquivo_externo": "",
    "volume": 1.0
  },
  "fundo": {
    "ceu_topo": [42, 104, 196],
    "ceu_baixo": [250, 192, 132],
    "chao": [50, 130, 62]
  },
  "cenario": {
    "sol": true,
    "nuvens": true,
    "lago": true,
    "flores": true,
    "duas_arvores": true
  },
  "elementos": [
    {
      "id": "barquinho_festa",
      "movimento": "flutuar",
      "x_base": 320,
      "y_base": 262,
      "amplitude_y": 2.5,
      "frequencia_y": 4.0,
      "partes": [
        {
          "tipo": "poligono",
          "pontos": [[-18, 0], [18, 0], [12, 8], [-12, 8]],
          "cor": [165, 88, 42]
        },
        {
          "tipo": "poligono",
          "pontos": [[2, -18], [16, -4], [2, -4]],
          "cor": [255, 220, 95]
        }
      ]
    }
  ],
  "personagens": [
    {
      "id": "aoi",
      "nome": "Aoi",
      "cor_cabelo": [64, 156, 255],
      "cor_roupa": [255, 255, 255],
      "cor_detalhe": [255, 78, 128],
      "pos_x_inicial": 70,
      "pos_x_final": 150,
      "pos_y_base": 252
    },
    {
      "id": "ren",
      "nome": "Ren",
      "cor_cabelo": [255, 195, 60],
      "cor_roupa": [40, 45, 70],
      "cor_detalhe": [64, 210, 180],
      "pos_x_inicial": 240,
      "pos_x_final": 210,
      "pos_y_base": 254
    },
    {
      "id": "mika",
      "nome": "Mika",
      "cor_cabelo": [195, 95, 245],
      "cor_roupa": [255, 245, 250],
      "cor_detalhe": [255, 165, 60],
      "pos_x_inicial": 570,
      "pos_x_final": 475,
      "pos_y_base": 252
    }
  ],
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 2.0,
      "quem_fala": "mika",
      "acao": "caminhar_e_acenar",
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "pular_comemorar",
        "mika": "caminhar_e_acenar"
      },
      "fala": "Cheguei para celebrar com voces!"
    },
    {
      "id": 2,
      "tempo_inicio": 2.0,
      "tempo_fim": 4.0,
      "quem_fala": "aoi",
      "acao": "pular_comemorar",
      "acoes": {
        "aoi": "pular_comemorar",
        "ren": "pular_comemorar",
        "mika": "pular_comemorar"
      },
      "fala": "Todo mundo pulando junto na cena!"
    }
  ]
}
EOF
cat <<'EOF' > roteiro_campo_aberto_sem_lago_svg.json
{
  "titulo": "Caminhada no Campo Aberto",
  "resolucao": [640, 360],
  "fps": 12,
  "duracao_seg": 4,
  "audio": {
    "gerar_som_automatico": true,
    "usar_voz": true,
    "usar_efeito": true,
    "arquivo_externo": "",
    "volume": 1.0
  },
  "fundo": {
    "ceu_topo": [52, 125, 215],
    "ceu_baixo": [185, 228, 250],
    "chao": [66, 148, 72]
  },
  "cenario": {
    "sol": true,
    "nuvens": true,
    "lago": false,
    "flores": true,
    "duas_arvores": true,
    "imagem_fundo": "assets/images/floresta.png",
    "imagem_chao": "assets/images/chao.png"
  },
  "sprite_svg": {
    "ativo": false,
    "arquivo_png": "assets/images/person.png",
    "largura": 64,
    "altura": 84
  },
  "elementos": [
    {
      "id": "balao_ar_quente",
      "movimento": "flutuar",
      "x_base": 320,
      "y_base": 82,
      "amplitude_y": 5.0,
      "frequencia_y": 2.2,
      "partes": [
        {
          "tipo": "elipse",
          "x": -18,
          "y": -28,
          "w": 36,
          "h": 40,
          "cor": [255, 92, 112]
        },
        {
          "tipo": "retangulo",
          "x": -7,
          "y": 15,
          "w": 14,
          "h": 10,
          "cor": [132, 82, 46]
        }
      ]
    }
  ],
  "personagens": [
    {
      "id": "aoi",
      "nome": "Aoi",
      "cor_cabelo": [64, 156, 255],
      "cor_roupa": [255, 255, 255],
      "cor_detalhe": [255, 78, 128],
      "pos_x_inicial": 120,
      "pos_x_final": 270,
      "pos_y_base": 252,
      "sprite_svg": {
        "ativo": true,
        "arquivo_png": "assets/images/person.png",
        "largura": 64,
        "altura": 84,
        "spritesheet": {
          "ativa": true,
          "frame_largura": 157,
          "frame_altura": 116.75,
          "colunas": 4,
          "total_quadros": 19,
          "passo_animacao": 2,
          "frames": {
            "caminhar_e_acenar": [9, 6, 7],
            "pular_comemorar": [17, 8, 16],
            "padrao": [2]
          }
        }
      }
    },
    {
      "id": "ren",
      "nome": "Ren",
      "cor_cabelo": [255, 195, 60],
      "cor_roupa": [40, 45, 70],
      "cor_detalhe": [64, 210, 180],
      "pos_x_inicial": 520,
      "pos_x_final": 360,
      "pos_y_base": 252,
      "sprite_svg": {
        "ativo": false
      }
    }
  ],
  "cenas": [
    {
      "id": 1,
      "tempo_inicio": 0.0,
      "tempo_fim": 2.0,
      "quem_fala": "aoi",
      "acao": "caminhar_e_acenar",
      "usar_sprite_svg": false,
      "acoes": {
        "aoi": "caminhar_e_acenar",
        "ren": "caminhar_e_acenar"
      },
      "fala": "Sem lago hoje, so gramado e flores!"
    },
    {
      "id": 2,
      "tempo_inicio": 2.0,
      "tempo_fim": 4.0,
      "quem_fala": "ren",
      "acao": "pular_comemorar",
      "usar_sprite_svg": true,
      "acoes": {
        "aoi": "pular_comemorar",
        "ren": "pular_comemorar"
      },
      "fala": "Olha o balao flutuando la em cima!"
    }
  ]
}

EOF