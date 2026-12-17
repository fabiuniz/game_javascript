class cls_LevelMap {
  constructor(tileSize = 32, baseFloorY = 232, platformFloorY = 168) {
    this.tileSize = tileSize;
    this.baseFloorY = baseFloorY;
    this.platformFloorY = platformFloorY;

    // Mapa horizontal por colunas (cada caractere = 1 coluna de tileSize px)
    // Legenda: '.' chão | '_' buraco | '=' plataforma alta | 'H' escada (168 <-> 232)
    const asciiMap =
      "........................====H........____===____.H====........===";

    this.columns = this.parseAsciiMap(asciiMap);
  }

  // Converte a string do percurso em objetos de coluna estruturados
  parseAsciiMap(mapStr) {
    return mapStr.split("").map((ch) => {
      switch (ch) {
        case "_":
          return {
            floorY: null, // Buraco sem apoio no piso principal
            hasPlatform: false,
            platformY: null,
            ladder: null,
          };
        case "=":
          return {
            floorY: this.baseFloorY,
            hasPlatform: true,
            platformY: this.platformFloorY,
            ladder: null,
          };
        case "H":
          return {
            floorY: this.baseFloorY,
            hasPlatform: true,
            platformY: this.platformFloorY,
            ladder: {
              topY: this.platformFloorY,
              bottomY: this.baseFloorY + this.tileSize,
            },
          };
        case ".":
        default:
          return {
            floorY: this.baseFloorY,
            hasPlatform: false,
            platformY: null,
            ladder: null,
          };
      }
    });
  }

  // Retorna os dados da coluna correspondente a uma coordenada worldX
  // Se passar do fim do mapa, repete o padrão de forma cíclica
  getColumnAtWorldX(worldX) {
    if (this.columns.length === 0) {
      return {
        index: 0,
        worldStartX: 0,
        floorY: this.baseFloorY,
        hasPlatform: false,
        platformY: null,
        ladder: null,
      };
    }

    const rawIndex = Math.floor(worldX / this.tileSize);
    const len = this.columns.length;
    const wrappedIndex = ((rawIndex % len) + len) % len;
    const col = this.columns[wrappedIndex];

    return {
      index: rawIndex,
      worldStartX: rawIndex * this.tileSize,
      ...col,
    };
  }
}

// Instância global padrão usada pelo jogo sem módulos ES
const LEVEL_MAP = new cls_LevelMap(32, 232, 168);