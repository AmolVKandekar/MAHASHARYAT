param(
  [switch]$UseExistingBuild,
  [switch]$AllowUnsigned,
  [switch]$ReuseGradleDaemon
)
$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$NearbyTools = Join-Path $ProjectRoot '..\..\AndroidTools'
$AndroidTools = if ($env:ANDROID_TOOLS_DIR) { $env:ANDROID_TOOLS_DIR } elseif (Test-Path "$NearbyTools\sdk") { (Resolve-Path $NearbyTools).Path } else { 'F:\AndroidTools' }

if (-not $env:JAVA_HOME -and (Test-Path "$AndroidTools\jdk\jdk-21.0.13.1+2")) {
  $env:JAVA_HOME = "$AndroidTools\jdk\jdk-21.0.13.1+2"
}
if (-not $env:ANDROID_HOME -and (Test-Path "$AndroidTools\sdk")) {
  $env:ANDROID_HOME = "$AndroidTools\sdk"
  $env:ANDROID_SDK_ROOT = "$AndroidTools\sdk"
}
if (-not $env:GRADLE_USER_HOME -and (Test-Path $AndroidTools)) {
  $env:GRADLE_USER_HOME = "$AndroidTools\gradle-home"
  $env:TEMP = "$AndroidTools\temp"
  $env:TMP = "$AndroidTools\temp"
  New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME, $env:TEMP | Out-Null
}
if ($env:JAVA_HOME) { $env:PATH = "$env:JAVA_HOME\bin;$env:PATH" }
if ($env:ANDROID_HOME) { $env:PATH = "$env:ANDROID_HOME\platform-tools;$env:PATH" }

$KeyProps = Join-Path $ProjectRoot 'android\key.properties'
$ProfileProps = Join-Path $env:USERPROFILE '.android\mahasharyat-upload\key.properties'
if ($env:MAHASHARYAT_SIGNING_PROPERTIES) {
  $KeyProps = (Resolve-Path -LiteralPath $env:MAHASHARYAT_SIGNING_PROPERTIES).Path
} elseif (!(Test-Path -LiteralPath $KeyProps) -and (Test-Path -LiteralPath $ProfileProps)) {
  $KeyProps = $ProfileProps
}
$Signed = Test-Path -LiteralPath $KeyProps -PathType Leaf
if ($Signed) {
  $env:MAHASHARYAT_SIGNING_PROPERTIES = $KeyProps
} elseif (!$AllowUnsigned) {
  throw 'No upload key configured. Follow PLAY_STORE_RELEASE.md or pass -AllowUnsigned for a local check.'
}

Set-Location $ProjectRoot
Write-Host "=== [1/4] Running automated gameplay, podium & road-clearance checks ===" -ForegroundColor Cyan
npm run check
if ($LASTEXITCODE -ne 0) { throw "Pre-release checks failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [2/4] Building Web Bundle & Syncing Pure Offline Assets to Android ===" -ForegroundColor Cyan
if ($UseExistingBuild) {
  npx cap sync android
} else {
  npm run android:sync
}
if ($LASTEXITCODE -ne 0) { throw "Capacitor sync failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [3/4] Compiling Play Store Release App Bundle (.aab) & Release APK ===" -ForegroundColor Cyan
Set-Location "$ProjectRoot\android"
$DaemonFlag = if ($ReuseGradleDaemon) { '--daemon' } else { '--no-daemon' }
& .\gradlew.bat :app:bundleRelease :app:assembleRelease --max-workers=2 $DaemonFlag
if ($LASTEXITCODE -ne 0) { throw "Gradle release build failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [4/4] Exporting Play Store Artifacts ===" -ForegroundColor Cyan
$BuiltAab = "$ProjectRoot\android\app\build\outputs\bundle\release\app-release.aab"
$OutputBase = $ProjectRoot
if (!$Signed) {
  $OutputBase = Join-Path $ProjectRoot 'tools\results\unsigned'
  New-Item -ItemType Directory -Path $OutputBase -Force | Out-Null
}
$OutAab = Join-Path $OutputBase 'MAHASHARYAT-playstore.aab'
$OutApk = Join-Path $OutputBase 'MAHASHARYAT-release.apk'
$ApkName = if ($Signed) { 'app-release.apk' } else { 'app-release-unsigned.apk' }
$BuiltApk = Join-Path $ProjectRoot "android\app\build\outputs\apk\release\$ApkName"
if (!(Test-Path -LiteralPath $BuiltApk) -or !(Test-Path -LiteralPath $BuiltAab)) {
  throw 'Expected release outputs are missing.'
}
if ($Signed) {
  # jarsigner can return exit code zero for an unsigned zip.
  $verification = & jarsigner '-J-Duser.language=en' -verify $BuiltAab
  if ($LASTEXITCODE -ne 0 -or !($verification -match 'jar verified\.') -or ($verification -match 'unsigned entries')) { throw 'AAB signature check failed.' }
  $apksigner = Get-ChildItem -Path "$env:ANDROID_HOME\build-tools\*\apksigner.bat" |
    Sort-Object FullName -Descending | Select-Object -First 1
  if (!$apksigner) { throw 'Android SDK apksigner was not found.' }
  & $apksigner.FullName verify --verbose --print-certs $BuiltApk
  if ($LASTEXITCODE -ne 0) { throw 'APK signature check failed.' }
}
Copy-Item -LiteralPath $BuiltAab -Destination $OutAab -Force
Copy-Item -LiteralPath $BuiltApk -Destination $OutApk -Force
if (!$Signed) {
  Write-Warning "Unsigned local checks only. Files are in $OutputBase"
  exit 0
}

$aabInfo = Get-Item $OutAab
$apkInfo = Get-Item $OutApk
Write-Host ("SUCCESS! Play Store AAB ready: {0} ({1:N2} MB)" -f $aabInfo.FullName, ($aabInfo.Length / 1MB)) -ForegroundColor Green
Write-Host ("Release APK ready:            {0} ({1:N2} MB)" -f $apkInfo.FullName, ($apkInfo.Length / 1MB)) -ForegroundColor Green
