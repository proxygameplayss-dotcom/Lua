'use strict';
/**
 * Informações do computador para a tela "Computador" das configurações:
 * sistema operacional, placa-mãe, processador, placa de vídeo, memória e discos.
 * No Windows usa PowerShell (CIM e registro); em outros sistemas, o módulo os do Node.
 */
const os = require('os');
const { runPowerShell } = require('./platform/powershell');

const SCRIPT = `
$r = @{}
$o = Get-CimInstance Win32_OperatingSystem
$cv = Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion'
$r.os = @{ name = [string]$o.Caption; version = [string]$o.Version; build = [string]$o.BuildNumber; ubr = [string]$cv.UBR; display = [string]$cv.DisplayVersion; arch = [string]$o.OSArchitecture; installed = [string]$o.InstallDate }
$b = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$bios = Get-CimInstance Win32_BIOS | Select-Object -First 1
$r.board = @{ maker = [string]$b.Manufacturer; model = [string]$b.Product; bios = [string]$bios.SMBIOSBIOSVersion }
$c = Get-CimInstance Win32_Processor | Select-Object -First 1
$r.cpu = @{ name = ([string]$c.Name).Trim(); cores = [int]$c.NumberOfCores; threads = [int]$c.NumberOfLogicalProcessors; mhz = [int]$c.MaxClockSpeed }
$g = @()
foreach ($k in Get-ChildItem 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}') {
  $p = Get-ItemProperty $k.PSPath
  if ($p.DriverDesc) {
    $m = $p.'HardwareInformation.qwMemorySize'
    if (-not $m) { $m = $p.'HardwareInformation.MemorySize' }
    if ($m -is [byte[]]) { $m = [BitConverter]::ToUInt32($m, 0) }
    $g += @{ name = [string]$p.DriverDesc; vram = [double]$m; driver = [string]$p.DriverVersion }
  }
}
if (-not $g.Count) { foreach ($v in Get-CimInstance Win32_VideoController) { $g += @{ name = [string]$v.Name; vram = [double]$v.AdapterRAM; driver = [string]$v.DriverVersion } } }
$r.gpu = $g
$mem = @(Get-CimInstance Win32_PhysicalMemory)
$first = $mem | Select-Object -First 1
$r.ram = @{ total = [double](($mem | Measure-Object Capacity -Sum).Sum); sticks = $mem.Count; speed = [int]$first.ConfiguredClockSpeed; maker = ([string]$first.Manufacturer).Trim(); type = [int]$first.SMBIOSMemoryType }
$disks = @()
foreach ($d in Get-PhysicalDisk) {
  $letters = @()
  foreach ($pt in Get-Partition -DiskNumber ([int]$d.DeviceId)) { if ($pt.DriveLetter -and [int][char]$pt.DriveLetter -gt 64) { $letters += [string]$pt.DriveLetter } }
  $disks += @{ name = ([string]$d.FriendlyName).Trim(); media = [string]$d.MediaType; bus = [string]$d.BusType; size = [double]$d.Size; letters = ($letters -join ','); health = [string]$d.HealthStatus }
}
if (-not $disks.Count) { foreach ($d in Get-CimInstance Win32_DiskDrive) { $disks += @{ name = [string]$d.Model; media = ''; bus = [string]$d.InterfaceType; size = [double]$d.Size; letters = '' } } }
$r.disks = $disks
$r | ConvertTo-Json -Depth 5 -Compress
`;

const MEMORY_TYPES = { 20: 'DDR', 21: 'DDR2', 24: 'DDR3', 26: 'DDR4', 34: 'DDR5', 35: 'LPDDR5' };

function list(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

/** Arruma o JSON do PowerShell num formato estável para a interface. */
function normalizeHardware(raw) {
  const r = raw || {};
  const osInfo = r.os || {};
  const build = [osInfo.build, osInfo.ubr].filter(Boolean).join('.');
  // O Windows 11 ainda se chama "10.0" na versão; o nome (Caption) diz qual é.
  const gpus = list(r.gpu).filter((g) => g && g.name)
    .filter((g, i, all) => all.findIndex((x) => x.name === g.name) === i)
    .filter((g) => !/basic display|basic render|remote display|virtual display|parsec|meta virtual/i.test(g.name) || list(r.gpu).length === 1);
  return {
    os: {
      name: (osInfo.name || '').replace(/^Microsoft\s+/i, '') || 'Windows',
      version: osInfo.display || '',
      build,
      kernel: osInfo.version || '',
      arch: osInfo.arch || '',
    },
    board: { maker: (r.board && r.board.maker) || '', model: (r.board && r.board.model) || '', bios: (r.board && r.board.bios) || '' },
    cpu: {
      name: ((r.cpu && r.cpu.name) || '').replace(/\s+/g, ' ').trim(),
      cores: (r.cpu && r.cpu.cores) || 0,
      threads: (r.cpu && r.cpu.threads) || 0,
      mhz: (r.cpu && r.cpu.mhz) || 0,
    },
    gpus: gpus.map((g) => ({ name: g.name, vram: g.vram > 0 ? g.vram : 0, driver: g.driver || '' })),
    ram: {
      total: (r.ram && r.ram.total) || 0,
      sticks: (r.ram && r.ram.sticks) || 0,
      speed: (r.ram && r.ram.speed) || 0,
      maker: (r.ram && r.ram.maker) || '',
      type: MEMORY_TYPES[r.ram && r.ram.type] || '',
    },
    disks: list(r.disks).filter((d) => d && d.name).map((d) => ({
      name: d.name,
      media: d.media || '',
      bus: d.bus || '',
      size: d.size || 0,
      letters: d.letters ? String(d.letters).split(',').filter(Boolean) : [],
      health: d.health || '',
    })),
  };
}

function fallbackHardware() {
  const cpus = os.cpus();
  return {
    os: { name: `${os.type()} ${os.release()}`, version: '', build: os.release(), kernel: os.version ? os.version() : '', arch: os.arch() },
    board: { maker: '', model: '', bios: '' },
    cpu: { name: cpus[0] ? cpus[0].model.trim() : '', cores: cpus.length, threads: cpus.length, mhz: cpus[0] ? cpus[0].speed : 0 },
    gpus: [],
    ram: { total: os.totalmem(), sticks: 0, speed: 0, maker: '', type: '' },
    disks: [],
  };
}

async function readHardware() {
  if (process.platform !== 'win32') return { ...fallbackHardware(), at: Date.now() };
  const raw = await runPowerShell(SCRIPT, { timeoutMs: 60000 });
  if (!raw) return { ...fallbackHardware(), at: Date.now() };
  return { ...normalizeHardware(raw), at: Date.now() };
}

module.exports = { readHardware, normalizeHardware };
