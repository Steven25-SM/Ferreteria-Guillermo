param(
    [string]$ProjectRoot = (Join-Path $env:USERPROFILE 'Downloads\Ferretería - Testing 1')
)

$ErrorActionPreference = 'Stop'
$PackageRoot = $PSScriptRoot
$Documents = [Environment]::GetFolderPath('MyDocuments')
$BackupParent = Join-Path $Documents 'Respaldos Ferreteria Guillermo'
$Timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$BackupRoot = Join-Path $BackupParent "Inicio-Categorias-Header-$Timestamp"
$Marker = Join-Path $BackupParent 'ULTIMO_RESPALDO_INICIO_CATEGORIAS.txt'

$RelativeFiles = @(
    'frontend/src/pages/Home.jsx',
    'frontend/src/components/Header.jsx',
    'frontend/src/components/ProductGrid.jsx',
    'frontend/src/components/HeroCarousel.jsx',
    'frontend/public/images/hero/tienda-hero.webp',
    'frontend/public/images/IMAGENES_CREDITOS_INICIO.md'
)

if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) {
    throw "No se encontró la carpeta del proyecto: $ProjectRoot"
}
foreach ($relative in $RelativeFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $PackageRoot $relative) -PathType Leaf)) {
        throw "Falta un archivo del paquete: $relative. No se modificó el proyecto."
    }
}

New-Item -ItemType Directory -Path $BackupRoot -Force | Out-Null
$present = [System.Collections.Generic.List[string]]::new()
$missing = [System.Collections.Generic.List[string]]::new()

try {
    # Respalda primero todos los archivos que ya existen y registra los nuevos.
    foreach ($relative in $RelativeFiles) {
        $target = Join-Path $ProjectRoot $relative
        if (Test-Path -LiteralPath $target -PathType Leaf) {
            $backupFile = Join-Path $BackupRoot $relative
            $backupDir = Split-Path -Parent $backupFile
            New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
            Copy-Item -LiteralPath $target -Destination $backupFile -Force
            $sourceHash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
            $backupHash = (Get-FileHash -LiteralPath $backupFile -Algorithm SHA256).Hash
            if ($sourceHash -ne $backupHash) { throw "No se pudo verificar el respaldo de $relative" }
            $present.Add($relative)
        } else {
            $missing.Add($relative)
        }
    }
    Set-Content -LiteralPath (Join-Path $BackupRoot 'ARCHIVOS_PRESENTES.txt') -Value $present -Encoding UTF8
    Set-Content -LiteralPath (Join-Path $BackupRoot 'ARCHIVOS_AUSENTES.txt') -Value $missing -Encoding UTF8
    New-Item -ItemType Directory -Path $BackupParent -Force | Out-Null
    Set-Content -LiteralPath $Marker -Value $BackupRoot -Encoding UTF8

    # Solo después de verificar la copia, se reemplazan los recursos del frontend.
    foreach ($relative in $RelativeFiles) {
        $source = Join-Path $PackageRoot $relative
        $target = Join-Path $ProjectRoot $relative
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
        Copy-Item -LiteralPath $source -Destination $target -Force
    }

    Write-Host ''
    Write-Host 'Ajustes aplicados correctamente.' -ForegroundColor Green
    Write-Host "Respaldo anterior: $BackupRoot" -ForegroundColor Cyan
    Write-Host 'Solo se modificaron los archivos visuales indicados dentro de frontend/.'
    Write-Host 'Backend, API, autenticación, pagos, pedidos, inventario y base de datos no fueron tocados.'
}
catch {
    Write-Warning "Falló la aplicación: $($_.Exception.Message)"
    Write-Warning 'Se intentará restaurar automáticamente el frontend previo.'
    foreach ($relative in $present) {
        $backupFile = Join-Path $BackupRoot $relative
        $target = Join-Path $ProjectRoot $relative
        if (Test-Path -LiteralPath $backupFile) {
            New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
            Copy-Item -LiteralPath $backupFile -Destination $target -Force
        }
    }
    foreach ($relative in $missing) {
        $target = Join-Path $ProjectRoot $relative
        if (Test-Path -LiteralPath $target -PathType Leaf) { Remove-Item -LiteralPath $target -Force }
    }
    throw
}
