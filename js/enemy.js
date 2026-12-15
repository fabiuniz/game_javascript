class cls_Enemy {
  constructor(worldX, y, speed = 1.5, hp = 1) {
    this.worldX = worldX; // Posição horizontal do inimigo no mundo
    this.y = y; // Posição vertical no canvas (alinhada ao chão)
    this.width = 36; // Largura da caixa de colisão e desenho
    this.height = 44; // Altura da caixa de colisão e desenho
    this.speed = speed; // Velocidade base de deslocamento no mundo
    this.direction = -1; // -1 = anda para a esquerda (em direção ao jogador), 1 = direita
    this.hp = hp; // Pontos de vida do inimigo
    this.active = true; // Falso quando derrotado ou fora do alcance útil
  }

  // Atualiza a posição do inimigo no mundo
  update(dt, playerScreenPosition) {
    if (!this.active) return;

    const factor = dt / 16; // Normaliza para ~60 FPS
    this.worldX += this.direction * this.speed * factor;

    // Desativa se ficar muito para trás da câmera (mais de 400px à esquerda)
    if (this.worldX < playerScreenPosition - 400) {
      this.active = false;
    }
  }

  // Converte a posição do mundo para a coordenada X visível no canvas
  getScreenX(playerScreenPosition) {
    return this.worldX - playerScreenPosition;
  }

  // Retorna o retângulo de colisão (AABB) na coordenada da tela
  getBounds(playerScreenPosition) {
    const x = this.getScreenX(playerScreenPosition);
    return {
      x: x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  // Desenha o inimigo apenas se ele estiver visível no canvas
  draw(ctx, playerScreenPosition, canvasWidth) {
    if (!this.active) return;

    const screenX = this.getScreenX(playerScreenPosition);
    if (screenX + this.width < 0 || screenX > canvasWidth) return;

    // Corpo do inimigo (pode ser trocado por sprite depois)
    ctx.fillStyle = "#d93829";
    ctx.fillRect(screenX, this.y, this.width, this.height);

    // "Olho" / visor indicando a frente do inimigo
    ctx.fillStyle = "#ffe66d";
    ctx.fillRect(screenX + 6, this.y + 8, 8, 8);
  }
}