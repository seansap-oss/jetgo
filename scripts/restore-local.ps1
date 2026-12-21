param([Parameter(Mandatory)][string]$Source,[Parameter(Mandatory)][string]$NewFile)
$ErrorActionPreference='Stop'
$secret=Get-Content -LiteralPath (Join-Path $PSScriptRoot '../.local/JETGO_VAULT_KEY.dpapi') | ConvertTo-SecureString
$oldValue=$env:JETGO_VAULT_KEY
try {
  $env:JETGO_VAULT_KEY=[System.Net.NetworkCredential]::new('', $secret).Password
  node (Join-Path $PSScriptRoot 'restore.mjs') $Source $NewFile
  if($LASTEXITCODE){throw 'Restore verification failed'}
}finally{
  $env:JETGO_VAULT_KEY=$oldValue
  $secret.Dispose()
}
