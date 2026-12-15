class cls_World {
  constructor(images, canvasWidth, canvasHeight, levelMap = LEVEL_MAP) {
    this.images = images; // Dicionário com as imagens carregadas (forest, floor, ceiling, pillar)
    this.canvasWidth = canvasWidth; // Largura da área visível do canvas
    this.canvasHeight = canvasHeight; // Altura da área visível do canvas
    this.levelMap = levelMap; // Mapa em colunas com chão, buracos, plataformas e escadas
    this.screenPosition = 0; // Posição horizontal de referência do mundo/câmera
  }

  // Atualiza a posição horizontal usada para deslocar paralaxe, piso, teto e pilares
  setScreenPosition(pos) {
    this.screenPosition = pos;
  }

  // Desenha uma escada simples (trilhos laterais + degraus) na posição da tela
  drawLadder(ctx, screenX, width, topY, bottomY) {
    const railOffset = 4;
    const leftRailX = screenX + railOffset;
    const rightRailX = screenX + width - railOffset;

    ctx.save();
    ctx.strokeStyle = "#f4c430";
    ctx.lineWidth = 3;

    // Trilhos verticais esquerdo e direito
    ctx.beginPath();
    ctx.moveTo(leftRailX, topY);
    ctx.lineTo(leftRailX, bottomY);
    ctx.moveTo(rightRailX, topY);
    ctx.lineTo(rightRailX, bottomY);
    ctx.stroke();

    // Degraus horizontais a cada 10px
    ctx.lineWidth = 2;
    for (let y = topY + 6; y < bottomY; y += 10) {
      ctx.beginPath();
      ctx.moveTo(leftRailX, y);
      ctx.lineTo(rightRailX, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Desenha todas as camadas do cenário em ordem de profundidade (do fundo para a frente)
  draw(ctx) {
    // 1. Fundo em paralaxe (floresta): move mais devagar (0.5x) para dar sensação de profundidade
    const forestWidth = this.images.forest.width || this.canvasWidth;
    const parallaxSpeed = 0.5;
    const bgX1 = -((this.screenPosition * parallaxSpeed) % forestWidth);
    const bgX2 = bgX1 + forestWidth;

    ctx.drawImage(this.images.forest, bgX1, 0, forestWidth, this.canvasHeight);
    ctx.drawImage(this.images.forest, bgX2, 0, forestWidth, this.canvasHeight);

    // 2. Teto contínuo em blocos de 32x32 pixels
    const tileSize = this.levelMap.tileSize;
    const tilesPerScreen = Math.ceil(this.canvasWidth / tileSize) + 1;
    const tileOffset = ((this.screenPosition % tileSize) + tileSize) % tileSize;

    for (let i = 0; i < tilesPerScreen; i++) {
      const tileX = i * tileSize - tileOffset;
      ctx.drawImage(this.images.ceiling, tileX, -2, tileSize, tileSize);
    }

    // 3. Pilares repetidos a cada 125 pixels com 3 segmentos verticais em cada coluna
    const pillarSpacing = 125;
    const pillarsPerScreen = Math.ceil(this.canvasWidth / pillarSpacing) + 1;
    const pillarOffset = ((this.screenPosition % pillarSpacing) + pillarSpacing) % pillarSpacing;

    for (let i = 0; i < pillarsPerScreen; i++) {
      const pillarX = i * pillarSpacing - pillarOffset;
      ctx.drawImage(this.images.pillar, pillarX, 30, 21, 74);
      ctx.drawImage(this.images.pillar, pillarX, 95, 21, 74);
      ctx.drawImage(this.images.pillar, pillarX, 160, 21, 74);
    }

    // 4. Chão, buracos, plataformas e escadas definidos no levelMap
    const startColIndex = Math.floor(this.screenPosition / tileSize);
    for (let i = 0; i < tilesPerScreen; i++) {
      const colIndex = startColIndex + i;
      const worldX = colIndex * tileSize;
      const col = this.levelMap.getColumnAtWorldX(worldX);
      const screenX = worldX - this.screenPosition;

      // Chão principal (se floorY for null, fica aberto como buraco)
      if (col.floorY !== null) {
        ctx.drawImage(this.images.floor, screenX, col.floorY, tileSize, tileSize);
      }

      // Plataforma elevada opcional
      if (col.hasPlatform && col.platformY !== null) {
        ctx.drawImage(this.images.floor, screenX, col.platformY, tileSize, 12);
      }

      // Escada opcional
      if (col.ladder) {
        this.drawLadder(ctx, screenX, tileSize, col.ladder.topY, col.ladder.bottomY);
      }
    }
  }
}