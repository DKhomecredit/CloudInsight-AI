$ErrorActionPreference = "Stop"
& "$PSScriptRoot\scripts\sync-azure-account.ps1"
& "$PSScriptRoot\scripts\scan-azure-resources.ps1"
