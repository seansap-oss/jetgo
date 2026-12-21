param([Parameter(Mandatory)][ValidateSet("check","install","rehearse","freeze","import","verify","configure")][string]$Stage)
$ErrorActionPreference='Stop'
$path=Join-Path (Resolve-Path '.local') 'JETGO_RUNTIME_PASSWORD.dpapi'
if($Stage -eq 'check'){node scripts/jetgo-db.mjs check; exit $LASTEXITCODE}
if($Stage -eq 'install' -and !(Test-Path -LiteralPath $path)){
 $bytes=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 $value=[Convert]::ToBase64String($bytes).TrimEnd('=').Replace('/','_').Replace('+','-')
 $value | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $path
}
$secret=Get-Content -LiteralPath $path | ConvertTo-SecureString
try{
 $env:JETGO_RUNTIME_PASSWORD=[System.Net.NetworkCredential]::new('', $secret).Password
 if($Stage -eq 'configure'){
  $runtime=node --env-file=.env.local --input-type=module -e "import {connection,project} from './modules/storage/postgres/client.mjs';try{const u=new URL(process.env.JETGO_SETUP_DATABASE_URL);connection(u.href,'postgres');u.username=u.hostname.startsWith('db.')?'jetgo_server':'jetgo_server.'+project;u.password=process.env.JETGO_RUNTIME_PASSWORD;u.search='';connection(u.href);process.stdout.write(u.href)}catch{process.exit(1)}"
  if($LASTEXITCODE -or !$runtime){throw 'Runtime configuration could not be validated'}
  $output=$runtime | vercel.cmd env add JETGO_DATABASE_URL production --sensitive --yes 2>&1
  if($LASTEXITCODE){throw 'Runtime environment setup failed'}
  Write-Output 'Restricted runtime credential installed'
 }elseif($Stage -in @('rehearse','freeze','import')){
  vercel.cmd env run -e production -- node scripts/jetgo-db.mjs $Stage
 }else{
  node scripts/jetgo-db.mjs $Stage
 }
 if($LASTEXITCODE){throw 'Database operation failed'}
}finally{
 $secret.Dispose()
 $runtime=$null
 $env:JETGO_RUNTIME_PASSWORD=$null
}
