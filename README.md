# QuickLab

QuickLab is a web application for reserving computer lab seats. It provides separate permissions for students, managers, and administrators.

## Local setup on Windows

1. Open PowerShell in the project folder, where `app.js` is located. Make sure Node.js and a local MongoDB server are running or available. QuickLab uses `mongodb://127.0.0.1:27017/quicklab` by default.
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

| Role | Login ID | Demo password |
| --- | --- | --- |
| Administrator | `00000000` | `admin123` |
| Manager | `12010001` | `manager123` |
| Student | `12012345` | `password123` |
| Spare student for lockout testing | `12012346` | `password123` |

## Demo pages

- Students and Managers start at [the main menu](http://localhost:3000/mainmenu).
- Managers can open [Manage Reservations](http://localhost:3000/manager/reservations).
- Administrators can open [the Admin menu](http://localhost:3000/adminMainmenu) and [System Audit Logs](http://localhost:3000/admin/logs).
