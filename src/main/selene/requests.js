'use strict';

const { button, screen } = require('./library');

function scanRequest(t) {
  if (/\b(nao|sem|nunca|pare|duvida|explic\w*|qual|onde|quant\w*|significa|precisa|durante|sobre|ensine|mostre|antes|apos|ajuda|para que|pra que|status|fez|terminou|acabou|cancelada|cancel\w*|evit\w*|deslig\w*|desativ\w*|ativ\w*|ligar|configur\w*|automatic\w*|ao abrir|ao iniciar|ao ligar|como|quando|por que|porque|o que|ultima|erro|falhou|travou|problema|diagnostico|resultado|demora\w*)\b/.test(t)) return false;
  if (/\b(varredura|e?scann?e(?:ar|ia|ie|amento|a)|varr[ae]|varrer|scan|rescan)\b/.test(t)) return true;
  if (/\b(atualiz[ae]r?|recarreg[au]e?r?|atualize|sincroniz[ae]r?|sincronize)\b.*\b(biblioteca|jogos instalados|lista de jogos)\b/.test(t)) return true;
  const action = /\b(procur[ae]r?|busc[ao]r?|busque|pesquis[ae]r?|ach[ae]r?|encontr[ae]r?|detect[ae]r?|identificar|identifique|verific[ao]r?|verifique|cheque|localiz[ae]r?|rastre[ae]r?|rastreie)\b/;
  return action.test(t) && (/\b(meus jogos|jogos (?:que tenho|que estao|locais|instalados|no (?:meu )?(?:pc|computador|disco|hd|ssd))|instalados)\b/.test(t) ||
    /\b(?:novos )?jogos(?: novos)?(?: de novo| novamente| agora| pra mim| para mim| por favor| ai)*$/.test(t));
}

async function runLibraryScan(store, scan) {
  const before = new Set(Object.keys(store.data.games));
  try {
    const lib = await scan();
    const visible = lib.games.filter((g) => !g.hidden && g.available !== false && !store.data.user[g.id]?.hidden);
    const added = visible.filter((g) => !before.has(g.id));
    const warnings = lib.warnings?.length || 0;
    const failed = Object.values(lib.stores || {}).filter((st) => st.error).length;
    const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
    const drives = lib.drives?.length || 0;
    const notes = [warnings && count(warnings, 'aviso', 'avisos'), failed && count(failed, 'loja com falha', 'lojas com falha')].filter(Boolean);
    const lines = [
      'Varredura concluída, mortal.',
      `${count(visible.length, 'jogo disponível', 'jogos disponíveis')} · ${count(drives, 'unidade verificada', 'unidades verificadas')}.${added.length ? '' : ' Nenhum jogo novo.'}`,
      added.length && `Novos (${added.length}) · ${added.slice(0, 6).map((g) => g.title).join(', ')}${added.length > 6 ? '…' : ''}`,
      notes.length && `Encontrei ${notes.join(' e ')}. Peça “Verificar problemas” para investigar.`,
      !visible.length && 'Confira se o disco está conectado. Você também pode adicionar um executável manualmente.',
    ];
    return { text: lines.filter(Boolean).join('\n'), scan: { total: visible.length, added: added.length, warnings, failed },
      actions: [screen('Abrir biblioteca','library'), button('Adicionar jogo','add')], prompts: ['Verificar problemas','Meus jogos','Meus discos'] };
  } catch {
    return { text: 'Não consegui concluir a varredura. Confira a conexão dos discos e o acesso às pastas dos jogos, mortal.',
      actions: [button('Tentar de novo','scan')], prompts: ['Verificar problemas','Relatar erro'] };
  }
}

function guidance(t) {
  if (!/\b(como|onde|o que|qual|por que|porque|ajuda|duvida|explic\w*|significa|ensine|ensina)\b/.test(t)) return null;
  if (/\b(varredura|escanear|varrer|scanear|buscar jogos|procurar jogos|detectar jogos|encontrar meus jogos)\b/.test(t)) {
    return { text: 'Peça “faça uma varredura” ou clique em Procurar jogos. Vou verificar as unidades e as bibliotecas das lojas. Se faltar algum jogo, ative a varredura profunda em Configurações → Geral e repita a busca.',
      actions: [button('Iniciar varredura', 'scan'), screen('Geral', 'geral')] };
  }
  if (/\b(senha|alterar o usuario)\b/.test(t))
    return { text: 'Abra Configurações → Perfil para gerenciar sua conta. Digite a senha apenas nos campos do perfil, mortal.', actions: [screen('Perfil','perfil')] };
  if (/\b(favorit\w*|jogo favorito)\b/.test(t) && /^(?:como|onde) /.test(t))
    return { text: 'Para marcar na biblioteca, diga “favoritar” e o nome do jogo. Para destacar no perfil, diga “definir” seguido do título e “como jogo favorito”. Confirme em Aplicar.', actions: [screen('Favoritos','favorites'), screen('Perfil','perfil')] };
  if (/\b(abrir|jogar|iniciar|rodo|abro)\b.*\bjogo\b/.test(t))
    return { text: 'Diga “abrir” seguido do título instalado e use Jogar. Se o botão não aparecer, confira se o disco está conectado e se o jogo já está em execução.', actions: [screen('Biblioteca','library')], prompts: ['Meus jogos','Verificar problemas'] };
  if (/adicion\w* (?:um |meu )?jogo|incluir (?:um )?jogo/.test(t))
    return { text: 'Em Biblioteca, clique em Adicionar jogo, selecione o arquivo .exe, confira o nome e salve. Para procurar tudo de uma vez, peça uma varredura.', actions: [button('Adicionar jogo','add'), button('Iniciar varredura','scan')] };
  if (/\b(capa|poster|artes?|banner do jogo)\b/.test(t))
    return { text: 'Abra o jogo na biblioteca e escolha Personalizar artes. Selecione Pôster, Banner ou Fundo. Escolha uma imagem do computador, ajuste o corte e salve. Google Imagens e Automática precisam de conexão.', actions: [screen('Biblioteca','library')] };
  if (/\b(desempenho|melhorar o fps|modo leve|reduzir o consumo)\b/.test(t) && !/qual (?:e )?(?:o )?perfil de desempenho/.test(t))
    return { text: 'Em Configurações → Desempenho, use Medir agora, escolha Leve e compare a segunda medição. Isso reduz o trabalho da interface da Lua.', actions: [screen('Desempenho','desempenho')], prompts: ['Medir uso','Modo leve'] };
  if (/\b(tema|aparencia|fundo do aplicativo|fonte do app)\b/.test(t) && !/tema atual|qual (?:e )?(?:o )?(?:meu )?tema/.test(t))
    return { text: 'Em Configurações → Personalização, escolha um tema ou fundo. Também posso preparar a mudança aqui. Experimente “tema Eclipse” e confirme em Aplicar.', actions: [screen('Personalização','personalizacao')], prompts: ['Tema Eclipse','Fundo Aurora'] };
  if (/\b(atualizar o app|atualizar a lua|atualizacoes|baixar a nova versao)\b/.test(t))
    return { text: 'Abra Configurações → Sobre e use GitHub para baixar a versão mais recente no navegador.', actions: [screen('Sobre','sobre')] };
  if (/\b(foto de perfil|foto do perfil|meu perfil|mudar a foto|trocar a foto|avatar)\b/.test(t))
    return { text: 'Em Configurações → Perfil, use Trocar foto para escolher uma imagem ou GIF. Logo abaixo você pode escolher a moldura.', actions: [screen('Perfil','perfil')] };
  if (/\b(o que (?:e|significa)|significa|explica|explique|como funciona) (?:um |o )?rpg\b/.test(t))
    return { text: 'RPG vem de role-playing game. Você interpreta um personagem e decide como ele evolui, por exemplo ao escolher habilidades, equipamentos e caminhos na história. Que tal experimentar um, mortal?', prompts: ['RPG cooperativo','RPG grátis'] };
  if (/^(?:qual (?:e )?a diferenca entre (?:um )?(ssd e (?:um )?hd|hd e (?:um )?ssd)|o que e (?:um )?ssd)\b/.test(t))
    return { text: 'Um SSD guarda dados em memória flash, enquanto o HD usa discos magnéticos que giram. Nos jogos, o SSD costuma reduzir o tempo para abrir o jogo e carregar fases. Isso por si só não garante mais FPS, mortal.' };
  return null;
}

module.exports = { scanRequest, runLibraryScan, guidance };
