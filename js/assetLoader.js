// Carrega uma única imagem de forma assíncrona usando Promise
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image(); // Cria um elemento <img> em memória (sem precisar estar no HTML)
    // Disparado quando o navegador termina de carregar o arquivo de imagem
    img.onload = () => resolve(img);
    // Disparado se o caminho estiver errado ou o arquivo estiver corrompido
    img.onerror = () => reject(new Error("Falha ao carregar imagem: " + src));
    // Inicia o carregamento ao atribuir o caminho (sempre depois de configurar onload/onerror)
    img.src = src;
  });
}

// Recebe um objeto { nomeChave: "caminho/da/imagem.png" } e carrega todas em paralelo
async function loadImages(manifest) {
  // Transforma { floor: "./images/chao.png", ... } em [["floor", "./images/chao.png"], ...]
  const entries = Object.entries(manifest);
  // Dispara todos os loadImage ao mesmo tempo e aguarda todos terminarem
  const loaded = await Promise.all(
    entries.map(async ([key, src]) => [key, await loadImage(src)])
  );
  // Reconstrói o objeto final no formato { floor: HTMLImageElement, ... }
  return Object.fromEntries(loaded);
}