const { dijkstra } = require("../graph/dijkstra");
const { SortRequestSchema } = require("../schemas");

function handleSortRequest(req, res, next) {
  try {
    // 1. Validar o corpo da requisição com o schema do Zod.
    const { songs } = SortRequestSchema.parse(req.body);

    // 2. A validação de chaves e a quantidade mínima de músicas já foram feitas pelo Zod.
    // O código abaixo pode ser simplificado.
    const keys = new Set(songs.map(song => song.key));

    // 3. Pré-calcular custos entre todas as chaves (matriz de adjacência)
    const keyArray = Array.from(keys);
    const costs = {};
    for (const k1 of keyArray) {
      costs[k1] = {};
      for (const k2 of keyArray) {
        if (k1 !== k2) {
          costs[k1][k2] = dijkstra(k1, k2, []).cost;
        }
      }
    }

    // 4. Algoritmo "Vizinho Mais Próximo"
    let bestTour = [];
    let minTotalCost = Infinity;

    for (const startSong of songs) {
      let currentTour = [startSong];
      let currentCost = 0;
      let unvisited = songs.filter(s => s !== startSong);

      while (unvisited.length > 0) {
        const lastSongInTour = currentTour[currentTour.length - 1];
        let nearestNeighbor = null;
        let minSegmentCost = Infinity;

        for (const neighbor of unvisited) {
          const segmentCost = costs[lastSongInTour.key][neighbor.key] ?? Infinity;
          if (segmentCost < minSegmentCost) {
            minSegmentCost = segmentCost;
            nearestNeighbor = neighbor;
          }
        }
        
        if (!nearestNeighbor) break; // No path found

        currentCost += minSegmentCost;
        currentTour.push(nearestNeighbor);
        unvisited = unvisited.filter(s => s !== nearestNeighbor);
      }

      if (currentTour.length === songs.length && currentCost < minTotalCost) {
        minTotalCost = currentCost;
        bestTour = currentTour;
      }
    }

    res.json({ sortedSongs: bestTour, totalCost: minTotalCost });
  } catch (error) {
    // 5. Se a validação falhar, o erro é passado para o middleware de erro centralizado.
    next(error);
  }
}

module.exports = handleSortRequest;