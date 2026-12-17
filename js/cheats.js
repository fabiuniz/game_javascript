class cls_Cheats {
  constructor(game, images, buttonMap = null) {
    this.game = game;
    this.images = Object.assign({}, images || {});
    this._prevButtons = {};
    this._prevKeys = {};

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
    this.loadVariants();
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
    const prefixes = [
      { group: "floor", prefix: "chao" },
      { group: "forest", prefix: "floresta" },
      { group: "ceiling", prefix: "teto" },
      { group: "pillar", prefix: "pilar" },
      { group: "player", prefix: "person" },
    ];

    for (const { group, prefix } of prefixes) {
      const keys = Object.keys(this.images).filter(
        (k) => (k === prefix || k.startsWith(`${prefix}_`)) && this.images[k]
      );
      keys.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      this.variantSets[group] = keys;
      if (this.variantIndex[group] >= keys.length) {
        this.variantIndex[group] = 0;
      }
    }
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

  applyImageAliases() {
    this.images.personSpriteSheet = this.images.personSpriteSheet || this.images.person;
    this.images.floor = this.images.floor || this.images.chao;
    this.images.ceiling = this.images.ceiling || this.images.teto;
    this.images.pillar = this.images.pillar || this.images.pilar;
    this.images.forest = this.images.forest || this.images.floresta;

    if (this.game && this.game.images) {
      Object.assign(this.game.images, this.images);
    }
  }

  async loadVariants({
    owner = "fabiuniz",
    repo = "game_javascript",
    branch = "main",
    folder = "assets/images",
    maxSequential = 10,
  } = {}) {
    if (typeof loadImages !== "function") return;

    const prefixes = [
      { group: "floor", prefix: "chao" },
      { group: "forest", prefix: "floresta" },
      { group: "ceiling", prefix: "teto" },
      { group: "pillar", prefix: "pilar" },
      { group: "player", prefix: "person" },
    ];

    let manifest = {};

    try {
      const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${folder}?ref=${encodeURIComponent(branch)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const files = await res.json();
      if (Array.isArray(files)) {
        for (const file of files) {
          if (!file || file.type !== "file" || !file.name) continue;
          if (!file.name.toLowerCase().endsWith(".png")) continue;

          const key = file.name.replace(/\.png$/i, "");
          const isKnownPrefix = prefixes.some(
            ({ prefix }) => key === prefix || key.startsWith(`${prefix}_`)
          );
          if (isKnownPrefix) {
            manifest[key] = `./${folder}/${file.name}`;
          }
        }
      }
    } catch (_) {
      // Fallback: tenta base + sequência _1..maxSequential sem depender da API do GitHub
      const trySingle = (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      for (const { prefix } of prefixes) {
        manifest[prefix] = `./${folder}/${prefix}.png`;
        for (let i = 1; i <= maxSequential; i++) {
          const key = `${prefix}_${i}`;
          const src = `./${folder}/${key}.png`;
          const exists = await trySingle(src);
          if (!exists) break;
          manifest[key] = src;
        }
      }
    }

    if (Object.keys(manifest).length === 0) return;

    try {
      const loaded = await loadImages(manifest);
      Object.assign(this.images, loaded);
      this.applyImageAliases();
      this.rebuildVariantSets();
    } catch (err) {
      console.warn("[Cheats] Falha ao carregar variantes:", err);
    }
  }
}
