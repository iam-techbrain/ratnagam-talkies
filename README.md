# Ratnagam Talkies

The portfolio and Studio Admin run on standard Next.js with a MySQL database. The upload directory holds images added through the dashboard. The bundled artwork, starter projects, and website copy are included.

## Deploy on Hostinger hPanel

1. In **Websites**, choose **Create site → Web App → Upload your files** and select this ZIP. Use the **Next.js** preset, **Node.js 22 or 24**, and **npm**. The project root contains `package.json`. Use `npm run build` and the preset's Next.js server startup. For a VPS or direct Node.js setup, run `npm ci`, `npm run build`, and `npm start`.
2. Create a MySQL database and assign a database user in hPanel. Open phpMyAdmin, select that database, and import `db/schema.sql`. The SQL can be imported again without overwriting existing rows.
3. In the web app's **Environment Variables**, add the following values and deploy or redeploy.

| Variable | Value |
| --- | --- |
| `DB_HOST` | `127.0.0.1` for the database on the same Hostinger server |
| `DB_PORT` | `3306` unless your database uses a different port |
| `DB_USER` | The full hPanel MySQL username, including its account prefix |
| `DB_PASSWORD` | The MySQL user's password |
| `DB_NAME` | The full hPanel MySQL database name, including its account prefix |
| `SITE_ORIGIN` | The exact public URL origin, such as `https://example.com`. Use the temporary domain during testing, then update this value when you switch domains. |
| `PORTFOLIO_STARTER_PASSWORD` | A unique 12–128 character password you set for first sign-in |
| `UPLOAD_DIR` | An absolute, writable path in your hosting account outside `hbuilds` and `public_html`, such as `/home/u123456789/ratnagam-talkies-uploads`. Replace the example account name with your own. The app creates the folder if its parent is writable. |

4. Open `/admin`. Sign in as `admin` using the starter password and choose a new password when prompted. The new password and session data are stored in MySQL. Once you have changed the password, you can remove `PORTFOLIO_STARTER_PASSWORD` from the deployment settings. Changing this variable later does not reset an existing password.
5. Publish a test project or service image and check it on the public page. Keep `UPLOAD_DIR` pointed to the same folder on future deployments. Back up that folder and the database together.

[Hostinger web app deployment](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) · [Hostinger MySQL connection](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)

## Run locally

Use Node.js 22.13 or newer and a running MySQL server. Create a local database and import `db/schema.sql`. Copy `.env.example` to `.env.local` and fill in the database credentials and starter password. Set `SITE_ORIGIN` to the address you actually open, including the port. Local uploads default to the ignored `uploads/` directory.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. To test the production build locally, run `npm run build` followed by `npm start`.

The attached project ZIP contained the bundled site and an empty local portfolio database. Content edited separately on a live Cloudflare site would need to be exported with its images and imported before switching production traffic.
