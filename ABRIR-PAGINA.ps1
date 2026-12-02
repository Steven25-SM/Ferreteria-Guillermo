$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'INICIAR-SISTEMA-LOCAL.ps1')
Write-Host 'Abre http://localhost:5173/login en tu navegador.'
