# 🧪 Quick Testing Guide

## Server Status
✅ Running on `http://localhost:5000`

---

## 1. Test Rate Limiting

```powershell
# Try 5 login attempts quickly (should all succeed)
for ($i = 1; $i -le 5; $i++) {
  $body = @{email="test@example.com"; password="TestPass123"} | ConvertTo-Json
  Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
    -Method POST -ContentType "application/json" -Body $body
  Write-Host "Attempt $i completed"
}

# 6th attempt should be blocked (in production)
# In development, rate limiting is disabled
```

---

## 2. Test Token Refresh

```powershell
# Step 1: Login
$body = @{email="test@example.com"; password="TestPass123"} | ConvertTo-Json
$login = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method POST -ContentType "application/json" -Body $body

Write-Host "Logged in successfully"
Write-Host "Cookie set with token (not visible in PowerShell output)"

# Step 2: Refresh token
$refresh = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/refresh" `
  -Method POST -SessionVariable s `
  -ContentType "application/json"

Write-Host "Token refreshed:"
$refresh.Content | ConvertFrom-Json | Select-Object message
```

---

## 3. Test Password Reset

```powershell
# Step 1: Request password reset
$body = @{email="test@example.com"} | ConvertTo-Json
$forgotResponse = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/forgot-password" `
  -Method POST -ContentType "application/json" -Body $body

Write-Host "Forgot password response:"
$forgotResponse.Content | ConvertFrom-Json | Select-Object message

# NOTE: Reset link will be logged to server console in development
# Look for: "🔐 PASSWORD RESET LINK..."
```

**Server Console Output (check terminal where npm start is running):**
```
🔐 PASSWORD RESET LINK (valid 1 hour):
http://localhost:5000/reset-password.html?token=abc123def456...
```

```powershell
# Step 2: Reset password with token
$resetToken = "COPY_TOKEN_FROM_SERVER_CONSOLE"
$body = @{token=$resetToken; newPassword="NewPass123456"} | ConvertTo-Json

$resetResponse = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/reset-password" `
  -Method POST -ContentType "application/json" -Body $body

Write-Host "Password reset response:"
$resetResponse.Content | ConvertFrom-Json | Select-Object message
```

---

## 4. Test Frontend Integration

### Open in Browser:
1. Go to `http://localhost:5000`
2. Click "Вхід" button
3. Toggle between Login and Register forms
4. Try registering new user (watch for validation)
5. Try logging in
6. Logout
7. Login again

**Expected Behavior:**
- ✅ Register form validates email + password
- ✅ Login succeeds, cookie set (invisible)
- ✅ User info displays in navbar
- ✅ Logout clears cookie
- ✅ Cannot access protected pages without auth

---

## 5. Check Browser Cookies

### In Chrome DevTools:
1. Open DevTools (F12)
2. Go to Application → Cookies
3. Filter by `localhost:5000`
4. Look for `token` cookie
5. Verify it's marked as `HttpOnly` ✅

**Expected:**
```
Name:   token
Value:  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
HttpOnly: ✅ (checked)
Secure:  ❌ (only in production)
SameSite: Strict
Path:    /
MaxAge:  604800000 (7 days)
```

---

## 6. Test Credentials in Frontend

### Check Network Tab:
1. Open DevTools
2. Go to Network tab
3. Register or login
4. Inspect request headers for `auth/register` or `auth/login`
5. Verify `Cookie` header is included (for login)

**Expected Request Headers:**
```
Cookie: token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 7. Test Protected Endpoints

```powershell
# Without token (should fail)
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/me" `
  -Method GET -ContentType "application/json" 2>&1

# Expected: 401 Unauthorized

# With token (from browser session)
# Use -SessionVariable from login request above
$me = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/me" `
  -Method GET -WebSession $session

Write-Host "Current user:"
$me.Content | ConvertFrom-Json | Select-Object name, email, avatar
```

---

## 📊 Expected Responses

### Register (201 Created):
```json
{
  "message": "Реєстрація успішна. Тепер ви можете увійти в систему."
}
```

### Login (200 OK):
```json
{
  "message": "Вхід успішний.",
  "user": {
    "_id": "507f...",
    "name": "Test User",
    "email": "test@example.com",
    "phone": "+380123456",
    "avatar": "😺",
    "createdAt": "2026-05-18T10:00:00.000Z"
  }
}
```

### Refresh Token (200 OK):
```json
{
  "message": "Токен успішно оновлено.",
  "user": { "...": "..." }
}
```

### Forgot Password (200 OK):
```json
{
  "message": "Якщо email зареєстрований, посилання для скидання пароля буде відправлено."
}
```

### Reset Password (200 OK):
```json
{
  "message": "Пароль успішно змінено. Тепер ви можете увійти з новим паролем."
}
```

---

## ⚠️ Common Issues

### Issue: "Cannot bind parameter 'Headers'"
**Solution:** Use PowerShell 7+ (cross-platform) or Invoke-WebRequest with `-Headers` as hashtable

### Issue: Cookie not being sent
**Solution:** Use `-SessionVariable` or ensure `credentials: 'include'` in fetch requests

### Issue: Rate limiting doesn't work
**Solution:** Rate limiting is disabled in development. Set `NODE_ENV=production` to enable

### Issue: Reset link not found in console
**Solution:** Keep server terminal visible, link is logged when forgot-password is called

### Issue: "Занадто багато запитів"
**Solution:** This means rate limiting is working! Wait 15 seconds and try again

---

## 🔍 Debug Mode

### Enable Verbose Logging:
```powershell
$DebugPreference = 'Continue'
Invoke-WebRequest -Uri "http://localhost:5000/api/auth/me" -Verbose
```

### Check Server Logs:
Watch the server terminal where `npm start` is running for:
- Connection attempts
- Error messages
- Reset token links
- Database operations

---

## ✨ What to Test Next

1. **Automatic Token Refresh:**
   - Login
   - Wait 12 hours (or modify code to 10 seconds for testing)
   - Watch console for "✅ Token refreshed successfully"

2. **Session Recovery:**
   - Login
   - Close browser tab
   - Reopen (within 7 days)
   - Should still be logged in

3. **Concurrent Requests:**
   - Register while another register is in progress
   - Should not create duplicate with same email (409 Conflict)

4. **Invalid Data:**
   - Empty fields
   - Invalid email format
   - Short password
   - Special characters

---

## 📞 Support Commands

```powershell
# Check if server is running
Test-NetConnection -ComputerName localhost -Port 5000

# Kill server and restart
netstat -ano | findstr :5000
taskkill /PID <PID> /F
npm start

# View full response with headers
$response = Invoke-WebRequest -Uri "..." -Method POST
$response | ConvertTo-Json | Format-List
```

---

**Server running on: http://localhost:5000**
**API base: http://localhost:5000/api**
**Documentation: See ADVANCED_FEATURES.md**
