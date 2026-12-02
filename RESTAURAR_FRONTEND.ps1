$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$target = Join-Path $projectRoot 'frontend'
$backupRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Respaldos Ferreteria Guillermo'
$backup = Get-ChildItem -LiteralPath $backupRoot -Directory -Filter 'frontend-antes-rediseno-*' -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
if (!$backup) { throw "No encontré un respaldo automático en $backupRoot" }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$current = Join-Path $projectRoot "frontend-redisenado-$stamp"
Write-Host "Restaurando: $($backup.FullName)" -ForegroundColor Cyan
if (Test-Path $target) { Rename-Item -LiteralPath $target -NewName (Split-Path $current -Leaf) }
try { Copy-Item -LiteralPath $backup.FullName -Destination $target -Recurse }
catch { if (Test-Path $current) { Rename-Item -LiteralPath $current -NewName 'frontend' }; throw }
Write-Host 'Frontend restaurado. Reconstruye solo el frontend con Docker Compose.' -ForegroundColor Green
