param(
    [string]$Sdk = "$env:LOCALAPPDATA\Android\Sdk",
    [string]$Jdk = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot'
)
$ErrorActionPreference = 'Stop'
$env:JAVA_HOME = $Jdk
$env:PATH = "$Jdk\bin;$env:PATH"
$project = $PSScriptRoot
$build = Join-Path $project 'build\manual'
$tools = Join-Path $Sdk 'build-tools\36.0.0'
$platform = Join-Path $Sdk 'platforms\android-37.0\android.jar'
if (!(Test-Path $platform)) { throw "No se encontró la plataforma: $platform" }
function Check-Exit { if ($LASTEXITCODE -ne 0) { throw "Falló la compilación (código $LASTEXITCODE)." } }
New-Item -ItemType Directory -Force -Path "$build\classes", "$build\dex" | Out-Null
Copy-Item -LiteralPath $platform -Destination "$build\android.jar" -Force
$platform = "$build\android.jar"
Copy-Item -LiteralPath "$tools\core-lambda-stubs.jar" -Destination "$build\lambda.jar" -Force
& "$tools\aapt2.exe" compile --dir "$project\app\src\main\res" -o "$build\res.zip"
Check-Exit
& "$tools\aapt2.exe" link -o "$build\unsigned.apk" -I $platform --manifest "$project\app\src\main\AndroidManifest.xml" "$build\res.zip"
Check-Exit
$sources = @(Get-ChildItem "$project\app\src\main\java" -Filter *.java -Recurse | ForEach-Object FullName)
& "$Jdk\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform;$build\lambda.jar" -d "$build\classes" @sources
Check-Exit
& "$Jdk\bin\jar.exe" cf "$build\classes.jar" -C "$build\classes" .
Check-Exit
& "$tools\d8.bat" --lib $platform --min-api 26 --output "$build\dex" "$build\classes.jar"
Check-Exit
& "$Jdk\bin\jar.exe" uf "$build\unsigned.apk" -C "$build\dex" classes.dex
Check-Exit
& "$tools\zipalign.exe" -f -p 4 "$build\unsigned.apk" "$build\aligned.apk"
Check-Exit
$key = Join-Path $project 'build\debug.jks'
if (!(Test-Path $key)) {
    & "$Jdk\bin\keytool.exe" -genkeypair -keystore $key -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug,O=Ferreteria Guillermo,C=PE'
    Check-Exit
}
$output = Join-Path $project '..\..\Ferreteria-Guillermo-debug.apk'
& "$tools\apksigner.bat" sign --ks $key --ks-pass pass:android --key-pass pass:android --out $output "$build\aligned.apk"
Check-Exit
& "$tools\apksigner.bat" verify --verbose $output
Check-Exit
Write-Host "APK de prueba generada: $output"
