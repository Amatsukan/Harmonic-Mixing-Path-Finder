const { z } = require("zod");
const graph = require("./graph/tonal_graph");

// Regex para validar o formato da tonalidade (ex: '1A', '12B')
const keyFormatRegex = /^(1[0-2]|[1-9])[AB]$/;
const invalidKeyFormatMessage = "Formato de tonalidade inválido. Use o formato de '1A' a '12B'.";

// Schema customizado para uma tonalidade válida.
// Valida o formato e a existência no grafo.
const TonalKeySchema = z.string()
  .regex(keyFormatRegex, invalidKeyFormatMessage)
  .refine(key => graph[key], (key) => ({
    message: `Tonalidade '${key}' não encontrada no grafo.`,
  }));

// Schema para a rota /api/path
const PathRequestSchema = z.object({
  start: TonalKeySchema,
  end: TonalKeySchema,
  avoid: z.array(TonalKeySchema).optional().default([]),
  waypoints: z.array(TonalKeySchema).optional().default([]),
});

// Schema para a rota /api/sort
const SortRequestSchema = z.object({
  songs: z.array(
    z.object({
      name: z.string({ required_error: "O nome da música é obrigatório."}).min(1, "O nome da música não pode ser vazio."),
      key: TonalKeySchema,
    })
  ).min(2, "É necessário fornecer pelo menos duas músicas para organizar."),
});

module.exports = {
  PathRequestSchema,
  SortRequestSchema,
};