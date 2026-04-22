# 🚀 Deployment Guide — Moo你會拼音

## Live URL
https://project-6e015cc4-9f03-45d2-9a0.web.app

## Firebase Console
https://console.firebase.google.com/project/project-6e015cc4-9f03-45d2-9a0/overview

---

## Prerequisites
- **Node.js** (v24+)
- **Firebase CLI** — install with: `npm install -g firebase-tools`
- Logged in: `firebase login`

---

## Deploy Updated Code (2 commands)

```powershell
npm run build
firebase deploy --only hosting
```

That's it! Your changes will be live within seconds.

---

## Deploy Firestore Security Rules

If you update `firestore.rules`:

```powershell
firebase deploy --only firestore:rules
```

---

## Deploy Everything At Once

```powershell
npm run build
firebase deploy
```

---

## First-Time Setup (Already Done ✅)

These steps were completed on 2026-04-21:

### 1. Install Firebase CLI
```powershell
npm install -g firebase-tools
```

### 2. Login
```powershell
firebase login
```

### 3. Project Config Files

**`firebase.json`** — Hosting configuration:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

**`.firebaserc`** — Project link:
```json
{
  "projects": {
    "default": "project-6e015cc4-9f03-45d2-9a0"
  }
}
```

### 4. Build & Deploy
```powershell
npm install
npm run build
firebase deploy --only hosting
firebase deploy --only firestore:rules
```

---

## Firebase Console Setup

### Authentication
1. **Build → Authentication → Get Started**
2. Enable **Google** sign-in provider
3. Set support email
4. Verify **Authorized domains** includes:
   - `project-6e015cc4-9f03-45d2-9a0.web.app`
   - `project-6e015cc4-9f03-45d2-9a0.firebaseapp.com`

### Firestore
1. **Build → Firestore Database → Create database**
2. Choose region (e.g., `us-central1`)
3. Start in **production mode** (rules are already secured)

> **Note:** The app uses a custom Firestore database ID: `ai-studio-f5359d1d-44e3-4081-be0f-385be0e58f64`.
> If you created a default database instead, update `firebase-applet-config.json` line 6 to match.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `firebase: command not found` | Run `npm install -g firebase-tools` |
| Build fails | Run `npm install` first |
| Google sign-in doesn't work | Enable Google provider in Firebase Console → Authentication |
| Firestore permission denied | Deploy rules: `firebase deploy --only firestore:rules` |
| Changes not showing | Hard refresh with `Ctrl+Shift+R` (browser caches aggressively) |
