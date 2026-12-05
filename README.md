# MoonHub

MoonHub is a static frontend with an optional Express API for Supabase authentication, Paystack wallet funding, and VTpass services.

## Start the API

1. Install Node.js 20 or newer from https://nodejs.org.
2. Open this folder in a terminal.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and add your private provider values.
5. Run `npm start`.
6. Open `http://localhost:3000/index.html`.

The API runs in demo mode when provider credentials are missing. Demo requests are acknowledged but are not real payments or service deliveries.

## Required provider setup

- Create a Supabase project and enable email/password authentication.
- Create database tables for `transactions` and `profiles` if you want server persistence.
- Create a Paystack account and use the secret key only in `.env`.
- Create a VTpass account and keep all VTpass keys on the server.

Never place secret keys in HTML, `script.js`, or any file committed to Git.
