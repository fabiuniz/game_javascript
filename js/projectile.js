class cls_Projectile {
  constructor(x, y, direction) {
    this.x = x; // Posição horizontal inicial do projétil no canvas
    this.y = y; // Posição vertical inicial do projétil no canvas
    this.direction = direction; // Sentido do disparo ("right" ou "left")
    this.speed = 8; // Velocidade base do projétil
    this.width = 15; // Raio horizontal da elipse externa do projétil
    this.height = 8; // Raio vertical da elipse externa do projétil
    this.active = true; // Controla se o projétil ainda está ativo (falso = será removido no loop)
  }
  // Atualiza a posição horizontal e desativa o projétil ao sair da tela
  update(dt, canvasWidth) {
    const step = this.speed * (dt / 16); // Normaliza o deslocamento para ~60 FPS (16ms por frame)
    this.x += this.direction === "right" ? step : -step; // Move para a direita ou esquerda
    // Marca como inativo se ultrapassar as bordas esquerda ou direita do canvas
    if (this.x < 0 || this.x > canvasWidth) {
      this.active = false;
    }
  }

  // Desenha o projétil com núcleo mais claro e borda azul
  draw(ctx) {
    // Camada externa do tiro
    ctx.fillStyle = "#0099ff";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, this.width, this.height, 0, 0, Math.PI * 2);
    ctx.fill();
    // Núcleo interno brilhante para dar efeito de energia
    ctx.fillStyle = "#99ccff";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, this.width * 0.5, this.height * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}