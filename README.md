# Tektra

## Sistema de Gestão de Rastreadores

O projeto consiste no desenvolvimento de um **Sistema de Gestão de Rastreadores**, com foco central no controle individual de ativos, na rastreabilidade operacional de ponta a ponta e na gestão eficiente de ocorrências.

### Principais Funcionalidades

Nosso sistema é responsável por cobrir todo o ciclo de vida dos equipamentos através das seguintes features:

* **Controle Individual:** Identificação única para cada equipamento cadastrado.
* **Rastreabilidade Física:** Registro completo de todas as movimentações (entrada em estoque, instalação, retirada, retorno, manutenção e venda).
* **Histórico Detalhado:** Log completo de todas as interações entre o equipamento, a empresa e o técnico responsável.
* **Gestão de Ocorrências:** Controle de questões administrativas, como extravio, dano ou não devolução de rastreadores.
* **Responsabilização:** Atribuição clara de responsabilidade a técnicos, empresas parceiras ou ao controle interno.
* **Dashboards e Relatórios:** Ferramentas visuais e de dados analíticos para apoio estratégico à tomada de decisão.
* **Acompanhamento Logístico:** Integração no sistema para o acompanhamento de equipamentos enviados via correio para os clientes.
* **Controle de Acesso:** Gestão de permissões limitadas e específicas para cada perfil de usuário.

### Nosso Diferencial

A arquitetura da nossa solução **separa claramente as movimentações físicas das ocorrências administrativas**. Essa abordagem garante muito mais organização, clareza na atribuição de responsabilidades e viabiliza processos de auditoria transparentes e precisos.

## Alunos integrantes da equipe

* Arthur Jansen Oliveira
* Diogo Augusto Magalhães Marques
* Fernanda Soares Oliveira Cunha
* Gabriel Lacerda Lemos da Silva
* João Pedro Bomfim Victor
* Maria Clara Neri Stankunas

## Professores responsáveis

* Luiz Carlos da Silva
* Michelle Hanne Soares de Andrade
* Nelson Ribeiro de Carvalho Junior

---

## Instruções de Utilização

Antes de iniciar, certifique-se de que sua máquina possui os seguintes pré-requisitos:

* **[Docker](https://www.docker.com/products/docker-desktop/) e Docker Compose:** Essenciais para rodar a infraestrutura do backend em containers.
* **[Node.js (LTS)](https://nodejs.org/en) e npm:** Necessários para gerenciar e rodar o frontend.
* **[Git](https://git-scm.com/):** Para clonar e gerenciar o repositório.
* **[Java 17 (JDK)](https://www.oracle.com/java/technologies/javase/jdk17-archive-downloads.html):** Caso deseje rodar ou debugar o backend localmente sem o Docker.

### Configuração e Execução do Backend (Docker)

O backend utiliza o Docker para padronizar o ambiente. O container subirá automaticamente as dependências do Maven e a aplicação.

**1. Clonar o Repositório**
```bash
git clone https://github.com/ICEI-PUC-Minas-PMGES-TI/pmg-es-2026-1-ti3-9577100-tektra.git
```

**2. Configurar o Ambiente**
Navegue até a pasta do backend:
```bash
cd Codigo/Backend
```
O projeto requer algumas variáveis de ambiente. No backend, copie `Codigo/Backend/.env.example` para `Codigo/Backend/.env` e preencha os valores (o arquivo `.env` não vai para o Git):
* `DB_URL`: URL JDBC do Postgres (`jdbc:postgresql://...`, com `sslmode=require` na Neon).
* `DB_USER`: Usuário do banco de dados.
* `DB_PASSWORD`: Senha de acesso ao banco.
* `JWT_SECRET`: Segredo do login. Também cifra a chave da OpenAI salva no chat. Obrigatório.
* `SEURASTREIO_API_KEY`: Chave da API do SeuRastreio, somente no servidor.
* `SEED_PAGINATION`: Deixe `false`, salvo para gerar massa de demonstração.
* `CORS_ALLOWED_ORIGINS`: Origem do frontend, por exemplo `http://localhost:5173`.

No frontend, `Codigo/Front/tektra/.env` leva só o que é público de build, em especial `VITE_API_URL`. Não coloque chave de banco, JWT, SeuRastreio ou OpenAI no frontend.

**3. Rodar o Servidor via Docker**
Inicie o container do backend. Este comando irá construir a imagem, baixar os pacotes do Maven e rodar a aplicação:
```bash
docker-compose up --build
```

O servidor estará rodando em `http://localhost:8080`.

### Configuração e Execução do Frontend (React + Vite)

Com o backend rodando, abra um **novo terminal** para iniciar o frontend.

**1. Acessar a pasta do Frontend**
```bash
cd Codigo/Front/tektra
```

**2. Instalar Dependências**
Baixe as bibliotecas do projeto:
```bash
npm install
```

**3. Iniciar o Servidor de Desenvolvimento**
```bash
npm run dev
```
Acesse o link gerado no terminal (geralmente `http://localhost:5173`) pelo seu navegador.

O primeiro boot só cria um administrador se a tabela de usuários estiver vazia. A senha não é escrita no log e uma senha já existente não é revertida. O seed de demonstração fica desligado (`SEED_PAGINATION=false`).
