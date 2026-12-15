const GAME_CONFIG = {
  // Força que puxa o personagem de volta para o chão durante o pulo
  gravity: 0.5,
  // Impulso inicial do pulo (negativo porque Y = 0 é o topo da tela)
  jumpVelocity: -10,
  // Velocidade horizontal base ao andar ou pular para os lados
  walkSpeed: 4,
  // Tempo (em ms) que cada quadro da animação fica na tela antes de trocar
  frameDuration: 100,
  // Duração (em ms) do estado de tiro antes de retornar ao estado parado
  shootDurationMs: 300,
  // Ignora movimentos leves do analógico abaixo de 0.5 (evita drift involuntário)
  gamepadDeadzone: 0.5,
  // Configurações para recortar a spritesheet (person.png)
  spriteSheet: {
    frameWidth: 157,      // Largura de cada quadro em pixels
    frameHeight: 467 / 4, // Altura de cada quadro (altura total 467px dividida por 4 linhas)
    cols: 4,              // Quantidade de colunas na grade da spritesheet
    totalFrames: 19,      // Total de quadros a recortar no carregamento
    // Índices dos quadros usados em cada estado do personagem
    frames: {
      standby: [2],       // Parado
      walk: [9, 6, 7],       // Andando
      shoot: [12, 11],    // Atirando
      jump: [17, 8, 16],     // Pulando
      climb: [14, 15],    // Subindo/descendo escada
    },
  },
};