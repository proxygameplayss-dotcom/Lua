'use strict';
const { runPowerShell } = require('./powershell');

/**
 * Lê de uma só vez, no registro do Windows, tudo o que os scanners precisam.
 * Uma única chamada ao PowerShell deixa a varredura bem mais rápida.
 */
const SCRIPT = String.raw`
function Read-Props($path, [string[]]$names) {
  if (-not (Test-Path $path)) { return @() }
  $out = @()
  foreach ($k in Get-ChildItem $path) {
    $p = Get-ItemProperty $k.PSPath
    $o = [ordered]@{ __key = $k.PSChildName }
    foreach ($n in $names) { if ($null -ne $p.$n) { $o[$n] = [string]$p.$n } }
    $out += [pscustomobject]$o
  }
  return $out
}
function Read-Value($path, $name) {
  if (-not (Test-Path $path)) { return $null }
  $v = (Get-ItemProperty $path).$name
  if ($null -eq $v) { return $null }
  return [string]$v
}
$uninstallNames = @('DisplayName','InstallLocation','Publisher','UninstallString','DisplayIcon','EstimatedSize')
$uninstall = @()
foreach ($p in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall',
                 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall',
                 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall')) {
  $uninstall += @(Read-Props $p $uninstallNames | Where-Object { $_.DisplayName })
}
$rockstar = @()
foreach ($base in @('HKLM:\SOFTWARE\WOW6432Node\Rockstar Games', 'HKLM:\SOFTWARE\Rockstar Games')) {
  $rockstar += @(Read-Props $base @('InstallFolder','InstallFolderEpic','InstallFolderEgs','InstallFolderSteam','InstallLocation'))
}
$result = [ordered]@{
  steam = [ordered]@{
    steamPath   = Read-Value 'HKCU:\Software\Valve\Steam' 'SteamPath'
    installPath = Read-Value 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam' 'InstallPath'
  }
  gog = @(Read-Props 'HKLM:\SOFTWARE\WOW6432Node\GOG.com\Games' @('gameID','gameName','path','exe','exeFile','launchCommand','launchParam','workingDir','dependsOn','productID'))
  galaxyClient = Read-Value 'HKLM:\SOFTWARE\WOW6432Node\GOG.com\GalaxyClient\paths' 'client'
  epicLauncher = Read-Value 'HKLM:\SOFTWARE\WOW6432Node\Epic Games\EpicGamesLauncher' 'AppDataPath'
  uninstall = $uninstall
  rockstar = $rockstar
  rockstarLauncher = Read-Value 'HKLM:\SOFTWARE\WOW6432Node\Rockstar Games\Launcher' 'InstallFolder'
}
ConvertTo-Json -InputObject $result -Depth 5 -Compress
`;

async function readRegistrySnapshot() {
  const data = await runPowerShell(SCRIPT, { timeoutMs: 45000 });
  const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  return {
    steam: (data && data.steam) || {},
    gog: arr(data && data.gog),
    galaxyClient: (data && data.galaxyClient) || null,
    epicLauncher: (data && data.epicLauncher) || null,
    uninstall: arr(data && data.uninstall),
    rockstar: arr(data && data.rockstar),
    rockstarLauncher: (data && data.rockstarLauncher) || null,
  };
}

module.exports = { readRegistrySnapshot };
