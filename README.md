# Vlora Legal client intake

A client answers a few questions, gets a document list and sends the answers to the law firm on WhatsApp. Staff track each client's documents and send reminders.

## Run it

    python3 -m http.server 8000

Open http://localhost:8000. There is nothing to install or build. Any static host works, such as Vercel or GitHub Pages.

## Pages

- `/` is the client form.
- `/#firm` is the staff client list. Save the firm's WhatsApp number there. It applies to that browser only.

## Files

- `index.html`: header, footer and page frame
- `styles.css`: colors, fonts and layout
- `app.js`: questions, document lists, client list and WhatsApp messages
- `store.js`: saving

## Limits

- The client list is saved in one browser and is not shared between devices.
- `/#firm` has no login. Add sign-in before connecting a shared database.
- There are no document uploads.
- WhatsApp messages open ready to send. Nothing is sent automatically.

## Document lists

Checked on 1 January 2027. A lawyer should confirm them before clients use the app.

- Permits: https://e-albania.al/assets/services/DPPSH/15146_LU_Documets.pdf
- Company registration: https://qkb.gov.al/?p=12920
- Sole trader registration: no official list found, so the app says the lawyer will confirm it.
