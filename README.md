# विधानसभा प्रश्न एवं आश्वासन ट्रैकर — Netlify Deployment Guide

## Ye project kya hai
Original code mein `window.storage` API use ho raha tha, jo sirf Claude.ai
ke andar kaam karta hai. Ye version usi ki jagah **Firebase** (Google ka
free backend) use karta hai — taaki data sab users/devices ke beech
shared rahe (jaisa app khud kehta hai: "यह सभी उपयोगकर्ताओं को दिखेगा").

---

## Step 1 — Firebase project banayein (5 min, free)

1. https://console.firebase.google.com par jayein → **Add project**
2. Koi bhi naam de dein (jaise `vidhansabha-tracker`)
3. Project ban jaane ke baad, left menu mein **Build → Firestore Database**
   → **Create database** → **Start in production mode** → apne region
   (jaise `asia-south1` — Mumbai) mein banayein
4. Left menu mein **Build → Storage** → **Get started** → same tarike se
   setup karein (ye PDF files store karega)
5. Left menu mein gear icon → **Project settings** → neeche scroll karke
   **Your apps** → `</>` (Web) icon par click karein → app ka naam de kar
   register karein
6. Aapko ek `firebaseConfig` object dikhega jaisa ye:
   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "vidhansabha-tracker.firebaseapp.com",
     projectId: "vidhansabha-tracker",
     storageBucket: "vidhansabha-tracker.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123",
   };
   ```
   **Ye poora block copy kar lein.**

7. Is project ki `src/firebase.js` file kholein aur `YOUR_API_KEY` waali
   values ko upar copy ki hui asli values se replace kar dein.

### Security rules set karein (zaroori)
Firestore aur Storage dono default mein sabko access allow/deny kar
sakte hain — chunki ye internal office tool hai (login system nahi hai),
simple rules is tarah rakh sakte hain taaki sirf padhna-likhna chale:

**Firestore → Rules tab:**
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

**Storage → Rules tab:**
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

> ⚠️ Ye rules kisi ko bhi (jisko link pata ho) data padhne/likhne dete
> hain — office ke internal/private link ke liye theek hai, lekin agar
> aap chahte hain ki sirf authorized log hi access karein, to mujhe
> bataiyega, main login/password (Firebase Auth) add kar dunga.

---

## Step 2 — Local par test karein (optional par recommended)

Agar aapke paas Node.js install hai:
```bash
npm install
npm run dev
```
Browser mein `http://localhost:5173` khol kar dekh lein sab kaam kar raha hai.

---

## Step 3 — Netlify par deploy karein

**Sabse aasaan tarika (bina GitHub ke):**

1. Terminal mein project folder ke andar:
   ```bash
   npm install
   npm run build
   ```
   Ye ek `dist` folder banayega.

2. https://app.netlify.com par jayein → login/signup karein
3. **"Add new site" → "Deploy manually"**
4. `dist` folder ko seedha browser mein drag-and-drop kar dein
5. Bas — Netlify ek live URL de dega (jaise `random-name.netlify.app`)

**Behtar tarika (auto-updates ke liye, GitHub ke saath):**
1. Is poore folder ko ek GitHub repository mein push karein
2. Netlify → "Add new site" → "Import an existing project" → GitHub
   connect karein → apni repo select karein
3. Build command: `npm run build`, Publish directory: `dist`
   (ye `netlify.toml` mein already set hai, Netlify khud detect kar lega)
4. Deploy — ab jab bhi aap GitHub par code update karenge, Netlify khud
   naya version deploy kar dega

---

## Baad mein custom domain / naam badalna ho
Netlify dashboard → Site settings → Change site name — ya apna khud ka
domain bhi jod sakte hain (Domain settings).

---

## Agar koi step mein atken
Bas mujhe error message ya screenshot bhej dein, main step-by-step
sahi kar dunga.
