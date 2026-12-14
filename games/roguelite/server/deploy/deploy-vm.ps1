# Compile, teste et installe le serveur de cooperation dans la VM de Choix Film (via SSH, par
# l'hote qui seul joint la VM). Memes adresses que le deploiement de Choix Film.
# Usage (depuis games/roguelite/server) :
#   .\deploy\deploy-vm.ps1 -Jump utilisateur@hote -Vm deploy@ip-de-la-vm
param(
  [Parameter(Mandatory = $true)][string]$Jump,
  [Parameter(Mandatory = $true)][string]$Vm
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$staging = Join-Path ([System.IO.Path]::GetTempPath()) 'neant-coop-deploy'
$ssh = @('-o', 'BatchMode=yes', '-o', 'ServerAliveInterval=10', '-o', "ProxyJump=$Jump")

Write-Host '==> Compilation et tests'
Push-Location $root
npm ci --no-audit --no-fund --loglevel=error
if ($LASTEXITCODE -ne 0) { throw 'npm ci a echoue' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'tests en echec' }
if (Test-Path dist) { Remove-Item -Recurse -Force dist }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'compilation en echec' }
Pop-Location

Write-Host '==> Preparation des fichiers (dependances de production uniquement)'
if (Test-Path $staging) { Remove-Item -Recurse -Force $staging }
New-Item -ItemType Directory -Force $staging, (Join-Path $staging 'deploy') | Out-Null
Copy-Item -Recurse (Join-Path $root 'dist') (Join-Path $staging 'dist')
Copy-Item (Join-Path $root 'package.json'), (Join-Path $root 'package-lock.json') $staging
Push-Location $staging
npm ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error   # JavaScript pur : aucun module natif
if ($LASTEXITCODE -ne 0) { throw 'npm ci (production) a echoue' }
Pop-Location
Copy-Item (Join-Path $root 'deploy\install.sh'), (Join-Path $root 'deploy\neant-coop.service') (Join-Path $staging 'deploy')

Write-Host "==> Envoi dans la VM ($Vm via $Jump)"
ssh @ssh $Vm 'rm -rf ~/neant-coop-deploy'
scp @ssh -r -q $staging "${Vm}:neant-coop-deploy"
if ($LASTEXITCODE -ne 0) { throw 'envoi echoue' }

Write-Host '==> Installation'
ssh @ssh $Vm 'sudo bash ~/neant-coop-deploy/deploy/install.sh'
if ($LASTEXITCODE -ne 0) { throw 'installation echouee' }
