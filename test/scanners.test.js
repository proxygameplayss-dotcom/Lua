'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { tmpdir, write, pbStr, pbMsg, pbBool } = require('./helpers');
const steam = require('../src/main/scanners/steam');
const epic = require('../src/main/scanners/epic');
const gog = require('../src/main/scanners/gog');
const battlenet = require('../src/main/scanners/battlenet');
const xbox = require('../src/main/scanners/xbox');
const { parseDf, normalizeWindowsDrives } = require('../src/main/scanners/drives');
const { scanAll } = require('../src/main/scanners');

const acf = (id, name, dir, flags = 4, extra = '') => `"AppState"
{
  "appid"   "${id}"
  "name"    "${name}"
  "StateFlags" "${flags}"
  "installdir" "${dir}"
  "SizeOnDisk" "1073741824"
  "LastPlayed" "1700000000"
  ${extra}
}`;

test('steam: libraryfolders nos formatos novo e antigo', () => {
  const novo = `"libraryfolders" { "0" { "path" "C:\\\\Program Files (x86)\\\\Steam" "apps" { "10" "1" } } "1" { "path" "E:\\\\SteamLibrary" } }`;
  assert.deepEqual(steam.parseLibraryFolders(novo), ['C:\\Program Files (x86)\\Steam', 'E:\\SteamLibrary']);
  const antigo = `"LibraryFolders" { "TimeNextStatsReport" "1" "ContentStatsID" "2" "1" "D:\\\\Games\\\\Steam" }`;
  assert.deepEqual(steam.parseLibraryFolders(antigo), ['D:\\Games\\Steam']);
});

test('steam: encontra jogos em várias bibliotecas e ignora ferramentas', async () => {
  const root = tmpdir();
  const steamPath = path.join(root, 'Steam');
  const lib2 = path.join(root, 'HDExterno', 'SteamLibrary');
  write(path.join(steamPath, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders" { "0" { "path" "${steamPath.replace(/\\/g, '\\\\')}" } }`);
  write(path.join(steamPath, 'steamapps', 'appmanifest_730.acf'), acf(730, 'Counter-Strike 2', 'Counter-Strike Global Offensive'));
  write(path.join(steamPath, 'steamapps', 'appmanifest_228980.acf'), acf(228980, 'Steamworks Common Redistributables', 'Steamworks Shared'));
  write(path.join(lib2, 'steamapps', 'appmanifest_1091500.acf'), acf(1091500, 'Cyberpunk 2077', 'Cyberpunk 2077', 6));
  write(path.join(steamPath, 'appcache', 'librarycache', '730_library_600x900.jpg'), 'x');

  const r = await steam.scan({ registry: { steam: { steamPath } }, extraLibraries: [lib2] });
  const byId = Object.fromEntries(r.games.map((g) => [g.storeId, g]));
  assert.deepEqual(Object.keys(byId).sort(), ['1091500', '730']);
  assert.equal(byId['730'].launch.target, 'steam://rungameid/730');
  assert.equal(byId['730'].sizeBytes, 1073741824);
  assert.equal(byId['730'].lastPlayed, 1700000000000);
  assert.ok(byId['730'].cover.endsWith('730_library_600x900.jpg'), 'usa a capa local quando existe');
  assert.ok(byId['1091500'].cover.startsWith('https://'));
  assert.equal(byId['1091500'].extra.updating, false);
  assert.ok(byId['1091500'].installPath.includes(path.join('common', 'Cyberpunk 2077')));
});

test('steam: jogo com atualização pendente é marcado', async () => {
  const root = tmpdir();
  write(path.join(root, 'steamapps', 'appmanifest_1.acf'), acf(1, 'Jogo', 'Jogo', 1026 & ~4));
  const r = await steam.scan({ registry: {}, extraLibraries: [root] });
  assert.equal(r.games[0].extra.updating, true);
});

test('epic: lê manifestos, ignora DLC, engine e instalações incompletas', async () => {
  const pd = tmpdir();
  const dir = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  const base = { InstallLocation: 'E:\\Epic Games\\Fortnite', LaunchExecutable: 'FortniteGame\\Binaries\\Win64\\FortniteLauncher.exe', InstallSize: 5000, AppCategories: ['public', 'games', 'applications'] };
  write(path.join(dir, 'a.item'), JSON.stringify({ ...base, AppName: 'Fortnite', DisplayName: 'Fortnite', CatalogNamespace: 'fn', CatalogItemId: '4fe7', MainGameAppName: 'Fortnite', AppVersionString: '++Fortnite+Release-33.00' }));
  write(path.join(dir, 'b.item'), JSON.stringify({ ...base, AppName: 'DLC1', DisplayName: 'DLC', MainGameAppName: 'Fortnite' }));
  write(path.join(dir, 'c.item'), JSON.stringify({ ...base, AppName: 'UE_5.4', DisplayName: 'Unreal Engine', AppCategories: ['engines'] }));
  write(path.join(dir, 'd.item'), JSON.stringify({ ...base, AppName: 'Meio', DisplayName: 'Meio', bIsIncompleteInstall: true }));
  write(path.join(dir, 'e.item'), '{ json quebrado');
  const r = await epic.scan({ env: { PROGRAMDATA: pd }, registry: {} });
  assert.equal(r.games.length, 1);
  const g = r.games[0];
  assert.equal(g.title, 'Fortnite');
  assert.equal(g.launch.target, 'com.epicgames.launcher://apps/fn%3A4fe7%3AFortnite?action=launch&silent=true');
  assert.equal(g.extra.version, '++Fortnite+Release-33.00');
});

test('gog: converte entradas do registro e ignora DLC', async () => {
  const r = await gog.scan({ registry: {
    gog: [
      { __key: '1207658924', gameID: '1207658924', gameName: 'The Witcher 3', path: 'D:\\GOG Games\\The Witcher 3', exe: 'D:\\GOG Games\\The Witcher 3\\bin\\x64\\witcher3.exe' },
      { __key: '2', gameID: '2', gameName: 'DLC', path: 'D:\\GOG Games\\The Witcher 3', dependsOn: '1207658924' },
    ],
    uninstall: [{ DisplayName: 'The Witcher 3', InstallLocation: 'D:\\GOG Games\\The Witcher 3\\', EstimatedSize: '1024' }],
  } });
  assert.equal(r.games.length, 1);
  assert.equal(r.games[0].launch.type, 'exe');
  assert.equal(r.games[0].sizeBytes, 1024 * 1024);
});

test('battlenet: lê o product.db e usa nomes conhecidos', async () => {
  const pd = tmpdir();
  const install = (uid, code, p, installed = true) => pbMsg(1,
    pbStr(1, uid), pbStr(2, code), pbMsg(3, pbStr(1, p)), pbMsg(4, pbMsg(1, pbBool(1, installed), pbBool(2, true))));
  const db = Buffer.concat([
    install('prometheus', 'Pro', 'C:/Program Files (x86)/Overwatch'),
    install('battle.net', 'bna', 'C:/Program Files (x86)/Battle.net'),
    install('fenris', 'Fen', 'D:/Jogos/Diablo IV', false),
    install('novojogo', 'NOVO', 'D:/Jogos/Novo'),
  ]);
  write(path.join(pd, 'Battle.net', 'Agent', 'product.db'), db);
  const r = await battlenet.scan({ env: { PROGRAMDATA: pd }, registry: { uninstall: [
    { DisplayName: 'Novo Jogo da Blizzard', Publisher: 'Blizzard Entertainment', InstallLocation: 'D:/Jogos/Novo', EstimatedSize: '2048' },
    { DisplayName: 'Hearthstone', Publisher: 'Blizzard Entertainment', InstallLocation: 'E:/Hearthstone', UninstallString: '"C:\\ProgramData\\Battle.net\\Agent\\Blizzard Uninstaller.exe" --lang=ptBR --uid=hs_beta --displayname="Hearthstone"' },
  ] } });
  const byTitle = Object.fromEntries(r.games.map((g) => [g.title, g]));
  assert.deepEqual(Object.keys(byTitle).sort(), ['Hearthstone', 'Novo Jogo da Blizzard', 'Overwatch 2']);
  assert.equal(byTitle['Overwatch 2'].launch.target, 'battlenet://Pro');
  assert.equal(byTitle['Hearthstone'].launch.target, 'battlenet://WTCG');
  assert.equal(byTitle['Novo Jogo da Blizzard'].sizeBytes, null, 'tamanho do registro da Blizzard é ignorado; a pasta é medida');
  assert.equal(byTitle['Overwatch 2'].extra.wikiTitle, 'Overwatch 2');
});

test('xbox: lê .GamingRoot e MicrosoftGame.config', async () => {
  const drive = tmpdir();
  const gr = Buffer.concat([Buffer.from('RGBX'), Buffer.from([1, 0, 0, 0]), Buffer.from('MeusJogos\0', 'utf16le')]);
  write(path.join(drive, '.GamingRoot'), gr);
  const content = path.join(drive, 'MeusJogos', 'Forza Horizon 5', 'Content');
  write(path.join(content, 'MicrosoftGame.config'), `<?xml version="1.0" encoding="utf-8"?>
<Game configVersion="1">
  <Identity Name="Microsoft.SunriseBaseGame" Publisher="CN=A4954634-DF4B-47C7-AB70-D3215D246AF1" Version="3.0.0.0"/>
  <ExecutableList><Executable Name="ForzaHorizon5.exe" Id="Game" TargetDeviceFamily="PC"/></ExecutableList>
  <ShellVisuals DefaultDisplayName="Forza Horizon 5" Square480x480Logo="GraphicsLogo.png" />
  <StoreId>9NKX70BBCDRN</StoreId>
</Game>`);
  write(path.join(content, 'GraphicsLogo.png'), 'x');
  const outro = path.join(drive, 'XboxGames', 'Jogo Sem Nome', 'Content');
  write(path.join(outro, 'MicrosoftGame.config'), `<Game><Identity Name="Studio.Jogo" Publisher="CN=Studio"/><ShellVisuals DefaultDisplayName="ms-resource:Title"/></Game>`);

  const r = await xbox.scan({ drives: [{ id: 'X:', root: drive, kind: 'fixed' }], useAppx: false });
  const byId = Object.fromEntries(r.games.map((g) => [g.storeId, g]));
  const fh5 = byId['Microsoft.SunriseBaseGame'];
  assert.equal(fh5.title, 'Forza Horizon 5');
  assert.match(fh5.launch.target, /^Microsoft\.SunriseBaseGame_[a-z0-9]{13}!Game$/);
  assert.equal(fh5.extra.storeUrl, 'https://www.microsoft.com/store/productId/9NKX70BBCDRN');
  assert.ok(fh5.cover.endsWith('GraphicsLogo.png'));
  assert.equal(byId['Studio.Jogo'].title, 'Jogo Sem Nome', 'usa o nome da pasta quando o nome é um recurso');
});

test('drives: interpreta df e dados do Windows', () => {
  const df = 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/sda1 1000 400 600 40% /\ntmpfs 10 0 10 0% /run\n/dev/sdb1 2000 0 2000 0% /media/hd externo\n';
  const d = parseDf(df);
  assert.deepEqual(d.map((x) => x.id), ['/', '/media/hd externo']);
  assert.equal(d[1].free, 2000 * 1024);
  const w = normalizeWindowsDrives([
    { id: 'c:', label: 'Windows', size: 1e12, free: 5e11, driveType: 3, busType: 'NVMe', mediaType: 'SSD' },
    { id: 'E:', label: 'HD Externo', size: 2e12, free: 1e12, driveType: 3, busType: 'USB', mediaType: 'HDD' },
    { id: 'F:', driveType: 4, size: 1, free: 1 },
    { id: 'G:', driveType: 5, size: 0, free: 0 },
  ]);
  assert.deepEqual(w.map((x) => [x.id, x.category]), [['C:', 'nvme'], ['E:', 'usb'], ['F:', 'network']]);
  assert.equal(w[0].root, 'C:\\');
});

test('scanAll: junta lojas, unidades e registra avisos sem travar', async () => {
  const pd = tmpdir();
  write(path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests', 'a.item'), JSON.stringify({ AppName: 'A', DisplayName: 'Jogo A', InstallLocation: 'E:\\Epic\\A', AppCategories: ['games'] }));
  const r = await scanAll({
    env: { PROGRAMDATA: pd },
    deepDriveScan: false,
    deps: {
      listDrives: async () => [{ id: 'E:', root: 'E:\\', kind: 'fixed' }],
      readRegistry: async () => { throw new Error('sem registro'); },
      ctx: { useAppx: false },
    },
  });
  assert.equal(r.games.length, 1);
  assert.equal(r.games[0].drive, 'E:');
  assert.equal(r.stores.epic.count, 1);
  assert.ok(r.warnings.some((w) => w.store === 'registry'));
});
