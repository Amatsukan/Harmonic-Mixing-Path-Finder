const { dijkstra } = require("../graph/dijkstra");
const { PathRequestSchema } = require("../schemas");

function handlePathRequest(req, res, next) {
  try {
    // 1. Validar e extrair os dados do corpo da requisição usando o schema do Zod.
    // O .parse() irá disparar um ZodError se a validação falhar.
    const { start, end, avoid, waypoints } = PathRequestSchema.parse(req.body);

    const pointsToVisit = [start, ...waypoints, end];

    // A validação de que os pontos existem no grafo já é feita pelo TonalKeySchema,
    // então o loop abaixo não é mais necessário.

    let fullPath = [];
    let totalCost = 0;

    for (let i = 0; i < pointsToVisit.length - 1; i++) {
      const segmentStart = pointsToVisit[i];
      const segmentEnd = pointsToVisit[i + 1];

      const segmentResult = dijkstra(segmentStart, segmentEnd, avoid);

      if (segmentResult.cost === Infinity) {
        return res.status(400).json({ error: `Não foi possível encontrar um caminho de ${segmentStart} para ${segmentEnd}.` });
      }

      totalCost += segmentResult.cost;
      // Adiciona o caminho do primeiro segmento por completo.
      // Para os segmentos seguintes, remove o primeiro nó para evitar duplicatas.
      fullPath.push(...(i === 0 ? segmentResult.path : segmentResult.path.slice(1)));
    }

    res.json({ cost: totalCost, path: fullPath });
  } catch (error) {
    // 2. Se a validação falhar, o erro é passado para o middleware de erro centralizado.
    next(error);
  }
}

module.exports = handlePathRequest;