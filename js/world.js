class cls_World {
  constructor(images, canvasWidth, canvasHeight) {
    this.images = images; // Dicionário com as imagens carregadas (forest, floor, ceiling, pillar)
    this.canvasWidth = canvasWidth; // Largura da área visível do canvas
    this.canvasHeight = canvasHeight; // Altura da área visível do canvas
    this.screenPosition = 0; // Posição horizontal de referência do mundo/câmera
  }
  // Atualiza a posição horizontal usada para deslocar paralaxe, piso, teto e pilares
  setScreenPosition(pos) {
    this.screenPosition = pos;
  }
  // Desenha todas as camadas do cenário em ordem de profundidade (do fundo para a frente)
  draw(ctx) {
    // 1. Fundo em paralaxe (floresta): move mais devagar (0.5x) para dar sensação de profundidade
    const forestWidth = this.images.forest.width || this.canvasWidth;
    const parallaxSpeed = 0.5;
    const bgX1 = -((this.screenPosition * parallaxSpeed) % forestWidth);
    const bgX2 = bgX1 + forestWidth;
    // Desenha duas cópias lado a lado para criar rolagem contínua sem buracos
    ctx.drawImage(this.images.forest, bgX1, 0, forestWidth, this.canvasHeight);
    ctx.drawImage(this.images.forest, bgX2, 0, forestWidth, this.canvasHeight);
    // 2. Teto e chão repetidos em blocos (tiles) de 32x32 pixels
    const tileSize = 32;
    const tilesPerScreen = Math.ceil(this.canvasWidth / tileSize) + 1; // +1 evita falha na borda ao rolar
    const tileOffset = this.screenPosition % tileSize; // Deslocamento fino dentro de um bloco
    for (let i = 0; i < tilesPerScreen; i++) {
      const tileX = i * tileSize - tileOffset;
      ctx.drawImage(this.images.ceiling, tileX, -2, tileSize, tileSize); // Faixa superior (teto)
      ctx.drawImage(this.images.floor, tileX, 232, tileSize, tileSize); // Faixa inferior (chão)
    }
    // 3. Pilares repetidos a cada 125 pixels com 3 segmentos verticais em cada coluna
    const pillarSpacing = 125;
    const pillarsPerScreen = Math.ceil(this.canvasWidth / pillarSpacing) + 1;
    const pillarOffset = this.screenPosition % pillarSpacing;
    for (let i = 0; i < pillarsPerScreen; i++) {
      const pillarX = i * pillarSpacing - pillarOffset;
      ctx.drawImage(this.images.pillar, pillarX, 30, 21, 74);  // Segmento superior
      ctx.drawImage(this.images.pillar, pillarX, 95, 21, 74);  // Segmento do meio
      ctx.drawImage(this.images.pillar, pillarX, 160, 21, 74); // Segmento inferior
    }
  }
}