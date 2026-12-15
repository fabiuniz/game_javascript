class cls_Player {
  constructor(spriteSheet, canvas, config, levelMap = LEVEL_MAP) {
    this.spriteSheet = spriteSheet; // Imagem completa da spritesheet do personagem
    this.canvas = canvas; // Referência ao canvas para calcular posições (como centro e chão)
    this.config = config; // Configurações globais (gravidade, pulo, velocidade, frames)
    this.levelMap = levelMap; // Mapa em colunas com chão, buracos, plataformas e escadas

    // Enumeração dos estados possíveis do personagem
    this.STATES = {
      STANDBY: 0, // Parado
      WALK: 1,    // Andando
      SHOOT: 2,   // Atirando
      JUMP: 3,    // Pulando
      CLIMB: 4,   // Subindo/descendo escada
    };

    this.feetOffsetY = 127; // Distância de personY até a base dos pés (54 de offset + 84 de altura)
    this.climbSpeed = 3; // Velocidade vertical ao subir ou descer escadas

    this.action = this.STATES.STANDBY; // Estado inicial do personagem
    this.actionTime = 0; // Tempo (em ms) acumulado na ação atual
    this.facingDirection = "right"; // Direção para onde o personagem está olhando ("left" ou "right")
    this.screenPosition = 0; // Deslocamento horizontal acumulado no mundo/cenário
    this.safeScreenPosition = 0; // Última posição horizontal segura para retorno após queda em buraco

    this.isJumping = false; // Indica se o personagem está no ar (pulando ou caindo)
    this.isClimbing = false; // Indica se o personagem está preso/movendo-se em uma escada
    this.currentJumpVelocity = 0; // Velocidade vertical atual durante o pulo/queda

    this.personHeight = 160; // Altura de referência usada para calcular o nível inicial do chão
    this.groundLevel = this.levelMap.baseFloorY - this.feetOffsetY; // Alinha os pés ao chão base (232)
    this.personY = this.groundLevel; // Posição vertical atual do personagem
    this.fellInPit = false; // Sinaliza ao cls_Game que o jogador caiu no buraco neste frame

    this.frameIndex = 0; // Contador de animação
    this.frameTime = 0; // Tempo acumulado desde a última troca de frame
    this.cachedFrames = this.buildFrameCache(); // Recorta e guarda cada quadro em memória
  }

  // Converte personY para a coordenada Y real dos pés no canvas
  getFeetY() {
    return this.personY + this.feetOffsetY;
  }

  // Converte uma coordenada Y dos pés para o valor correspondente de personY
  setFeetY(feetY) {
    this.personY = feetY - this.feetOffsetY;
  }

  // Posição horizontal do centro do personagem no mundo (mesma referência do cls_World)
  getWorldX() {
    const personCenterScreenX = this.canvas.width / 2 - 78 + 39;
    return this.screenPosition + personCenterScreenX;
  }

  // Retorna a coluna atual do mapa sob o personagem
  getCurrentColumn() {
    return this.levelMap.getColumnAtWorldX(this.getWorldX());
  }

  // Determina a altura do chão sólido sob os pés (plataforma elevada ou chão principal, ou null se buraco)
  getSupportFloorY(col) {
    const feetY = this.getFeetY();

    // Se há plataforma elevada e os pés estão em cima ou descendo até ela
    if (
      col.hasPlatform &&
      col.platformY !== null &&
      feetY <= col.platformY + 12 &&
      this.currentJumpVelocity >= 0
    ) {
      return col.platformY;
    }

    return col.floorY;
  }

  // Recorta todos os quadros da spritesheet uma única vez para melhorar o desempenho
  buildFrameCache() {
    const { frameWidth, frameHeight, cols, totalFrames } = this.config.spriteSheet;
    const cache = [];
    for (let i = 0; i < totalFrames; i++) {
      const c = document.createElement("canvas");
      c.width = frameWidth;
      c.height = frameHeight;
      const pctx = c.getContext("2d");
      const sx = (i % cols) * frameWidth;
      const sy = Math.floor(i / cols) * frameHeight;
      pctx.drawImage(this.spriteSheet, sx, sy, frameWidth, frameHeight, 0, 0, frameWidth, frameHeight);
      cache.push(c);
    }
    return cache;
  }

  // Cria um novo projétil na frente do personagem conforme a direção atual
  spawnProjectile(projectiles) {
    const personX = this.canvas.width / 2;
    const personWidth = 78;
    const projectileY = this.personY + this.personHeight / 2;
    const projectileX =
      this.facingDirection === "right" ? personX + personWidth / 2 : personX - personWidth / 2;
    projectiles.push(new cls_Projectile(projectileX, projectileY, this.facingDirection));
  }

  // Retorna o jogador para o último ponto seguro após cair em um buraco
  respawnAtSafeSpot() {
    this.screenPosition = this.safeScreenPosition;
    this.isJumping = false;
    this.isClimbing = false;
    this.currentJumpVelocity = 0;
    this.setFeetY(this.levelMap.baseFloorY);
    this.action = this.STATES.STANDBY;
    this.actionTime = 0;
    this.fellInPit = true;
  }

  // Verifica se o jogador pode entrar ou continuar em uma escada
  handleLadderMovement(dt, input, col) {
    const moveStep = this.climbSpeed * (dt / 16);
    const wantsUp = input.isPressed("ArrowUp");
    const wantsDown = input.isPressed("ArrowDown");

    // Inicia escalada se houver escada na coluna e o jogador apertar cima/baixo
    if (!this.isClimbing && col.ladder) {
      const feetY = this.getFeetY();
      const withinLadderRange =
        feetY >= col.ladder.topY - 8 && feetY <= col.ladder.bottomY + 8;

      if (withinLadderRange && (wantsUp || wantsDown)) {
        // Evita descer se já estiver encostado no chão base sem ter para onde descer abaixo dele
        if (wantsDown && feetY >= this.levelMap.baseFloorY && col.ladder.bottomY <= this.levelMap.baseFloorY) {
          return false;
        }
        this.isClimbing = true;
        this.isJumping = false;
        this.currentJumpVelocity = 0;
        this.action = this.STATES.CLIMB;
        this.actionTime = 0;
      }
    }

    if (!this.isClimbing) return false;

    // Se saiu da coluna da escada andando para os lados, solta da escada
    if (!col.ladder) {
      this.isClimbing = false;
      this.isJumping = true;
      this.currentJumpVelocity = 0;
      this.action = this.STATES.JUMP;
      return false;
    }

    let nextFeetY = this.getFeetY();
    if (wantsUp) {
      nextFeetY -= moveStep;
    } else if (wantsDown) {
      nextFeetY += moveStep;
    }

    // Limita ao topo e à base da escada
    if (nextFeetY <= col.ladder.topY) {
      this.setFeetY(col.ladder.topY);
      this.isClimbing = false;
      this.action = this.STATES.STANDBY;
      return true;
    }

    if (nextFeetY >= col.ladder.bottomY) {
      this.setFeetY(col.ladder.bottomY);
      this.isClimbing = false;
      this.action = this.STATES.STANDBY;
      return true;
    }

    this.setFeetY(nextFeetY);
    return true;
  }

  // Aplica gravidade, checa pouso em chão/plataforma ou queda em buraco
  applyWorldPhysics(dt, col) {
    const factor = dt / 16;
    const supportFloorY = this.getSupportFloorY(col);
    const feetY = this.getFeetY();

    // Se não está pulando/caindo, verifica se entrou em um buraco ou desceu de uma plataforma
    if (!this.isJumping) {
      if (supportFloorY === null) {
        // Pisou num buraco: começa a cair sem impulso inicial de pulo
        this.isJumping = true;
        this.currentJumpVelocity = 0;
        this.action = this.STATES.JUMP;
      } else if (feetY < supportFloorY - 2) {
        // Está acima do chão/plataforma atual (ex.: saiu da borda da plataforma)
        this.isJumping = true;
        this.currentJumpVelocity = 0;
        this.action = this.STATES.JUMP;
      } else {
        // Mantém os pés firmes no chão ou plataforma e salva posição segura se estiver no chão sólido
        this.setFeetY(supportFloorY);
        if (!col.hasPlatform) {
          this.safeScreenPosition = this.screenPosition;
        }
      }
    }

    if (!this.isJumping) return;

    this.personY += this.currentJumpVelocity * factor;
    this.currentJumpVelocity += this.config.gravity * factor;

    const updatedFeetY = this.getFeetY();
    const updatedSupportY = this.getSupportFloorY(col);

    // Só aterrissa se houver chão sólido (supportY !== null) e estiver descendo (currentJumpVelocity >= 0)
    if (
      updatedSupportY !== null &&
      this.currentJumpVelocity >= 0 &&
      updatedFeetY >= updatedSupportY
    ) {
      this.setFeetY(updatedSupportY);
      this.isJumping = false;
      this.currentJumpVelocity = 0;

      if (!col.hasPlatform) {
        this.safeScreenPosition = this.screenPosition;
      }

      if (this.action === this.STATES.JUMP) {
        this.action = this.STATES.STANDBY;
      }
      return;
    }

    // Se caiu no buraco além da parte inferior do canvas, aplica respawn
    if (this.personY > this.canvas.height + 40) {
      this.respawnAtSafeSpot();
    }
  }

  // Atualiza animação, escada, física do mapa e máquina de estados do jogador
  update(dt, input, projectiles) {
    this.fellInPit = false;

    this.frameTime += dt;
    if (this.frameTime >= this.config.frameDuration) {
      this.frameIndex = (this.frameIndex + 1) % 4;
      this.frameTime = 0;
    }

    const col = this.getCurrentColumn();
    const climbingNow = this.handleLadderMovement(dt, input, col);

    if (!climbingNow && !this.isClimbing) {
      this.applyWorldPhysics(dt, col);
    }

    const moveStep = this.config.walkSpeed * (dt / 16);

    // Permite andar lateralmente mesmo quando está na escada para sair dela se quiser
    if (this.isClimbing) {
      this.actionTime += dt;
      if (input.isPressed("ArrowRight")) {
        this.screenPosition += moveStep;
        this.facingDirection = "right";
      } else if (input.isPressed("ArrowLeft")) {
        this.screenPosition -= moveStep;
        this.facingDirection = "left";
      }
      if (input.isPressed("s") && this.actionTime % 300 < 16) {
        this.spawnProjectile(projectiles);
      }
      return;
    }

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
          this.action = this.STATES.STANDBY;
        }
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
        if (this.actionTime >= this.config.shootDurationMs) {
          this.action = this.STATES.STANDBY;
        }
        break;

      case this.STATES.JUMP:
        this.actionTime += dt;
        if (input.isPressed("ArrowRight")) {
          this.screenPosition += moveStep;
          this.facingDirection = "right";
        } else if (input.isPressed("ArrowLeft")) {
          this.screenPosition -= moveStep;
          this.facingDirection = "left";
        }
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
    else if (this.action === this.STATES.CLIMB) list = framesMap.climb || [14];

    const frameIdx = list[Math.floor(this.frameIndex) % list.length];
    const sprite = this.cachedFrames[frameIdx] || this.cachedFrames[0];
    const personX = this.canvas.width / 2 - 78;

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