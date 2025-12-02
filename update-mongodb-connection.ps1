# PowerShell script to update MongoDB connection string
# Usage: .\update-mongodb-connection.ps1

Write-Host "=== MongoDB Atlas Connection String Updater ===" -ForegroundColor Cyan
Write-Host ""

# Read current .env file
$envPath = "server\.env"
if (-not (Test-Path $envPath)) {
    Write-Host "Error: server\.env file not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Current MongoDB URI:" -ForegroundColor Yellow
Get-Content $envPath | Select-String -Pattern "MONGODB_URI"
Write-Host ""

Write-Host "Enter your MongoDB Atlas connection string:" -ForegroundColor Green
Write-Host "Format: mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/acceptly?retryWrites=true&w=majority" -ForegroundColor Gray
Write-Host ""

$newConnectionString = Read-Host "Connection String"

if ([string]::IsNullOrWhiteSpace($newConnectionString)) {
    Write-Host "Error: Connection string cannot be empty!" -ForegroundColor Red
    exit 1
}

# Read the .env file
$envContent = Get-Content $envPath

# Replace the MONGODB_URI line
$updatedContent = $envContent | ForEach-Object {
    if ($_ -match "^MONGODB_URI=") {
        "MONGODB_URI=$newConnectionString"
    } else {
        $_
    }
}

# Write back to file
$updatedContent | Set-Content $envPath -Encoding UTF8

Write-Host ""
Write-Host "✅ Updated server\.env file successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "New MongoDB URI:" -ForegroundColor Yellow
Get-Content $envPath | Select-String -Pattern "MONGODB_URI"
Write-Host ""
Write-Host "⚠️  IMPORTANT: Restart your server for changes to take effect!" -ForegroundColor Yellow
Write-Host "   Stop the server (Ctrl+C) and run: npm run server" -ForegroundColor White

