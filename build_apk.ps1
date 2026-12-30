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

Write-Host "=== [1/3] Building Web Bundle & Syncing Pure Offline Assets to Android ===" -ForegroundColor Cyan
Set-Location $ProjectRoot
npm run android:sync
if ($LASTEXITCODE -ne 0) { throw "npm run android:sync failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [2/3] Compiling Pure Offline Android APK (Gradle) ===" -ForegroundColor Cyan
Set-Location "$ProjectRoot\android"
& .\gradlew.bat assembleDebug --no-daemon
if ($LASTEXITCODE -ne 0) { throw "Gradle assembleDebug failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [3/3] Exporting Final Offline APK ===" -ForegroundColor Cyan
$BuiltApk = "$ProjectRoot\android\app\build\outputs\apk\debug\app-debug.apk"
$OutApk = "$ProjectRoot\MAHASHARYAT-offline.apk"
Copy-Item -Force $BuiltApk $OutApk

$info = Get-Item $OutApk
Write-Host ("SUCCESS! Pure offline APK ready: {0} ({1:N2} MB)" -f $info.FullName, ($info.Length / 1MB)) -ForegroundColor Green
