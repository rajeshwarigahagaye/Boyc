# BOYC Quick Start Checklist

Get up and running in 5 minutes!

## ✅ Pre-flight Checklist

- [ ] Node.js v20.19+ installed
- [ ] MongoDB reachable using the backend `MONGODB_URI`
- [ ] Two terminal windows ready

## 🚀 Installation (2 minutes)

```bash
# Terminal 1 - Install dependencies
npm install
cd server && npm install && cd ..
```

## ⚙️ Configuration (30 seconds)

Create the backend environment file if you do not already have one:

```powershell
if (-not (Test-Path server\.env)) { Copy-Item server\.env.example server\.env }
```

Set `MONGODB_URI` and a private `JWT_SECRET` in `server/.env`. The frontend defaults to `http://localhost:5000/api`; create a frontend `.env` with `VITE_API_URL` only if the backend uses another URL. Device uploads use local disk during development when Cloudinary is not configured; configure Cloudinary for persistent production uploads. SMTP is required for password-reset emails.

## 🏃 Start the App (1 minute)

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```
Wait for: `🚀 Server running`

**Terminal 2 - Frontend:**
```bash
npm run dev
```
Wait for: `Local: http://localhost:5173/`

Without Cloudinary, development poster uploads are stored under `server/uploads/posters` and remain available across local restarts. This is a development fallback only; configure Cloudinary for deployment. Without SMTP, password-reset emails cannot be sent.

## 🎉 You're Ready!

Open **http://localhost:5173** in your browser.

## 🎬 First Steps

1. Click **Login** → **Register**
2. Create account (username, email, password)
3. Click **Add Review** to add your first movie
4. View all reviews in **Library**
5. Customize colors in **Settings**

## 🆘 Quick Fixes

**MongoDB not reachable?**
```bash
# Windows: Check Services app for "MongoDB Server"
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```
For a hosted database, check the `MONGODB_URI` and the provider's network access settings.

**Port 5000 in use?**
- Change `PORT=5001` in `server/.env`
- Update `VITE_API_URL=http://localhost:5001/api` in `.env`

**Need detailed help?**
- See [SETUP.md](SETUP.md) for detailed instructions
- See [README.md](README.md) for project overview
- See [API_INTEGRATION.md](API_INTEGRATION.md) for technical details

---

**That's it! You're all set to start reviewing movies! 🎬🍿**
