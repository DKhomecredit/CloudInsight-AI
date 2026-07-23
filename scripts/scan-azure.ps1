\
param(
    [string]$ApiUrl = "http://localhost:8000/api/v1/inventory/import",
    [int]$PageSize = 1000
)

$ErrorActionPreference = "Stop"

function Invoke-AzCliJson {
    param([string[]]$Arguments)

    $output = & az @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "Azure CLI command failed: az $($Arguments -join ' ')`n$output"
    }

    if (-not $output) {
        return $null
    }

    return ($output | Out-String) | ConvertFrom-Json
}

Write-Host "CloudInsight AI - Azure Inventory Scan" -ForegroundColor Cyan
Write-Host "Checking Docker API..." -ForegroundColor Cyan

try {
    $health = Invoke-RestMethod -Uri "http://localhost:8000/health" -Method Get
    if ($health.status -notin @("healthy", "degraded")) {
        throw "Backend health check returned an unexpected status."
    }
}
catch {
    throw "CloudInsight backend is unavailable. Run: docker compose up -d --build"
}

Write-Host "Checking Azure CLI login..." -ForegroundColor Cyan
try {
    $account = Invoke-AzCliJson -Arguments @("account", "show", "--only-show-errors", "--output", "json")
}
catch {
    throw "Azure CLI is not logged in. Run: az login"
}

Write-Host "Collecting enabled subscriptions..." -ForegroundColor Cyan
$subscriptions = Invoke-AzCliJson -Arguments @(
    "account", "list",
    "--all",
    "--only-show-errors",
    "--output", "json"
)

$subscriptions = @($subscriptions | Where-Object { $_.state -eq "Enabled" })

if ($subscriptions.Count -eq 0) {
    throw "No enabled Azure subscriptions were found."
}

$subscriptionPayload = New-Object System.Collections.Generic.List[object]
$resourceGroupPayload = New-Object System.Collections.Generic.List[object]
$resourcePayload = New-Object System.Collections.Generic.List[object]

foreach ($sub in $subscriptions) {
    $subscriptionPayload.Add(@{
        subscription_id = $sub.id
        name            = $sub.name
        state           = $sub.state
        tenant_id       = $sub.tenantId
    })

    Write-Host "Scanning subscription: $($sub.name)" -ForegroundColor Yellow

    $resourceGroups = Invoke-AzCliJson -Arguments @(
        "group", "list",
        "--subscription", $sub.id,
        "--only-show-errors",
        "--output", "json"
    )

    foreach ($group in @($resourceGroups)) {
        $resourceGroupPayload.Add(@{
            resource_group_id = $group.id
            subscription_id   = $sub.id
            name              = $group.name
            location          = $group.location
            tags              = if ($group.tags) { $group.tags } else { @{} }
        })
    }

    $skip = 0
    do {
        $query = "Resources | project id, name, type, subscriptionId, resourceGroup, location, kind, sku, tags"
        $result = Invoke-AzCliJson -Arguments @(
            "graph", "query",
            "--subscriptions", $sub.id,
            "--graph-query", $query,
            "--first", "$PageSize",
            "--skip", "$skip",
            "--only-show-errors",
            "--output", "json"
        )

        $batch = @($result.data)

        foreach ($resource in $batch) {
            $resourcePayload.Add(@{
                resource_id     = $resource.id
                name            = $resource.name
                resource_type   = $resource.type
                subscription_id = $resource.subscriptionId
                resource_group  = $resource.resourceGroup
                location        = $resource.location
                kind            = $resource.kind
                sku             = if ($resource.sku) { $resource.sku } else { @{} }
                tags            = if ($resource.tags) { $resource.tags } else { @{} }
                properties      = @{}
            })
        }

        $skip += $batch.Count
    }
    while ($batch.Count -eq $PageSize)
}

$payload = @{
    subscriptions   = $subscriptionPayload
    resource_groups = $resourceGroupPayload
    resources       = $resourcePayload
    collected_at    = (Get-Date).ToUniversalTime().ToString("o")
} | ConvertTo-Json -Depth 30

Write-Host "Importing inventory into CloudInsight AI..." -ForegroundColor Cyan
$response = Invoke-RestMethod `
    -Uri $ApiUrl `
    -Method Post `
    -ContentType "application/json" `
    -Body $payload

Write-Host ""
Write-Host "Inventory scan completed successfully." -ForegroundColor Green
Write-Host "Subscriptions:   $($response.subscriptions)" -ForegroundColor Green
Write-Host "Resource Groups: $($response.resource_groups)" -ForegroundColor Green
Write-Host "Resources:       $($response.resources)" -ForegroundColor Green
Write-Host ""
Write-Host "Open http://localhost:3000" -ForegroundColor Cyan
