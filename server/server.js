const express = require('express');
const cors = require('cors');
const fs = require('fs');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
// Servir arquivos estáticos (Front-end e Uploads)
app.use('/uploads', express.static('uploads'));
app.use(express.static(path.join(__dirname, '../client')));

// --- Configuração Multer (Uploads) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir);
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        // Sanitiza o nome do arquivo também para evitar problemas no sistema de arquivos
        const nomeLimpo = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
        cb(null, Date.now() + '-' + nomeLimpo);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Apenas arquivos PDF são permitidos!'), false);
    }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });
const DB_FILE = 'database.json';

// --- SEGURANÇA E UTILITÁRIOS ---

// 1. Função para remover tags HTML (Previne XSS) e espaços extras
const sanitizarString = (str) => {
    if (typeof str !== 'string') return '';
    return str
        .replace(/</g, "&lt;") // Troca < por &lt;
        .replace(/>/g, "&gt;") // Troca > por &gt;
        .trim(); // Remove espaços do começo e fim
};

// 2. Validador de Email simples (Regex)
const emailValido = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
};

// 3. Validador de CPF (Formato XXX.XXX.XXX-XX)
const cpfValido = (cpf) => {
    // Regex estrita: 3 digitos, ponto, 3 digitos, ponto, 3 digitos, traço, 2 digitos
    const re = /^\d{3}\.\d{3}\.\d{3}\-\d{2}$/;
    return re.test(cpf);
}

// --- Persistência de Dados ---
const lerBanco = () => {
    if (!fs.existsSync(DB_FILE)) return [];
    try {
        const data = fs.readFileSync(DB_FILE);
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
};

const salvarBanco = (data) => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// --- ROTAS ---

// Rota Coringa para o Front-end (Precisa vir antes ou depois dependendo da ordem, 
// mas geralmente definimos as rotas da API primeiro)
// OBS: Deixarei no final para não conflitar com /api/

// GET: Listar
app.get('/api/dividas', (req, res) => {
    const dividas = lerBanco();
    res.json(dividas);
});

// POST: Criar (AGORA COM TRATAMENTO DE DADOS)
app.post('/api/dividas', upload.single('comprovante'), (req, res) => {
    try {
        let { nome, cpf, email, endereco, valor, descricao, situacao, numeroProcesso } = req.body;

        // --- ETAPA 1: Sanitização (Limpeza) ---
        nome = sanitizarString(nome);
        cpf = sanitizarString(cpf);
        email = sanitizarString(email).toLowerCase(); // Emails sempre minúsculos
        endereco = sanitizarString(endereco);
        descricao = sanitizarString(descricao);
        situacao = sanitizarString(situacao);
        numeroProcesso = sanitizarString(numeroProcesso);

        // --- ETAPA 2: Validação (Regras de Negócio) ---
        const erros = [];

        // Validação Nome (Mínimo 3 letras, sem números soltos bizarros)
        if (!nome || nome.length < 3) erros.push("Nome deve ter no mínimo 3 caracteres.");
        if (/^[\d\s]+$/.test(nome)) erros.push("Nome não pode conter apenas números."); // Impede "12345"

        // Validação CPF
        if (!cpf) erros.push("CPF é obrigatório.");
        else if (!cpfValido(cpf)) erros.push("CPF inválido. Use o formato 000.000.000-00.");

        // Validação Email
        if (!email || !emailValido(email)) erros.push("E-mail inválido ou vazio.");

        // Validação Descrição
        if (!descricao || descricao.length < 5) erros.push("Descrição muito curta.");
        
        // Validação Numérica Rigorosa (Valor)
        const valorNumerico = parseFloat(valor);
        if (isNaN(valorNumerico)) {
            erros.push("O valor deve ser numérico.");
        } else if (valorNumerico <= 0) {
            erros.push("O valor da dívida deve ser maior que zero.");
        } else if (valorNumerico > 10000000) { // Limite de 10 milhões (Realismo)
            erros.push("Valor excede o limite permitido pelo sistema.");
        }

        // Verifica status válido
        const statusPermitidos = ['Pendente', 'Pago'];
        if (!statusPermitidos.includes(situacao)) {
            erros.push("Situação inválida.");
        }

        // Se houver erros, retorna 400 (Bad Request) e para aqui
        if (erros.length > 0) {
            // Se subiu arquivo mas deu erro, seria ideal deletar o arquivo aqui (boa prática)
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path); 
            }
            return res.status(400).json({ error: erros.join(" | ") });
        }

        // --- ETAPA 3: Persistência ---
        const dividas = lerBanco();
        
        const novaDivida = {
            id: Date.now().toString(),
            nome, 
            cpf, 
            email,
            endereco: endereco || 'Não informado',
            valor: valorNumerico, // Salva como número, não string
            descricao,
            situacao,
            numeroProcesso: numeroProcesso || 'N/A',
            arquivo: req.file ? req.file.filename : null,
            dataCriacao: new Date().toISOString()
        };

        dividas.push(novaDivida);
        salvarBanco(dividas);

        res.status(201).json(novaDivida);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno no servidor.' });
    }
});

// DELETE: Excluir
app.delete('/api/dividas/:id', (req, res) => {
    const { id } = req.params;
    let dividas = lerBanco();
    const tamanhoOriginal = dividas.length;

    // Encontra a dívida para tentar deletar o arquivo associado (Limpeza)
    const dividaParaDeletar = dividas.find(d => d.id === id);
    
    if (!dividaParaDeletar) {
        return res.status(404).json({ error: 'Dívida não encontrada.' });
    }

    // Remove do Array
    dividas = dividas.filter(divida => divida.id !== id);
    salvarBanco(dividas);

    // Remove o arquivo físico se existir
    if (dividaParaDeletar.arquivo) {
        const caminhoArquivo = path.join(__dirname, 'uploads', dividaParaDeletar.arquivo);
        if (fs.existsSync(caminhoArquivo)) {
            fs.unlinkSync(caminhoArquivo);
        }
    }

    res.json({ message: 'Dívida excluída com sucesso.' });
});

// Rota Coringa para o Front-end (SPA) - Versão segura com Regex
app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

app.listen(PORT, () => {
    console.log(`Projeto rodando em: http://localhost:${PORT}`);
});