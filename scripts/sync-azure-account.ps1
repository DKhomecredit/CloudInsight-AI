$ErrorActionPreference = "Stop"

Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "Reading Azure CLI account..." -ForegroundColor Cyan

$accountRaw = az account show --output json 2>$null
if (-not $accountRaw) {
    throw "No Azure CLI login found. Run 'az login' first."
}

$subscriptionsRaw = az account list --all --output json

$account = ConvertFrom-Json ($accountRaw -join "`n")
[Array]$subscriptions = ConvertFrom-Json ($subscriptionsRaw -join "`n")

$payloadObject = [PSCustomObject]@{
    account       = $account
    subscriptions = $subscriptions
}

$payload = ConvertTo-Json `
    -InputObject $payloadObject `
    -Depth 30 `
    -Compress

Write-Host "Found $($subscriptions.Count) subscriptions." -ForegroundColor Cyan
Write-Host "Sending data to CloudInsight AI..." -ForegroundColor Cyan

$response = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:8000/api/v1/azure/synchronize" `
    -ContentType "application/json" `
    -Body $payload

Write-Host ""
Write-Host "Azure synchronized successfully." -ForegroundColor Green
Write-Host "Account:       $($response.account_name)"
Write-Host "Tenant:        $($response.tenant_id)"
Write-Host "Subscriptions: $($response.subscription_count)"
Write-Host "Default:       $($response.default_subscription_name)"
Write-Host "Cloud:         $($response.cloud_name)"
