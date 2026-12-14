# Selene · API local v2

Abra com **F1** ou pelo botão **Selene**. Digite “Selene, procure meus jogos” para executar a mesma varredura de **Procurar jogos**. A resposta inclui o total disponível, jogos novos, avisos e fontes com erro. “Como faço uma varredura?” explica o procedimento e oferece um botão.

## O que experimentar

| Pedido | Resultado |
| --- | --- |
| Busque Stardew | Procura primeiro na biblioteca visível e depois no catálogo offline. |
| RPG cooperativo → só grátis → por quê? | Refina a seleção e mostra o motivo das sugestões. |
| Meu mais jogado → ver sessões | Consulta os registros da conta. |
| Tema Eclipse e fundo Aurora → aplicar → desfazer | Confere os valores antes de gravar ou reverter a mudança. |
| Minhas molduras raras | Mostra as metas e as molduras já liberadas. |
| Como adicionar um jogo? | Explica o fluxo e oferece atalhos. |
| Medir uso | Mede CPU e memória dos processos da Lua. |
| Verificar problemas | Analisa a varredura, os arquivos e os eventos locais. |
| Relatar erro | Coleta o ocorrido, os passos e o resultado esperado. Revise antes de copiar. |
| Por que a Lua tem fases? | Gera texto localmente. Confira informações importantes. |

Em **Assistente** e **Papo livre**, ajustes e consultas conhecidos têm prioridade. Em **Título**, escreva apenas o nome do jogo. Relatos em andamento recebem texto como parte do rascunho até a conclusão ou o cancelamento.

## Uso pela interface

O preload expõe `window.lua.selene` apenas na janela principal. O contrato usa IPC do Electron e não abre servidor ou porta de rede.

```js
const selene = window.lua.selene;
const scan = await selene.scan();
console.log(scan.text, scan.scan);
const reply = await selene.chat('Qual é o meu tema?', 'chat', { screen: 'geral' });
console.log(reply.text, reply.actions, reply.prompts);
```

| Método | Contrato |
| --- | --- |
| `chat(text, mode, context)` | Aceita até 640 caracteres, um modo (`chat`, `casual`, `title`, `report`, `scan`) e contexto opcional (`screen` e `gameId`). |
| `scan()` | Atalho para a varredura. Em caso de sucesso devolve também `scan` com `total`, `added`, `warnings` e `failed`. |
| `models()` | Lista os modelos presentes no pacote. |
| `decide(token, apply)` | Consome uma proposta válida da conta atual. O token vem de `actions[].value`. Somente `true` confirma. |
| `clear()` | Cancela a geração, descarta a conversa e invalida propostas. Uma varredura compartilhada já iniciada pode terminar. |
| `record(code)` | Registra uma categoria conhecida de erro na memória da sessão. |
| `copy(report)` | Copia o relatório local mediante ação do usuário. |

A resposta de `chat` contém `text` e `items` e pode trazer `actions`, `prompts`, `gameId`, `gameTitle`, `reporting`, `report`, `model` ou `refreshProfile`. As ações vêm do código da Lua. O texto produzido pelo modelo é exibido como texto e nunca executado.

## Privacidade e distribuição

- A conversa não acessa serviços de IA, lojas ou buscadores. O catálogo local tem uma seleção limitada e pode reaproveitar títulos e gêneros já salvos. Não há cotações em tempo real.
- A interface mantém até 12 interações. A inferência usa até quatro mensagens anteriores de diálogo ou orientação. Um arquivo temporário de entrada é removido após cada execução normal, falha ou cancelamento. Limpar, trocar de conta ou encerrar o app descarta a sessão.
- O modelo [Qwen3-1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) na [quantização Q4_K_M da Unsloth](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF) ocupa cerca de 1,1 GB. O [llama.cpp](https://github.com/ggml-org/llama.cpp) roda em CPU, com até quatro threads de geração e limite de 90 segundos. A memória é liberada após cada pergunta. A velocidade depende do computador. O modelo é compacto e pode errar fatos ou interpretar mal o contexto.
- Para desenvolver no Windows x64, rode `npm run prepare:selene`. O empacotamento faz isso automaticamente. Apenas essa etapa baixa os componentes, confere SHA-256 e testa a inferência. O pacote leva pesos, executável, bibliotecas e licenças em `resources/selene`. As revisões e hashes estão em [scripts/selene-runtime.js](../scripts/selene-runtime.js).
