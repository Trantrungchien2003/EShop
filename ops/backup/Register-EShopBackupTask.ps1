<#
.SYNOPSIS
Register or update EShop daily backup in Windows Task Scheduler.
.DESCRIPTION
Run elevated. At is local HH:mm. SYSTEM is the default. RunAsUser prompts
for a password and runs even while signed out. Use absolute paths.
The task identity needs a SQL login with db_backupoperator and db_datareader,
permission for RESTORE VERIFYONLY, read access to uploads, modify access to
Destination and read/delete access to the working backup. The SQL Server
service account needs read/write access to WorkPath.
.EXAMPLE
.\Register-EShopBackupTask.ps1 -UploadsPath D:\Files -Destination E:\ShopBackup
.EXAMPLE
.\Register-EShopBackupTask.ps1 -UploadsPath D:\Files -Destination \\nas\shop\backup -At 01:30 -RunAsUser 'SHOP\backup' -KeepDays 45 -SqlServer .\SQLEXPRESS
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$UploadsPath,
    [Parameter(Mandatory)][string]$Destination,
    [ValidateRange(1,365000)][int]$KeepDays = 30,
    [string]$SqlServer = 'localhost',
    [string]$Database = 'EShop',
    [string]$At = '02:00',
    [string]$RunAsUser
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\EShop.Common.ps1"

function ConvertTo-TaskArgument([string]$Value) {
    if ($Value -match '["%\r\n]') { throw 'Unsupported task argument character.' }
    # Double trailing backslashes before the closing Windows argument quote.
    return '"' + ($Value -replace '(\\+)$','$1$1') + '"'
}

$time = [datetime]::ParseExact($At, 'HH:mm', [cultureinfo]::InvariantCulture)
$scriptFile = Join-Path $PSScriptRoot 'Backup-EShop.ps1'
[void](Get-DatabaseIdentifier $Database)
$arguments = @(
    '-NoProfile -NonInteractive -File'
    ConvertTo-TaskArgument $scriptFile
    '-UploadsPath'
    ConvertTo-TaskArgument (Get-AbsolutePath $UploadsPath)
    '-Destination'
    ConvertTo-TaskArgument (Get-ExternalPath $Destination)
    "-KeepDays $KeepDays -SqlServer"
    ConvertTo-TaskArgument $SqlServer
    '-Database'
    ConvertTo-TaskArgument $Database
) -join ' '
$exe = if ($PSVersionTable.PSEdition -eq 'Core') { 'pwsh.exe' } else { 'powershell.exe' }
$task = @{
    TaskName = 'EShop daily backup'
    Action = New-ScheduledTaskAction -Execute (Join-Path $PSHOME $exe) -Argument $arguments
    Trigger = New-ScheduledTaskTrigger -Daily -At $time
    Settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable
    Force = $true
}
if ($RunAsUser) {
    $credential = Get-Credential -UserName $RunAsUser -Message 'Enter the backup task account password'
    if (!$credential -or $credential.UserName -ne $RunAsUser) { throw 'Expected the requested task account.' }
    Register-ScheduledTask @task -User $RunAsUser -Password $credential.GetNetworkCredential().Password
}
else {
    Register-ScheduledTask @task -User 'SYSTEM'
}
