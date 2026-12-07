# Chat monitorado: Sockets, RPC e MOM

Projeto Final de Programação Paralela e Distribuída (IFCE, Prof. Cidcley).

Um chat em que os usuários conversam por **sockets TCP**, mas toda mensagem passa pelo **Espião**.
O Espião confere cada mensagem contra uma lista de palavras suspeitas, editável na tela dele.
Quando acha uma, chama o servidor do **MOM** por **RPC** (JSON-RPC 2.0 sobre TCP). O servidor
publica a notificação num **tópico** do RabbitMQ. O **Mediador** assina esse tópico, é avisado
a cada notificação nova e mostra o alerta na tela. Se o Mediador estiver desligado, as
notificações ficam guardadas no MOM e chegam quando ele voltar.

## Arquitetura

```
 Usuário (Ana)    Usuário (Bruno)
     |                 |
     |  TCP (1 JSON por linha)
     v                 v
 +---------------------------+
 |          Espião           |  repassa a mensagem para todos
 |  filtro de palavras       |  e confere as palavras suspeitas
 +-------------+-------------+
               |
               |  JSON-RPC 2.0 sobre TCP  (publicarSuspeita)
               v
 +---------------------------+
 |     Servidor do MOM       |  servant: valida e publica
 +-------------+-------------+
               |
               |  AMQP (canal com confirmação, mensagem persistente)
               v
 +---------------------------+
 |  RabbitMQ                 |
 |  exchange tipo topic      |  ppd.suspeitas  (chave chat.suspeita)
 |        |  chat.#          |
 |        v                  |
 |  fila durável             |  ppd.mediador
 +-------------+-------------+
               |
               |  assinatura (ack manual)
               v
 +---------------------------+
 |         Mediador          |  mostra cada alerta na tela
 +---------------------------+
```

Cada usuário, o Espião e o Mediador têm uma tela no navegador. O navegador fala com o
processo Node de cada um por WebSocket, só para desenhar a tela. A comunicação do projeto
entre os processos é a do diagrama.

## Requisito do enunciado e onde está no código

| Requisito do enunciado | Onde está |
|---|---|
| Usuários conversam por Sockets | `src/usuario/conexao.ts` (cliente TCP), `src/espiao/chat.ts` (servidor TCP), `src/shared/linhas.ts` (uma mensagem JSON por linha) |
| O Espião fica no meio e intermedia a conversa | `src/espiao/chat.ts`: todo texto chega ao Espião e ele repassa para todos |
| O Espião monitora palavras suspeitas | `src/espiao/filtro.ts` (função pura), chamada em `src/espiao/index.ts` |
| Palavras suspeitas editáveis na tela do Espião | `web/espiao/espiao.js`, `src/espiao/painel.ts`, `src/espiao/index.ts` |
| Mensagens do chat aparecem na tela de cada usuário | `web/usuario/usuario.js`, `src/usuario/index.ts` |
| Espião e MOM se comunicam por RMI/RPC | `src/shared/rpc.ts` (stub e skeleton), `src/espiao/clienteMom.ts` (chama), `src/mom/index.ts` e `src/mom/servant.ts` (executa), `src/shared/contratos.ts` (interface `ApiMom`) |
| MOM instalado em máquina remota, com um TÓPICO | `docker-compose.yml` (RabbitMQ), `src/mom/publicador.ts`, `src/shared/amqp.ts` (exchange `topic`) |
| Mediador registra interesse no tópico (publish/subscribe) | `src/shared/amqp.ts` (fila ligada ao tópico com `chat.#`), `src/mediador/consumidor.ts` |
| Mediador é notificado e mostra na tela | `src/mediador/consumidor.ts`, `src/mediador/index.ts`, `web/mediador/app.js` |
| Armazenamento no MOM | fila durável `ppd.mediador` e mensagens persistentes (`src/shared/amqp.ts`, `src/mom/publicador.ts`) |

## Pré-requisitos

- Node 22 ou mais novo
- pnpm
- Docker (para o RabbitMQ)

## Como rodar

```bash
pnpm install
pnpm start
```

O `pnpm start` sobe o RabbitMQ pelo Docker e depois o servidor do MOM, o Mediador, o Espião e
dois usuários (Ana e Bruno). `Ctrl+C` encerra os processos. O RabbitMQ continua no Docker e
pode ser parado com `docker compose down`.

| Quem | Endereço |
|---|---|
| Ana | http://localhost:3001 |
| Bruno | http://localhost:3002 |
| Espião | http://localhost:3100 |
| Mediador | http://localhost:3200 |
| Painel do RabbitMQ | http://localhost:15672 (usuário `guest`, senha `guest`) |

Para testar: escreva "vou levar a bomba amanhã" na tela da Ana. O Bruno recebe a mensagem, o
Espião marca a palavra, e o Mediador mostra o alerta. As palavras iniciais são `bomba`, `ataque`,
`senha` e `hack`, e podem ser mudadas na tela do Espião.

## Como rodar em máquinas separadas

Cada papel é um comando. O endereço dos outros vem de variáveis de ambiente.

| Papel | Comando | Variáveis |
|---|---|---|
| RabbitMQ (MOM) | `pnpm infra` | nenhuma |
| Servidor do MOM | `pnpm mom` | `AMQP_URL` (padrão `amqp://localhost`), `MOM_PORTA_RPC` (padrão 5100) |
| Mediador | `pnpm mediador` | `AMQP_URL`, `MEDIADOR_PORTA_WEB` (padrão 3200) |
| Espião | `pnpm espiao` | `MOM_HOST`, `ESPIAO_PORTA_CHAT` (padrão 4000), `ESPIAO_PORTA_WEB` (padrão 3100) |
| Usuário | `pnpm usuario` | `ESPIAO_HOST`, `NOME`, `PORTA` |

Exemplo, com o MOM em `192.168.0.10` e o Espião em `192.168.0.20`:

```bash
# Máquina do MOM (192.168.0.10)
pnpm infra
pnpm mom
AMQP_URL=amqp://guest:guest@192.168.0.10:5672 pnpm mediador   # ou em qualquer outra máquina

# Máquina do Espião (192.168.0.20)
MOM_HOST=192.168.0.10 pnpm espiao

# Cada usuário, em máquinas diferentes
ESPIAO_HOST=192.168.0.20 NOME=Ana PORTA=3001 pnpm usuario
ESPIAO_HOST=192.168.0.20 NOME=Bruno PORTA=3002 pnpm usuario
```

Portas que precisam estar liberadas entre as máquinas: 5100 (RPC do MOM), 5672 (AMQP) e 4000
(chat TCP do Espião). As telas usam as portas 3001, 3002, 3100 e 3200 no navegador de cada um.

## Demonstração do armazenamento no MOM

Com o sistema rodando (`pnpm start`), abra um segundo terminal na pasta do projeto.

1. Desligue só o Mediador: `pkill -f src/mediador/index.ts`
2. Na tela da Ana, mande duas mensagens suspeitas, por exemplo "hack na senha" e "outra bomba".
   A tela do Espião mostra as duas como ENVIADA.
3. No painel do RabbitMQ, em **Queues**, abra `ppd.mediador`. Aparecem 2 mensagens prontas
   (Ready) e 0 consumidores. O painel atualiza a cada uns 5 segundos.
4. Ligue o Mediador de novo: `pnpm mediador`. Os dois alertas aparecem na tela dele e a fila
   volta para 0.

Isso funciona porque a fila `ppd.mediador` é durável, está ligada ao tópico desde a primeira
subida, e as mensagens são publicadas como persistentes.

## Testes

```bash
pnpm test        # testes unitários (vitest): filtro, validação e histórico
pnpm typecheck   # checagem de tipos
```

O teste ponta a ponta precisa do sistema já rodando. Em um terminal, `pnpm start`. Em outro:

```bash
pnpm test:e2e
```

Ele manda uma mensagem suspeita pela tela da Ana e confere que o Bruno a recebeu pelo socket e
que o Mediador recebeu o alerta pelo tópico.

## RPC no lugar de RMI

O enunciado aceita RMI ou RPC. Aqui foi RPC, seguindo o mesmo modelo do RMI do Java:

- **Interface remota:** `ApiMom` em `src/shared/contratos.ts`. Os dois lados usam o mesmo tipo.
- **Stub:** `peer.stub` em `src/shared/rpc.ts`. É um objeto que finge ser o servidor. Chamar
  `stub.publicarSuspeita(n)` vira uma mensagem JSON com número de identificação, nome da
  função e parâmetros, e devolve uma Promise que resolve quando a resposta chega.
- **Skeleton:** o método `receive` em `src/shared/rpc.ts`. Lê a mensagem, acha a função pelo
  nome, executa e devolve o resultado com o mesmo número.
- **Servant:** `src/mom/servant.ts`, a implementação de verdade da interface.

O formato das mensagens é o JSON-RPC 2.0, um padrão público que não depende de linguagem. O
transporte é uma conexão TCP com uma mensagem por linha.

## Sobre o executável

O enunciado pede um executável apenas se a linguagem permitir. O projeto é em TypeScript e
roda direto do código-fonte pelo Node (via `tsx`), então não existe binário para entregar. Para
executar, basta seguir a seção "Como rodar" (`pnpm install` e `pnpm start`).
