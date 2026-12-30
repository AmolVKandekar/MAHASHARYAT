param(
    [string]$Bundletool = "$PSScriptRoot\build-cache\bundletool-all-1.18.3.jar"
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$dist = (Resolve-Path .\dist).Path
$apk = (Resolve-Path .\MAHASHARYAT-release.apk).Path
$aab = (Resolve-Path .\MAHASHARYAT-playstore.aab).Path
$exe = (Resolve-Path .\MAHASHARYAT-Windows.exe).Path
$version = (Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json).version
$buildTools = Get-ChildItem "$env:ANDROID_HOME\build-tools\*\apksigner.bat" |
    Sort-Object FullName -Descending | Select-Object -First 1
if (!$buildTools) { throw 'Set ANDROID_HOME to the Android SDK directory.' }
$bin = $buildTools.Directory.FullName
$versionCode = [regex]::Match((Get-Content android/app/build.gradle -Raw),'versionCode\s+(\d+)').Groups[1].Value
if ((Get-Item -LiteralPath $exe).VersionInfo.FileVersion -ne "$version.0") { throw 'Incorrect desktop version.' }
$meta = & "$bin\aapt.exe" dump badging $apk
if ($LASTEXITCODE -or !($meta -match "name='com.mahasharyat.app' versionCode='$versionCode' versionName='$([regex]::Escape($version))'") -or
    ($meta -match 'application-debuggable|android.permission.INTERNET') -or !($meta -match "targetSdkVersion:'37'")) { throw 'Unexpected APK metadata or permissions.' }
$meta | Select-String "^(package:|uses-permission|targetSdkVersion:|sdkVersion:|launchable-activity:)"
& "$bin\zipalign.exe" -c -P 16 4 $apk
if ($LASTEXITCODE) { throw 'APK alignment failed.' }
$apkSign = & "$bin\apksigner.bat" verify --print-certs $apk
if ($LASTEXITCODE) { throw 'APK signature failed.' }
$signature = & jarsigner '-J-Duser.language=en' -verify $aab
if ($LASTEXITCODE -or !($signature -match 'jar verified\.') -or ($signature -match 'unsigned entries')) { throw 'AAB signature failed.' }
$aabSign = & keytool '-J-Duser.language=en' -printcert -jarfile $aab
if ($LASTEXITCODE) { throw 'Cannot read upload certificate.' }
$apkFingerprint = [regex]::Match(($apkSign -join ' '),'certificate SHA-256 digest:\s*([A-Fa-f0-9]{64})').Groups[1].Value
$aabFingerprint = [regex]::Match(($aabSign -join ' '),'SHA256:\s*([A-Fa-f0-9:]+)').Groups[1].Value.Replace(':','')
if (!$apkFingerprint -or $apkFingerprint -ne $aabFingerprint -or ($apkSign -match 'CN=Android Debug')) { throw 'Upload certificate mismatch or debug certificate.' }
Write-Output "Matching Android signing certificate $aabFingerprint"
& java -Xmx384m -jar $Bundletool validate "--bundle=$aab"
if ($LASTEXITCODE) { throw 'Bundletool validation failed.' }
$manifest = & java -Xmx384m -jar $Bundletool dump manifest "--bundle=$aab" --module=base
if ($LASTEXITCODE -or ($manifest -match 'android.permission.INTERNET|android:debuggable="true"') -or
    !($manifest -match "android:versionCode=""$versionCode""") -or !($manifest -match 'package="com.mahasharyat.app"')) { throw 'Unexpected AAB manifest.' }

# Compare the actual embedded game in all three formats against one Vite build.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$files = Get-ChildItem -LiteralPath $dist -Recurse -File
function Test-GamePayload($zip, $label, $prefix) {
    $voices = 0
    $films = 0
    $models = 0
    foreach ($file in $files) {
        $relative = $file.FullName.Substring($dist.Length + 1).Replace('\','/')
        $entry = $zip.GetEntry($prefix + $relative)
        if (!$entry) { throw "$label missing $relative" }
        if ($relative -like 'audio/dialogues/*.wav') { $voices++ }
        if ($relative -like 'studio/*.mp4') { $films++ }
        if ($relative -like 'models/*.glb') { $models++ }
        if ($label -like '*APK' -and $file.Extension -in '.wav','.mp4' -and $entry.Length -ne $entry.CompressedLength) {
            throw "Compressed streaming asset $relative in $label"
        }
        $stream = $entry.Open()
        try { $hash = (Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash } finally { $stream.Dispose() }
        if ($hash -ne (Get-FileHash -Algorithm SHA256 -LiteralPath $file.FullName).Hash) { throw "$label stale $relative" }
    }
    if ($voices -ne 16 -or $films -ne 2 -or $models -ne 26) { throw "Incomplete $label assets" }
    Write-Output "$label matches $($files.Count) files including $models models, $voices recordings and $films films."
}
$z = [IO.Compression.ZipFile]::OpenRead($apk)
try { Test-GamePayload $z 'APK' 'assets/public/' } finally { $z.Dispose() }
$z = [IO.Compression.ZipFile]::OpenRead($aab)
try { Test-GamePayload $z 'AAB' 'base/assets/public/' } finally { $z.Dispose() }
$assembly = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes($exe))
$embedded = $assembly.GetManifestResourceStream('game.zip')
$z = [IO.Compression.ZipArchive]::new($embedded, [IO.Compression.ZipArchiveMode]::Read)
try { Test-GamePayload $z 'Windows' 'game/' } finally { $z.Dispose() }

# A local, disposable bundletool installation set checks Play-style packaging.
# It uses the local debug key only for the generated test APK inside tools/results.
$testDir = New-Item -ItemType Directory -Path (Join-Path $PSScriptRoot ('results\bundle-' + [guid]::NewGuid().ToString('N')))
$set = Join-Path $testDir.FullName 'test.apks'
& java -Xmx384m -jar $Bundletool build-apks "--bundle=$aab" "--output=$set" --mode=universal --max-threads=2
if ($LASTEXITCODE) { throw 'Could not generate the local APK set.' }
$setZip = [IO.Compression.ZipFile]::OpenRead($set)
$universal = Join-Path $testDir.FullName 'universal.apk'
try {
    [IO.Compression.ZipFileExtensions]::ExtractToFile($setZip.GetEntry('universal.apk'),$universal)
} finally { $setZip.Dispose() }
$z = [IO.Compression.ZipFile]::OpenRead($universal)
try { Test-GamePayload $z 'Bundletool test APK' 'assets/public/' } finally { $z.Dispose() }
& "$bin\apksigner.bat" verify $universal
if ($LASTEXITCODE) { throw 'Generated test APK verification failed.' }
Write-Output 'Release checks passed.'
