# QuickLab

QuickLab is a web application for reserving computer lab seats. It provides separate permissions for students, managers, and administrators.

## Local setup on Windows

1. Install Node.js 20.19.0 or later, start MongoDB locally, and open PowerShell in the folder containing `app.js`. QuickLab uses `mongodb://127.0.0.1:27017/quicklab` by default.
2. Install the project dependencies.

   ```powershell
   npm.cmd ci
   ```

3. For demo accounts and sample reservations, seed a fresh or disposable local database. **This clears existing users, labs, and reservations in the local `quicklab` database.** Skip this step if you already have data you want to keep.

   ```powershell
   node models/seed.js
   ```

4. Set a session secret and start the app in the same PowerShell window.

   ```powershell
   $env:SESSION_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
   node app.js
   ```

5. Open [QuickLab Login](http://localhost:3000/login) and sign in using an ID number.

## Seeded demo accounts

These credentials apply to accounts created by `models/seed.js`. Use them only for local testing. The spare student starts unlocked so you can demonstrate the lockout.

| Role | Account | Login ID | Demo password |
| --- | --- | --- | --- |
| Administrator | QuickLab Admin | `00000000` | `admin123` |
| Manager | QuickLab Manager | `12010001` | `manager123` |
| Student | Juan Dela Cruz | `12012345` | `Password123` |
| Student | Maria Santos | `12012346` | `Password123` |
| Student | Pedro Reyes | `12012347` | `Password123` |
| Student | Ana Garcia | `12012348` | `Password123` |
| Student | Carlos Mendoza | `12012349` | `Password123` |
| Student | Sofia Lim (hidden profile) | `12012350` | `Password123` |
| Student | Miguel Cruz | `12012351` | `Password123` |
| Student | Elena Torres | `12012352` | `Password123` |

## Demo pages

- Students start at `/mainmenu` to view labs and manage their own reservations.
- Managers start at `/managerMainMenu`. They can open **Manage Reservations** and **View Students**, where the student list is read-only.
- Administrators start at `/adminMainmenu`. They can open **Manage Users** to edit account details and **System Audit Logs** to view audit entries.
