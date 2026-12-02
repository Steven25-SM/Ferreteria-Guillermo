param(
    [string]$RuntimePath = (Join-Path $PSScriptRoot '..\..\work\local-runtime'),
    [string]$Jdk = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot',
    [string]$Postgres = 'C:\Program Files\PostgreSQL\16\bin',
    [switch]$RestartBackend
)
$ErrorActionPreference = 'Stop'
$RuntimePath = [IO.Path]::GetFullPath($RuntimePath)
New-Item -ItemType Directory -Force -Path $RuntimePath | Out-Null
$billingConfigFile=Join-Path $RuntimePath 'billing-config.json'
if(Test-Path -LiteralPath $billingConfigFile){
    $billingConfig=Get-Content -LiteralPath $billingConfigFile -Raw | ConvertFrom-Json
    foreach($key in @('BUSINESS_RUC','BUSINESS_NAME','BILLING_EMAIL_ENABLED','MAIL_HOST','MAIL_PORT','MAIL_USERNAME','MAIL_PASSWORD','MAIL_FROM','MAIL_AUTH','MAIL_STARTTLS')){
        $property=$billingConfig.PSObject.Properties[$key]
        if($null -ne $property){[Environment]::SetEnvironmentVariable($key,[string]$property.Value,'Process')}
    }
}
$data = Join-Path $RuntimePath 'pgdata'
$passwordFile = Join-Path $RuntimePath 'pg-password.txt'
$accountsFile = Join-Path $RuntimePath 'accounts.json'
if (!(Test-Path "$Jdk\bin\java.exe")) { throw 'Se requiere Java 21. Indica su carpeta con -Jdk.' }
if (!(Test-Path "$Postgres\postgres.exe")) { throw 'Se requiere PostgreSQL 16. Indica su carpeta bin con -Postgres.' }
if (!(Test-Path $accountsFile)) {
    function New-LocalPassword {
        $passwordBytes=New-Object byte[] 24
        $passwordRng=[Security.Cryptography.RandomNumberGenerator]::Create()
        try{$passwordRng.GetBytes($passwordBytes)}finally{$passwordRng.Dispose()}
        return [Convert]::ToBase64String($passwordBytes)
    }
    $accounts = @{ admin=@{email='admin@guillermo.test';password=(New-LocalPassword)};customer=@{email='cliente@guillermo.test';password=(New-LocalPassword)};customer2=@{email='cliente2@guillermo.test';password=(New-LocalPassword)} }
    $accounts | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $accountsFile -Encoding UTF8
}
$accounts = Get-Content -LiteralPath $accountsFile -Raw | ConvertFrom-Json
if (!(Test-Path $passwordFile)) {
    if (Test-Path "$data\PG_VERSION") { throw 'Falta la contraseña de esta base local. Conserva sus datos y recupera pg-password.txt.' }
    $bytes=New-Object byte[] 32
    $rng=[Security.Cryptography.RandomNumberGenerator]::Create();$rng.GetBytes($bytes);$rng.Dispose()
    [IO.File]::WriteAllText($passwordFile,[Convert]::ToBase64String($bytes))
}
if (!(Test-Path "$data\PG_VERSION")) {
    & "$Postgres\initdb.exe" -D $data -U fg_local "--pwfile=$passwordFile" --auth=scram-sha-256 --encoding=UTF8 --locale=C
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo inicializar la base local.' }
}
& "$Postgres\pg_isready.exe" -h 127.0.0.1 -p 55432 -q
if ($LASTEXITCODE -ne 0) {
    Start-Process -FilePath "$Postgres\postgres.exe" -ArgumentList @('-D',"`"$data`"",'-p','55432','-h','127.0.0.1') -WindowStyle Hidden -RedirectStandardOutput "$RuntimePath\postgres-stdout.log" -RedirectStandardError "$RuntimePath\postgres-stderr.log" | Out-Null
    $ready=$false
    for($i=0;$i -lt 30;$i++) { Start-Sleep -Milliseconds 500; & "$Postgres\pg_isready.exe" -h 127.0.0.1 -p 55432 -q; if($LASTEXITCODE -eq 0){$ready=$true;break} }
    if(!$ready){throw 'PostgreSQL local no inició. Revisa los registros en la carpeta de ejecución.'}
}
$env:PGPASSWORD=Get-Content -LiteralPath $passwordFile -Raw
$exists=& "$Postgres\psql.exe" -h 127.0.0.1 -p 55432 -U fg_local -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='ferreteria_guillermo_local'"
if($LASTEXITCODE -ne 0){throw 'No se pudo conectar a la base local.'}
if($exists -ne '1'){& "$Postgres\createdb.exe" -h 127.0.0.1 -p 55432 -U fg_local ferreteria_guillermo_local;if($LASTEXITCODE -ne 0){throw 'No se pudo crear la base local.'}}
Remove-Item Env:PGPASSWORD
function Is-Demo([string]$Url) {try{return (Invoke-RestMethod -Uri $Url -TimeoutSec 2).demo -eq $true}catch{return $false}}
if($RestartBackend -and (Is-Demo 'http://127.0.0.1:8080/api/store-status') -and (Test-Path "$RuntimePath\backend.pid")){
    $previousBackend=[int](Get-Content "$RuntimePath\backend.pid")
    $previousProcess=Get-Process -Id $previousBackend -ErrorAction SilentlyContinue
    if($previousProcess -and $previousProcess.ProcessName -eq 'java'){Stop-Process -Id $previousBackend;Start-Sleep -Milliseconds 500}
}
if(!(Is-Demo 'http://127.0.0.1:8080/api/store-status')) {
    $env:DB_HOST='127.0.0.1';$env:DB_PORT='55432';$env:DB_NAME='ferreteria_guillermo_local';$env:DB_USER='fg_local';$env:DB_PASSWORD=Get-Content -LiteralPath $passwordFile -Raw
    $env:SPRING_PROFILES_ACTIVE='local-demo';$env:SERVER_ADDRESS='127.0.0.1';$env:PORT='8080'
    $env:ADMIN_EMAIL=$accounts.admin.email;$env:ADMIN_INITIAL_PASSWORD=$accounts.admin.password
    $env:DEMO_CUSTOMER_PASSWORD=$accounts.customer.password;$env:DEMO_SECOND_CUSTOMER_PASSWORD=$accounts.customer2.password
    $jar=Join-Path $PSScriptRoot 'runtime\ferreteria-backend.jar'
    if(!(Test-Path $jar)){throw 'Falta runtime/ferreteria-backend.jar. Compila backend con Maven o usa el proyecto completo entregado.'}
    $backendProcess=Start-Process -FilePath "$Jdk\bin\java.exe" -ArgumentList @('-jar',"`"$jar`"") -WorkingDirectory $RuntimePath -WindowStyle Hidden -RedirectStandardOutput "$RuntimePath\backend.log" -RedirectStandardError "$RuntimePath\backend-error.log" -PassThru
    $backendProcess.Id | Set-Content "$RuntimePath\backend.pid"
    $ready=$false
    for($i=0;$i -lt 60;$i++){Start-Sleep -Milliseconds 1000;if(Is-Demo 'http://127.0.0.1:8080/api/store-status'){$ready=$true;break}}
    if(!$ready){throw 'El backend no inició. Revisa backend.log y backend-error.log.'}
}
if(!(Is-Demo 'http://127.0.0.1:5173/api/store-status')) {
    Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList @("`"$(Join-Path $PSScriptRoot 'servidor-local.mjs')`"") -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput "$RuntimePath\web.log" -RedirectStandardError "$RuntimePath\web-error.log" | Out-Null
    Start-Sleep -Milliseconds 1000
}
if(!(Is-Demo 'http://127.0.0.1:5173/api/store-status')){throw 'La página no responde. Revisa el puerto 5173 y web-error.log.'}
Write-Host 'Sistema listo: http://localhost:5173/login'
Write-Host 'Para el acceso de la APK por Internet, conserva activo el enlace HTTPS indicado en ACCESO-INTERNET.md.'
Write-Host 'Las cuentas están documentadas en CREDENCIALES-LOCALES.md.'
