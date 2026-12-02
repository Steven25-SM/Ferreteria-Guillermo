$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$source = Join-Path $projectRoot 'REDISENO\frontend'
$target = Join-Path $projectRoot 'frontend'
if (!(Test-Path (Join-Path $source 'package.json'))) { throw 'No encuentro REDISENO\frontend. Extrae el paquete completo en la carpeta raíz del proyecto.' }
if (!(Test-Path (Join-Path $target 'package.json'))) { throw 'No encuentro la carpeta frontend actual. Ejecuta este script desde la raíz del proyecto Ferretería Guillermo.' }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Respaldos Ferreteria Guillermo'
New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
$backup = Join-Path $backupRoot "frontend-antes-rediseno-$stamp"
Write-Host "Creando respaldo en: $backup" -ForegroundColor Cyan
Copy-Item -LiteralPath $target -Destination $backup -Recurse
$temp = Join-Path $projectRoot "frontend-nuevo-$stamp"
try {
  Copy-Item -LiteralPath $source -Destination $temp -Recurse
  $old = Join-Path $projectRoot "frontend-anterior-$stamp"
  Rename-Item -LiteralPath $target -NewName (Split-Path $old -Leaf)
  try { Rename-Item -LiteralPath $temp -NewName 'frontend' }
  catch { Rename-Item -LiteralPath $old -NewName 'frontend'; throw }
  Remove-Item -LiteralPath $old -Recurse -Force
  Write-Host 'Rediseño instalado. El respaldo está guardado en Documentos.' -ForegroundColor Green
  Write-Host 'Ahora reconstruye solo el frontend con Docker Compose.' -ForegroundColor Yellow
} catch {
  if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
  throw
}
