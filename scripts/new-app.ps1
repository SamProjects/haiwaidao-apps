param(
  [Parameter(Mandatory=$true)][string]$Slug,
  [Parameter(Mandatory=$true)][string]$PackageId,
  [string]$Category = "productivity",
  [string]$Version = "1.0.0",
  [string]$AccentColor = "#2563eb"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$slugClean = $Slug.ToLower() -replace '[^a-z0-9-]', ''

$imgDir = Join-Path $root "assets\images\apps\$slugClean\screenshots"
New-Item -ItemType Directory -Force -Path $imgDir | Out-Null

$today = Get-Date -Format "yyyy-MM-dd"
$appJsonPath = Join-Path $root "data\apps\$slugClean.json"

$appObj = [ordered]@{
  slug = $slugClean
  packageId = $PackageId
  version = $Version
  category = $Category
  accentColor = $AccentColor
  icon = "assets/images/apps/$slugClean/icon.png"
  screenshots = @()
  fallbackGlyph = $slugClean.Substring(0, [Math]::Min(2, $slugClean.Length)).ToUpper()
  onDevice = $true
  playStoreUrl = ""
  effectiveDate = $today
  lastUpdated = $today
  permissions = @(
    "Storage Access Framework (User-selected files)",
    "INTERNET (Ads & Diagnostics only)"
  )
  thirdPartySdks = @(
    "Google Mobile Ads (AdMob)",
    "Google UMP",
    "Firebase Crashlytics"
  )
  i18n = @{
    en = @{
      name = $Slug
      tagline = "Short one-line description of $Slug."
      description = "Detailed description of $Slug."
      features = @(
        "Feature 1",
        "Feature 2",
        "100% local on-device processing"
      )
      privacyNote = "All files are processed locally on your Android device."
    }
    "zh-CN" = @{
      name = $Slug
      tagline = "$Slug 的一句话简介。"
      description = "$Slug 的详细介绍。"
      features = @(
        "核心功能 1",
        "核心功能 2",
        "100% 设备本地离线处理"
      )
      privacyNote = "所有文件均在您的 Android 设备本地处理，不上传开发者服务器。"
    }
  }
}

$appObj | ConvertTo-Json -Depth 6 | Set-Content -Path $appJsonPath -Encoding UTF8

# Add to data/apps/index.json if not present
$indexPath = Join-Path $root "data\apps\index.json"
$indexData = Get-Content $indexPath -Raw | ConvertFrom-Json
if ($indexData.apps -notcontains $slugClean) {
  $indexData.apps += $slugClean
  $indexData | ConvertTo-Json -Depth 4 | Set-Content -Path $indexPath -Encoding UTF8
}

Write-Host "✅ Scaffolded new app '$slugClean':" -ForegroundColor Green
Write-Host "   - Metadata: $appJsonPath"
Write-Host "   - Assets:   website\assets\images\apps\$slugClean\"
Write-Host "   - Detail URL:  app.html?id=$slugClean"
Write-Host "   - Privacy URL: privacy.html?app=$slugClean"
