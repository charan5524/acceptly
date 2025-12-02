# PowerShell script to add email configuration to .env file
$envFile = Join-Path $PSScriptRoot ".env"

Write-Host "📧 Adding email configuration to server/.env..." -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
if (Test-Path $envFile) {
    Write-Host "✅ Found .env file" -ForegroundColor Green
    
    # Read current content
    $content = Get-Content $envFile -Raw
    
    # Check if email config already exists
    if ($content -match "EMAIL_USER") {
        Write-Host "⚠️  Email configuration already exists in .env" -ForegroundColor Yellow
        Write-Host "   Checking values..." -ForegroundColor Yellow
        
        # Check each variable
        $hasUser = $content -match "EMAIL_USER="
        $hasPassword = $content -match "EMAIL_APP_PASSWORD=" -or $content -match "EMAIL_PASSWORD="
        
        if (-not $hasUser) {
            Write-Host "   ❌ EMAIL_USER missing" -ForegroundColor Red
        } else {
            Write-Host "   ✅ EMAIL_USER exists" -ForegroundColor Green
        }
        
        if (-not $hasPassword) {
            Write-Host "   ❌ EMAIL_APP_PASSWORD missing" -ForegroundColor Red
        } else {
            Write-Host "   ✅ EMAIL_APP_PASSWORD exists" -ForegroundColor Green
        }
        
        Write-Host ""
        Write-Host "💡 If emails aren't working, check the values in .env file" -ForegroundColor Yellow
    } else {
        # Add email configuration
        $emailConfig = @"

# Email Configuration
EMAIL_USER=Teamacceptly@gmail.com
EMAIL_APP_PASSWORD=jook wnzy tpki zbao
FRONTEND_URL=http://localhost:3000
"@
        
        # Append to file
        Add-Content -Path $envFile -Value $emailConfig
        Write-Host "✅ Email configuration added successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Added:" -ForegroundColor Cyan
        Write-Host "  EMAIL_USER=Teamacceptly@gmail.com" -ForegroundColor White
        Write-Host "  EMAIL_APP_PASSWORD=jook wnzy tpki zbao" -ForegroundColor White
        Write-Host "  FRONTEND_URL=http://localhost:3000" -ForegroundColor White
    }
} else {
    Write-Host "❌ .env file not found at: $envFile" -ForegroundColor Red
    Write-Host "   Please create it first." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "⚠️  IMPORTANT: Restart your server for changes to take effect!" -ForegroundColor Yellow
Write-Host "   Run: npm run server" -ForegroundColor White
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Restart your server: npm run server" -ForegroundColor White
Write-Host "   2. Test email: node server/test-email.js" -ForegroundColor White
Write-Host "   3. Try signing up a new user" -ForegroundColor White

