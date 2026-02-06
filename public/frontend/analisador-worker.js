// /frontend/analisador-worker.js

// CORREÇÃO: Usando os nomes corretos dos ficheiros da biblioteca essentia.js
import { Essentia } from './lib/essentia-core.es.js';
import { EssentiaWASM } from './lib/essentia-wasm.es.js';

let essentia;

self.onmessage = async (event) => {
    const { audioData, resultId } = event.data;

    try {
        if (!essentia) {
            // CORREÇÃO: Apontando para o ficheiro .wasm correto
            const wasmPath = './lib/essentia-wasm.web.wasm';
            essentia = new Essentia(await EssentiaWASM({ locateFile: () => wasmPath }));
            self.postMessage({ status: 'ready' }); // Envia 'ready' só depois de carregar o WASM
        }

        const audioVector = essentia.arrayToVector(new Float32Array(audioData));
        const results = essentia.MusicExtractor(audioVector);
        
        self.postMessage({
            status: 'success',
            data: results,
            resultId: resultId
        });

    } catch (e) {
        self.postMessage({
            status: 'error',
            error: e.message,
            resultId: resultId
        });
    }
};