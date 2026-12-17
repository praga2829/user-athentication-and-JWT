# User Authentication & JWT — Simple Project

A beginner-friendly Express project for Task 7.

## Features
- Register and login endpoints.
- Passwords are hashed with `bcryptjs` before saving.
- JWT is signed and placed in an HTTP-only cookie.
- Protected `/api/goals` routes verify the JWT.
- Users can see and manage only their own goals.
- Login is limited to 5 attempts per 15 minutes.
- A small security-check script tests missing, valid and forged tokens.
- Postman collection is included.

> `bcryptjs` uses the bcrypt password-hashing algorithm and avoids native build problems on Windows. This starter project stores demo data in local JSON files (`data/users.json` and `data/goals.json`) so it can run without installing a database. For production, use a real database and HTTPS.

## Requirements
- Node.js 18 or newer
- Internet connection for the first dependency installation

## Run on Windows

1. Extract the ZIP file.
2. Open the extracted `user-auth-jwt-project` folder.
3. Click the folder address bar, type `cmd`, and press Enter.
4. Run:

   ```bash
   npm install
   ```

5. Create your environment file:
   - Copy `.env.example`
   - Paste it in the same folder
   - Rename the copied file to `.env`
   - Open `.env` and replace `replace_this_with_a_long_random_secret` with a long private value (at least 24 characters).

   Example:
   ```env
   PORT=3000
   JWT_SECRET=my_private_secret_key_123456789
   JWT_EXPIRES_IN=1h
   ```

6. Start the project:

   ```bash
   npm start
   ```

7. Open this in Chrome:

   `http://localhost:3000`

8. Register an account, then add a goal. Log out and log in again to test it.

Keep the terminal open while using the app. Press `Ctrl + C` in the terminal to stop the server.

## Test the security features

Keep the server running. Open a second Command Prompt in the project folder and run:

```bash
npm run check
```

The script checks:
1. Registration works.
2. A protected route rejects a request without a token.
3. A valid JWT can access a protected route.
4. A forged token is rejected.
5. A wrong password is rejected.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and issue JWT |
| POST | `/api/auth/logout` | Clear login cookie |
| GET | `/api/auth/me` | Get current logged-in user |
| GET | `/api/goals` | Get the logged-in user's goals |
| POST | `/api/goals` | Add a goal |
| PATCH | `/api/goals/:id` | Mark a goal complete/incomplete |
| DELETE | `/api/goals/:id` | Delete a goal |
| GET | `/api/health` | Check server status |

## Postman

1. Open Postman.
2. Click **Import**.
3. Select `postman/Authentication-JWT.postman_collection.json`.
4. Run Register, then Login.
5. Copy the `token` from the response and paste it into the collection variable `token` (or use the browser UI, which uses the HTTP-only cookie automatically).

## Important notes
- Do not upload your `.env` file or real user data to GitHub.
- The JSON files are for a small learning demo, not production or multiple-server deployment.
- Use HTTPS and a production database before deploying publicly.
