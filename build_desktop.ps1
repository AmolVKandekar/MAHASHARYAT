param([switch]$UseExistingBuild)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

# Package the same Vite output as the Android app. The portable EXE runs
# with the Windows .NET Framework and the installed x64 WebView2 runtime.
if (!$UseExistingBuild) {
  & npm.cmd run build
  if ($LASTEXITCODE) { throw 'Could not build game' }
}
$dist = (Resolve-Path -LiteralPath '.\dist').Path
$cache = (New-Item -ItemType Directory -Force -Path '.\tools\build-cache').FullName
$sdk = Join-Path $cache 'WebView2'
$version = '1.0.2903.40'
$package = Join-Path $cache "WebView2-$version.zip"
$sha = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
if (!(Test-Path -LiteralPath $package)) {
  Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package
}
if ((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -ne $sha) {throw 'Unexpected WebView2 SDK package hash'}
if (!(Test-Path -LiteralPath "$sdk\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
  Expand-Archive -LiteralPath $package -DestinationPath $sdk -Force
}
$managed = Join-Path $sdk 'lib\net462'
$core = Join-Path $managed 'Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $managed 'Microsoft.Web.WebView2.WinForms.dll'
$bundle = Join-Path $cache 'windows-package.zip'
$exe = Join-Path $PSScriptRoot 'MAHASHARYAT-Windows.exe'
$files = [ordered]@{
  'Microsoft.Web.WebView2.Core.dll' = $core
  'Microsoft.Web.WebView2.WinForms.dll' = $forms
  'WebView2Loader.dll' = "$sdk\runtimes\win-x64\native\WebView2Loader.dll"
  'WebView2-LICENSE.txt' = "$sdk\LICENSE.txt"
  'WebView2-NOTICE.txt' = "$sdk\NOTICE.txt"
}
Get-ChildItem -LiteralPath $dist -Recurse -File | ForEach-Object {
  $relative = $_.FullName.Substring($dist.Length + 1).Replace('\','/')
  $files["game/$relative"] = $_.FullName
}
$stream = [IO.File]::Create($bundle)
try {
  $zip = New-Object IO.Compression.ZipArchive($stream, [IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($entry in $files.GetEnumerator()) {
      [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $entry.Value, $entry.Key, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
  } finally { $zip.Dispose() }
} finally { $stream.Dispose() }

$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /target:winexe /platform:x64 /optimize+ "/out:$exe" /win32icon:desktop\Mahasharyat.ico /win32manifest:desktop\app.manifest "/resource:$bundle,game.zip" /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$core" "/reference:$forms" desktop\Mahasharyat.cs
if ($LASTEXITCODE) { throw 'Windows compilation failed' }
$check = Start-Process -FilePath $exe -ArgumentList '--verify' -WindowStyle Hidden -Wait -PassThru
if ($check.ExitCode -ne 0) { throw "Windows runtime check exited with $($check.ExitCode)" }
Write-Output "Ready: $exe"
