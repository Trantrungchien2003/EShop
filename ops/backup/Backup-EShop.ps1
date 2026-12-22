<#
.SYNOPSIS
Back up SQL Server and FileStorage:RootPath to a dedicated external folder.
.DESCRIPTION
Use absolute paths. WorkPath defaults to the SQL instance backup directory.
AllowEmptyUploads permits an empty archive even when the source is missing.
KeepDays defaults to 30. Run during a quiet period to minimize count drift.
.EXAMPLE
.\Backup-EShop.ps1 -UploadsPath D:\ShopFiles -Destination \\nas\shop\backup
.EXAMPLE
.\Backup-EShop.ps1 -SqlServer .\SQLEXPRESS -Database EShop -UploadsPath D:\Files -Destination E:\Copies -WorkPath D:\SqlTemp -KeepDays 14 -AllowEmptyUploads
#>
[CmdletBinding()]
param(
    [string]$SqlServer = 'localhost',
    [string]$Database = 'EShop',
    [Parameter(Mandatory)][string]$UploadsPath,
    [Parameter(Mandatory)][string]$Destination,
    [string]$WorkPath,
    [ValidateRange(1,365000)][int]$KeepDays = 30,
    [switch]$AllowEmptyUploads
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\EShop.Common.ps1"

function Remove-ExpiredBackup([string]$CurrentStamp) {
    # Valid completed names sort newest first, even if the clock has moved back.
    $keptNewest = $false
    $dirs = Get-ChildItem -LiteralPath $Destination -Directory -Force | Sort-Object Name -Descending
    foreach ($dir in $dirs) {
        if ($dir.LinkType -in 'Junction','SymbolicLink') { continue }
        $complete = $dir.Name -cmatch '^\d{8}-\d{6}$'
        if ($complete) {
            $stamp = $dir.Name
            $cutoff = $now.AddDays(-$KeepDays)
        } elseif ($dir.Name -cmatch '^\.(\d{8}-\d{6})\.partial$') {
            $stamp = $Matches[1]
            $cutoff = $now.AddDays(-1)
        } else { continue }
        $date = [datetime]::MinValue
        if (![datetime]::TryParseExact($stamp, 'yyyyMMdd-HHmmss', [cultureinfo]::InvariantCulture,
                [Globalization.DateTimeStyles]::None, [ref]$date)) { continue }
        if ($complete -and !$keptNewest) {
            $keptNewest = $true
            continue
        }
        if ($complete -and $stamp -eq $CurrentStamp) { continue }
        if ($date -lt $cutoff) {
            Write-Host "Removing expired $($dir.Name)"
            [IO.Directory]::Delete($dir.FullName, $true)
        }
    }
}

$now = Get-Date
$timestamp = $now.ToString('yyyyMMdd-HHmmss', [cultureinfo]::InvariantCulture)
$log = $null
try {
    $Destination = Get-ExternalPath $Destination
    $UploadsPath = Get-ExternalPath $UploadsPath
    Assert-SeparatePaths $UploadsPath $Destination
    [void][IO.Directory]::CreateDirectory($Destination)
    $log = Get-ExternalPath (Join-Path $Destination 'backup.log')
    $stage = Join-Path $Destination ".$timestamp.partial"
    $final = Join-Path $Destination $timestamp
    if (Test-Path -LiteralPath $final) { throw 'Backup already exists.' }
    [void](New-Item -ItemType Directory -Path $stage)
    Write-Host "Starting backup $timestamp"
    $db = Get-DatabaseIdentifier $Database
    if (!$WorkPath) { $WorkPath = Get-ServerPropertyValue 'InstanceDefaultBackupPath' }
    $WorkPath = Get-ExternalPath $WorkPath
    Assert-SeparatePaths $UploadsPath $WorkPath
    $version = Get-ServerPropertyValue 'ProductVersion'
    $options = 'COPY_ONLY, INIT, FORMAT, CHECKSUM'
    if ((Get-ServerPropertyValue 'EngineEdition') -ne '4') { $options += ', COMPRESSION' }
    $name = "$Database-$timestamp.bak"
    $work = Join-Path $WorkPath $name
    if (Test-Path -LiteralPath $work) { throw "Work file already exists: $work" }
    $disk = ConvertTo-SqlLiteral $work
    Write-Host 'Backing up database and counting rows'
    $countsBefore = Get-ShopCounts $db
    Invoke-ShopSql "BACKUP DATABASE $db TO DISK = $disk WITH $options;" | Out-Host
    $counts = Get-ShopCounts $db
    $countsChanged = $false
    foreach ($key in $counts.Keys) {
        if ($counts[$key] -ne $countsBefore[$key]) { $countsChanged = $true; break }
    }
    Write-Host 'Verifying SQL backup and copy'
    Invoke-ShopSql "RESTORE VERIFYONLY FROM DISK = $disk WITH CHECKSUM;" | Out-Host
    $bak = Join-Path $stage $name
    [IO.File]::Copy($work, $bak)
    $hash = Get-ShopHash $bak
    if ($hash -ne (Get-ShopHash $work)) { throw 'SQL copy SHA-256 mismatch.' }
    Remove-Item -LiteralPath $work

    Write-Host 'Archiving uploads'
    $missing = !(Test-Path -LiteralPath $UploadsPath)
    if ($missing -and $AllowEmptyUploads) {
        $UploadsPath = Join-Path $stage 'empty'
        [void][IO.Directory]::CreateDirectory($UploadsPath)
    }
    if (!(Test-Path -LiteralPath $UploadsPath -PathType Container)) { throw 'Missing uploads folder.' }
    $archive = Join-Path $stage 'uploads.tar.gz'
    $tar = Get-WindowsTar
    & $tar -czf $archive -C $UploadsPath .
    if ($LASTEXITCODE -ne 0) { throw "tar failed ($LASTEXITCODE)" }
    if ($missing) { [IO.Directory]::Delete($UploadsPath) }
    $count = (& $tar -tzf $archive | Where-Object { !$_.EndsWith('/') } | Measure-Object).Count
    if ($LASTEXITCODE -ne 0) { throw "tar listing failed ($LASTEXITCODE)" }
    if (!$count -and !$AllowEmptyUploads) { throw 'Empty uploads archive.' }
    $manifest = [ordered]@{
        timestamp = $timestamp
        server = $SqlServer
        database = $Database
        sqlServerVersion = $version
        files = @(
            @{ name = $name; size = (Get-Item -LiteralPath $bak).Length; sha256 = $hash }
            @{ name = 'uploads.tar.gz'; size = (Get-Item -LiteralPath $archive).Length; sha256 = Get-ShopHash $archive }
        )
        rowCountsBefore = $countsBefore
        rowCounts = $counts
        uploadsFileCount = $count
    }
    $manifest | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $stage 'manifest.json') -Encoding UTF8
    [IO.Directory]::Move($stage, $final)
    $message = "$timestamp OK $count uploads"
    if ($countsChanged) { $message += ' counts changed during backup' }
    Add-Content -LiteralPath $log -Encoding UTF8 -Value $message
    try { Remove-ExpiredBackup $timestamp }
    catch { throw "cleanup failed: $($_.Exception.Message)" }
    Write-Host "Backup complete: $final"
    exit 0
}
catch {
    $message = "$timestamp ERROR $($_.Exception.Message)" -replace '[\r\n]+',' '
    [Console]::Error.WriteLine($message)
    if ($log) {
        try { Add-Content -LiteralPath $log -Encoding UTF8 -Value $message }
        catch { [Console]::Error.WriteLine("Cannot write backup.log: $_") }
    }
    exit 1
}
