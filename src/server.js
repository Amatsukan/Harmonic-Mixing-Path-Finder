import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

// Importa as suas rotas de API
import pathRouter from './routes/path.js';
import sortRouter from './routes/sort.js';

// --- Configuração inicial ---
const app = express();
const port = 3000;

// Configuração para resolver o __dirname no ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.join(__dirname, '..', 'public');

// --- Middlewares ---
app.use(express.json());

// CORREÇÃO: Sirva todos os ficheiros estáticos da pasta 'public'
// Isto fará com que 'main.js', 'style.css', etc., sejam encontrados corretamente.
app.use(express.static(publicPath));


// --- Rotas da API ---
app.use('/api/path', pathRouter);
app.use('/api/sort', sortRouter);


// --- Rotas para servir os ficheiros HTML ---

// Rota principal que serve o index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

// Rotas para as outras páginas da aplicação
app.get('/:pageName.html', (req, res) => {
    const { pageName } = req.params;
    // Validação simples para evitar acesso a ficheiros indesejados
    if (['analisador', 'router', 'sorter'].includes(pageName)) {
        res.sendFile(path.join(publicPath, `${pageName}.html`));
    } else {
        res.status(404).send('Página não encontrada');
    }
});


// --- Iniciar o Servidor ---
app.listen(port, () => {
    console.log(`Servidor a rodar em http://localhost:${port}`);
});
