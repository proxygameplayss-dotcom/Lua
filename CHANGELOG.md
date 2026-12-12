# Histórico de versões

Todas as mudanças relevantes da Lua ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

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
