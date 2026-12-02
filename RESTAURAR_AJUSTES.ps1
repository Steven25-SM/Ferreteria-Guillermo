param(
    [string]$ProjectRoot = (Join-Path $env:USERPROFILE 'Downloads\Ferretería - Testing 1'),
    [string]$BackupPath = ''
)

$ErrorActionPreference = 'Stop'
$Documents = [Environment]::GetFolderPath('MyDocuments')
$BackupParent = Join-Path $Documents 'Respaldos Ferreteria Guillermo'
$Marker = Join-Path $BackupParent 'ULTIMO_RESPALDO_INICIO_CATEGORIAS.txt'

if ([string]::IsNullOrWhiteSpace($BackupPath)) {
    if (-not (Test-Path -LiteralPath $Marker -PathType Leaf)) {
        throw 'No se encontró el registro del último respaldo. Indica -BackupPath con la ruta de la copia.'
    }
    $BackupPath = (Get-Content -LiteralPath $Marker -Raw).Trim()
}

if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw "No se encontró el proyecto: $ProjectRoot" }
$presentFile = Join-Path $BackupPath 'ARCHIVOS_PRESENTES.txt'
$missingFile = Join-Path $BackupPath 'ARCHIVOS_AUSENTES.txt'
if (-not (Test-Path -LiteralPath $presentFile) -or -not (Test-Path -LiteralPath $missingFile)) {
    throw "El respaldo no contiene el manifiesto necesario: $BackupPath"
}

$present = @(Get-Content -LiteralPath $presentFile | Where-Object { $_.Trim() })
$missing = @(Get-Content -LiteralPath $missingFile | Where-Object { $_.Trim() })
foreach ($relative in $present) {
    $backupFile = Join-Path $BackupPath $relative
    if (-not (Test-Path -LiteralPath $backupFile -PathType Leaf)) { throw "Falta el archivo respaldado: $relative. No se restauró nada." }
}

foreach ($relative in $present) {
    $backupFile = Join-Path $BackupPath $relative
    $target = Join-Path $ProjectRoot $relative
    New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
    Copy-Item -LiteralPath $backupFile -Destination $target -Force
}
foreach ($relative in $missing) {
    $target = Join-Path $ProjectRoot $relative
    if (Test-Path -LiteralPath $target -PathType Leaf) { Remove-Item -LiteralPath $target -Force }
}

Write-Host ''
Write-Host 'Se restauraron los archivos anteriores del frontend.' -ForegroundColor Green
Write-Host "Copia utilizada: $BackupPath" -ForegroundColor Cyan
Write-Host 'Ahora reconstruye únicamente el servicio frontend de Docker.'
