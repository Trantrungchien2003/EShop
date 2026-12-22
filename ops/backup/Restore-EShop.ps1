<#
.SYNOPSIS
Restore a trusted, completed EShop backup and compare all recorded counts.
.DESCRIPTION
The database named in the manifest and any existing database are protected
unless -Replace is explicit. Stop the API and disconnect clients before
replacement. UploadsPath must always be new or empty. Use absolute paths.
WorkPath defaults to the SQL backup folder. DataPath overrides both the
default data and log folders. An error after RESTORE does not undo it.
.EXAMPLE
.\Restore-EShop.ps1 -BackupFolder E:\Copies\20261222-020000 -Database EShopRestoreTest -UploadsPath D:\TestFiles
.EXAMPLE
.\Restore-EShop.ps1 -BackupFolder E:\Copies\20261222-020000 -Database EShop -Replace -UploadsPath D:\Recovered -DataPath D:\SQLData
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$BackupFolder,
    [string]$SqlServer = 'localhost',
    [Parameter(Mandatory)][string]$Database,
    [Parameter(Mandatory)][string]$UploadsPath,
    [string]$WorkPath,
    [string]$DataPath,
    [switch]$Replace
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\EShop.Common.ps1"

function Assert-EmptyTarget {
    if (Test-Path -LiteralPath $UploadsPath) {
        if (!(Test-Path -LiteralPath $UploadsPath -PathType Container) -or
            (Get-ChildItem -LiteralPath $UploadsPath -Force | Select-Object -First 1)) {
            throw 'UploadsPath must be missing or empty.'
        }
    }
}

try {
    $BackupFolder = Get-ExternalPath $BackupFolder
    $UploadsPath = Get-ExternalPath $UploadsPath
    Assert-SeparatePaths $UploadsPath $BackupFolder
    Assert-EmptyTarget
    $stamp = (Get-Item -LiteralPath $BackupFolder).Name
    if ($stamp -notmatch '^\d{8}-\d{6}$') { throw 'Expected a completed timestamp folder.' }
    $manifest = Get-Content -LiteralPath (Join-Path $BackupFolder 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($stamp -ne $manifest.timestamp -or $manifest.files.Count -ne 2) { throw 'Invalid manifest.' }
    $db = Get-DatabaseIdentifier $Database
    [void](Get-DatabaseIdentifier $manifest.database)
    if (!$Replace -and $Database -eq $manifest.database) { throw 'Original database name requires -Replace.' }
    $name = "$($manifest.database)-$stamp.bak"
    Write-Host 'Checking backup sizes and SHA-256'
    foreach ($expected in $name, 'uploads.tar.gz') {
        $entries = @($manifest.files | Where-Object { $_.name -ceq $expected })
        if ($entries.Count -ne 1) { throw "Missing or duplicate manifest entry: $expected" }
        $file = Join-Path $BackupFolder $expected
        if ((Get-Item -LiteralPath $file).Length -ne $entries[0].size -or
            (Get-ShopHash $file) -ne $entries[0].sha256) { throw "Integrity check failed: $expected" }
        if ($expected -eq $name) { $bakHash = $entries[0].sha256 }
    }
    $target = ConvertTo-SqlLiteral $Database
    $original = ConvertTo-SqlLiteral $manifest.database
    if (!$Replace) {
        Invoke-ShopSql "IF DB_ID($target) IS NOT NULL OR $target = $original THROW 50000, 'Protected target. Use -Replace explicitly.', 1;"
    }
    if (!$WorkPath) { $WorkPath = Get-ServerPropertyValue 'InstanceDefaultBackupPath' }
    if ($DataPath) { $logPath = $DataPath }
    else {
        $DataPath = Get-ServerPropertyValue 'InstanceDefaultDataPath'
        $logPath = Get-ServerPropertyValue 'InstanceDefaultLogPath'
    }
    $DataPath = Get-ExternalPath $DataPath
    $logPath = Get-ExternalPath $logPath
    Assert-SeparatePaths $UploadsPath $DataPath
    Assert-SeparatePaths $UploadsPath $logPath
    $work = Join-Path (Get-ExternalPath $WorkPath) "restore-$([guid]::NewGuid()).bak"
    [IO.File]::Copy((Join-Path $BackupFolder $name), $work)
    try {
        if ((Get-ShopHash $work) -ne $bakHash) { throw 'Temporary copy SHA-256 mismatch.' }
        $disk = ConvertTo-SqlLiteral $work
        Write-Host 'Reading SQL logical file names'
        $rows = Invoke-ShopSql "RESTORE FILELISTONLY FROM DISK = $disk;"
        $restoreStamp = (Get-Date).ToString('yyyyMMdd-HHmmss', [cultureinfo]::InvariantCulture)
        $prefix = "${Database}_$restoreStamp"
        $checks = @()
        $dataIndex = 0
        $logIndex = 0
        $otherIndex = 0
        $options = @('CHECKSUM','RECOVERY')
        if ($Replace) { $options += 'REPLACE' }
        foreach ($row in $rows) {
            # Ignore informational messages and read only the first three columns.
            if (!$row.Contains('|')) { continue }
            $parts = $row.Split('|')
            if ($parts.Count -lt 3) { throw 'Unexpected FILELISTONLY output.' }
            $logical = ConvertTo-SqlLiteral $parts[0]
            switch ($parts[2].Trim()) {
                'D' {
                    $dataIndex++
                    $leaf = if ($dataIndex -eq 1) { "$prefix.mdf" } else { "${prefix}_$dataIndex.ndf" }
                    $path = Join-Path $DataPath $leaf
                }
                'L' {
                    $logIndex++
                    $leaf = if ($logIndex -eq 1) { "${prefix}_log.ldf" } else { "${prefix}_log$logIndex.ldf" }
                    $path = Join-Path $logPath $leaf
                }
                { $_ -in 'F','S' } {
                    $otherIndex++
                    $path = Join-Path $DataPath "${prefix}_container$otherIndex"
                }
                default { throw "Unsupported SQL file type: $($parts[2])" }
            }
            $movePath = ConvertTo-SqlLiteral $path
            $options += "MOVE $logical TO $movePath"
            # Check on the SQL host in the RESTORE batch, even with REPLACE.
            $errorText = ConvertTo-SqlLiteral ("MOVE target exists or cannot be checked: $path".Replace('%','%%'))
            $checks += "IF NOT EXISTS (SELECT 1 FROM master.sys.dm_os_file_exists($movePath)
                WHERE file_exists = 0 AND file_is_a_directory = 0) THROW 50000, $errorText, 1;"
        }
        if (!$dataIndex -or !$logIndex) { throw 'Missing SQL data or log file.' }
        Write-Host "Restoring $Database on $SqlServer"
        $restore = "RESTORE DATABASE $db FROM DISK = $disk WITH $($options -join ', ');"
        Invoke-ShopSql (($checks + $restore) -join "`n") | Out-Host
    }
    finally { Remove-Item -LiteralPath $work }

    Write-Host 'Extracting uploads'
    Assert-EmptyTarget
    [void][IO.Directory]::CreateDirectory($UploadsPath)
    $archive = Join-Path $BackupFolder 'uploads.tar.gz'
    & (Get-WindowsTar) -xzf $archive -C $UploadsPath
    if ($LASTEXITCODE -ne 0) { throw "tar failed ($LASTEXITCODE)" }
    $actual = Get-ShopCounts $db
    $actual['Uploads'] = Get-UploadCount $UploadsPath
    $hasBefore = $null -ne $manifest.PSObject.Properties['rowCountsBefore']
    $report = foreach ($key in $actual.Keys) {
        $expected = if ($key -eq 'Uploads') { $manifest.uploadsFileCount } else { $manifest.rowCounts.$key }
        $before = if ($hasBefore -and $key -ne 'Uploads') { $manifest.rowCountsBefore.$key } else { $expected }
        $min = [Math]::Min([long]$before, [long]$expected)
        $max = [Math]::Max([long]$before, [long]$expected)
        [pscustomobject]@{
            Item = $key
            Expected = $expected
            Range = if ($min -ne $max) { "$min..$max" } else { '' }
            Actual = $actual[$key]
            Match = ($null -ne $before -and $null -ne $expected -and
                $actual[$key] -ge $min -and $actual[$key] -le $max)
        }
    }
    $report | Format-Table -AutoSize | Out-Host
    if ($report | Where-Object { !$_.Match }) { throw 'Restored counts differ from manifest.' }
    exit 0
}
catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
