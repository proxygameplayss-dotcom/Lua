# Selene · Lua. 1.0

Pressione **F1** na janela principal ou escolha **Selene** na barra lateral. O atalho na página de um jogo já abre a conversa com esse título em foco.

## O que pedir

| Você escreve | O que acontece |
| --- | --- |
| “Buscar na biblioteca Stardew” | Pesquisa local. A Selene pode abrir a página, o editor de artes ou oferecer o botão Jogar. |
| “Meus favoritos”, “meus discos”, “meus jogos da Steam” | Consulta o acervo e a última varredura. Jogos ocultos ficam fora da lista. |
| “RPG cooperativo”, depois “só grátis” e “por quê?” | Pesquisa nas lojas, refina os resultados e explica as recomendações. Para um nome literal, escolha **Título**. |
| “Meu mais jogado”, depois “ver sessões” | Usa o jogo da resposta anterior. |
| “Favoritar Hades”, “marcar como zerado” | Propõe uma mudança no jogo identificado. |
| “Tema Eclipse e fundo Aurora”, “volume da música 25%”, “modo leve” | Mostra os ajustes antes de aplicá-los. As configurações da Lua valem para o app inteiro. |
| “Minhas molduras”, “equipar moldura Feiticeira” | Consulta o progresso e propõe equipar uma moldura liberada. |
| “Medir uso” | Compara a leitura de CPU e memória com a anterior nesta conversa. |
| “Verificar problemas”, depois “relatar erro” | Checa indícios e prepara um relato com seus passos, o que aconteceu e o resultado esperado. |
| “Me chame de Estrela”, “conte uma história”, “charada” | Conversa e mantém contexto durante a sessão. |

Use **Aplicar** ou responda “sim” à proposta atual. **Cancelar** descarta a proposta. **Desfazer** reverte o último ajuste confirmado se os valores não mudaram depois. Para alterar a senha, use **Configurações → Perfil**.

## Diagnóstico e privacidade

A verificação usa os últimos avisos da varredura, indícios de medição parcial, unidades desconectadas, pouco espaço e categorias de falha recentes. Ela também confere a existência de até 300 pastas de jogos locais e dos executáveis diretos na mesma unidade. Não executa programas nem altera os arquivos verificados. A análise ajuda na investigação e pode deixar passar problemas.

O relato é um rascunho local. Evite incluir dados pessoais. A Selene tenta remover caminhos, links, e-mails e segredos comuns. Confira o texto antes de copiar. Para descartar o rascunho e apagar as mensagens da tela, use **Limpar conversa**. A área de transferência do sistema é independente. Nada é publicado automaticamente.

A conversa fica em memória. Ela é limpa ao trocar de conta ou fechar o processo. Fechar para a bandeja mantém o processo aberto. Buscas no catálogo consultam as lojas com títulos e filtros. O diagnóstico e o relato não são enviados às lojas nem ao modelo.

## Papo livre

O modo integrado usa classificação de frases por similaridade, regras e o recomendador da Lua. Funciona sem cadastro e tem repertório limitado. Para respostas generativas, abra **Papo livre → Conectar ao Ollama local** e selecione um modelo de conversa já instalado no seu computador. A Lua não instala serviços nem baixa modelos.

O conector usa apenas `http://127.0.0.1:11434` e consulta [modelos instalados](https://docs.ollama.com/api/tags), [informações do modelo](https://docs.ollama.com/api/show) e [conversa](https://docs.ollama.com/api/chat). Filtra modelos locais GGUF e rejeita referências a modelos remotos. No Papo livre com modelo selecionado, envia a mensagem e até três pares recentes de mensagens dessa conversa ao serviço local. A resposta é tratada como texto. Se o serviço falhar, a Selene retorna ao modo integrado.

## API local v1

A interface interna do Electron é exposta ao aplicativo por `window.lua.selene`. Usa IPC e não abre uma porta de rede. O processo principal mantém as propostas, os dados da sessão e as ações permitidas.

| Método | Contrato |
| --- | --- |
| `chat(text, mode, context)` | Promessa com `text` e `items`. Pode incluir `actions`, `prompts`, `reporting`, `report` e referência de jogo. Modos `chat`, `title`, `casual` e `report`. Contexto opcional com `screen`, `gameId` e `model`. |
| `decide(token, apply)` | Confirma com `true` ou cancela a proposta atual. O token expira com o uso, a substituição da proposta ou o encerramento da sessão. |
| `models()` | Lista os nomes dos modelos locais encontrados. |
| `record(code)` | Guarda apenas uma categoria prevista de falha recente. |
| `copy(report)` | Copia o relato revisado para a área de transferência quando o usuário solicita. |
| `clear()` | Encerra o diálogo, descarta o contexto e cancela consultas pendentes ao modelo. |

```js
const resposta = await window.lua.selene.chat('Modo leve', 'chat')
const proposta = resposta.actions?.find(a => a.type === 'confirm')
// Chame apenas no clique de confirmação do usuário.
if (proposta) botaoAplicar.onclick = () => window.lua.selene.decide(proposta.value, true)
```
