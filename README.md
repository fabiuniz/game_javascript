<!--
Label: 🎮 Jogo JS (JavaScript)
Description: 🌍 Descrição de um projeto de jogo baseado em JavaScript.
technical_requirement: JavaScript, HTML, CSS, Git, Game Development, Algorithms, Frontend, Web.
skills: Lógica de Programação, Resolução de Problemas, Pensamento Crítico e Análise.
professions: Desenvolvedor(a) Front-End, Desenvolvedor(a) Full Stack.
Tags: Dev
path_hook: hookfigma.hook8
-->

# 🎮 Megaman Runner — Aprenda Programação Criando um Jogo em JS!

> **O segredo para aprender a programar:** não tente decorar tudo de uma vez. Quebre o jogo, mude números, veja o que acontece na tela e descubra por que funcionou (ou por que quebrou!).

Este projeto é um protótipo de jogo de plataforma em **HTML, CSS e JavaScript puro** (sem frameworks pesados). Ele foi feito para você enxergar na prática como **variáveis, funções, loops, condições (`if/else`) e classes** dão vida a um personagem que anda, pula, sobe escadas, atira e enfrenta inimigos.

👉 **[Clique aqui para jogar direto no navegador](https://fabiuniz.github.io/game_javascript/index.html)**

![Screenshot do jogo](assets/images/screenshot.png)

---

## 🕹️ Controles

* **Andar:** `←` e `→` (setas do teclado)
* **Subir / descer escada:** `↑` e `↓`
* **Pular:** `J`
* **Atirar:** `S`
* **Reiniciar no Game Over:** `R` (ou aguarde alguns segundos)
* **Extra:** também funciona com botões na tela e controle/joystick (`Gamepad API`)!

---

## 🚀 Como rodar no seu computador

1. **Baixe ou clone o projeto:**

   git clone https://github.com/fabiuniz/game_javascript.git

2. **Abra o `index.html` no navegador:**
   * Dica: use o **VS Code** com a extensão **Live Server** (ou rode um servidor local simples) para evitar bloqueios do navegador ao carregar imagens.
3. **Abra o Console do navegador (`F12` ou `Ctrl+Shift+I` -> aba `Console`):**
   * O jogo deixa `window.game` disponível no console! Isso significa que você pode inspecionar o estado do jogo enquanto ele roda.

---

## 🎨 Assets do Jogo (`assets/images/`)

Na programação de jogos, **assets** são os arquivos visuais (imagens, sprites, fundos e cenários) que dão aparência ao mundo. O jogo carrega estes arquivos em `js/main.js` usando `js/assetLoader.js`:

* `assets/images/person.png` — **Spritesheet do personagem:** grade de quadros recortada em `js/config.js` (`157px` de largura por `467 / 4` de altura, 4 colunas, 19 quadros) para animar parado, andando, atirando, pulando e na escada.
* `assets/images/chao.png` — **Bloco de chão e plataforma:** usado em `js/world.js` para desenhar o piso principal e as plataformas elevadas.
* `assets/images/teto.png` — **Bloco de teto:** repetido ao longo do topo da tela em `js/world.js`.
* `assets/images/pilar.png` — **Pilar do cenário:** desenhado em camadas verticais repetidas a cada `125px` em `js/world.js`.
* `assets/images/floresta.png` — **Fundo em paralaxe:** imagem da floresta que se move mais devagar (`0.5x`) que a câmera para criar profundidade.
* `assets/images/screenshot.png` — **Imagem de prévia:** usada na documentação (`README.md`) para mostrar o jogo.

> **Dica visual:** ao abrir o jogo, a seção **"Visualização da Spritesheet"** (`#spritePreview`) abaixo dos controles mostra cada quadro recortado de `person.png` com seu número de índice!

---

## 🗺️ Mapa do Tesouro: Onde fica cada parte do código?

Quando um projeto fica maior, organizar em arquivos ajuda a não se perder. Veja o papel de cada arquivo:

| Arquivo | O que ele controla | Conceitos de programação que você vê aqui |
| :--- | :--- | :--- |
| `index.html` | A página, o `<canvas>` onde o jogo é desenhado, o HUD e os botões. | Estrutura HTML, `<canvas>`, ordem de carregamento de `<script>` |
| `css/images.css` | Cores, fontes, bordas e layout dos botões e quadros. | Seletores CSS, Flexbox, estados (`:active`) |
| `js/config.js` | **A caixa de ajustes!** Gravidade, pulo, velocidade, animação e sprites. | Objetos, números de configuração, leitura fácil |
| `js/assetLoader.js` | Carrega as imagens (`person.png`, `chao.png`, `floresta.png`...) antes de começar. | `Promise`, `async/await`, `Promise.all` |
| `js/levelMap.js` | Desenha o mapa em texto (`.` chão, `_` buraco, `=` plataforma, `H` escada). | Strings, `.split()`, arrays, operador módulo (`%`) para repetir fases |
| `js/world.js` | Desenha fundo com paralaxe, teto, pilares, chão, plataformas e escadas. | Coordenadas `X` e `Y`, `ctx.drawImage`, loops |
| `js/player.js` | O personagem: gravidade, pulo, escadas, sprites e estados (`parado`, `andando`, `atirando`, `pulando`). | Classes, máquina de estados (`switch`), física básica |
| `js/projectile.js` | Os tiros que saem do personagem e viajam pela tela. | Movimento em frame (`dt`), colisão com bordas da tela |
| `js/enemy.js` | Os inimigos que andam, têm vida (`hp`) e saem da tela se ficarem para trás. | Caixas de colisão (`AABB`), tempo de tela (`dt`) |
| `js/inputManager.js` | Lê teclado, botões da tela e controles/joysticks. | Eventos (`keydown`, `keyup`, `pointerdown`), `gamepad` |
| `js/main.js` | O **coração do jogo** (`Game Loop`): atualiza tudo (`update`), desenha (`draw`), checa colisões e pontuação. | `requestAnimationFrame`, delta time (`dt`), colisões, `Game Over` |

---

## 🧪 Missões Práticas (Aprenda Fazendo!)

Escolha uma missão por vez. Faça a alteração, salve o arquivo e teste no navegador:

### Nível 1 — Mexendo nos números (sem risco de quebrar a lógica)
* **Super Pulo / Lua:** Em `js/config.js`, mude `jumpVelocity` (ex.: de `-10` para `-14`) e `gravity` (ex.: de `0.5` para `0.3`). Como muda a sensação do pulo?
* **Velocidade Turbo:** Aumente `walkSpeed` em `js/config.js` e `speed` em `js/projectile.js`. O tiro fica mais rápido que o personagem?

### Nível 2 — Mudando o mundo e o desafio
* **Crie sua própria fase:** Em `js/levelMap.js`, altere a string `asciiMap` (ex.: coloque mais buracos `_`, plataformas `=` ou escadas `H`). Veja como o jogo lê cada caractere e transforma em cenário!
* **Mais ou menos inimigos:** Em `js/main.js`, altere `this.spawnIntervalMs` (ex.: de `2000` para `1000` ms) ou mude a vida inicial do inimigo em `spawnEnemy()`.

### Nível 3 — Criando uma funcionalidade nova
* **Vida extra ou mais pontos:** Em `js/main.js`, veja onde `this.score += 100` acontece quando um inimigo é derrotado. Que tal dar pontos diferentes ou aumentar a pontuação?
* **Modo invencível / teste no console:** Abra o Console (`F12`) enquanto joga e digite `game.hp = 99` ou `game.score = 5000` para ver o HUD mudar na hora!

---

## 💡 Dica de ouro para quem está começando

Se algo parar de funcionar depois que você mexer no código:
1. Aperte **`F12`** e olhe a aba **Console** — mensagens de erro em vermelho costumam dizer o arquivo e a linha exata do problema.
2. Lembre-se de que no `index.html` os arquivos `.js` são carregados numa ordem específica (por exemplo, `config.js` vem antes de `main.js`).

---

## 👨‍💻 Autor

[Fabiano Rocha / Fabiuniz]

## 📄 Licença

[MIT License]