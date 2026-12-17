class cls_Cheats {
  constructor(game, images, buttonMap = null) {
    this.game = game;
    this.images = Object.assign({}, images || {});
    this._prevButtons = {};
    this._prevKeys = {};
    this._manifestLoaded = false;

    // Índices padrão (ajustáveis conforme o mapeamento do Twin USB no console)
    this.buttonMap = buttonMap || {
      floor: 4,   // L1
      forest: 5,  // R1
      ceiling: 6, // L2
      pillar: 7,  // R2
      player: 11, // R3
    };

    this.keyMap = {
      floor: "1",
      forest: "2",
      ceiling: "3",
      pillar: "4",
      player: "5",
    };

    this.variantSets = {
      floor: [],
      forest: [],
      ceiling: [],
      pillar: [],
      player: [],
    };

    this.variantIndex = {
      floor: 0,
      forest: 0,
      ceiling: 0,
      pillar: 0,
      player: 0,
    };

    this.rebuildVariantSets();
    this.loadVariantsManifest();
    this.bindTouchKeyButtons();
  }

  isKeyJustPressed(targetKey) {
    if (!targetKey || !this.game || !this.game.input) return false;
    const pressed = Boolean(this.game.input.isPressed(targetKey));
    const wasPressed = Boolean(this._prevKeys[targetKey]);
    this._prevKeys[targetKey] = pressed;
    return pressed && !wasPressed;
  }

  rebuildVariantSets() {
    this.variantSets = {
      floor: ["chao", "chao_1", "chao_2", "chao_3"].filter((k) => this.images[k]),
      forest: ["floresta", "floresta_1", "floresta_2", "floresta_3"].filter((k) => this.images[k]),
      ceiling: ["teto", "teto_1", "teto_2", "teto_3"].filter((k) => this.images[k]),
      pillar: ["pilar", "pilar_1", "pilar_2", "pilar_3"].filter((k) => this.images[k]),
      player: ["person", "person_1", "person_2", "person_3", "person_4"].filter((k) => this.images[k]),
    };
  }

  isGamepadButtonJustPressed(buttonIndex) {
    if (buttonIndex === null || buttonIndex === undefined) return false;
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    const pressed = pads.some((gp) => {
      const btn = gp.buttons && gp.buttons[buttonIndex];
      return Boolean(btn && (btn.pressed || (btn.value ?? 0) > 0.5));
    });
    const wasPressed = Boolean(this._prevButtons[buttonIndex]);
    this._prevButtons[buttonIndex] = pressed;
    return pressed && !wasPressed;
  }

  cycleVariant(group) {
    const list = this.variantSets[group];
    if (!list || list.length === 0) return;

    this.variantIndex[group] = (this.variantIndex[group] + 1) % list.length;
    const key = list[this.variantIndex[group]];
    const img = this.images[key];
    if (!img) return;

    const world = this.game.world;
    const player = this.game.player;

    if (world) {
      if (group === "floor") {
        world.floor = img;
        if (world.images) world.images.floor = img;
        if (typeof world.setFloorImage === "function") world.setFloorImage(img);
      } else if (group === "forest") {
        world.forest = img;
        if (world.images) world.images.forest = img;
        if (typeof world.setForestImage === "function") world.setForestImage(img);
      } else if (group === "ceiling") {
        world.ceiling = img;
        if (world.images) world.images.ceiling = img;
        if (typeof world.setCeilingImage === "function") world.setCeilingImage(img);
      } else if (group === "pillar") {
        world.pillar = img;
        if (world.images) world.images.pillar = img;
        if (typeof world.setPillarImage === "function") world.setPillarImage(img);
      }
    }

    if (group === "player" && player) {
      if (typeof player.setSpriteSheet === "function") {
        player.setSpriteSheet(img);
      } else {
        player.spriteSheet = img;
        player.personSpriteSheet = img;
        if (typeof player.buildFrameCache === "function") {
          player.cachedFrames = player.buildFrameCache();
        }
      }
      if (typeof renderSpriteSheetPreview === "function") {
        renderSpriteSheetPreview(this.game);
      }
    }

    console.log(`[Cheats/Asset] ${group} -> ${key}`);
  }

  // Cheats extras opcionais para facilitar testes
  addScore(points = 500) {
    this.game.score += points;
  }

  healFull(hp = 3) {
    this.game.hp = hp;
    this.game.isGameOver = false;
  }

  setVirtualKey(key, pressed) {
    if (!key) return;
    const input = this.game && this.game.input;
    if (input && typeof input.setKey === "function") {
      input.setKey(key, pressed);
    } else if (input && input.keys && typeof input.keys === "object") {
      input.keys[key] = pressed;
    }
  }

  bindTouchKeyButtons() {
    const buttons = document.querySelectorAll(".cheat-btn[data-key]");
    buttons.forEach((btn) => {
      const key = btn.dataset.key;
      const variant = btn.dataset.variant;

      const onPress = (e) => {
        e.preventDefault();
        this.setVirtualKey(key, true);
        if (variant) {
          this.cycleVariant(variant);
        }
      };

      const onRelease = (e) => {
        e.preventDefault();
        this.setVirtualKey(key, false);
      };

      btn.addEventListener("pointerdown", onPress, { passive: false });
      btn.addEventListener("pointerup", onRelease, { passive: false });
      btn.addEventListener("pointercancel", onRelease, { passive: false });
      btn.addEventListener("pointerleave", onRelease, { passive: false });
    });
  }

  update() {
    const groups = ["floor", "forest", "ceiling", "pillar", "player"];
    for (const group of groups) {
      if (this.isGamepadButtonJustPressed(this.buttonMap[group]) || this.isKeyJustPressed(this.keyMap[group])) {
        this.cycleVariant(group);
      }
    }
  }

  async loadVariantsManifest() {
    if (typeof loadImages !== "function") return;
    if (this._manifestLoaded) return;
    this._manifestLoaded = true;

    const manifest = {
      // Personagem
      person: "./assets/images/person.png",
      person_1: "./assets/images/person_1.png",
      person_2: "./assets/images/person_2.png",
      person_3: "./assets/images/person_3.png",
      person_4: "./assets/images/person_4.png",

      // Chão
      chao: "./assets/images/chao.png",
      chao_1: "./assets/images/chao_1.png",
      chao_2: "./assets/images/chao_2.png",
      chao_3: "./assets/images/chao_3.png",

      // Teto
      teto: "./assets/images/teto.png",
      teto_1: "./assets/images/teto_1.png",
      teto_2: "./assets/images/teto_2.png",
      teto_3: "./assets/images/teto_3.png",

      // Pilar
      pilar: "./assets/images/pilar.png",
      pilar_1: "./assets/images/pilar_1.png",
      pilar_2: "./assets/images/pilar_2.png",
      pilar_3: "./assets/images/pilar_3.png",

      // Floresta
      floresta: "./assets/images/floresta.png",
      floresta_1: "./assets/images/floresta_1.png",
      floresta_2: "./assets/images/floresta_2.png",
      floresta_3: "./assets/images/floresta_3.png",
    };

    try {
      const loaded = await loadImages(manifest);
      Object.assign(this.images, loaded);

      // Aliases esperados por cls_Player e cls_World
      this.images.personSpriteSheet = this.images.personSpriteSheet || this.images.person;
      this.images.floor = this.images.floor || this.images.chao;
      this.images.ceiling = this.images.ceiling || this.images.teto;
      this.images.pillar = this.images.pillar || this.images.pilar;
      this.images.forest = this.images.forest || this.images.floresta;

      if (this.game && this.game.images) {
        Object.assign(this.game.images, this.images);
      }

      this.rebuildVariantSets();
    } catch (err) {
      console.warn("[Cheats] Falha ao carregar manifesto de variantes:", err);
    }
  }
}
