param([Parameter(Mandatory=$true)][string]$PrepareHelper)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$stageRoot = Join-Path $projectRoot ('outputs/package-' + [guid]::NewGuid().ToString('N'))
$stageDist = Join-Path $stageRoot 'dist'
New-Item -ItemType Directory -Path $stageRoot -Force | Out-Null
# Native Windows equivalent of package-site.sh; retain its official build validator.
& node $PrepareHelper $projectRoot $stageDist
if ($LASTEXITCODE -ne 0) { throw 'Build preparation failed' }
$metadata = Join-Path $stageDist '.openai'
New-Item -ItemType Directory -Path $metadata -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot '.openai/hosting.json') -Destination (Join-Path $metadata 'hosting.json')
if (-not (Test-Path -LiteralPath (Join-Path $metadata 'drizzle'))) {
 Copy-Item -LiteralPath (Join-Path $projectRoot 'drizzle') -Destination (Join-Path $metadata 'drizzle') -Recurse
}
$archivePath = Join-Path $projectRoot 'outputs/make-it-big.tar.gz'
& tar -C $stageRoot -czf $archivePath dist
if ($LASTEXITCODE -ne 0) { throw 'Archive creation failed' }
$entries = & tar -tzf $archivePath
if ($LASTEXITCODE -ne 0) { throw 'Archive validation failed' }
foreach ($required in @('dist/.openai/hosting.json','dist/server/index.js','dist/.openai/drizzle/0000_shallow_madelyne_pryor.sql')) {
 if ($entries -notcontains $required) { throw "Missing archive entry: $required" }
}
foreach ($migration in Get-ChildItem -LiteralPath (Join-Path $projectRoot 'drizzle') -Filter '*.sql') {
 if ($entries -notcontains ('dist/.openai/drizzle/' + $migration.Name)) { throw "Missing migration: $($migration.Name)" }
}
Write-Output $archivePath
