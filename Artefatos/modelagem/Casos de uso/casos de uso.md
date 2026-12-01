# Casos de Uso - Sistema Tektra

## Índice
* [Visão Geral do Sistema](#visão-geral-do-sistema)
* [Módulo de Chatbot](#módulo-de-chatbot)
* [Módulo de Gerenciamento de Usuários](#módulo-de-gerenciamento-de-usuários)
* [Módulo de Instaladores](#módulo-de-instaladores)
* [Módulo de Integração com Correios](#módulo-de-integração-com-correios)
* [Módulo de Comodato / Aluguel](#módulo-de-comodato--aluguel)
* [Módulo de Vendas](#módulo-de-vendas)
* [Módulo de Rastreadores](#módulo-de-rastreadores)
* [Módulo de Estoque](#módulo-de-estoque)
* [Módulo de Movimentações](#módulo-de-movimentações)
* [Módulo de Dashboard](#módulo-de-dashboard)
* [Módulo de Alertas](#módulo-de-alertas) 
* [Módulo de Ocorrências](#módulo-de-ocorrências)

---

## Visão Geral do Sistema

<div align="center">
  <img width="2000" height="4441" alt="image" src="https://github.com/user-attachments/assets/8d4c1f03-2a83-4ce6-9c24-fe5eb9ebf1ac" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Visão Geral de Casos de Uso do Sistema Tektra |
| **Atores** | Usuário, Administrador, API Correios |
| **Objetivo** | Mapear de forma holística e centralizada a árvore completa de módulos e as fronteiras de acesso de cada ator dentro da plataforma. |
| **Fluxo Principal** | 1. O Usuário gerencia suas credenciais básicas; 2. O Usuário opera os fluxos diários de movimentação, suporte, locações e vendas; 3. O Administrador herda as funções operacionais e comanda as regras críticas de negócio, cadastros mestres e auditoria; 4. A API dos Correios processa os gatilhos automáticos de rastreio logístico. |

---
## Módulo de Chatbot

<div align="center">
  <img width="846" height="163" alt="Captura de tela 2026-06-28 184000" src="https://github.com/user-attachments/assets/1a419008-4810-4352-b0ea-d49a01c0c40a" />

</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Interagir com Assistente Virtual Automatizado |
| **Requisito funcional** | 01 - O sistema deve disponibilizar um canal de atendimento para que o usuário esclareça dúvidas e consulte a localização de seus equipamentos. |
| **Ator** | Usuário |
| **Objetivo** | Fornecer respostas rápidas e automatizadas sobre consultas de status, logs rápidos e triagens básicas sem necessidade de intervenção humana. |
| **Fluxo Principal** | 1. O usuário inicia a sessão de chat; 2. Envia comandos de texto parametrizados; 3. O motor de inteligência processa e busca a informação pertinente no banco de dados. |
| **Inclusões** | **Perguntar ao chat:** Exige de forma nativa e síncrona o encadeamento do caso de uso *Receber resposta*. |

---
## Módulo de Gerenciamento de Usuários

<div align="center">
  <img width="833" height="330" alt="Captura de tela 2026-06-28 184254" src="https://github.com/user-attachments/assets/dd5c84fa-fa36-43b6-a2cf-9f4a28dec846" />

</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Administrar Níveis de Permissão e Perfis de Acesso |
| **Requisito funcional** | 02 - O sistema deve permitir o gerenciamento (CRUD) dos diferentes perfis de usuário. |
| **Atores** | Administrador, Funcionário |
| **Objetivo** | Controlar a segurança lógica do ambiente, gerenciar novas contas internas e isolar o escopo funcional de cada colaborador. |
| **Fluxo Principal** | 1. O administrador acessa a matriz de identidades; 2. Cria novas credenciais ou encerra sessões de usuários; 3. O sistema atualiza a tabela de acessos. |
| **Inclusões** | **Criar Usuário, Editar Usuário e Excluir Usuários:** Todos realizam de forma implícita e automática a chamada ao caso de uso *Listar Usuários*. |

---
## Módulo de Instaladores

<div align="center">
  <img width="1999" height="1036" alt="image" src="https://github.com/user-attachments/assets/14d1b220-63d2-47a2-b185-8c4edff544f8" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Gerenciar Cadastro de Técnicos Credenciados |
| **Requisito funcional** | 03 - Osistema deve permitir o gerenciamento (cadastro, edição e acompanhamento) dos instaladores credenciados. |
| **Ator** | Usuário |
| **Objetivo** | Homologar, manter dados de contato e gerenciar a listagem de profissionais habilitados para atuar nas ordens de campo. |
| **Fluxo Principal** | 1. O usuário acessa a carteira de instaladores externos; 2. Realiza inserções, edições cadastrais ou buscas parametrizadas por região geográfica de atendimento técnico. |
| **Inclusões** | **Excluir Instalador:** Vincula obrigatoriamente a validação em duas etapas do caso de uso *Confirmar Exclusão*. |

---
## Módulo de Integração com Correios

<div align="center">
  <img width="2000" height="401" alt="image" src="https://github.com/user-attachments/assets/76668af3-5804-4fe4-9f75-cd9d92db2aa9" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Rastreamento Logístico via API Externa |
| **Requisito funcional** | 04 - O sistema deve permitir o controle e acompanhamento de status das entregas de equipamentos aos clientes. |
| **Atores** | Usuário (Principal), API Correios (Secundário / Sistema) |
| **Objetivo** | Monitorar de forma autônoma e centralizada a jornada de remessas e postagens de equipamentos enviados aos clientes finais. |
| **Fluxo Principal** | 1. O sistema consome os serviços da API externa utilizando os códigos armazenados; 2. A API processa a requisição sintática; 3. O painel exibe de forma atualizada a localização do lote postado. |
| **Extensões** | **Rastrear pacotes via Correios:** Pode se estender de forma condicional para *Rastrear pacote específico*, o qual por sua vez aceita a extensão de *Confirmar entrega*. |

---
## Módulo de Comodato / Aluguel

<div align="center">
  <img width="2000" height="1773" alt="image" src="https://github.com/user-attachments/assets/3c82a5a9-e43b-4785-980d-687bcb39dc0e" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Gerenciar Contratos de Aluguel e Locação |
| **Requisito funcional** | 05 - Osistema deve gerenciar o ciclo de vida e o fluxo operacional dos equipamentos(incluindo processos de venda, aluguel, manutenção e extravio) |
| **Ator** | Usuário |
| **Objetivo** | Formalizar o empréstimo de ativos sob regime de comodato, controlando prazos de vigência e devoluções. |
| **Fluxo Principal** | 1. O usuário acessa a central de locação; 2. Preenche os dados cadastrais e as amarrações do contrato; 3. O sistema gera o termo de comodato e reserva os dispositivos selecionados. |
| **Inclusões** | **Registrar Aluguel:** Requer obrigatoriamente a execução paralela de *Informar Dados do Cliente*, *Informar Responsável*, *Selecionar Rastreadores* e *Vincular Instalador*; **Excluir Aluguel:** Requer *Confirmar Exclusão*. |
| **Extensões** | **Registrar Aluguel:** 可以 ser estendido por *Criar kit de produtos*; **Consultar Aluguéis:** Pode derivar em ações de *Estender aluguel* ou *Finalizar aluguel*. |

---
## Módulo de Vendas

<div align="center">
  <img width="2000" height="1372" alt="image" src="https://github.com/user-attachments/assets/5687d940-b22b-4832-b199-b3ba49397418" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Registrar Venda Definitiva de Equipamentos |
| **Requisito funcional** | 05 - Osistema deve gerenciar o ciclo de vida e o fluxo operacional dos equipamentos(incluindo processos de venda, aluguel, manutenção e extravio) |
| **Ator** | Usuário |
| **Objetivo** | Processar a transferência de propriedade definitiva de rastreadores e periféricos para clientes corporativos ou finais. |
| **Fluxo Principal** | 1. O usuário inicia o pedido de venda; 2. O sistema consulta a disponibilidade dos números de série informados; 3. O usuário realiza a baixa patrimonial e emite os dados de faturamento logístico. |
| **Inclusões** | **Registrar Venda:** Exige a inserção de dados via *Informar Dados do Cliente*, *Informar Responsável*, *Selecionar Rastreadores* e *Vincular Instalador*; **Excluir Venda:** Requer o fluxo de *Confirmar Exclusão*. |
| **Extensões** | **Registrar Venda:** Pode conter opcionalmente a estruturação de um *Criar kit de produtos*. |

---
## Módulo de Rastreadores

<div align="center">
  <img width="2000" height="976" alt="image" src="https://github.com/user-attachments/assets/52930ca8-2b8e-4b5a-a1ba-c90eb85cb5ad" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Gerenciar Cadastro Mestre de Rastreadores |
| **Requisito funcional** | 06 - O sistema deve permitir o gerenciamento (CRUD) do cadastro individual de rastreadores. |
| **Ator** | Administrador |
| **Objetivo** | Controlar o ciclo de vida técnico e o registro individual dos equipamentos por meio de chaves de identificação exclusivas. |
| **Fluxo Principal** | 1. O administrador acessa a base de ativos técnicos; 2. O sistema valida as restrições de unicidade; 3. O administrador realiza o cadastro, alteração ou exclusão do rastreador técnico; 4. O sistema vincula as propriedades físicas imutáveis do dispositivo (Marca, Modelo, IMEI). |
| **Inclusões** | **Excluir Rastreador:** Obriga a passagem pelo caso de uso *Confirmar Exclusão*. |
| **Extensões** | **Consultar Rastreadores:** Permite o desdobramento para *Visualizar Histórico* de vínculos anteriores do dispositivo. |

---
## Módulo de Estoque

<div align="center">
  <img width="2000" height="1406" alt="image" src="https://github.com/user-attachments/assets/fab121f0-33d9-4be0-bd9c-d2c33d485df6" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Controlar Saldo e Salvaguarda de Estoque |
| **Requisito funcional** | 07 - O sistema deve permitir o gerenciamento de rastreadores e acessórios agrupados em formato de “Kits”. |
| **Atores** | Usuário, Administrador (via herança) |
| **Objetivo** | Gerenciar os níveis de suprimentos disponíveis, conferir volumetria física de itens prontos para operação e resguardar a integridade dos dados por meio de logs rígidos. |
| **Fluxo Principal** | 1. O operador de estoque acessa o mapa de armazenagem; 2. O sistema renderiza em tempo real as quantidades de rastreadores ativos em cada prateleira ou filial; 3. O usuário realiza a conferência e emite relatórios de balanço técnico. |
| **Regras de Negócio** | O perfil **Administrador** possui acesso exclusivo e direto à rotina de *Consultar Trilha de Auditoria e Histórico Gerencial*, impossibilitando fraudes ou alterações operacionais anônimas. |

---

## Módulo de Movimentações

<div align="center">
  <img width="1999" height="971" alt="image" src="https://github.com/user-attachments/assets/86518baa-57f1-4879-b571-116ab8fadd14" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Registrar Fluxo Físico de Entrada e Saída |
| **Requisito funcional** | 08 - O sistema deve controlar as movimentações de entrada e saída de estoque dos equipamentos. |
| **Ator** | Usuário |
| **Objetivo** | Documentar cada trâmite físico sofrido pelo equipamento (entrada de fornecedor, separação técnica, remessa interna ou retorno técnico). |
| **Fluxo Principal** | 1. O usuário abre o formulário de movimentação; 2. Seleciona a natureza da operação (Entrada ou Saída); 3. O sistema atualiza automaticamente o status do dispositivo no banco de dados e recalcula o saldo geral do estoque de forma imediata. |
| **Inclusões** | **Consultar Movimentações:** Inclui obrigatoriamente o caso de uso *Visualizar Resumo Estatístico*; **Excluir Movimentação:** Inclui o fluxo de *Confirmar Exclusão*. |

---
## Módulo de Dashboard

<div align="center">
  <img width="2000" height="2164" alt="image" src="https://github.com/user-attachments/assets/7fe2fe9c-59fb-4e61-acc0-52f949db37ae" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Visualizar Painel de Dashboard |
| **Requisito funcional** | 09 - O sistema deve possuir um dashboard com informações do sistema (alertas, ocorrências e indicadores) |
| **Ator** | Usuário |
| **Objetivo** | Centralizar indicadores gerenciais e gráficos analíticos de desempenho para monitoramento rápido da saúde do negócio. |
| **Fluxo Principal** | 1. O usuário acessa a tela de Dashboard; 2. O sistema computa as métricas financeiras e logísticas atuais; 3. O sistema exibe os gráficos de pizza, linhas ou barras informativos; 4. O usuário seleciona o período desejado para refinar o intervalo de análise dos dados. |

---
## Módulo de Alertas

<div align="center">
  <img width="2000" height="1024" alt="image" src="https://github.com/user-attachments/assets/c4779f20-ef6b-4d94-b0b6-3a8874de8f11" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Visualizar e Gerenciar Alertas |
| **Requisito funcional** | 10 - O sistema deve emitir alertas visuais na interface, classificados por nível de prioridade (alto, médio, baixo) |
| **Ator** | Usuário |
| **Objetivo** | Monitorar notificações inteligentes e automatizadas emitidas pelo sistema sobre falhas de comunicação, baterias baixas ou inconsistências contratuais. |
| **Fluxo Principal** | 1. O usuário acessa a central de Alertas; 2. O sistema lista as ocorrências ativas segmentadas por criticidade (Crítico, Atenção, Informativo); 3. O usuário filtra as anomalias por tipo, prioridade ou status; 4. O usuário realiza buscas textuais ou executa a exclusão de alertas resolvidos da visualização atual. |

---
## Módulo de Ocorrências

<div align="center">
  <img width="2000" height="915" alt="image" src="https://github.com/user-attachments/assets/8f491ff5-8e49-4dad-9b34-d8efd344ddf6" />
</div>

| Campo | Descrição |
| :--- | :--- |
| **Nome** | Tratar Ocorrências e Sinistros Administrativos |
| **Requisito funcional** | 11 - O sistema deve permitir o gerenciamento (cadastro, edição e acompanhamento) de ocorrências. |
| **Ator** | Usuário |
| **Objetivo** | Isolar falhas operacionais e quebras contratuais (danos físicos, perdas patrimoniais, extravios em correio) garantindo auditorias sem macular o saldo linear do estoque. |
| **Fluxo Principal** | 1. O usuário abre um auto de sinistro administrativo; 2. Descreve as avarias ou sumiço do ativo e aponta o responsável técnico ou empresarial; 3. O sistema altera o status do dispositivo para o respectivo estado de bloqueio. |
| **Inclusões** | **Consultar Ocorrências:** Aciona de forma embutida o caso de uso *Visualizar Detalhes da Ocorrência*; **Excluir Ocorrência:** Aciona o caso *Confirmar Exclusão*. |

---
