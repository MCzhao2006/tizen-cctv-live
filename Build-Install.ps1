<#
.SYNOPSIS
Build a Tizen .wgt for CctvLive, optionally install and launch it on a TV.

.DESCRIPTION
Requires Tizen Studio CLI + an existing Tizen certificate/security profile.
TV developer mode must already be enabled and reachable through sdb.

The app targets Samsung Tizen 2.3/2.4 TVs. 2016-era TVs require the
older Tizen author/distributor signing chain and a SHA-256 signature.
See README.md before signing.

.PARAMETER Studio
Tizen Studio installation directory (contains tools\sdb.exe and
tools\ide\bin\tizen.bat).

.PARAMETER Profile
Existing Tizen security profile name. The script does not create or
modify certificates.

.PARAMETER Serial
TV sdb address, for example 192.168.1.50:26101. Required with -Install.

.PARAMETER Target
Value reported by "sdb devices", for example MODEL/MODEL. If omitted,
the script reads it from the connected sdb device list.

.PARAMETER Install
Push and install the package. Requires -Serial.

.PARAMETER Launch
Launch the app after installation. Requires -Install.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Studio,
    [Parameter(Mandatory = $true)][string]$Profile,
    [string]$Serial = '',
    [string]$Target = '',
    [switch]$Install,
    [switch]$Launch
)

$ErrorActionPreference = 'Stop'
if ($Install -and [string]::IsNullOrWhiteSpace($Serial)) {
    throw 'Provide -Serial <TV_IP>:26101 when using -Install.'
}
if ($Launch -and -not $Install) {
    throw 'Use -Install with -Launch (the app must be installed first).'
}

$Studio = $Studio.TrimEnd('\', '/')
$tizen = Join-Path $Studio 'tools\ide\bin\tizen.bat'
$sdb = Join-Path $Studio 'tools\sdb.exe'
foreach ($exe in @($tizen, $sdb)) {
    if (-not (Test-Path -LiteralPath $exe)) { throw "Missing required tool: $exe" }
}

$javaHome = Join-Path $Studio 'jdk'
if (Test-Path -LiteralPath $javaHome) { $env:JAVA_HOME = $javaHome }

$source = Join-Path $PSScriptRoot 'CctvLive'
if (-not (Test-Path -LiteralPath (Join-Path $source 'config.xml'))) {
    throw "CctvLive source folder not found: $source"
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stageRoot = Join-Path $PSScriptRoot 'builds'
$stage = Join-Path $stageRoot $stamp
New-Item -ItemType Directory -Path $stage -Force | Out-Null

foreach ($item in @('config.xml', 'index.html', 'icon.png', 'css', 'js')) {
    $from = Join-Path $source $item
    if (-not (Test-Path -LiteralPath $from)) { throw "Missing app source file: $from" }
    Copy-Item -LiteralPath $from -Destination $stage -Recurse -Force
}

# Do not package stale signatures or build products if the source was reused.
Get-ChildItem -LiteralPath $stage -Recurse -Force -File | Where-Object {
    $_.Name -in @('author-signature.xml', 'signature1.xml', '.manifest.tmp') -or
    $_.Extension -in @('.wgt', '.wgt.tmp')
} | Remove-Item -Force -ErrorAction SilentlyContinue

Write-Output "Packaging: $stage"
& $tizen package -t wgt -s $Profile -- $stage
if ($LASTEXITCODE -ne 0) { throw "tizen package failed (exit $LASTEXITCODE)." }

$wgt = Join-Path $stage 'CctvLive.wgt'
if (-not (Test-Path -LiteralPath $wgt)) { throw "Package was not created: $wgt" }

# Tizen 2.3/2.4 rejects the SHA-512 default used by some newer signers.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($wgt)
try {
    $entries = @($zip.Entries)
    foreach ($required in @('author-signature.xml', 'signature1.xml')) {
        $entry = $entries | Where-Object { $_.FullName -eq $required } | Select-Object -First 1
        if (-not $entry) { throw "Missing $required in $wgt" }
        $reader = New-Object System.IO.StreamReader($entry.Open())
        try { $sig = $reader.ReadToEnd() } finally { $reader.Dispose() }
        $hasRsa256 = $sig -match 'http://www\.w3\.org/2001/04/xmldsig-more#rsa-sha256'
        $hasSha256 = $sig -match 'http://www\.w3\.org/2001/04/xmlenc#sha256'
        $hasRsa512 = $sig -match 'rsa-sha512'
        $hasSha512 = $sig -match 'xmlenc#sha512'
        if (-not ($hasRsa256 -and $hasSha256) -or $hasRsa512 -or $hasSha512) {
            throw "Signature algorithm is not SHA-256 (Tizen 2.3/2.4 requires SHA-256); check your Tizen signer."
        }
    }
} finally {
    $zip.Dispose()
}
Write-Output "SHA-256 signature check passed."

if ($Install) {
    Write-Output "Connecting to $Serial"
    & $sdb kill-server   | Out-Null
    & $sdb start-server  | Out-Null
    & $sdb connect $Serial
    $devices = (& $sdb devices 2>&1) -join "`n"
    if ($devices -notmatch ([regex]::Escape($Serial) + '\s+device\b')) {
        throw 'TV not connected. Connect it once via the TV developer-mode host IP, then retry.'
    }

    if ([string]::IsNullOrWhiteSpace($Target)) {
        $line = ($devices -split "`r?`n") |
            Where-Object { $_ -match ([regex]::Escape($Serial) + '\s+device\s+(\S+)') } |
            Select-Object -First 1
        if ($line -and ($line -match ([regex]::Escape($Serial) + '\s+device\s+(\S+)'))) {
            $Target = $Matches[1]
        }
    }
    if ([string]::IsNullOrWhiteSpace($Target)) {
        throw 'Could not determine the TV target. Pass -Target exactly as shown by "sdb devices".'
    }

    & $tizen install -n $wgt -t $Target -- $stage
    if ($LASTEXITCODE -ne 0) { throw "tizen install failed (exit $LASTEXITCODE)." }
    if ($Launch) {
        & $sdb -s $Serial shell 0 was_execute 'cctvlivetv.CctvLive'
        if ($LASTEXITCODE -ne 0) { throw "Launch failed (exit $LASTEXITCODE)." }
    }
}

Write-Output "WGT: $wgt"
