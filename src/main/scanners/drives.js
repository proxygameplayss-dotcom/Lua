'use strict';
const fs = require('fs');
const { execFile } = require('child_process');
const { runPowerShell } = require('../platform/powershell');

const DRIVE_TYPES = { 0: 'unknown', 1: 'unknown', 2: 'removable', 3: 'fixed', 4: 'network', 5: 'optical', 6: 'ram' };

const WIN_SCRIPT = String.raw`
$phys = @(Get-PhysicalDisk)
$media = @{}
foreach ($part in @(Get-Partition | Where-Object { $_.DriveLetter })) {
  $pd = $phys | Where-Object { $_.DeviceId -eq [string]$part.DiskNumber } | Select-Object -First 1
  if ($pd) {
    $media["$($part.DriveLetter):"] = [ordered]@{ mediaType = [string]$pd.MediaType; busType = [string]$pd.BusType; model = [string]$pd.FriendlyName }
  }
}
$out = @()
foreach ($d in @(Get-CimInstance Win32_LogicalDisk)) {
  $m = $media[$d.DeviceID]
  $out += [ordered]@{
    id = $d.DeviceID
    label = $d.VolumeName
    fileSystem = $d.FileSystem
    size = [double]$d.Size
    free = [double]$d.FreeSpace
    driveType = [int]$d.DriveType
    provider = $d.ProviderName
    mediaType = $(if ($m) { $m.mediaType } else { $null })
    busType = $(if ($m) { $m.busType } else { $null })
    model = $(if ($m) { $m.model } else { $null })
  }
}
ConvertTo-Json -InputObject @($out) -Depth 4 -Compress
`;

/** Classifica a unidade em uma categoria amigável para a interface. */
function classify(d) {
  const bus = String(d.busType || '').toUpperCase();
  const media = String(d.mediaType || '').toUpperCase();
  if (d.kind === 'network') return 'network';
  if (d.kind === 'optical') return 'optical';
  if (bus === 'USB' || bus === 'SD' || bus === 'MMC' || d.kind === 'removable') return 'usb';
  if (bus === 'NVME') return 'nvme';
  if (media === 'SSD') return 'ssd';
  if (media === 'HDD') return 'hdd';
  return 'disk';
}

function normalizeWindowsDrives(list) {
  return (Array.isArray(list) ? list : list ? [list] : [])
    .filter((d) => d && d.id)
    .map((d) => {
      const drive = {
        id: String(d.id).toUpperCase(),
        root: String(d.id).toUpperCase() + '\\',
        label: d.label || '',
        fileSystem: d.fileSystem || '',
        size: Number(d.size) || 0,
        free: Number(d.free) || 0,
        kind: DRIVE_TYPES[d.driveType] || 'unknown',
        busType: d.busType || null,
        mediaType: d.mediaType || null,
        model: d.model || null,
        provider: d.provider || null,
      };
      drive.category = classify(drive);
      return drive;
    })
    .filter((d) => d.kind !== 'optical' || d.size > 0);
}

/** Interpreta a saída de "df -kP" (usado no Linux/macOS durante o desenvolvimento). */
function parseDf(text) {
  const lines = String(text).trim().split('\n').slice(1);
  const out = [];
  for (const line of lines) {
    const m = /^(\S+)\s+(\d+)\s+(\d+)\s+(\d+)\s+\S+\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const [, source, blocks, , avail, mount] = m;
    if (!source.startsWith('/dev/') && mount !== '/') continue;
    const drive = {
      id: mount, root: mount, label: mount === '/' ? 'Sistema' : mount.split('/').pop(),
      fileSystem: '', size: Number(blocks) * 1024, free: Number(avail) * 1024,
      kind: 'fixed', busType: null, mediaType: null, model: source, provider: null,
    };
    drive.category = classify(drive);
    out.push(drive);
  }
  return out;
}

async function listDrives() {
  if (process.platform === 'win32') {
    return normalizeWindowsDrives(await runPowerShell(WIN_SCRIPT, { timeoutMs: 30000 }));
  }
  const text = await new Promise((resolve) => {
    execFile('df', ['-kP'], { timeout: 10000 }, (err, stdout) => resolve(err ? '' : stdout));
  });
  return parseDf(text);
}

/**
 * Verificação rápida de quais letras de unidade existem (sem PowerShell),
 * usada para perceber quando um HD externo ou pendrive é conectado.
 */
async function quickDriveSignature() {
  if (process.platform !== 'win32') return '';
  const letters = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const present = await Promise.all(letters.map((l) =>
    fs.promises.access(`${l}:\\`).then(() => l, () => null)));
  return present.filter(Boolean).join('');
}

module.exports = { listDrives, quickDriveSignature, normalizeWindowsDrives, parseDf, classify };
