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
    const prefixMap = {
      floor: "chao",
      forest: "floresta",
      ceiling: "teto",
      pillar: "pilar",
      player: "person",
    };

    const allKeys = Object.keys(this.images || {});

    const getVariants = (prefix) => {
      const regex = new RegExp(`^${prefix}(?:_(\\d+))?$`);

      return allKeys
        .map((key) => {
          const match = key.match(regex);
          if (!match) return null;
          return {
            key,
            index: match[1] !== undefined ? Number(match[1]) : -1, // base ("chao") vem antes de "_1"
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.index - b.index)
        .map((item) => item.key);
    };

    this.variantSets = Object.fromEntries(
      Object.entries(prefixMap).map(([category, prefix]) => [
        category,
        getVariants(prefix),
      ])
    );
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

  probeImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      const sep = url.includes("?") ? "&" : "?";
      img.onload = () => resolve(url);
      img.onerror = () => resolve(null);
      img.src = `${url}${sep}t=${Date.now()}`;
    });
  }

  async buildDynamicManifest(basePath = "./assets/images", lookaheadAfterLast = 4, hardCap = 50) {
    const prefixes = ["person", "chao", "teto", "pilar", "floresta"];
    const manifest = {};

    for (const prefix of prefixes) {
      const baseUrl = `${basePath}/${prefix}.png`;
      if (await this.probeImage(baseUrl)) {
        manifest[prefix] = baseUrl;
      }

      let lastFoundIndex = 0;
      let missesSinceLastFound = 0;

      for (let i = 1; i <= hardCap; i++) {
        // Se já achamos imagens e já erramos N seguidas após a última encontrada, encerra este prefixo
        if (lastFoundIndex > 0 && missesSinceLastFound >= lookaheadAfterLast) {
          break;
        }

        const key = `${prefix}_${i}`;
        const url = `${basePath}/${key}.png`;
        const found = await this.probeImage(url);

        if (found) {
          manifest[key] = found;
          lastFoundIndex = i;
          missesSinceLastFound = 0;
        } else {
          missesSinceLastFound += 1;
        }
      }
    }

    return manifest;
  }

  async loadVariantsManifest() {
    if (typeof loadImages !== "function") return;
    if (this._manifestLoaded) return;
    this._manifestLoaded = true;

    try {
      const manifest = await this.buildDynamicManifest("./assets/images", 4, 50);
      const loaded = await loadImages(manifest);
      if (loaded && typeof loaded === "object") {
        Object.assign(this.images, loaded);
      }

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