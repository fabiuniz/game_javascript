class cls_InputManager {
  constructor(deadzone = 0.5) {
    this.deadzone = deadzone; // Zona morta do analógico (ignora pequenos desvios/drift)
    this.debugGamepad = true; // Flag para ativar logs de botões/eixos no console
    this.keyState = {}; // Estado atual de cada tecla/comando (true = pressionado)
    this.gamepadState = {}; // Rastreia o que foi ativado especificamente pelo controle
    // Liga os botões HTML da tela às mesmas chaves usadas no teclado
    this.buttonMapping = [
      { id: "btnUp", key: "ArrowUp" },
      { id: "btnDown", key: "ArrowDown" },
      { id: "btnLeft", key: "ArrowLeft" },
      { id: "btnRight", key: "ArrowRight" },
      { id: "btnJump", key: "j" },
      { id: "btnShoot", key: "s" },
    ];

    this.bindEvents(); // Registra os ouvintes de teclado, controle e botões da tela
  }

  bindEvents() {
    // Tecla pressionada no teclado físico
    window.addEventListener("keydown", (e) => {
      this.keyState[e.key] = true;
    });
    // Tecla solta no teclado físico
    window.addEventListener("keyup", (e) => {
      this.keyState[e.key] = false;
    });
    // Avisa no console quando um controle é conectado
    window.addEventListener("gamepadconnected", (e) => {
      console.log("Joystick conectado:", e.gamepad.id);
    });
    // Configura eventos de clique/toque para cada botão virtual no HTML
    for (const mapping of this.buttonMapping) {
      const btn = document.getElementById(mapping.id);
      if (!btn) continue; // Ignora se o botão não existir na página
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault(); // Evita comportamento padrão de toque/seleção
        this.keyState[mapping.key] = true;
      });
      btn.addEventListener("pointerup", () => {
        this.keyState[mapping.key] = false;
      });
      btn.addEventListener("pointerleave", () => {
        this.keyState[mapping.key] = false; // Solta ao arrastar para fora do botão
      });
    }
  }

  // Consulta rápida se uma tecla/ação está ativa no momento
  isPressed(key) {
    return Boolean(this.keyState[key]);
  }

  // Exibe no console quais botões e eixos do controle estão ativos (para diagnóstico)
  verifyCommands(gp) {
    // Lista apenas os índices dos botões pressionados no momento
    const pressedButtons = gp.buttons
      .map((b, i) => (b.pressed ? i : null))
      .filter((i) => i !== null);
    // Formata cada eixo com 2 casas decimais
    const axesValues = gp.axes.map((val, i) => ({
      i,
      v: Number(val.toFixed(2)),
    }));
    const resumoAxes = axesValues
      .map((item) => `${item.i}:${item.v.toFixed(2)}`)
      .join(" | ");
    console.log("btns:", pressedButtons, "| axes:", resumoAxes);
  }

  // Lê os controles conectados e traduz botões/eixos para as chaves do jogo
  updateGamepad() {
    if (!navigator.getGamepads) return; // Navegador sem suporte à Gamepad API
    const gamepads = Array.from(navigator.getGamepads()).filter(Boolean); // Remove slots vazios
    if (gamepads.length === 0) return;
    // Começa assumindo que nenhum comando do controle está pressionado neste frame
    const mapped = {
      ArrowLeft: false,
      ArrowRight: false,
      ArrowUp: false,
      ArrowDown: false,
      j: false,
      s: false,
    };
    for (const gp of gamepads) {
      const axisX = gp.axes[0] || 0; // Eixo horizontal (esquerda/direita)
      const axisY = gp.axes[1] || 0; // Eixo vertical (cima/baixo)
      // Eixo 9 (POV/D-pad em alguns controles) com faixas específicas
      const pov = gp.axes.length > 9 ? gp.axes[9] : null;
      const povLeft = pov !== null && pov > 0.5 && pov < 0.9;
      const povRight = pov !== null && pov > -0.6 && pov < -0.2;
      const povUp = pov !== null && pov >= -1.05 && pov < -0.8;
      // Mapeia direções e ações (analógico, D-pad e botões comuns)
      if (axisX < -this.deadzone || gp.buttons[14]?.pressed || povLeft) mapped.ArrowLeft = true;
      if (axisX > this.deadzone || gp.buttons[15]?.pressed || povRight) mapped.ArrowRight = true;
      if (axisY < -this.deadzone) mapped.ArrowUp = true;
      if (axisY > this.deadzone) mapped.ArrowDown = true;
      if (gp.buttons[0]?.pressed || gp.buttons[2]?.pressed || gp.buttons[12]?.pressed || povUp) mapped.j = true;
      if (gp.buttons[1]?.pressed || gp.buttons[3]?.pressed || gp.buttons[7]?.pressed) mapped.s = true;
      // Loga apenas quando debugGamepad estiver ligado e houver ação/movimento relevante
      if (this.debugGamepad) {
        const anyPressed = gp.buttons.some((b) => b.pressed);
        const anyAxisMoved = gp.axes.some((v, idx) => {
          if (idx === 9) return Math.abs(v - 3.29) > 0.1; // Ignora repouso típico em 3.29
          return Math.abs(v) > 0.55;
        });
        if (anyPressed || anyAxisMoved) {
          this.verifyCommands(gp);
        }
      }
    }
    // Sincroniza o estado do controle com keyState sem apagar teclas pressionadas no teclado
    for (const [key, pressed] of Object.entries(mapped)) {
      if (pressed) {
        this.keyState[key] = true;
        this.gamepadState[key] = true;
      } else if (this.gamepadState[key]) {
        this.keyState[key] = false;
        this.gamepadState[key] = false;
      }
    }
  }

  // Chamado a cada frame pelo loop principal do jogo
  update() {
    this.updateGamepad();
  }
}