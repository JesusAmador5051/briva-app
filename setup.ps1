# setup.ps1 - Configuracion automatica del proyecto Briva

Write-Host "Configurando entorno de desarrollo..." -ForegroundColor Cyan

# Detecta automaticamente la ruta del SDK de Android
$androidSdk = "$env:LOCALAPPDATA\Android\Sdk"

if (Test-Path $androidSdk) {
    $env:ANDROID_HOME = $androidSdk
    [System.Environment]::SetEnvironmentVariable("ANDROID_HOME", $androidSdk, "User")
    Write-Host "ANDROID_HOME configurado: $androidSdk" -ForegroundColor Green
} else {
    Write-Host "ERROR: Android SDK no encontrado. Instala Android Studio primero." -ForegroundColor Red
    exit 1
}

# Instala dependencias
Write-Host "Instalando dependencias..." -ForegroundColor Cyan
Push-Location frontend
npm install

# Genera la carpeta android con prebuild (aplica config plugins automaticamente)
Write-Host "Generando carpeta android con prebuild..." -ForegroundColor Cyan
npx expo prebuild --clean --platform android

# Crea local.properties despues del prebuild
$sdkPath = $androidSdk -replace '\\', '/'
"sdk.dir=$sdkPath" | Out-File -FilePath "android\local.properties" -Encoding utf8 -NoNewline
Write-Host "local.properties creado" -ForegroundColor Green

Pop-Location

Write-Host ""
Write-Host "Listo. Corre: npx expo run:android" -ForegroundColor Green