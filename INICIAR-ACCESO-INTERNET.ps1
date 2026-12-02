param([string]$RuntimePath=(Join-Path $PSScriptRoot '..\..\work\local-runtime'))
$ErrorActionPreference='Stop'
$RuntimePath=[IO.Path]::GetFullPath($RuntimePath)
& (Join-Path $PSScriptRoot 'INICIAR-SISTEMA-LOCAL.ps1') -RuntimePath $RuntimePath
$urlFile=Join-Path $RuntimePath 'public-url.txt'
if(Test-Path $urlFile){
    $existing=(Get-Content $urlFile -Raw).Trim()
    try{if((Invoke-RestMethod -Uri "$existing/api/store-status" -TimeoutSec 5).status -eq 'ok'){Write-Host "Acceso por Internet activo: $existing/login";return}}catch{}
}
$tunnel=Join-Path $PSScriptRoot 'runtime\cloudflared.exe'
if(!(Test-Path $tunnel)){throw 'Falta runtime/cloudflared.exe. Usa la entrega completa.'}
$process=Start-Process -FilePath $tunnel -ArgumentList 'tunnel --url http://127.0.0.1:5173 --no-autoupdate --protocol http2' -WindowStyle Hidden -RedirectStandardOutput "$RuntimePath\tunnel-stdout.log" -RedirectStandardError "$RuntimePath\tunnel.log" -PassThru
$process.Id | Set-Content "$RuntimePath\public-tunnel.pid"
$url=$null
for($i=0;$i -lt 45;$i++){
    Start-Sleep -Milliseconds 1000
    if(Test-Path "$RuntimePath\tunnel.log"){
        $match=Select-String -Path "$RuntimePath\tunnel.log" -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches
        $url=$match.Matches.Value|Select-Object -First 1
        if($url){break}
    }
}
if(!$url){throw 'No se pudo obtener un enlace. Revisa tunnel.log y la conexión a Internet.'}
[IO.File]::WriteAllText($urlFile,$url)
$sourceFile=Join-Path $PSScriptRoot 'android\app\src\main\java\com\ferreteriaguillermo\movil\MainActivity.java'
$source=[IO.File]::ReadAllText($sourceFile)
$source=[regex]::Replace($source,'private static final String SERVER_URL = "[^"]+";','private static final String SERVER_URL = "'+$url+'";')
[IO.File]::WriteAllText($sourceFile,$source)
foreach($document in @('GUIA_MOVIL.md','ACCESO-INTERNET.md','CREDENCIALES-LOCALES.md')){$file=Join-Path $PSScriptRoot $document;if(Test-Path $file){$text=[IO.File]::ReadAllText($file);$text=[regex]::Replace($text,'https://[a-z0-9-]+\.trycloudflare\.com',$url);[IO.File]::WriteAllText($file,$text)}}
Write-Host "Nuevo enlace temporal: $url/login"
Write-Host 'La URL cambió. Se compilará una APK con la nueva dirección; debes instalarla como actualización.'
& (Join-Path $PSScriptRoot 'android\compilar-apk.ps1')
Copy-Item (Join-Path $PSScriptRoot '..\Ferreteria-Guillermo-debug.apk') (Join-Path $PSScriptRoot '..\Ferreteria-Guillermo-v1.3.apk') -Force
Write-Host 'Mantén la laptop conectada. Este enlace deja de funcionar al detener el túnel y no sustituye un hosting permanente.'
