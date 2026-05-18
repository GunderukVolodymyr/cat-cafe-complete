# 🚀 DEPLOYMENT GUIDE

## Pre-Deployment Checklist

- [ ] All features tested locally
- [ ] Code review completed
- [ ] Tests passed
- [ ] Dependencies installed
- [ ] Environment variables ready
- [ ] Database backed up
- [ ] Monitoring configured

---

## Step 1: Environment Setup

### Generate Strong JWT Secret
```bash
# On Linux/Mac
openssl rand -base64 32

# On Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object {[byte](Get-Random -Maximum 256)}))
```

**Save the output as your JWT_SECRET**

### Production .env File
```env
NODE_ENV=production
PORT=5000

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/cat-cafe?retryWrites=true&w=majority

# Authentication
JWT_SECRET=<PASTE_GENERATED_SECRET_HERE>
JWT_REFRESH_SECRET=<ANOTHER_STRONG_SECRET>
COOKIE_EXPIRES_DAYS=7

# Rate Limiting
RATE_LIMIT_WINDOW_MS=15000
RATE_LIMIT_MAX_REQUESTS=5

# CORS
CORS_ORIGIN=https://yourdomain.com

# Email (optional, for password reset)
SENDGRID_API_KEY=<YOUR_API_KEY>
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
```

---

## Step 2: Build & Test

### Install Dependencies
```bash
npm install --production
```

### Run Tests
```bash
# Syntax check
node -c server.js
node -c public/script.js

# Start and test
npm start
# Visit http://localhost:5000
# Test all endpoints
```

---

## Step 3: Server Configuration

### Nginx Reverse Proxy (Recommended)

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/ssl/certs/your_cert.crt;
    ssl_certificate_key /etc/ssl/private/your_key.key;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Cookies
        proxy_cookie_flags ~ secure httponly samesite=strict;
    }
}
```

### Using PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Create ecosystem.config.js
echo 'module.exports = {
  apps: [{
    name: "cat-cafe",
    script: "./server.js",
    instances: "max",
    exec_mode: "cluster",
    env: {
      NODE_ENV: "production",
      PORT: 5000
    },
    error_file: "./logs/error.log",
    out_file: "./logs/output.log"
  }]
}' > ecosystem.config.js

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

## Step 4: Database Setup

### MongoDB Atlas Configuration

1. **Create Cluster:**
   - Go to MongoDB Atlas
   - Create new project
   - Create M0 (free) or M1 (paid) cluster

2. **Create Database User:**
   - Username: `production_user`
   - Password: Generate strong password
   - Database: `cat-cafe-prod`

3. **Whitelist IP Addresses:**
   - Add your server IP
   - Or allow 0.0.0.0/0 (less secure)

4. **Get Connection String:**
   ```
   mongodb+srv://production_user:password@cluster.mongodb.net/cat-cafe-prod?retryWrites=true&w=majority
   ```

---

## Step 5: Email Setup (Optional)

### SendGrid Integration

```bash
npm install @sendgrid/mail
```

Update server.js:

```javascript
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// In forgot-password endpoint:
async function sendResetEmail(email, resetLink) {
  const msg = {
    to: email,
    from: process.env.SENDGRID_FROM_EMAIL,
    subject: 'Скидання пароля - Cat Cafe',
    html: `
      <h2>Скидання пароля</h2>
      <p>Натисніть на посилання нижче для скидання пароля:</p>
      <a href="${resetLink}">Скидати пароль</a>
      <p>Посилання дійсне 1 годину.</p>
      <p>Якщо це не ви, ігноруйте це письмо.</p>
    `
  };
  
  try {
    await sgMail.send(msg);
    console.log('✅ Email sent to', email);
  } catch (err) {
    console.error('❌ Email error:', err);
  }
}

// Replace console.log in forgot-password:
// Instead of: console.log(`\n🔐 PASSWORD RESET LINK...\n`);
// Call: await sendResetEmail(user.email, resetLink);
```

---

## Step 6: SSL/HTTPS Certificate

### Using Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### Using Self-Signed Certificate (Testing)

```bash
# Generate
openssl req -x509 -newkey rsa:4096 -nodes -out cert.pem -keyout key.pem -days 365

# Use in Node.js
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('key.pem'),
  cert: fs.readFileSync('cert.pem')
};

https.createServer(options, app).listen(443);
```

---

## Step 7: Monitoring & Logging

### Application Logging

```javascript
// Add to server.js
const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

function log(message, level = 'info') {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${level.toUpperCase()}: ${message}`;
  
  console.log(logMessage);
  
  // Write to file
  const logFile = path.join(logsDir, `${level}.log`);
  fs.appendFileSync(logFile, logMessage + '\n');
}

// Use instead of console.log
log('Server started');
log('Auth error occurred', 'error');
```

### Health Check Endpoint

```javascript
// Add to server.js
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});
```

**Monitor with:**
```bash
curl http://yourdomain.com/health
```

---

## Step 8: Backup Strategy

### Database Backup

```bash
# Automatic backup script (backup.sh)
#!/bin/bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mongodump --uri "mongodb+srv://user:pass@cluster..." \
  --out "backup_$TIMESTAMP"

# Add to crontab (daily at 2 AM)
0 2 * * * /path/to/backup.sh
```

### File Backup

```bash
# Backup .env and important files
tar -czf backup_$(date +%Y%m%d).tar.gz .env server.js public/script.js

# Upload to cloud storage
# Example: AWS S3, Google Drive, Dropbox
```

---

## Step 9: Security Hardening

### Security Headers
```javascript
// Add to server.js
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
```

### HTTPS Enforcement
```javascript
// Redirect HTTP to HTTPS
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !req.secure) {
    return res.redirect(`https://${req.header('host')}${req.url}`);
  }
  next();
});
```

### CORS Hardening
```javascript
const corsOptions = {
  origin: process.env.CORS_ORIGIN.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
  maxAge: 3600
};
app.use(cors(corsOptions));
```

---

## Step 10: Performance Optimization

### Database Indexes
```javascript
// Ensure indexes are created
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });
reviewSchema.index({ userId: 1 });
reviewSchema.index({ date: -1 });
```

### Enable Compression
```bash
npm install compression
```

```javascript
const compression = require('compression');
app.use(compression());
```

### Caching Headers
```javascript
app.use((req, res, next) => {
  if (req.path.startsWith('/public/')) {
    res.set('Cache-Control', 'public, max-age=31536000');
  }
  next();
});
```

---

## Deployment Commands

### Deploy to VPS (via SSH)

```bash
# Connect to server
ssh user@yourdomain.com

# Clone repository
git clone https://github.com/your/repo.git
cd cat-cafe-complete

# Install dependencies
npm install --production

# Set up environment
nano .env
# (Paste production config)

# Create logs directory
mkdir -p logs

# Start with PM2
pm2 start ecosystem.config.js
pm2 logs

# Verify
curl http://localhost:5000/health
```

### Using Docker (Advanced)

```dockerfile
# Dockerfile
FROM node:24-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

EXPOSE 5000
ENV NODE_ENV=production

CMD ["node", "server.js"]
```

```bash
# Build
docker build -t cat-cafe .

# Run
docker run -d --name cat-cafe \
  -p 5000:5000 \
  -e NODE_ENV=production \
  -e MONGODB_URI=mongodb+srv://... \
  -e JWT_SECRET=... \
  cat-cafe
```

---

## Post-Deployment Verification

```bash
# Check server status
curl https://yourdomain.com/health

# Test auth endpoints
curl -X POST https://yourdomain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123"}'

# Check HTTPS certificate
openssl s_client -connect yourdomain.com:443

# Monitor logs
pm2 logs cat-cafe

# Check database
mongosh "mongodb+srv://user:pass@cluster..." --eval "db.users.find()"
```

---

## Monitoring Dashboard (Optional)

### Using Datadog / New Relic

```javascript
// Add to top of server.js
if (process.env.NODE_ENV === 'production') {
  require('newrelic'); // or const newrelic = require('newrelic');
}
```

Setup monitoring for:
- Uptime
- Response times
- Error rates
- Database performance
- Memory usage

---

## Rollback Procedure

If something goes wrong:

```bash
# Stop current version
pm2 stop cat-cafe
pm2 delete cat-cafe

# Go back to previous version
git checkout HEAD~1

# Restart
npm install
pm2 start ecosystem.config.js

# Check logs
pm2 logs
```

---

## Monthly Maintenance

- [ ] Review logs for errors
- [ ] Check database performance
- [ ] Update dependencies
- [ ] Verify backups
- [ ] Monitor server resources
- [ ] Test password reset emails
- [ ] Check SSL certificate expiry
- [ ] Review rate limiting metrics
- [ ] Update security patches

---

## Support

**Issues?**
1. Check logs: `pm2 logs`
2. Restart service: `pm2 restart all`
3. Check database: Verify MongoDB connection
4. Review error logs: `tail -f logs/error.log`

**On-call Emergency:**
```bash
pm2 monit  # Real-time monitoring
pm2 describe  # Service details
```

---

## Success Checklist

- [ ] Server runs without errors
- [ ] HTTPS certificate valid
- [ ] Database connected
- [ ] Auth endpoints working
- [ ] Rate limiting active
- [ ] Emails sending (if configured)
- [ ] Backups scheduled
- [ ] Monitoring active
- [ ] Security headers set
- [ ] Performance acceptable

---

**Deployment Complete!** 🚀

Your Cat Cafe Website is now live in production! 🎉
