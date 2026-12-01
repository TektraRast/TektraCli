# Tektra Frontend

Este projeto contém o frontend da aplicação Tektra.

## Regras de Alertas

Os alertas aparecem na tela `Alertas`, no sino de notificações e no dashboard. A criação deixa de rodar em segundo plano a cada poucos minutos: o recálculo acontece ao abrir a listagem de alertas e quando uma movimentação, um pacote, um contrato ou um agendamento é salvo. A consulta ao SeuRastreio continua só ao abrir os alertas, com o mesmo limite de pacotes.

### Agendamento de Instalação

**Regra:** quando uma instalação é agendada, o sistema cria um alerta informativo.

**Gatilho:** criação de um novo agendamento com tipo `INSTALACAO`.

**O que aparece:**

- Prioridade: `Informativo`
- Título: `Instalação agendada`
- Tipo: `Instalação`
- Status: `Novo`
- Rastreador: ID do rastreador agendado, quando houver
- Veículo / Placa: nome do equipamento, kit ou acessório relacionado
- Cliente: cliente do agendamento
- Subtítulo: `Agendamento #ID para DD/MM/AAAA às HH:mm.`

### Agendamento de Retirada

**Regra:** quando uma retirada é agendada, o sistema cria um alerta informativo.

**Gatilho:** criação de um novo agendamento com tipo `RETIRADA`.

**O que aparece:**

- Prioridade: `Informativo`
- Título: `Retirada agendada`
- Tipo: `Retirada`
- Status: `Novo`
- Rastreador: ID do rastreador agendado, quando houver
- Veículo / Placa: nome do equipamento, kit ou acessório relacionado
- Cliente: cliente do agendamento
- Subtítulo: `Agendamento #ID para DD/MM/AAAA às HH:mm.`

### Agendamento de Manutenção

**Regra:** quando uma manutenção é agendada, o sistema cria um alerta de atenção.

**Gatilho:** criação de um novo agendamento com tipo `MANUTENCAO`.

**O que aparece:**

- Prioridade: `Atenção`
- Título: `Manutenção agendada`
- Tipo: `Manutenção`
- Status: `Novo`
- Rastreador: ID do rastreador agendado, quando houver
- Veículo / Placa: nome do equipamento, kit ou acessório relacionado
- Cliente: cliente do agendamento
- Subtítulo: `Agendamento #ID para DD/MM/AAAA às HH:mm.`

### Agendamento Vencido Sem Movimentação

**Regra:** se passar o dia do agendamento e não existir movimentação correspondente, o sistema cria um alerta crítico.

**Gatilho:** carregamento da listagem de alertas (`GET /alertas`).

**Condições:**

- O agendamento está com status `AGENDADO`
- A data do agendamento é anterior ao dia atual
- Não existe movimentação vinculada ao agendamento
- Não existe movimentação no mesmo dia, para o mesmo rastreador e mesmo evento

**O que aparece:**

- Prioridade: `Crítico`
- Título: `Instalação sem movimentação`, `Retirada sem movimentação` ou `Manutenção sem movimentação`
- Tipo: `Instalação`, `Retirada` ou `Manutenção`
- Status: `Novo`
- Rastreador: ID do rastreador agendado
- Cliente: cliente do agendamento
- Subtítulo: `Agendamento #ID venceu em DD/MM/AAAA às HH:mm sem movimentação registrada.`

### Pacote Entregue

**Regra:** quando um pacote cadastrado é rastreado e o status é entregue, o sistema cria um alerta informativo.

**Gatilho:** consulta de rastreio do pacote.

**O que aparece:**

- Prioridade: `Informativo`
- Título: `Pacote entregue`
- Tipo: `Pacote`
- Status: `Novo`
- Rastreador: código do pacote
- Veículo / Placa: equipamento informado no cadastro do pacote
- Cliente: destinatário do pacote
- Subtítulo: `Pacote CODIGO para DESTINATARIO está com status Entregue.`

### Pacote Com Problema na Entrega

**Regra:** quando um pacote cadastrado é rastreado e o status indica problema de entrega, o sistema cria um alerta de atenção.

**Gatilho:** consulta de rastreio do pacote.

**Status ou descrições que geram alerta:**

- `Problema`
- `Devolvido`
- `não entregue`
- `nao entregue`
- `recusado`
- `extraviado`
- `erro`
- `falha`
- `problema`

**O que aparece:**

- Prioridade: `Atenção`
- Título: `Pacote com problema na entrega`
- Tipo: `Pacote`
- Status: `Novo`
- Rastreador: código do pacote
- Veículo / Placa: equipamento informado no cadastro do pacote
- Cliente: destinatário do pacote
- Subtítulo: `Pacote CODIGO para DESTINATARIO está com status STATUS.`

### Contrato Próximo do Vencimento

**Regra:** quando um contrato estiver para encerrar em até 1 mês, o sistema cria um alerta de atenção.

**Gatilho:** carregamento da listagem de alertas (`GET /alertas`).

**Condições:**

- A movimentação possui `dataFimContrato`
- A data final do contrato está entre hoje e hoje + 1 mês
- A última movimentação do rastreador não é `RETIRADA`
- A última movimentação ainda corresponde ao mesmo contrato e cliente

**O que aparece:**

- Prioridade: `Atenção`
- Título: `Contrato próximo do vencimento`
- Tipo: `Contrato`
- Status: `Novo`
- Rastreador: ID do rastreador
- Veículo / Placa: veículo e placa da movimentação
- Cliente: cliente do contrato
- Subtítulo: `Contrato do rastreador ID encerra em DD/MM/AAAA.`

### Equipamento em Manutenção

**Regra:** quando o rastreador estiver com status atual `EM_MANUTENCAO`, o sistema cria um alerta informativo.

**Gatilho:** carregamento da listagem de alertas (`GET /alertas`).

**O que aparece:**

- Prioridade: `Informativo`
- Título: `Equipamento em manutenção`
- Tipo: `Manutenção`
- Status: `Novo`
- Rastreador: ID do rastreador
- Veículo / Placa: veículo e placa da última movimentação ou marca/modelo do rastreador
- Cliente: cliente da última movimentação, quando houver
- Subtítulo: `Rastreador ID está com status Em manutenção.`

### Equipamento Danificado

**Regra:** quando o rastreador estiver com status atual `DANIFICADO`, o sistema cria um alerta crítico.

**Gatilho:** carregamento da listagem de alertas (`GET /alertas`).

**O que aparece:**

- Prioridade: `Crítico`
- Título: `Equipamento danificado`
- Tipo: `Equipamento`
- Status: `Novo`
- Rastreador: ID do rastreador
- Veículo / Placa: veículo e placa da última movimentação ou marca/modelo do rastreador
- Cliente: cliente da última movimentação, quando houver
- Subtítulo: `Rastreador ID está com status Danificado.`

## Regra Anti-Duplicação

Antes de salvar um alerta, o sistema verifica se já existe outro alerta igual.

A combinação usada para evitar duplicidade é:

- Título
- Subtítulo
- Rastreador
- Cliente
- Tipo

Se já existir um alerta com esses mesmos dados, o sistema não cria outro.
