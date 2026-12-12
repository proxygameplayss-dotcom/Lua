<p align="center">
  <img src="build/icon.png" width="120" alt="Lua" />
</p>

<h1 align="center">Lua</h1>

<p align="center">
  <b>Sua biblioteca de jogos local.</b><br/>
  Reconhece seus dispositivos de armazenamento e reúne em um só lugar os jogos instalados da<br/>
  <b>Steam</b>, <b>Epic Games</b>, <b>GOG</b>, <b>Battle.net</b>, <b>Xbox / Game Pass</b> e <b>Rockstar Games</b>.
</p>

<p align="center">
  <a href="https://github.com/proxygameplayss-dotcom/Lua/releases/latest"><img alt="Última versão" src="https://img.shields.io/github/v/release/proxygameplayss-dotcom/Lua?label=vers%C3%A3o&color=7d8cff"></a>
  <a href="https://github.com/proxygameplayss-dotcom/Lua/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/proxygameplayss-dotcom/Lua/total?color=aab6ff"></a>
  <a href="https://github.com/proxygameplayss-dotcom/Lua/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/proxygameplayss-dotcom/Lua/actions/workflows/ci.yml/badge.svg"></a>
</p>

![Biblioteca](docs/biblioteca.png)

## Download

Baixe a versão mais recente na página de **[Releases](https://github.com/proxygameplayss-dotcom/Lua/releases/latest)**:

| Arquivo | Para quem |
| --- | --- |
| `Lua-Setup-x.y.z.exe` | Instalador. Recomendado: recebe **atualizações automáticas**. |
| `Lua-Portable-x.y.z.exe` | Versão portátil, roda sem instalar (avisa quando há versão nova). |

> Requer Windows 10 ou 11 (64 bits). Como o aplicativo ainda não tem assinatura digital, o Windows SmartScreen pode exibir um aviso na primeira execução: clique em **Mais informações** e depois em **Executar assim mesmo**.

## O que a Lua faz

- **Biblioteca unificada**: todos os jogos instalados, de todas as lojas, em grade ou lista, com busca (Ctrl+K), ordenação, favoritos e jogos ocultos.
- **Dispositivos de armazenamento**: identifica SSD NVMe, SSD, HD, HDs externos, pendrives e unidades de rede, mostrando quanto espaço os jogos ocupam em cada um.
- **Varredura profunda**: encontra bibliotecas da Steam e pastas do Xbox em qualquer unidade, inclusive em HDs externos que a loja não conhece.
- **Lojas e jogos em discos diferentes**: mostra em qual disco está o aplicativo de cada loja e em qual estão os jogos dele (ex: Steam no SSD C: e jogos no HD D:).
- **Conectou, apareceu**: ao plugar um HD externo, a biblioteca se atualiza sozinha. Jogos de unidades desconectadas ficam marcados como indisponíveis até a unidade voltar.
- **Jogar com um clique**: cada jogo é aberto pela loja de origem, do jeito certo.
- **Perfil e tempo de jogo**: foto, nome, frase, jogo favorito, horas jogadas (Steam e medidas pela própria Lua em qualquer loja), jogos jogados e conquistas da Steam.
- **Do seu jeito**: 10 temas inspirados na lua (5 escuros e 5 claros), cores de destaque, fundo e texto, transparência, desfoque, sombras, 9 fontes, bordas e espaçamento.
- **Desempenho**: perfis Leve, Equilibrado e Cinemático, com cada efeito ajustável e limite de FPS da interface.
- **Sons**: 6 pacotes de efeitos, som para cada ação (inclusive arquivos seus) e 6 músicas ambiente geradas na hora.
- **Janela e monitores**: janela normal, sem bordas ou tela cheia, escolha do monitor, bandeja do sistema e iniciar com o Windows.
- **Computador**: sistema, placa-mãe, processador, placa de vídeo, memória e discos da sua máquina.
- **Atualizações automáticas** com janela de novidades a cada nova versão.

![Dispositivos](docs/dispositivos.png)

![Personalização](docs/personalizacao.png)

## Como cada loja é reconhecida

| Loja | Onde a Lua procura |
| --- | --- |
| Steam | Registro do Windows, `libraryfolders.vdf` e `appmanifest_*.acf` de cada biblioteca, além de pastas `SteamLibrary` em todas as unidades |
| Epic Games | Manifestos em `%ProgramData%\Epic\EpicGamesLauncher\Data\Manifests`, `LauncherInstalled.dat` e pastas `.egstore` de cada jogo em qualquer pasta das unidades (funciona até sem o launcher instalado) |
| GOG | Registro `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games` (abre pelo GOG Galaxy quando instalado) |
| Battle.net | `%ProgramData%\Battle.net\Agent\product.db` e registro de desinstalação |
| Rockstar Games | Registro `HKLM\SOFTWARE\WOW6432Node\Rockstar Games` e entradas de desinstalação da Rockstar |
| Xbox / Game Pass | Arquivo `.GamingRoot` de cada unidade, pastas `XboxGames`, `MicrosoftGame.config` e pacotes da Microsoft Store |

**Capas:** Steam e Epic usam a arte do próprio launcher; GOG usa a API pública da GOG; para os demais a Lua procura a capa da Steam pelo nome do jogo e, se não houver, a imagem do artigo na Wikipédia. Sem nenhuma capa, mostra o ícone do jogo.

Se algum jogo não aparecer, abra **Configurações > Geral > Diagnóstico da varredura**, clique em **Copiar diagnóstico** e envie junto com o relato.

Tudo é lido localmente. A Lua não pede login em nenhuma loja e não envia seus dados para lugar nenhum; a internet é usada apenas para baixar capas, trailers (só com "Fundos animados em vídeo" ligado) e verificar atualizações.

As fontes incluídas são livres (SIL Open Font License, veja `src/renderer/fonts/LICENSES.txt`).

## Desenvolvimento

Requisitos: [Node.js](https://nodejs.org) 22 ou mais recente.

```bash
npm install
npm start        # abre o aplicativo em modo de desenvolvimento
npm test         # roda os testes automatizados
npm run dist     # gera o instalador e a versão portátil em dist/ (no Windows)
```

Estrutura:

```
src/main/            processo principal (Electron)
  scanners/          um leitor por loja + detecção de unidades
  lib/               leitores de VDF, protobuf, XML, .GamingRoot
  platform/          PowerShell e registro do Windows
src/renderer/        interface (HTML, CSS e JavaScript puro)
test/                testes com arquivos simulados de cada loja
.github/workflows/   CI e publicação de releases
```

## Como sai uma nova versão

O ciclo é o mesmo de qualquer projeto profissional:

1. Registre as mudanças no topo do [`CHANGELOG.md`](CHANGELOG.md), em uma nova seção `## [x.y.z] - AAAA-MM-DD`, separando em **Novidades**, **Melhorias** e **Correções**.
2. Atualize a versão: `npm version patch --no-git-tag-version` (correções), `minor` (novidades) ou `major` (mudanças grandes).
3. Leve as mudanças para o ramo `main` (direto ou por pull request).
4. O workflow **Release** percebe a versão nova, roda os testes, gera o instalador no Windows, cria a tag `vX.Y.Z` e publica a release com as notas tiradas do changelog.
5. Quem já tem a Lua instalada recebe a atualização automaticamente e vê a janela de **Novidades** ao reiniciar.

Veja o [histórico de versões](CHANGELOG.md).
