$ErrorActionPreference = "Stop"

$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)

Set-Location (Split-Path -Parent $PSScriptRoot)

$backendUrl = "http://localhost:8000"
$pageSize = 1000

Write-Host "Checking CloudInsight AI backend..." -ForegroundColor Cyan
$health = Invoke-RestMethod "$backendUrl/health"

Write-Host "Checking Azure CLI login..." -ForegroundColor Cyan
$accountRaw = az account show --output json --only-show-errors 2>$null
if (-not $accountRaw) {
    throw "No Azure CLI login found. Run 'az login' first."
}

[Array]$subscriptions = ConvertFrom-Json (
    (az account list --all --output json --only-show-errors) -join "`n"
)

if ($subscriptions.Count -eq 0) {
    throw "No accessible Azure subscriptions were found."
}

Write-Host "Accessible subscriptions: $($subscriptions.Count)" -ForegroundColor Green

function Invoke-GraphPagedQuery {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Query
    )

    $allRows = [System.Collections.Generic.List[object]]::new()
    $skip = 0

    while ($true) {
        $errorFile = Join-Path $env:TEMP "cloudinsight-graph-error.txt"
        Remove-Item $errorFile -Force -ErrorAction SilentlyContinue

        $previousPreference = $ErrorActionPreference
        try {
            $ErrorActionPreference = "Continue"

            $raw = az graph query `
                --graph-query "$Query" `
                --first $pageSize `
                --skip $skip `
                --allow-partial-scopes true `
                --output json `
                --only-show-errors `
                2>$errorFile

            $azureExitCode = $LASTEXITCODE
        }
        finally {
            $ErrorActionPreference = $previousPreference
        }

        if ($azureExitCode -ne 0) {
            $errorMessage = Get-Content $errorFile -Raw -ErrorAction SilentlyContinue
            Remove-Item $errorFile -Force -ErrorAction SilentlyContinue
            throw "Azure Resource Graph query failed: $errorMessage"
        }

        Remove-Item $errorFile -Force -ErrorAction SilentlyContinue

        $jsonText = $raw -join "`n"
        if ([string]::IsNullOrWhiteSpace($jsonText)) {
            throw "Azure Resource Graph returned an empty response."
        }

        $result = ConvertFrom-Json $jsonText
        [Array]$page = @($result.data)

        foreach ($row in $page) {
            $allRows.Add($row)
        }

        Write-Host "Collected $($allRows.Count) of $($result.total_records) rows..." `
            -ForegroundColor DarkCyan

        if (
            $page.Count -eq 0 -or
            $page.Count -lt $pageSize -or
            $allRows.Count -ge [int]$result.total_records
        ) {
            break
        }

        $skip += $pageSize
    }

    return $allRows.ToArray()
}

Write-Host "Collecting Azure resource groups..." -ForegroundColor Cyan

$resourceGroupQuery = @"
resourcecontainers
| where type =~ 'microsoft.resources/subscriptions/resourcegroups'
| project id, subscriptionId, name, location, tags
| order by id asc
"@

[Array]$resourceGroups = Invoke-GraphPagedQuery -Query $resourceGroupQuery

Write-Host "Collecting Azure resources..." -ForegroundColor Cyan

$resourceQuery = @"
resources
| project id, name, type, subscriptionId, resourceGroup,
          location, kind, sku, tags, properties
| order by id asc
"@

[Array]$resources = Invoke-GraphPagedQuery -Query $resourceQuery

Write-Host "Preparing inventory payload..." -ForegroundColor Cyan

$subscriptionPayload = foreach ($subscription in $subscriptions) {
    [PSCustomObject]@{
        subscription_id = $subscription.id
        name = $subscription.name
        state = $subscription.state
        tenant_id = $subscription.tenantId
    }
}

$resourceGroupPayload = foreach ($group in $resourceGroups) {
    [PSCustomObject]@{
        resource_group_id = $group.id
        subscription_id = $group.subscriptionId
        name = $group.name
        location = $group.location
        tags = if ($null -eq $group.tags) { @{} } else { $group.tags }
    }
}

$resourcePayload = foreach ($resource in $resources) {
    [PSCustomObject]@{
        resource_id = $resource.id
        name = $resource.name
        resource_type = $resource.type
        subscription_id = $resource.subscriptionId
        resource_group = $resource.resourceGroup
        location = $resource.location
        kind = $resource.kind
        sku = if ($null -eq $resource.sku) { @{} } else { $resource.sku }
        tags = if ($null -eq $resource.tags) { @{} } else { $resource.tags }
        properties = if ($null -eq $resource.properties) { @{} } else { $resource.properties }
    }
}

$payloadObject = [PSCustomObject]@{
    subscriptions = @($subscriptionPayload)
    resource_groups = @($resourceGroupPayload)
    resources = @($resourcePayload)
    collected_at = [DateTime]::UtcNow.ToString("o")
}

$tempFile = Join-Path $env:TEMP "cloudinsight-inventory.json"

$payloadObject |
    ConvertTo-Json -Depth 100 -Compress |
    Set-Content -Path $tempFile -Encoding utf8

Write-Host "Importing inventory into CloudInsight AI..." -ForegroundColor Cyan

$response = Invoke-RestMethod `
    -Method Post `
    -Uri "$backendUrl/api/v1/inventory/import" `
    -ContentType "application/json" `
    -InFile $tempFile

Remove-Item $tempFile -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Azure inventory scan completed." -ForegroundColor Green
Write-Host "Subscriptions:  $($response.subscriptions)"
Write-Host "Resource groups: $($response.resource_groups)"
Write-Host "Resources:       $($response.resources)"
Write-Host "Collected at:    $($response.collected_at)"
Write-Host "Dashboard:       http://localhost:3000" -ForegroundColor Yellow
