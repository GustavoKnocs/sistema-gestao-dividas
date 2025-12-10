const API_URL = 'http://localhost:3000/api/dividas';
const statusEl = document.getElementById('status-conexao');
const listaEl = document.getElementById('lista-dividas');

// --- Requisito C: Cache LocalStorage ---
function atualizarStatus(online) {
    if (online) {
        statusEl.textContent = 'Servidor Online';
        statusEl.className = 'status online';
    } else {
        statusEl.textContent = 'Modo Offline (Visualização)';
        statusEl.className = 'status offline';
    }
}

// Função Principal de Listagem (GET)
async function carregarDividas() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Erro na API');
        
        const dados = await response.json();
        
        // Sucesso: Salva no Cache e renderiza
        localStorage.setItem('dividas_cache', JSON.stringify(dados));
        renderizarLista(dados);
        atualizarStatus(true);

    } catch (error) {
        console.warn('Erro de conexão:', error);
        
        // Falha: Tenta ler do Cache
        const cache = localStorage.getItem('dividas_cache');
        if (cache) {
            renderizarLista(JSON.parse(cache));
        } else {
            listaEl.innerHTML = '<p>Sem conexão e sem dados em cache.</p>';
        }
        atualizarStatus(false);
    }
}

// Renderização na Tela
function renderizarLista(lista) {
    listaEl.innerHTML = '';
    
    if (lista.length === 0) {
        listaEl.innerHTML = '<p class="empty-msg">Nenhuma dívida cadastrada.</p>';
        return;
    }

    lista.forEach(divida => {
        const card = document.createElement('div');
        card.className = 'divida-card';
        
        // Formata valor para moeda BRL
        const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(divida.valor);

        card.innerHTML = `
            <div class="divida-header">
                <strong>${divida.nome}</strong>
                <span class="badge ${divida.situacao}">${divida.situacao}</span>
            </div>
            <div class="divida-body">
                <p class="text-light">CPF: ${divida.cpf}</p>
                <p>${divida.descricao}</p>
                <div class="divida-valor">${valorFormatado}</div>
                ${divida.arquivo ? `<a href="http://localhost:3000/uploads/${divida.arquivo}" target="_blank" style="font-size:0.8rem">📄 Ver Comprovante</a>` : ''}
            </div>
            <button class="btn-delete" onclick="deletarDivida('${divida.id}')">Excluir</button>
        `;
        listaEl.appendChild(card);
    });
}

// Cadastro (POST)
document.getElementById('form-divida').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            alert('Dívida cadastrada com sucesso!');
            e.target.reset();
            carregarDividas();
        } else {
            const erro = await response.json();
            alert('Erro: ' + erro.error);
        }
    } catch (error) {
        alert('Você está offline. Não é possível salvar novos dados agora.');
    }
});

// Exclusão (DELETE)
async function deletarDivida(id) {
    if (!confirm('Tem certeza que deseja excluir este registro?')) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (response.ok) {
            carregarDividas();
        } else {
            alert('Erro ao excluir.');
        }
    } catch (error) {
        alert('Ação indisponível offline.');
    }
}

// Inicializa
carregarDividas();