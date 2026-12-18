# Cognifyz Task 2 - Inline Styles, Basic Interaction & Server-Side Validation

Express + EJS app with a multi-field registration form.

## Run
1. `npm install`
2. `npm start`
3. Open http://localhost:3000

## What it covers
- Complex form: text, email, tel, date, radio, checkbox group, select, password, range slider, textarea, terms
- Inline styles: `<style>` block in the header partial plus `style=""` attributes
- Inline JavaScript: live validation, password strength meter, show/hide password, character counter, live rating, table search
- Server-side validation (`validate()` in server.js) - runs even if JavaScript is bypassed
- Temporary storage: in-memory array (resets when the server restarts); passwords are validated but never stored

## Routes
- GET  /                 registration form
- POST /submit           validate + store
- GET  /submissions      stored entries (search + delete)
- POST /delete/:id       remove an entry
- GET  /api/submissions  JSON view of stored data
