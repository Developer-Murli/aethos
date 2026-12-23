param(
    [string]$ManagementUrl = "http://localhost:8082",
    [string]$PlatformUser = "platform_admin",
    [Parameter(Mandatory = $true)][string]$PlatformPassword,
    [string]$TenantPassword = "Demo@12345",           # demo only, never reuse a real password
    [string]$TargetBaseUrl = "http://demo-target:9090", # name of the target INSIDE docker
    [switch]$IncludeLoadTestRoutes
)

$ErrorActionPreference = "Stop"

function Invoke-Api {
    param([string]$Method, [string]$Path, $Body = $null, [string]$Token = $null)
    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    $params = @{ Method = $Method; Uri = "$ManagementUrl$Path"; Headers = $headers; ContentType = "application/json" }
    if ($null -ne $Body) { $params["Body"] = ($Body | ConvertTo-Json -Depth 6) }
    Invoke-RestMethod @params
}

function Try-Step {
    param([string]$Label, [scriptblock]$Action)
    try { & $Action; Write-Host "  OK      $Label" -ForegroundColor Green }
    catch { Write-Host "  SKIPPED $Label ($($_.Exception.Message))" -ForegroundColor Yellow }
}

Write-Host "1. Logging in as platform admin"
$platformToken = (Invoke-Api POST "/api/auth/login" @{ username = $PlatformUser; password = $PlatformPassword }).token

Write-Host "2. Creating the FoodFast organization"
$org = $null
try {
    $org = Invoke-Api POST "/api/platform/organizations" @{ name = "FoodFast"; slug = "foodfast" } $platformToken
} catch {
    $org = (Invoke-Api GET "/api/platform/organizations" $null $platformToken) | Where-Object { $_.slug -eq "foodfast" }
    Write-Host "  organization already exists, reusing it" -ForegroundColor Yellow
}
Try-Step "activate organization" { Invoke-Api PATCH "/api/platform/organizations/$($org.id)/status" @{ status = "ACTIVE" } $platformToken | Out-Null }
Try-Step "create tenant admin 'foodfast-admin'" {
    Invoke-Api POST "/api/platform/organizations/$($org.id)/tenant-admin" @{ username = "foodfast-admin"; password = $TenantPassword; enabled = $true } $platformToken | Out-Null
}

Write-Host "3. Logging in as the tenant admin"
$tenantToken = (Invoke-Api POST "/api/auth/login" @{ username = "foodfast-admin"; password = $TenantPassword }).token

function New-Route {
    param([string]$Id, [string]$Name, [string]$Pattern, [string]$Prefix, [string[]]$Methods,
          $Rpm = $null, [int]$TimeoutMs = 5000, [bool]$Idempotent = $false, $Rules = @())
    $body = @{
        routeId = $Id; name = $Name; pathPattern = $Pattern
        targetBaseUrl = $TargetBaseUrl; targetPathPrefix = $Prefix
        requestsPerMinute = $Rpm; responseTimeoutMs = $TimeoutMs
        idempotencyEnabled = $Idempotent; active = $true
        allowedMethods = $Methods; headerRules = $Rules
    }
    Try-Step "route '$Id'" { Invoke-Api POST "/api/tenant/routes" $body $tenantToken | Out-Null }
}

Write-Host "4. Creating routes"
$orderRules = @(
    @{ direction = "REQUEST";  action = "ADD"; headerName = "X-Tenant-ID";         headerValue = "foodfast" },
    @{ direction = "RESPONSE"; action = "ADD"; headerName = "X-Powered-By-Gateway"; headerValue = "Aethos" }
)
New-Route "orders"   "FoodFast Orders"            "/foodfast/orders/**"   "/orders"   @("GET") 600 5000 $false $orderRules
New-Route "payments" "FoodFast Payments"          "/foodfast/payments/**" "/payments" @("POST") $null 5000 $true
New-Route "slow"     "Slow demo (1s timeout)"     "/foodfast/slow/**"     "/slow"     @("GET") $null 1000
New-Route "limited"  "Rate-limit demo (5 per min)" "/foodfast/limited/**" "/orders"   @("GET") 5 5000

if ($IncludeLoadTestRoutes) {
    New-Route "ltorders"  "Load test orders"  "/foodfast/ltorders/**"  "/orders"   @("GET")
    New-Route "ltpay"     "Load test payments" "/foodfast/ltpay/**"    "/payments" @("POST") $null 5000 $true
    New-Route "ltpayraw"  "Load test payments (no idempotency)" "/foodfast/ltpayraw/**" "/payments" @("POST")
    New-Route "ltlimited" "Load test limited" "/foodfast/ltlimited/**" "/orders"   @("GET") 100
}

Write-Host "`nDone. Wait a few seconds for the gateway to receive the route-change events, then try:"
Write-Host "  curl.exe http://localhost:8081/foodfast/orders/101"