<#
.SYNOPSIS
Shared helpers for the EShop backup and restore scripts.
.EXAMPLE
. "$PSScriptRoot\EShop.Common.ps1"
#>
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Get-AbsolutePath([string]$Path) {
    if ($Path -notmatch '^(?:[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+)') {
        throw "Use an absolute drive or UNC path: $Path"
    }
    return [IO.Path]::GetFullPath($Path)
}

function Get-ExternalPath([string]$Path) {
    $full = Get-AbsolutePath $Path
    $leaf = [IO.DirectoryInfo]::new($full)
    for ($dir = $leaf; $null -ne $dir; $dir = $dir.Parent) {
        if ($dir.LinkType -in 'Junction','SymbolicLink') {
            throw "Use a real folder, not a junction or symbolic link: $($dir.FullName)"
        }
    }
    for ($dir = $leaf; $null -ne $dir; $dir = $dir.Parent) {
        $marker = [IO.Path]::Combine($dir.FullName, '.git')
        if ([IO.Directory]::Exists($marker) -or [IO.File]::Exists($marker)) {
            throw 'Keep all backup and recovery data outside Git repositories.'
        }
    }
    return $full
}

# Git for Windows can put GNU tar ahead of Windows in PATH, and GNU tar reads C: in a path as a host name.
function Get-WindowsTar {
    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
    if (!(Test-Path -LiteralPath $tar -PathType Leaf)) { throw "Missing $tar (Windows 10 1803 or later)." }
    return $tar
}

function Assert-SeparatePaths([string]$First, [string]$Second) {
    $left = $First.TrimEnd('\') + '\'
    $right = $Second.TrimEnd('\') + '\'
    if ($left.StartsWith($right, [StringComparison]::OrdinalIgnoreCase) -or
        $right.StartsWith($left, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Use separate directory trees for $First and $Second."
    }
}

function Get-DatabaseIdentifier([string]$Name) {
    if ([string]::IsNullOrWhiteSpace($Name) -or $Name.Length -gt 128 -or
        $Name.IndexOfAny([IO.Path]::GetInvalidFileNameChars()) -ge 0 -or $Name -match '[. ]$') {
        throw 'Database name must also be usable in a Windows file name.'
    }
    return '[' + $Name.Replace(']', ']]') + ']'
}

function ConvertTo-SqlLiteral([string]$Value) {
    return "N'" + $Value.Replace("'", "''") + "'"
}

# Unicode files avoid console code page loss and native argument quoting differences.
function Invoke-ShopSql([string]$Query) {
    $inputFile = [IO.Path]::GetTempFileName()
    $outputFile = $null
    try {
        $outputFile = [IO.Path]::GetTempFileName()
        [IO.File]::WriteAllText($inputFile, "SET NOCOUNT ON; $Query", [Text.Encoding]::Unicode)
        & sqlcmd.exe -S $SqlServer -E -C -b -d master -x -h -1 -W -s '|' -w 65535 -u -i $inputFile -o $outputFile
        $code = $LASTEXITCODE
        $lines = Get-Content -LiteralPath $outputFile -Encoding Unicode | Where-Object { $_.Trim() }
        if ($code -ne 0) { throw "sqlcmd failed ($code) $($lines -join ' ')" }
        return $lines
    }
    finally {
        [IO.File]::Delete($inputFile)
        if ($outputFile) { [IO.File]::Delete($outputFile) }
    }
}

function Get-ServerPropertyValue([string]$Property) {
    $value = Invoke-ShopSql "SELECT CONVERT(nvarchar(4000), SERVERPROPERTY('$Property'));"
    if (!$value -or $value -eq 'NULL' -or $value -is [array]) { throw "Cannot read $Property" }
    return $value.Trim()
}

function Get-ShopCounts([string]$Identifier) {
    $tables = 'Products','ProductImages','Orders','OrderItems','Leads'
    $queries = foreach ($table in $tables) {
        "SELECT '$table', COUNT_BIG(*) FROM $Identifier.[dbo].[$table]"
    }
    $rows = @(Invoke-ShopSql ($queries -join ' UNION ALL '))
    $counts = [ordered]@{}
    foreach ($row in $rows) {
        if ($row -notmatch '^\s*(\w+)\s*\|\s*(\d+)\s*$') { throw "Invalid count result: $row" }
        $counts[$Matches[1]] = [long]$Matches[2]
    }
    if ($counts.Count -ne $tables.Count) { throw 'Incomplete SQL counts.' }
    return $counts
}

function Get-UploadCount([string]$Path) {
    return (Get-ChildItem -LiteralPath $Path -Force -Recurse -File | Measure-Object).Count
}

function Get-ShopHash([string]$Path) {
    return (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash
}
