class cls_Game {
  constructor(canvas, images) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    // Instancia os sistemas principais do jogo passando o contexto/configurações necessários
    this.input = new cls_InputManager(GAME_CONFIG.gamepadDeadzone);
    this.world = new cls_World(images, canvas.width, canvas.height);
    this.player = new cls_Player(images.personSpriteSheet, canvas, GAME_CONFIG);

    this.projectiles = []; // Lista de tiros ativos na tela
    this.enemies = []; // Lista de inimigos ativos no mundo

    this.spawnTimer = 0; // Tempo acumulado (ms) desde o último inimigo criado
    this.spawnIntervalMs = 2000; // Intervalo entre aparições de inimigos (2 segundos)

    this.score = 0; // Pontuação do jogador
    this.hp = 3; // Pontos de vida do jogador
    this.invulnTimer = 0; // Tempo restante (ms) de invulnerabilidade após levar dano

    this.lastTime = performance.now(); // Marca o instante do último quadro para calcular dt
  }

  // Cria um novo inimigo à direita da tela, na altura do chão
  spawnEnemy() {
    const enemyHeight = 44;
    const groundY = 232 - enemyHeight; // Alinhado com o topo do piso desenhado em y = 232
    const spawnWorldX = this.player.screenPosition + this.canvas.width + 40;
    this.enemies.push(new cls_Enemy(spawnWorldX, groundY, 1.5, 1));
  }

  // Verifica colisões entre projéteis, inimigos e jogador
  checkCollisions() {
    const playerBox = this.getPlayerBounds();

    for (const p of this.projectiles) {
      if (!p.active) continue;
      const projBox = this.getProjectileBounds(p);

      for (const enemy of this.enemies) {
        if (!enemy.active) continue;
        const enemyBox = enemy.getBounds(this.player.screenPosition);

        // 1. Projétil acerta inimigo
        if (this.rectsOverlap(projBox, enemyBox)) {
          p.active = false;
          enemy.hp -= 1;
          if (enemy.hp <= 0) {
            enemy.active = false;
            this.score += 100;
          }
          break; // Este projétil já acertou um alvo neste frame
        }
      }
    }

    // 2. Inimigo encosta no jogador (respeitando janela de invulnerabilidade)
    if (this.invulnTimer <= 0 && this.hp > 0) {
      for (const enemy of this.enemies) {
        if (!enemy.active) continue;
        const enemyBox = enemy.getBounds(this.player.screenPosition);

        if (this.rectsOverlap(playerBox, enemyBox)) {
          this.hp -= 1;
          this.invulnTimer = 1000; // 1 segundo de invulnerabilidade após o impacto
          enemy.active = false;
          if (this.hp <= 0) {
            console.log("Game Over! Pontuação final:", this.score);
          }
          break;
        }
      }
    }
  }

  // Atualiza a lógica do jogo (entradas, jogador, cenário, inimigos, projéteis e colisões)
  update(dt) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    this.input.update(); // Lê controles (como gamepad) e atualiza o estado das teclas
    this.player.update(dt, this.input, this.projectiles); // Atualiza física, ação, animação e tiros criados
    this.world.setScreenPosition(this.player.screenPosition); // Sincroniza o cenário com o deslocamento do jogador

    // Gera inimigos periodicamente à frente do jogador
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnIntervalMs) {
      this.spawnTimer = 0;
      this.spawnEnemy();
    }

    // Atualiza cada inimigo no mundo
    for (const enemy of this.enemies) {
      enemy.update(dt, this.player.screenPosition);
    }

    // Atualiza cada projétil e remove os que saíram da tela ou deixaram de estar ativos
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.canvas.width);
      if (!p.active) this.projectiles.splice(i, 1);
    }

    // Resolve colisões entre tiros, inimigos e jogador
    this.checkCollisions();

    // Remove inimigos derrotados ou que ficaram para trás
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!this.enemies[i].active) {
        this.enemies.splice(i, 1);
      }
    }
  }

  // Renderiza tudo na tela (limpa o canvas, desenha cenário, inimigos, projéteis, jogador e HUD)
  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.world.draw(this.ctx);

    for (const enemy of this.enemies) {
      enemy.draw(this.ctx, this.player.screenPosition, this.canvas.width);
    }

    for (const p of this.projectiles) {
      p.draw(this.ctx);
    }

    this.player.draw(this.ctx);
    this.updateHud(); // Atualiza os textos do HUD a cada quadro
  }

  // Loop principal baseado em requestAnimationFrame
  loop = (now) => {
    const dt = Math.min(now - this.lastTime, 100); // Limita dt a 100ms para evitar saltos após trocar de aba
    this.lastTime = now;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.loop);
  };

  // Inicia o loop do jogo
  start() {
    requestAnimationFrame(this.loop);
  }

  // Atualiza os elementos HTML do HUD com o estado atual do personagem e do cenário
  updateHud() {
    const actionEl = document.getElementById("hudAction");
    const timeEl = document.getElementById("hudTime");
    const posEl = document.getElementById("hudPos");
    if (!actionEl || !timeEl || !posEl) return;

    const labels = {
      [this.player.STATES.STANDBY]: "Parado",
      [this.player.STATES.WALK]: "Andando",
      [this.player.STATES.SHOOT]: "Atirando",
      [this.player.STATES.JUMP]: "Pulando",
    };

    actionEl.textContent = "Ação: " + (labels[this.player.action] || "Desconhecida");
    timeEl.textContent = "Tempo da ação: " + Math.round(this.player.actionTime);
    posEl.textContent =
      "Posição da tela: " + Math.round(this.player.screenPosition) +
      " | Vida: " + this.hp +
      " | Pontos: " + this.score;
  }

  // Verifica sobreposição entre dois retângulos { x, y, width, height }
  rectsOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  // Caixa de colisão aproximada do jogador na tela
  getPlayerBounds() {
    const personX = this.canvas.width / 2 - 78;
    return {
      x: personX + 16,
      y: this.player.personY + 58,
      width: 46,
      height: 76,
    };
  }

  // Caixa de colisão do projétil (lembrando que width/height no projétil são raios)
  getProjectileBounds(p) {
    return {
      x: p.x - p.width,
      y: p.y - p.height,
      width: p.width * 2,
      height: p.height * 2,
    };
  }
}

// Inicializa o jogo após carregar todas as imagens
async function boot() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    console.error("Elemento #gameCanvas não encontrado.");
    return;
  }

  // Ajuste para ./images/... caso as imagens ainda estejam na pasta images/ na raiz
  const images = await loadImages({
    personSpriteSheet: "./assets/images/person.png",
    floor: "./assets/images/chao.png",
    ceiling: "./assets/images/teto.png",
    pillar: "./assets/images/pilar.png",
    forest: "./assets/images/floresta.png",
  });

  const game = new cls_Game(canvas, images);
  window.game = game; // Expõe a instância no console para facilitar testes/debug
  game.start();
}

boot().catch((err) => console.error(err));