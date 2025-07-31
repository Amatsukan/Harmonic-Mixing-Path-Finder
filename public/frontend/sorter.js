// /frontend/sorter.js - REESCRITO

document.addEventListener('DOMContentLoaded', () => {
    const songList = document.getElementById('song-list');
    const addSongBtn = document.getElementById('add-song-btn');
    const sorterForm = document.getElementById('sorter-form');
    const resultContainer = document.getElementById('sorted-result-container');
    const resultDiv = document.getElementById('sorted-result');
    let songCount = 0;

    const createSongInput = (name = '', key = '') => {
        const songEntry = document.createElement('div');
        songEntry.classList.add('song-entry');
        songEntry.innerHTML = `
            <div class="form-group">
                <label for="song-name-${songCount}">Nome da Música:</label>
                <input type="text" id="song-name-${songCount}" class="song-name" placeholder="Ex: My Awesome Track" value="${name}" required>
            </div>
            <div class="form-group">
                <label for="song-key-${songCount}">Tonalidade (Camelot):</label>
                <input type="text" id="song-key-${songCount}" class="song-key" placeholder="Ex: 8A" value="${key}" required>
            </div>
            <button type="button" class="btn btn-secondary remove-song-btn">Remover</button>
        `;
        songList.appendChild(songEntry);

        songEntry.querySelector('.remove-song-btn').addEventListener('click', () => {
            songEntry.remove();
        });
        songCount++;
    };
    
    const populateFromSessionStorage = () => {
        const tracksData = sessionStorage.getItem('tracksForSorter');
        if (tracksData) {
            try {
                const songs = JSON.parse(tracksData);
                if (Array.isArray(songs) && songs.length > 0) {
                    songList.innerHTML = ''; // Limpa os campos iniciais
                    songs.forEach(song => createSongInput(song.name, song.key));
                }
                // Limpa os dados para não recarregar na mesma sessão
                sessionStorage.removeItem('tracksForSorter'); 
            } catch (e) {
                console.error("Erro ao processar dados das músicas:", e);
                sessionStorage.removeItem('tracksForSorter');
                createSongInput(); // Adiciona um campo inicial em caso de erro
            }
        } else {
            // Adiciona dois campos iniciais se não houver dados
            createSongInput();
            createSongInput();
        }
    };

    addSongBtn.addEventListener('click', () => createSongInput());

    sorterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const songs = [];
        const songEntries = songList.querySelectorAll('.song-entry');
        songEntries.forEach(entry => {
            const name = entry.querySelector('.song-name').value.trim();
            const key = entry.querySelector('.song-key').value.trim().toUpperCase();
            if (name && key) {
                songs.push({ name, key });
            }
        });

        if (songs.length < 2) {
            alert('Por favor, adicione pelo menos duas músicas.');
            return;
        }

        try {
            const res = await fetch('/api/sort', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ songs }),
            });

            const data = await res.json();
            if (!res.ok) {
                let message = data.error || 'Ocorreu um erro no servidor.';
                if (data.details) {
                    message += "\n" + data.details.map(d => `- ${d.message}`).join('\n');
                }
                throw new Error(message);
            }
            displayResults(data);
        } catch (error) {
            resultDiv.innerHTML = `<pre class="error-message">Erro:\n${error.message}</pre>`;
            resultContainer.classList.remove('hidden');
        }
    });

    const displayResults = (data) => {
        resultDiv.innerHTML = ''; // Limpa resultados anteriores
        const { sortedSongs, totalCost } = data;
        
        const list = document.createElement('ol');
        sortedSongs.forEach(song => {
            const item = document.createElement('li');
            item.textContent = `${song.name} (${song.key})`;
            list.appendChild(item);
        });

        const costP = document.createElement('p');
        costP.innerHTML = `<strong>Custo Harmônico Total:</strong> ${totalCost}`;
        
        resultDiv.appendChild(costP);
        resultDiv.appendChild(list);
        resultContainer.classList.remove('hidden');
    };

    // Inicia a página
    populateFromSessionStorage();
});