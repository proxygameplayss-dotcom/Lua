# Histórico de versões

Todas as mudanças relevantes da Lua ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2026-12-13

### Selene
- **Varredura pelo chat**. Diga “Selene, procure meus jogos”. A biblioteca é atualizada e o resumo aparece na conversa, com jogos novos, avisos e falhas. Para ver as instruções, pergunte “como faço uma varredura?”.
- **Conversas offline**. O Assistente e o Papo livre respondem a perguntas abertas com um modelo que roda no PC. A Selene também explica como adicionar jogos, trocar o tema e ajustar o desempenho. As mudanças continuam pedindo confirmação.
- **Nova miniatura** na barra lateral, na abertura do chat e nas respostas.

### Perfil
- A categoria **Rara** traz quatro molduras. Maré já vem liberada. Desbloqueie Safira com 10 horas de jogo, Andorinha com 5 inícios de jogo e Rosa dos ventos com 10 conquistas.

### Uso offline
- **Descobrir** e a busca de jogos usam a biblioteca e um catálogo local. Não há ofertas ou preços ao vivo. A Lua deixou de buscar capas, trailers e atualizações em segundo plano.
- O editor permite escolher arquivos locais e continua oferecendo Google Imagens e busca automática com conexão. Para baixar novas versões, acesse Configurações → Sobre → GitHub.
- O instalador e a edição portátil incluem o modelo de aproximadamente 1,1 GB. A velocidade das respostas depende da CPU. A Selene pode errar informações.

## [1.0.0] - 2026-12-13

### Selene
- **Abra com F1** ou pelo atalho na barra lateral. A Selene também atende na página do jogo e depois da varredura.
- **Biblioteca e lojas.** Pergunte “quais jogos ocupam mais espaço?”, “quais são meus favoritos?” ou “buscar na biblioteca Stardew”. Consulte sessões, abra um jogo, edite artes e refine sugestões das lojas sem perder o contexto.
- **Configuração por conversa.** Experimente “tema Eclipse e fundo Aurora”, “modo leve” ou “volume da música 25%”. Confira a proposta antes de aplicar e use **Desfazer** para voltar. A Selene também ajuda com molduras, favoritos e status dos jogos.
- **Diagnóstico.** Peça “verificar problemas” para conferir a varredura, instalações locais e falhas recentes. Use “medir uso” para comparar amostras de CPU e memória.
- **Relatos de erro.** A Selene pergunta o que aconteceu, os passos e o resultado esperado. Revise o resumo e copie quando quiser. O app não publica o relato.
- **Papo livre.** Peça uma história, tente uma charada ou escolha um apelido. Para conversar sobre outros assuntos, você também pode conectar um modelo do Ollama instalado no seu computador.

## [0.9.0] - 2026-12-13

### Perfil e personalização
- **Lua.** ganha uma abertura para cada um dos dez temas. Clique ou pressione Esc para pular. O fundo ganhou mais definição, órbitas discretas e uma aurora mais suave.
- **16 opções de moldura** em quatro raridades. Confira as metas para desbloquear novas artes em Configurações → Perfil. As épicas e lendárias têm animação.
- **Insígnia única** com 9 formas, 22 ícones, 5 texturas, adornos, tamanho ajustável e controle das cores do degradê, da borda e do ícone.

### Biblioteca e Selene
- **Selene**, a deusa da Lua, chegou à barra lateral. Peça “meu mais jogado”, “escolha da minha biblioteca” ou “conte uma piada”. Ela conversa por regras locais e pesquisa jogos nas lojas.
- **Visual novels Ren’Py** entram na varredura de pastas locais. O botão **Adicionar jogo** ganhou um desenho mais discreto.
- A Rockstar sai da lista de lojas. Os jogos continuam na biblioteca e ainda abrem pelo launcher.
- Em **Configurações → Desempenho**, use **Medir agora** para comparar o consumo de CPU e memória dos processos do app.

### Correções
- A busca **Automática** do editor de artes consulta mais fontes, reconhece variações do título e tenta outras imagens se uma falhar.
- **Procurar jogos** refaz as medições de tamanho em segundo plano. A contagem evita duplicar arquivos com vários caminhos e sinaliza leituras parciais.

## [0.8.0] - 2026-12-13

### Novidades
- **Página do jogo em tela própria.** Clique num jogo e ele abre numa tela inteira, com **‹ Biblioteca** para voltar (também com Esc ou o botão voltar do mouse).
  - Arte grande ao fundo, capa, botão **Jogar** e atalhos para favoritar, abrir a pasta, personalizar as artes e abrir a página na loja.
  - Status: Sem status, Jogando, Pausado, Zerado e Abandonado.
  - Tempo de jogo, última vez, sequência de dias e melhor sequência.
  - Abas **Visão geral** (últimos 30 dias, artes e pasta do jogo), **Sessões** e **Detalhes**.
- **Fundo da página do jogo** em Personalização: Automático, Arte, Cor da arte ou Vídeo.
- **Três modos novos de exibição:** Cartões, Linha do tempo e Ícones. Agora são 10, em duas linhas completas em Personalização.
- **Editor de artes** para pôster, banner e fundo.
  - Imagens do **Google Imagens** (numa janela da Lua: clique com o botão direito numa imagem e escolha "Usar como…"), **do computador**, de um **link** ou da busca **Automática**.
  - A busca automática tenta variações do nome, como "Minecraft" e "Minecraft game" para "Minecraft Launcher", na Steam, na GOG e na Wikipédia.
  - Arraste para mover, roda do mouse para o zoom, **Centralizar**, encaixe **Preencher** ou **Imagem inteira** e sobras **Desfocado** ou **Cor**.
- **Adicionar jogo manualmente:** escolha o executável, dê um nome e, se quiser, argumentos. Os jogos ficam em "Adicionados por você" e podem ser editados ou removidos.
- **Jogando agora:** a Lua percebe quando um jogo está aberto, mesmo fora dela, e mostra em cima do seu perfil com a capa, o nome e o tempo de sessão. Cada sessão fica registrada na página do jogo.
- **Fundo animado novo**, minimalista e sempre atrás de tudo: **Céu estrelado** (camadas de estrelas com profundidade, nebulosas lentas e estrelas cadentes mais frequentes), **Aurora**, **Constelações** e **Calmo**.
- **Rolagem suave** em Personalização, para ligar ou desligar.

### Melhorias
- As fileiras que rolam para o lado (Descobrir e Prateleiras) não mostram mais a barra de rolagem. As bordas esmaecem, dá para arrastar com o mouse e as setas apagam nas pontas.
- A barra de rolagem da tela principal fica discreta e só aparece com o mouse por cima.
- A pasta do jogo pode ser trocada na página do jogo (**Escolher pasta do jogo**) e medida de novo (**Medir de novo**).

### Correções
- **Tamanhos dos jogos:** a Lua agora mede a pasta de todos os jogos, inclusive os que a loja já informa (como o GTA V da Epic). A medida da pasta vale mais que o número da loja e é refeita a cada semana.
- **Battle.net (Warcraft III e outros):** quando a pasta registrada não tem os arquivos do jogo, a Lua procura a pasta de verdade pelo arquivo `.build.info` nas unidades. Se não encontrar, a página do jogo avisa e deixa você escolher a pasta.

## [0.7.0] - 2026-12-13

### Novidades
- **Conversar com a Lua** em Descobrir. Peça “RPG cooperativo”, refine com “só grátis” ou “até R$ 50” e pergunte “por quê?”. Para encontrar um jogo na Steam e na GOG, use o modo **Título**. Para sugestões parecidas, experimente “tipo Stardew Valley”.
- **Galeria de insígnias** com 18 ilustrações novas e uma insígnia personalizável. Selecione uma peça para ver a arte ampliada, a raridade e o progresso. Escolha até três para o perfil.

### Melhorias
- **Perfil em um só cartão** com o banner ao fundo, foto, nome, @usuário e insígnias. A frase fica ao lado do jogo favorito. Imagens, GIFs e molduras continuam disponíveis.
- **Computador** reúne os dispositivos de armazenamento, o espaço por unidade, as lojas e os atalhos para os jogos. Removemos a aba duplicada.
- **Diagnóstico** em Configurações > Geral. O botão **Iniciar varredura** abre uma janela com o resultado, a opção de repetir e o botão **Copiar tudo**.
- O recomendador local considera também o jogo favorito do perfil. A conversa usa filtros e títulos nas consultas às lojas e fica na memória até limpar, trocar de conta ou encerrar o app.

### Correções
- Corrigimos a consulta que deixava o catálogo da GOG vazio para o Brasil. Os preços continuam em reais.
- Edições rápidas no nome e na frase do perfil são salvas juntas.

## [0.6.0] - 2026-12-13

### Novidades
- **Menu novo, minimalista:** Biblioteca, Descobrir e Configurações, um embaixo do outro. A seção Dispositivos saiu da barra lateral e agora fica em Configurações > Dispositivos.
- **Ícones das lojas animados:** Steam, Epic Games, GOG, Battle.net, Xbox e Rockstar ganharam ícones novos, minimalistas, que se mexem ao passar o mouse e na loja escolhida.
- **Ícone da Lua no topo da barra lateral,** que muda com o tema: no Eclipse a lua fica escura com a coroa dourada, na Lua Azul fica azul, na Lua de Sangue fica vermelha e assim por diante. O mesmo ícone vai para a barra de tarefas e para a bandeja do Windows.
- **Cor da Lua** em Personalização > Cores, ao lado das outras cores, e a fase da lua do ícone (do tema, cheia, gibosa, crescente, fina ou eclipse).
- **Descobrir:** jogos em alta na Steam (mais vendidos e lançamentos), na GOG, os grátis da Epic Games (os da semana e os próximos) e o catálogo da Battle.net.
  - **Sugestões da Lua:** uma IA leve que roda no seu computador. Ela aprende com os gêneros dos jogos da sua biblioteca (mais peso para os que você mais joga, favorita e jogou há pouco), com os gêneros que você escolher e com cada "Curti" e "Não curti". Cada sugestão diz o motivo, como "Porque você joga Stardew Valley", e o quanto combina com você.
  - **Gêneros que você curte:** 22 gêneros para escolher. Cada gênero escolhido pesa mais nas sugestões e ganha uma linha só dele com os mais vendidos desse estilo.
  - **Atualizar sugestões:** busca as lojas de novo e traz outra seleção, evitando repetir o que você já viu.
  - Jogos que você já tem aparecem marcados com "Na biblioteca" e não entram nas sugestões.
- **Contas na sua biblioteca:** crie contas com nome do perfil, @usuário e senha. O perfil mostra o nome grande e, embaixo, bem menor, o @usuário.
  - Tela de entrada com a lista de contas, senha, dica de senha e "Manter conectado neste computador".
  - Trocar @usuário, definir, trocar ou remover a senha, sair e excluir a conta, em Configurações > Perfil.
  - Cada conta tem o seu perfil, as suas insígnias e as suas preferências do Descobrir.
- **Perfil mais bonito e do seu jeito:** banner no topo do cartão (imagem ou GIF animado, ou uma cor), foto de perfil que também aceita GIF e 5 molduras para a foto: sem moldura, anel, brilho, arco-íris (animada) e lua.
- **Insígnias:** 19 insígnias em 5 raridades, conquistadas usando a Lua e jogando.
  - Comuns, raras, épicas (animadas, com brilho que passa), lendárias (animadas, com aura girando e faíscas) e a única.
  - A única é sua para personalizar: nome, forma (escudo, círculo, hexágono, estrela ou losango), ícone (14 opções), cor da insígnia e cor do ícone. Ela não é animada.
  - Cada insígnia mostra o progresso até ser conquistada. Escolha até 3 para mostrar no perfil, ao lado do seu nome.
- **Biblioteca do seu jeito,** em Personalização > Biblioteca e no botão de exibição no topo:
  - 7 modos de exibição: Pôsteres, Banners, Coluna, Detalhes (tabela com tempo de jogo, último acesso, tamanho, unidade e data em que foi adicionado, com ordenação por coluna), Lista, Prateleiras e Mosaico.
  - Prateleiras: Jogados recentemente, Favoritos, Mais jogados, Adicionados recentemente, Ainda não jogados, uma por loja e uma por disco. O botão "Organizar" liga, desliga e muda a ordem.
  - Capas por linha (automático ou de 2 a 10), tamanho das capas em pixels, nome e horas embaixo da capa, indicador da loja na capa e o destaque "Continue jogando".
  - Abas Todos, Favoritos, Recentes e Ocultos no topo da biblioteca e a ordenação nova "Mais jogados".

### Melhorias
- O perfil da versão 0.5.0 vira a sua primeira conta automaticamente, sem senha, até você criar uma.
- O Descobrir guarda o que buscou por 6 horas e continua mostrando o resto quando uma loja não responde.

### Segurança
- As senhas são guardadas só como resumo protegido (scrypt com sal), nunca em texto. Depois de 5 senhas erradas, a Lua espera 30 segundos antes de aceitar outra tentativa.
- A senha protege o perfil dentro da Lua; os arquivos do computador continuam acessíveis para quem usa o Windows.

## [0.5.0] - 2026-12-12

### Novidades
- **Configurações novas, cada categoria na sua tela:** Computador, Perfil, Personalização, Desempenho, Sons, Geral e Sobre.
- **Computador:** sistema operacional e versão, placa-mãe, processador, placa de vídeo, memória RAM e todos os dispositivos de armazenamento com o espaço livre de cada unidade.
- **Perfil:** foto de perfil, nome, uma frase sua e o jogo favorito, tudo num cartão só. Logo abaixo: horas jogadas, quantidade de jogos jogados e conquistas totais, além da lista dos mais jogados.
  - As horas vêm da Steam e de um medidor novo da Lua, que conta o tempo enquanto o jogo de qualquer loja está aberto. As conquistas vêm da Steam.
- **Personalização:**
  - 10 temas inspirados na lua, cada um com o ícone da sua lua: 5 escuros (Lua Crescente, Lua de Sangue, Lua Azul, Eclipse, Lua do Lobo) e 5 claros (Lua Cheia, Lua Rosa, Lua de Mel, Lua de Neve, Lua das Flores). O tema muda o aplicativo inteiro: fundo, texto, destaque, botões e até a barra da janela.
  - Cor de destaque, cor de fundo e cor do texto do seu jeito.
  - Transparência, desfoque e sombras em porcentagem.
  - 9 fontes: Segoe UI, Manrope, Outfit, Nunito, Quicksand, Fredoka, Comfortaa, Space Grotesk e Orbitron.
  - Bordas (do quadrado ao arredondado) e espaçamento (do compacto ao espaçado).
- **Desempenho:** perfis Leve, Equilibrado e Cinemático, e ajustes individuais: desfoques e transparências, animações da interface, fundos dinâmicos dos jogos, fundos animados em vídeo (trailer da Steam), carregar imagens sob demanda, reduzir atividades durante o jogo e limite de FPS da interface (30, 60, 120 ou sem limite).
- **Sons:** sons da Lua com volume dos efeitos, 6 pacotes de sons (Cristal, Suave, Arcade, Sci-fi, Bolhas e Mecânico, vindos do Vault), som de cada ação (do pacote, de outro pacote, nenhum ou um arquivo seu) e música ambiente com 6 trilhas para trocar (Luar, Maré, Constelação, Eclipse, Aurora e Orvalho) e volume próprio.
- **Geral:** janela normal, sem bordas ou tela cheia (F11); escolha do monitor quando há mais de um conectado, com botão para identificar cada monitor; ficar na bandeja ao fechar; iniciar com o Windows.
- **Sobre:** ícone da Lua, "By Misha." com coração, número da versão, novidades da versão e um painel de atualizações que mostra o progresso do download e quando foi a última verificação.
- **Céu estrelado** com estrelas cadentes no fundo do aplicativo e a arte do jogo em destaque atrás da biblioteca.
- **Jogando agora:** o jogo aberto ganha a faixa "Jogando agora" e, com "Reduzir atividades durante o jogo", a Lua pausa música, vídeos e animações até você voltar.
- Nos detalhes do jogo: tempo de jogo e conquistas (Steam).
- Seu perfil aparece no rodapé da barra lateral.

### Melhorias
- Configurações antigas continuam valendo depois da atualização.
- O diagnóstico mostra o total de horas, de jogos jogados e de conquistas.

## [0.4.0] - 2026-12-12

### Novidades
- **Aplicativos de loja e jogos em discos diferentes:** a Lua agora mostra onde está instalado o aplicativo de cada loja (Steam, Epic Games Launcher, Battle.net, App Xbox, Rockstar Games Launcher, GOG Galaxy) e onde estão os jogos dele.
  - Em **Dispositivos**, cada disco lista os aplicativos de loja instalados nele, além dos jogos.
  - Nos **detalhes do jogo**, a linha "Aplicativo da loja" mostra em qual disco está a loja e avisa quando ela está em outro disco ou não está instalada.
- **Jogos comprados em uma loja e registrados em outra** aparecem na loja de origem. Ex: GTA V comprado na Epic, que o Windows registra como jogo da Rockstar, agora aparece em **Epic Games**.
- **Instalação incompleta:** jogos da Battle.net com o download pela metade aparecem com o aviso "Instalação incompleta", lido do estado que a própria Battle.net grava.
- O diagnóstico mostra o aplicativo de cada loja com o disco onde ele está e o estado de cada jogo da Battle.net.

### Correções
- GTA V Enhanced instalado em `D:\EpicGames` aparecia como jogo da Rockstar Games; agora aparece como jogo da Epic Games.
- Os números de jogos por loja na barra lateral agora contam cada jogo uma vez só, na loja de origem.

## [0.3.0] - 2026-12-12

### Novidades
- **Rockstar Games Launcher:** nova loja na Lua. GTA V, Red Dead Redemption 2 e outros jogos da Rockstar são reconhecidos pelo registro do Windows e abertos pelo próprio jogo (ex: `PlayGTAV.exe`).
- **Jogos da Epic sem o launcher instalado:** a Lua agora procura as pastas `.egstore` em todas as pastas de cada unidade (até dois níveis, ex: `D:\GTA V` ou `D:\Jogos\GTA V`), não só nas pastas padrão. Se o Epic Games Launcher não estiver instalado, esses jogos abrem direto pelo executável.
- **Diagnóstico mais completo:** o texto de "Copiar diagnóstico" agora lista cada jogo com pasta, tamanho e se o tamanho veio da loja ou foi medido.
- Nos detalhes do jogo, o tamanho mostra "(medido na pasta)" quando foi medido pela Lua.

### Correções
- **Tamanho do Warcraft III:** a Battle.net registrava a mesma instalação duas vezes ("Warcraft III Legacy" e "Warcraft III: Reforged"), e o tamanho era somado em dobro. Entradas da mesma pasta (ou de uma pasta dentro da outra) agora viram um jogo só.
- **Tamanhos medidos ficavam desatualizados:** a Lua mede de novo, uma vez por dia, os jogos cujo tamanho não vem da loja. Medições antigas (incluindo as erradas da versão anterior) são refeitas.
- A medição de tamanho não espera mais a busca de capas terminar, e a busca de capas não trava mais se um site demorar a responder.
- O mesmo jogo encontrado em duas lojas (ex: GTA V da Steam que também aparece no registro da Rockstar) aparece uma vez só, na loja de origem.

## [0.2.0] - 2026-12-12

### Correções
- **Jogos da Epic Games não apareciam.** A Lua agora procura os jogos da Epic em três fontes independentes: os manifestos do launcher, o arquivo `LauncherInstalled.dat` e as pastas `.egstore` que ficam dentro de cada jogo, em qualquer unidade. Também passou a ler manifestos salvos com BOM ou em UTF-16 e não descarta mais jogos que vêm sem a categoria "games".
- **Jogos da Battle.net sem capa.** Agora todos os jogos fora da Steam recebem capa (veja Novidades).
- **Tamanho errado dos jogos da Battle.net** (ex: Warcraft III aparecia com 49 MB). O valor do registro da Blizzard não é confiável; a Lua passa a medir a pasta do jogo.

### Novidades
- **Capas para todas as lojas:**
  - Epic Games: capas oficiais lidas do cache do próprio launcher.
  - Battle.net, Xbox, Epic e GOG: capa vertical da Steam quando o jogo também existe lá, encontrada pelo nome.
  - Sem capa na Steam: imagem do artigo do jogo na Wikipédia.
  - Sem nenhuma capa: o cartão mostra o ícone do próprio jogo.
- **Xbox / Game Pass** passa a usar capas verticais em vez do logo quadrado.
- **Diagnóstico da varredura** em Configurações: mostra onde a Lua procurou os jogos de cada loja e quantos encontrou. O botão "Copiar diagnóstico" facilita relatar problemas.

## [0.1.0] - 2026-12-12

Primeira versão pública da Lua. 🌙

### Novidades
- **Biblioteca unificada** com os jogos instalados da **Steam**, **Epic Games**, **GOG**, **Battle.net** e **Xbox / Game Pass** em um só lugar.
- **Reconhecimento de dispositivos de armazenamento**: SSD NVMe, SSD, HD, HDs externos, pendrives e unidades de rede, com espaço usado por jogos, por outros arquivos e espaço livre.
- **Varredura profunda**: encontra bibliotecas da Steam e pastas do Xbox em qualquer unidade, mesmo as que a loja não conhece.
- **Detecção automática de dispositivos**: ao conectar ou remover um HD externo ou pendrive, a biblioteca se atualiza sozinha.
- **Jogos em unidades desconectadas** continuam na biblioteca, marcados como indisponíveis, e voltam quando a unidade é conectada.
- **Jogar com um clique**: cada jogo é aberto pela loja de origem.
- Capas oficiais da Steam (inclusive do cache local) e da GOG; capas geradas para os demais.
- Busca instantânea (Ctrl+K), ordenação, visualização em grade ou lista, favoritos, jogos ocultos e "Continue jogando".
- **Atualizações automáticas** pelas Releases do GitHub, com aviso de nova versão e esta janela de novidades.
- Instalador para Windows e versão portátil.
