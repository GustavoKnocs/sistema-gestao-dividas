# 💰 Sistema de Gestão de Dívidas (Full-Stack)

Projeto desenvolvido como parte da avaliação M3 da disciplina de Programação Web (Univali), focado em arquitetura Cliente-Servidor, persistência de dados e experiência do usuário (UX).

![Screenshot do Projeto](data/print_system.png)

## 🎯 Objetivo
Sistema web para cadastro, listagem e exclusão de dívidas de clientes, com suporte a upload de comprovantes (PDF) e funcionamento offline.

## 🛠️ Tecnologias Utilizadas

**Front-end:**
* HTML5 Semântico
* CSS3 Moderno (Flexbox & Grid Layout)
* JavaScript (ES6+) - Fetch API & DOM Manipulation

**Back-end:**
* Node.js
* Express
* Multer (Gerenciamento de Uploads)
* REST API (GET, POST, DELETE)

## ✨ Funcionalidades Principais

1.  **CRUD Completo:** Cadastro e exclusão de dívidas com validação de campos.
2.  **Upload de Arquivos:** Envio e armazenamento de comprovantes em PDF.
3.  **Modo Offline (Resiliência):** Utilização de `localStorage` para exibir os últimos dados carregados caso o servidor caia (fallback).
4.  **Interface Responsiva:** Layout adaptável para desktop e mobile.
5.  **Feedback Visual:** Indicadores de status de conexão (Online/Offline) e validações de formulário.

## 🚀 Como Rodar o Projeto

### Pré-requisitos
* Node.js instalado na máquina.

### Passo a passo

1.  Clone o repositório:
    ```bash
    git clone [https://github.com/GustavoKnocs/sistema-gestao-dividas.git](https://github.com/GustavoKnocs/sistema-gestao-dividas.git)
    ```

2.  Acesse a pasta do projeto:
    ```bash
    cd sistema-gestao-dividas
    ```

3.  Instale as dependências:
    ```bash
    cd server
    npm install
    ```

4.  Rode o projeto (Isso iniciará o servidor e servirá o front-end):
    ```bash
    npm start
    ```

5.  Acesse no navegador:
    `http://localhost:3000`

---
Desenvolvido por **Gustavo Oliveira**