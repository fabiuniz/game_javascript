class cls_Player {
  constructor(spriteSheet, canvas, config) {
    this.spriteSheet = spriteSheet; // Imagem completa da spritesheet do personagem
    this.canvas = canvas; // Referência ao canvas para calcular posições (como centro e chão)
    this.config = config; // Configurações globais (gravidade, pulo, velocidade, frames)
    // Enumeração dos estados possíveis do personagem
    this.STATES = {
      STANDBY: 0, // Parado
      WALK: 1,    // Andando
      SHOOT: 2,   // Atirando
      JUMP: 3,    // Pulando
    };
    this.action = this.STATES.STANDBY; // Estado inicial do personagem
    this.actionTime = 0; // Tempo (em ms) acumulado na ação atual
    this.facingDirection = "right"; // Direção para onde o personagem está olhando ("left" ou "right")
    this.screenPosition = 0; // Deslocamento horizontal acumulado no mundo/cenário
    this.isJumping = false; // Indica se o personagem está no ar
    this.currentJumpVelocity = 0; // Velocidade vertical atual durante o pulo
    this.personHeight = 160; // Altura de referência usada para calcular o nível do chão
    this.groundLevel = canvas.height - this.personHeight; // Posição Y do chão no canvas
    this.personY = this.groundLevel; // Posição vertical atual do personagem
    this.frameIndex = 0; // Contador de animação
    this.frameTime = 0; // Tempo acumulado desde a última troca de frame
    this.cachedFrames = this.buildFrameCache(); // Recorta e guarda cada quadro em memória
  }

  // Recorta todos os quadros da spritesheet uma única vez para melhorar o desempenho
  buildFrameCache() {
    const { frameWidth, frameHeight, cols, totalFrames } = this.config.spriteSheet;
    const cache = [];
    for (let i = 0; i < totalFrames; i++) {
      const c = document.createElement("canvas"); // Canvas auxiliar para um único frame
      c.width = frameWidth;
      c.height = frameHeight;
      const pctx = c.getContext("2d");
      // Calcula linha e coluna do quadro i na grade da spritesheet
      const sx = (i % cols) * frameWidth;
      const sy = Math.floor(i / cols) * frameHeight;
      // Copia o recorte do frame para o canvas auxiliar
      pctx.drawImage(this.spriteSheet, sx, sy, frameWidth, frameHeight, 0, 0, frameWidth, frameHeight);
      cache.push(c);
    }

    return cache;
  }

  // Cria um novo projétil na frente do personagem conforme a direção atual
  spawnProjectile(projectiles) {
    const personX = this.canvas.width / 2; // Centro horizontal da tela onde o jogador fica
    const personWidth = 78; // Largura visual usada no desenho do personagem
    const projectileY = this.personY + this.personHeight / 2; // Altura aproximada do disparo
    const projectileX =
      this.facingDirection === "right" ? personX + personWidth / 2 : personX - personWidth / 2;
    // Instancia o projétil e adiciona na lista gerenciada pelo jogo
    projectiles.push(new cls_Projectile(projectileX, projectileY, this.facingDirection));
  }

  // Aplica gravidade e atualiza a altura do personagem enquanto está pulando
  applyGravity(dt) {
    if (!this.isJumping) return;
    const factor = dt / 16; // Normaliza o passo para ~60 FPS (16ms por frame)
    this.personY += this.currentJumpVelocity * factor; // Move o personagem verticalmente
    this.currentJumpVelocity += this.config.gravity * factor; // Acelera a queda para baixo
    // Verifica se encostou ou passou do chão
    if (this.personY >= this.groundLevel) {
      this.personY = this.groundLevel;
      this.isJumping = false;
      this.currentJumpVelocity = 0;

      // Retorna ao estado parado ao aterrissar se estava no estado de pulo
      if (this.action === this.STATES.JUMP) {
        this.action = this.STATES.STANDBY;
      }
    }
  }

  // Atualiza animação, gravidade e máquina de estados do jogador a cada frame
  update(dt, input, projectiles) {
    // Avança o contador de frames de animação conforme frameDuration
    this.frameTime += dt;
    if (this.frameTime >= this.config.frameDuration) {
      this.frameIndex = (this.frameIndex + 1) % 4;
      this.frameTime = 0;
    }
    this.applyGravity(dt);
    const moveStep = this.config.walkSpeed * (dt / 16);
    switch (this.action) {
      case this.STATES.STANDBY:
        this.actionTime = 0;
        if (input.isPressed("ArrowLeft")) {
          this.action = this.STATES.WALK;
          this.facingDirection = "left";
        } else if (input.isPressed("ArrowRight")) {
          this.action = this.STATES.WALK;
          this.facingDirection = "right";
        } else if (input.isPressed("s")) {
          this.action = this.STATES.SHOOT;
          this.spawnProjectile(projectiles);
        } else if (input.isPressed("j") && !this.isJumping) {
          this.action = this.STATES.JUMP;
          this.isJumping = true;
          this.currentJumpVelocity = this.config.jumpVelocity;
        }
        break;
      case this.STATES.WALK:
        this.actionTime += dt;
        if (input.isPressed("ArrowRight")) {
          this.screenPosition += moveStep;
          this.facingDirection = "right";
        } else if (input.isPressed("ArrowLeft")) {
          this.screenPosition -= moveStep;
          this.facingDirection = "left";
        } else {
          // Soltou as setas: volta a ficar parado
          this.action = this.STATES.STANDBY;
        }
        // Permite atirar ou pular enquanto anda
        if (input.isPressed("s")) {
          this.action = this.STATES.SHOOT;
          this.spawnProjectile(projectiles);
        } else if (input.isPressed("j") && !this.isJumping) {
          this.action = this.STATES.JUMP;
          this.isJumping = true;
          this.currentJumpVelocity = this.config.jumpVelocity;
        }
        break;
      case this.STATES.SHOOT:
        this.actionTime += dt;
        // Encerra o estado de tiro após shootDurationMs milissegundos
        if (this.actionTime >= this.config.shootDurationMs) {
          this.action = this.STATES.STANDBY;
        }
        break;
      case this.STATES.JUMP:
        this.actionTime += dt;
        // Permite mover para os lados no ar
        if (input.isPressed("ArrowRight")) {
          this.screenPosition += moveStep;
          this.facingDirection = "right";
        } else if (input.isPressed("ArrowLeft")) {
          this.screenPosition -= moveStep;
          this.facingDirection = "left";
        }
        // Disparo contínuo intervalado durante o pulo ao segurar 's'
        if (input.isPressed("s") && this.actionTime % 300 < 16) {
          this.spawnProjectile(projectiles);
        }
        break;
    }
  }

  // Desenha o frame correspondente ao estado atual e à direção do personagem
  draw(ctx) {
    const framesMap = this.config.spriteSheet.frames;
    let list = framesMap.standby;
    if (this.action === this.STATES.WALK) list = framesMap.walk;
    else if (this.action === this.STATES.SHOOT) list = framesMap.shoot;
    else if (this.action === this.STATES.JUMP) list = framesMap.jump;
    // Seleciona o índice do frame atual dentro da lista da ação
    const frameIdx = list[Math.floor(this.frameIndex) % list.length];
    const sprite = this.cachedFrames[frameIdx] || this.cachedFrames[0];
    const personX = this.canvas.width / 2 - 78;
    // Espelha horizontalmente o canvas apenas para desenhar virado para a esquerda
    if (this.facingDirection === "left") {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, -personX - 78, this.personY + 54, 78, 84);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, personX, this.personY + 54, 78, 84);
    }
  }
}