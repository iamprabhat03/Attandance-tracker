# CampusTrack

A personal college attendance manager built with React, Vite, Firebase Authentication, Firestore and Vite PWA.

## Features
- Email/password registration, sign-in and password reset
- User-scoped Firestore attendance and timetable records
- Nine predefined subjects (five main, four other)
- Subject-wise and overall attendance percentages
- Configurable attendance target and alerts
- Lecture add/edit/delete, date lookup and subject history
- Monthly reports and exam attendance what-if calculator
- JSON backup and restore
- Installable PWA

## 1. Firebase setup
1. Create a project at https://console.firebase.google.com/
2. Add a Web app in Project settings and copy its configuration.
3. Authentication → Sign-in method → enable **Email/Password**.
4. Firestore Database → Create database.
5. Open Firestore Rules and publish the contents of `firestore.rules`.
6. In the project root, copy `.env.example` to `.env` and fill in the Firebase web app values.

Example `.env`:
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Firebase web config is intended to be included in browser apps; Firestore Security Rules are what protect user data. Never put service-account private keys in this project or in GitHub.

## 2. Run locally
Install Node.js (LTS), then:
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## 3. Deploy with GitHub + Vercel
1. Create a new **private** GitHub repository named `campustrack`.
2. Upload the project files (not `node_modules`, `dist`, or `.env`).
3. In Vercel, choose **Add New → Project**, import the GitHub repository.
4. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
5. In Vercel Project → Settings → Environment Variables, add all six `VITE_FIREBASE_...` values from `.env`.
6. Redeploy after adding environment variables.
7. In Firebase Authentication → Settings → Authorized domains, add your Vercel domain (e.g. `campustrack-yourname.vercel.app`).

## 4. Security notes
- `firestore.rules` allows an authenticated user to access only their own `/users/{uid}/...` documents.
- Do not weaken these rules to public read/write.
- Firebase browser config is not a password. Never commit `.env`, private keys, or service-account credentials.
- The app uses Firebase Authentication for real sign-in. Passwords are handled by Firebase, not stored in Firestore.
- Consider enabling Firebase App Check and setting billing/usage alerts before public distribution.

## 5. PWA
After deployment over HTTPS, open the site in Chrome on Android and use browser menu → **Install app** or **Add to Home screen**.
