\
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

docker compose down -v
docker compose up -d --build
docker compose ps
