# Study Shelf

Study Shelf is a React + Vite reading and study product for PCM, PCB,
Commerce, and Humanities learners. GitHub Pages or Firebase Hosting serves
the site; Firebase Authentication and Firestore provide sign-in, saved books,
and study progress.

## Features

- Public home, source library, book details, and product/legal pages.
- A daily cross-stream study question and an on-page focus/break timer with
  adjustable session lengths.
- A searchable resource catalog with JEE/NEET filters, saved titles, and
  reference-book edition/preview searches through Google Books.
- Official CBSE sample papers and exam archives, plus links to open-textbook
  libraries for science, mathematics, commerce, and humanities.
- A login-only study library with curated source links, plus a responsive
  protected workspace with saved books and study progress.
- Firebase email/password and Google sign-in.
- Owner-scoped Firestore profiles, saved books, and study progress.
- Automatic GitHub Pages deployment from the `main` branch.

Study Shelf links to books and learning resources at their providers; it does
not host or accept PDF uploads.
Commercial reference-book entries help locate legitimate editions and available
previews; Study Shelf does not link to unauthorized copies.
The local `MATHS/` folder is excluded from GitHub Pages; its PDFs are not
published.

The public catalog links to lawful open libraries, official exam resources,
and legitimate edition/preview searches. It does not redistribute commercial
books or third-party scans.

## Run locally

1. Install Node.js 20 or newer and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Firebase Web app
   configuration to use sign-in and cloud sync. The public catalog can also
   run without Firebase in guest mode.
3. Run `npm run dev`.

Never put Firebase Admin credentials, service-account JSON, private keys,
passwords, or access tokens in this client application.

## Publish on GitHub Pages

1. Push this repository to GitHub. The included workflow deploys on every push
   to `main`; you can also run it from
   [Actions](https://github.com/tanush-saha/project-gamma/actions/workflows/deploy-pages.yml)
   with **Run workflow**.
2. Open [Settings → Pages](https://github.com/tanush-saha/project-gamma/settings/pages)
   and set **Build and deployment → Source** to **GitHub Actions**.
3. If you want sign-in and cloud sync, add the Firebase Web app values below
   under **Settings → Secrets and variables → Actions**. The workflow accepts
   either repository variables or secrets. These values are optional for the
   public catalog; without them, the site runs in guest mode.
4. After the workflow succeeds, open the Pages URL shown in the deployment
   job. For Firebase sign-in, add that site's hostname (without `https://` or
   a path) to Firebase Authentication → Settings → Authorized domains.

| Actions variable or secret | Required for accounts |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Yes |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes |
| `VITE_FIREBASE_PROJECT_ID` | Yes |
| `VITE_FIREBASE_APP_ID` | Yes |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | No |
| `VITE_FIREBASE_MEASUREMENT_ID` | No |

The workflow builds the site with the correct repository or user-site base
path, then creates the `404.html` fallback needed for React Router routes.
For detailed Firebase setup, troubleshooting, local preview, and rules
deployment, see [SETUP.md](./SETUP.md). Firebase Web app configuration is
embedded in the public browser bundle by design; never add Admin credentials
or service-account keys.

## Firebase Hosting (alternative)

To serve the app from Firebase Hosting instead, configure `.env.local`, run
`npm run build`, then deploy only Hosting with the Firebase CLI. This root-path
build is separate from the GitHub Pages build:

```powershell
npm run build
npx firebase-tools deploy --only hosting
```

Firebase Authentication and Firestore still need to be configured for account
features; deploying only Hosting does not deploy Firestore rules. Deploy those
rules once as described in [SETUP.md](./SETUP.md). The same Firebase project
and configuration can serve both Hosting and GitHub Pages.
