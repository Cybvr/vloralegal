# Vlora Legal visa and permit checklist

A client answers a few questions and gets a dashboard with their document checklist. Staff track each client's documents and send reminders on WhatsApp.

## Run it

    node dev.mjs

Put `SITE_PASSWORD="your password"` in a file called `.env.local` (Git ignores it), then open http://localhost:8000. There is nothing to install or build. The site is hosted on Vercel: `vercel.json` serves `/admin` and `middleware.js` handles the login.

## Pages

- `/` is the visa checklist.
- `/dashboard` is the client's checklist and progress, shown after the form.
- `/dashboard/profile` is where clients edit their details.
- `/dashboard/documents` is where clients upload documents.
- `/admin` is the admin home, with an overview of entries.
- `/admin/entries` lists every entry.
- `/admin/settings` sets the firm's WhatsApp number. Entries and settings are saved in that browser only.

## Password

On Vercel the whole site sits behind a login page (`middleware.js`). Set `SITE_PASSWORD` in the Vercel project settings, then redeploy. A login lasts 30 days, or until the person presses Log out. Logging out does not clear answers or files saved in that browser. Changing the password signs everyone out. Without `SITE_PASSWORD` the site stays closed. To make the site public, delete `middleware.js` and redeploy. Other hosts and local previews do not ask for a password.

## Files


- `index.html`: header, footer and page frame
- `styles.css`: colors, fonts and layout
- `app.js`: questions, document lists, client list and WhatsApp messages
- `store.js`: saving
- `middleware.js`: login page and password check on Vercel

## Limits

- The client list is saved in one browser and is not shared between devices.
- `/admin` uses the same password as the rest of the site. Give staff their own login before connecting a shared database.
- Uploaded documents stay in the client's own browser. They are not sent to the law firm.
- WhatsApp messages open ready to send. Nothing is sent automatically.

## Document lists

Checked on 1 January 2027. A lawyer should confirm them before clients use the app.

- Permits: https://e-albania.al/assets/services/DPPSH/15146_LU_Documets.pdf
- Company registration: https://qkb.gov.al/?p=12920
- Self-employed and investor permits also list the immigration payment slip, a related diploma and a bank statement of at least €5,000. These came from the law firm, not the official list.
- Visa D shows on every permit when the client's nationality is not in `VISA_FREE` in `app.js`. That list was put together on 2 January 2027 from web searches, not from the official list (Annex 3 of Council of Ministers Decision 858/2021). A lawyer should check it against the official list. Kazakhstan's exemption ends on 17 January 2027, and the 2026 exemption for Qatar and Saudi Arabia has ended, so all three show Visa D.
- Sole trader registration: no official list found, so the app says the lawyer will confirm it.
