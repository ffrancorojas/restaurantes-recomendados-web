$ErrorActionPreference = 'Stop'

$webRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$backendRoot = (Resolve-Path (Join-Path $webRoot '..\restaurantes-recomendados')).Path

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw 'No se encontró npm. Instala Node.js y vuelve a ejecutar: npm run local'
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw 'No se encontró Docker. Instala e inicia Docker Desktop para arrancar PostgreSQL local.'
}
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Desktop no está iniciado o su motor Linux no está disponible. Abre Docker Desktop, espera a que indique que el motor está en ejecución y vuelve a lanzar npm run local.'
}
if (-not (Test-Path (Join-Path $backendRoot 'compose.yaml'))) {
  throw "No se encontró el backend local esperado en $backendRoot."
}

$rootEnv = Join-Path $backendRoot '.env'
if (-not (Test-Path $rootEnv)) {
  Copy-Item (Join-Path $backendRoot '.env.example') $rootEnv
}
$rootEnvText = Get-Content $rootEnv -Raw
$passwordMatch = [regex]::Match($rootEnvText, '(?m)^POSTGRES_PASSWORD=(.*)$')
if (-not $passwordMatch.Success -or [string]::IsNullOrWhiteSpace($passwordMatch.Groups[1].Value)) {
  $randomBytes = [byte[]]::new(24)
  [System.Security.Cryptography.RandomNumberGenerator]::Fill($randomBytes)
  $localPassword = [Convert]::ToHexString($randomBytes)
  if ($passwordMatch.Success) {
    $rootEnvText = [regex]::Replace($rootEnvText, '(?m)^POSTGRES_PASSWORD=.*$', "POSTGRES_PASSWORD=$localPassword", 1)
  } else {
    $rootEnvText = $rootEnvText.TrimEnd() + "`nPOSTGRES_PASSWORD=$localPassword`n"
  }
  [System.IO.File]::WriteAllText($rootEnv, $rootEnvText)
} else {
  $localPassword = $passwordMatch.Groups[1].Value.Trim()
}

if (-not (Test-Path (Join-Path $webRoot 'node_modules'))) {
  Write-Host 'Instalando dependencias del frontend...'
  Push-Location $webRoot
  try { npm install; if ($LASTEXITCODE -ne 0) { throw 'Falló npm install.' } }
  finally { Pop-Location }
}
if (-not (Test-Path (Join-Path $backendRoot 'node_modules'))) {
  Write-Host 'Instalando dependencias del backend...'
  Push-Location $backendRoot
  try { npm install; if ($LASTEXITCODE -ne 0) { throw 'Falló npm install del backend.' } }
  finally { Pop-Location }
}

$env:VITE_LOCAL_AUTH = 'true'
$env:VITE_ENVIRONMENT = 'local'
$env:VITE_API_URL = 'http://localhost:3000/api/v1'
$env:NODE_ENV = 'development'
$env:LOCAL_AUTH_BYPASS = 'true'
$encodedPassword = [uri]::EscapeDataString($localPassword)
$env:DATABASE_URL = "postgresql://restaurantes:$encodedPassword@127.0.0.1:5432/restaurantes"
$apiDatabaseHost = ([uri]$env:DATABASE_URL).Host
if ($apiDatabaseHost -notin @('localhost', '127.0.0.1', '::1')) {
  throw 'Protección local: el backend no se arrancará porque DATABASE_URL no apunta a localhost.'
}
$env:HOST = '127.0.0.1'
$env:CORS_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173'

Push-Location $backendRoot
try {
  Write-Host 'Arrancando PostgreSQL local...'
  npm run db:up
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo arrancar PostgreSQL local.' }

  $databaseReady = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    docker compose exec -T db pg_isready -U restaurantes -d restaurantes *> $null
    if ($LASTEXITCODE -eq 0) { $databaseReady = $true; break }
    Start-Sleep -Seconds 1
  }
  if (-not $databaseReady) { throw 'PostgreSQL no estuvo disponible en 30 segundos.' }

  Write-Host 'Aplicando migraciones pendientes en la base local...'
  npm run db:migrate
  if ($LASTEXITCODE -ne 0) { throw 'Falló la migración de la base local.' }

  Write-Host 'Preparando datos mock en la base local...'
  npm run db:seed:local --workspace=@restaurantes/api
  if ($LASTEXITCODE -ne 0) { throw 'Falló la carga de datos mock locales.' }

  Write-Host 'Iniciando frontend y API locales. Ctrl+C detiene los servidores; PostgreSQL conservará los mocks y tus cambios.'
  npm exec -- concurrently --raw --kill-others "npm run dev --workspace=@restaurantes/api" "npm run dev --prefix $webRoot -- --host 127.0.0.1 --open"
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
