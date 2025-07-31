// public/frontend/analisador.js

const fileInput = document.getElementById('fileInput');
const analyzeButton = document.getElementById('analyzeButton');
const sendToSorterButton = document.getElementById('sendToSorterButton');
const resultsDiv = document.getElementById('results');

let audioFiles = [];
let analysisResults = [];
let worker;
let filesToProcess = 0;
let filesProcessed = 0;

// Crie uma única instância do AudioContext para ser reutilizada.
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// --- Funções de UI Refatoradas ---
function setStatus(message, showLoader = false) {
    resultsDiv.innerHTML = ''; // Limpa o conteúdo anterior
    const p = document.createElement('p');
    p.innerHTML = message; // Permite tags como <strong>
    if (showLoader) {
        const loader = document.createElement('span');
        loader.className = 'loader';
        p.appendChild(document.createTextNode(' ')); // Espaço antes do loader
        p.appendChild(loader);
    }
    resultsDiv.appendChild(p);
}

function setStatusError(message) {
    setStatus(message);
    const p = resultsDiv.querySelector('p');
    if (p) {
        p.style.color = 'red';
    }
}

function setupResultsUI() {
    resultsDiv.innerHTML = ''; // Limpa o conteúdo anterior
    const statusP = document.createElement('p');
    statusP.className = 'status-message';
    resultsDiv.appendChild(statusP);

    const ul = document.createElement('ul');
    ul.id = 'result-list';
    resultsDiv.appendChild(ul);
}

function initializeWorker() {
    // Cria o worker, especificando que ele é um módulo para que possa usar 'import'.
    worker = new Worker('frontend/analisador-worker.js', { type: 'module' });

    worker.onmessage = (event) => {
        const { type, payload } = event.data;
        if (type === 'ready') {
            setStatus('Analisador pronto. Por favor, selecione os ficheiros de áudio.');
            analyzeButton.disabled = false;
            fileInput.disabled = false;
        } else if (type === 'result') {
            handleWorkerResult(payload);
        } else if (type === 'analysis_error') {
            handleAnalysisError(payload);
        } else if (type === 'error') {
            console.error("Payload do Erro do Worker:", payload);
            setStatusError(payload);
            analyzeButton.disabled = true;
            fileInput.disabled = true;
        }
    };

    worker.onerror = (error) => {
        // O objeto de erro de um worker pode não ter detalhes por razões de segurança (ex: erro de script cross-origin).
        // A mensagem de erro genérica é mais útil neste caso.
        console.error("Ocorreu um erro no Web Worker. Objeto do erro:", error);
        let errorMessage = 'Ocorreu um erro fatal com o Web Worker. Verifique a consola para detalhes.';
        // Tenta obter uma mensagem mais específica, se disponível.
        if (error.message) errorMessage += `<br>Mensagem: ${error.message}`;
        setStatusError(errorMessage + '<br>Por favor, atualize a página.');
        analyzeButton.disabled = true;
        fileInput.disabled = true;
    };
    
    analyzeButton.disabled = true;
    fileInput.disabled = true;
    setStatus('A carregar componentes de análise...', true);
}

function handleWorkerResult(result) {
    filesProcessed++;
    const resultList = document.getElementById('result-list');
    
    if (result.camelotKey) {
        analysisResults.push({ name: result.name.replace(/\.[^/.]+$/, ""), key: result.camelotKey });
    }

    const listItem = document.createElement('li');
    listItem.classList.add('result-item');
    listItem.innerHTML = `
        <strong>${result.name}</strong><br>
        Tonalidade (Camelot): ${result.camelotKey || 'Não foi possível determinar'}<br>
        Confiança: ${result.confidence}%
    `;
    if (resultList) {
        resultList.appendChild(listItem);
    }
    
    checkIfAnalysisIsComplete();
}

function handleAnalysisError(errorPayload) {
    filesProcessed++;
    const resultList = document.getElementById('result-list');
    
    const listItem = document.createElement('li');
    listItem.classList.add('result-item', 'error-item');
    listItem.innerHTML = `
        <strong>${errorPayload.name}</strong><br>
        <span style="color: red;">Erro na análise: ${errorPayload.message}</span>
    `;
    if (resultList) {
        resultList.appendChild(listItem);
    }
    
    checkIfAnalysisIsComplete();
}

function checkIfAnalysisIsComplete() {
    const statusP = resultsDiv.querySelector('p.status-message');
    if (filesProcessed === filesToProcess) {
        if (statusP) statusP.remove();
        
        if (analysisResults.length > 0) {
            sendToSorterButton.classList.remove('hidden');
        }
        analyzeButton.disabled = false;
    } else {
         if(statusP) {
            statusP.innerHTML = `A analisar ${filesProcessed + 1} de ${filesToProcess}... `;
            const loader = document.createElement('span');
            loader.className = 'loader';
            statusP.appendChild(loader);
         }
    }
}

fileInput.addEventListener('change', async (event) => {
    const files = event.target.files;
    if (!files.length) return;

    setStatus(`A decodificar ${files.length} ficheiro(s)...`, true);
    analyzeButton.disabled = true;
    sendToSorterButton.classList.add('hidden');
    audioFiles = [];
    analysisResults = [];

    const decodePromises = Array.from(files).map(file => {
        return new Promise(async (resolve, reject) => {
            try {
                const arrayBuffer = await file.arrayBuffer();
                audioContext.decodeAudioData(arrayBuffer, 
                    (buffer) => {
                        const channelData = buffer.getChannelData(0);
                        audioFiles.push({ name: file.name, channelData: channelData });
                        resolve();
                    }, 
                    (error) => reject(new Error(`Erro ao decodificar ${file.name}: ${error.message}`))
                );
            } catch (e) {
                reject(new Error(`Erro ao ler o ficheiro ${file.name}: ${e.message}`));
            }
        });
    });

    try {
        await Promise.all(decodePromises);
        setStatus(`<strong>${audioFiles.length}</strong> áudio(s) pronto(s) para análise.`);
        analyzeButton.disabled = false;
    } catch (error) {
         setStatusError(`${error.message}. Verifique a consola.`);
    }
});

analyzeButton.addEventListener('click', () => {
    if (!worker || !audioFiles.length) {
        setStatusError('Nenhum áudio carregado ou o analisador não está pronto.');
        return;
    }
    setupResultsUI();
    const statusP = resultsDiv.querySelector('p.status-message');
    statusP.innerHTML = `A iniciar análise de ${audioFiles.length} música(s)... `;
    const loader = document.createElement('span');
    loader.className = 'loader';
    statusP.appendChild(loader);
    
    analyzeButton.disabled = true;
    sendToSorterButton.classList.add('hidden');
    analysisResults = [];
    filesToProcess = audioFiles.length;
    filesProcessed = 0;
    
    audioFiles.forEach(file => {
        worker.postMessage({ file: { name: file.name }, channelData: file.channelData }, [file.channelData.buffer]);
    });
    audioFiles = [];
});

sendToSorterButton.addEventListener('click', () => {
    if (analysisResults.length > 0) {
        sessionStorage.setItem('tracksForSorter', JSON.stringify(analysisResults));
        window.location.href = '/sorter.html';
    }
});

if (window.Worker) {
    initializeWorker();
} else {
    setStatusError('O seu navegador não suporta Web Workers.');
}