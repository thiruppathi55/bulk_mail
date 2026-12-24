# Bulk Mail App

**Author:** Thiruppathi Selvam
**Course:** Error Makes Clever — Full Stack Bootcamp B25

A full-stack app to send one email to many recipients at the same time,
and see the history of emails sent.

## Tech Stack
- **Frontend:** React (form with validation, success/failure messages, history view)
- **Backend:** Node.js + Express API
- **Email:** Nodemailer (SMTP)
- **Database:** MongoDB with Mongoose (stores subject, body, recipients, status)

## Features
- Enter multiple recipients (one per line or comma separated)
- Subject and message body with frontend + backend validation
- Success, failure and demo-mode messages
- Email history stored in MongoDB and shown in the UI (`GET /api/history`)
- Demo mode: if SMTP/MongoDB are not configured, the app still runs and
  clearly says it is in demo mode instead of crashing

## Project Structure
```
server.js            Express backend API
models/EmailRecord.js  Mongoose model
src/App.jsx          React frontend source
index.html           Standalone React page (open directly in browser)
.env.example         Sample environment variables (no real credentials)
```

## How to Run

1. Install packages:
   ```
   npm install
   ```
2. (Optional, for real email + database) copy `.env.example` to `.env`
   and fill your MongoDB URI and SMTP details.
   Without this step the app runs in demo mode.
3. Start the backend:
   ```
   npm start
   ```
   Server runs on http://localhost:5000
4. Open the frontend: just open `index.html` in a browser.
   (For Vite development, rename `index.vite.html` to `index.html` and run `npm run dev`.)

## API Endpoints
- `POST /api/send-bulk-mail` — body: `{ recipients: [...], subject, body }`
- `GET /api/history` — latest 20 email records
- `GET /api/health` — server status (demo mode / MongoDB)
