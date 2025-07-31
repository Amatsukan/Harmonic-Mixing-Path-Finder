// /frontend/main.js - REESCRITO

document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('audio-file-input');
    const analyzeButton = document.getElementById('analyze-button');
    const statusMessage = document.getElementById('status-message');
    const resultsContainer = document.getElementById('results-container');

    if (!window.Worker) {
        updateGlobalStatus("Erro crítico: O seu navegador não suporta Web Workers.", true);
        analyzeButton.disabled = true;
        fileInput.disabled = true;
        return;
    }

    const audioWorker = new Worker('/frontend/analisador-worker.js', { type: 'module' });

    let filesToProcess = 0;
    let filesProcessed = 0;

    fileInput.addEventListener('change', () => {
        const files = fileInput.files;
        if (files.length > 0) {
            analyzeButton.disabled = false;
            updateGlobalStatus(`${files.length} ficheiro(s) selecionado(s). Pronto para analisar.`);
        } else {
            analyzeButton.disabled = true;
            updateGlobalStatus("Aguardando ficheiros...");
        }
    });

    analyzeButton.addEventListener('click', () => {
        const files = fileInput.files;
        if (files.length === 0) {
            updateGlobalStatus("Por favor, selecione pelo menos um ficheiro de áudio.", true);
            return;
        }

        analyzeButton.disabled = true;
        resultsContainer.innerHTML = '';
        filesToProcess = files.length;
        filesProcessed = 0;
        updateGlobalStatus(`A preparar ${filesToProcess} ficheiro(s)...`, false, true);

        Array.from(files).forEach(file => {
            const reader = new FileReader();
            const resultId = `result-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

            // Cria um cartão de resultado imediatamente com status de "A ler"
            createResultCard(resultId, file.name);

            reader.onload = (event) => {
                const audioData = event.target.result;
                updateCardStatus(resultId, 'Ficheiro lido. A enviar para análise...');
                // Envia os dados para o worker
                audioWorker.postMessage({ audioData, resultId, fileName: file.name }, [audioData]);
            };

            reader.onerror = () => {
                updateCardStatus(resultId, `Erro ao ler o ficheiro ${file.name}.`, true);
                filesProcessed++;
                updateGlobalStatus();
            };

            reader.readAsArrayBuffer(file);
        });
    });

    audioWorker.onmessage = (event) => {
        const { status, data, error, resultId } = event.data;

        if (status === 'ready') {
            console.log('Worker está pronto.');
            updateGlobalStatus("Analisador pronto. Por favor, selecione os seus ficheiros.");
            fileInput.disabled = false;
            return;
        }
        
        filesProcessed++;
        updateGlobalStatus(`Analisando... (${filesProcessed} de ${filesToProcess} concluído(s))`, false, true);

        if (status === 'success') {
            displayResults(resultId, data);
        } else {
            updateCardStatus(resultId, `Erro na análise: ${error}`, true);
        }

        if (filesProcessed === filesToProcess) {
            updateGlobalStatus(`Análise de todos os ${filesToProcess} ficheiros concluída!`);
            analyzeButton.disabled = false;
            fileInput.value = ''; // Limpa a seleção
        }
    };

    audioWorker.onerror = (err) => {
        console.error("Ocorreu um erro fatal no Web Worker:", err);
        updateGlobalStatus(`Erro fatal no Worker: ${err.message}. Verifique a consola.`, true);
        analyzeButton.disabled = false;
    };
    
    function updateGlobalStatus(message, isError = false, showLoader = false) {
        statusMessage.innerHTML = message;
        statusMessage.style.color = isError ? 'var(--color-error)' : 'var(--color-text-secondary)';
        if (showLoader) {
            const loader = document.createElement('span');
            loader.className = 'loader';
            statusMessage.appendChild(loader);
        }
    }

    function createResultCard(resultId, fileName) {
        const resultCard = document.createElement('div');
        resultCard.className = 'result-card';
        resultCard.id = resultId;
        resultCard.innerHTML = `
            <h3>${fileName}</h3>
            <p class="card-status">A aguardar processamento...</p>
        `;
        resultsContainer.appendChild(resultCard);
    }
    
    function updateCardStatus(resultId, message, isError = false) {
        const cardStatus = document.querySelector(`#${resultId} .card-status`);
        if (cardStatus) {
            cardStatus.textContent = message;
            if (isError) {
                cardStatus.classList.add('error');
            }
        }
    }

    function displayResults(resultId, analysisData) {
        const resultCard = document.getElementById(resultId);
        if (!resultCard) return;

        // Limpa o status anterior
        const cardStatus = resultCard.querySelector('.card-status');
        if (cardStatus) cardStatus.remove();

        // Extrai os dados com segurança
        const key = analysisData?.tonal?.key_key || 'N/A';
        const scale = analysisData?.tonal?.key_scale || '';
        const confidence = analysisData?.tonal?.key_confidence || 0;
        const bpm = analysisData?.rhythm?.bpm || 0;

        resultCard.innerHTML += `
            <div class="result-details">
                <p><strong>Tonalidade:</strong> ${key} ${scale}</p>
                <p><strong>Confiança (Tonalidade):</strong> ${Math.round(confidence * 100)}%</p>
                <p><strong>BPM:</strong> ${Math.round(bpm)}</p>
            </div>
            <details>
                <summary>Ver dados completos (JSON)</summary>
                <pre>${JSON.stringify(analysisData, null, 2)}</pre>
            </details>
        `;
    }

    // Estado inicial
    updateGlobalStatus("A carregar o motor de análise...", false, true);
    fileInput.disabled = true;
});