<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:79833a4badfc9d49a36e08ef8b119227da240c0b6271cff0c560b4a229d42e33 -->

# CIT ProjectHub

CIT ProjectHub is an academic workspace for managing projects, reviewing submissions, and verifying student accounts. The React frontend and Laravel REST API are separate applications. Dashboard figures and activity come from MySQL.

| Role | Workspace access |
| --- | --- |
| Admin | Manage all projects and submissions, review student applications and student IDs, and view the student roster. |
| Teacher | Manage owned projects, review their submissions, and see the approved student roster. |
| Student | Register with a student ID image. After approval, browse projects, join discussions, and submit work or revisions. |

## Local setup

Requirements: PHP 8.2 or later with Composer 2 and the Laravel extensions (including PDO MySQL, XML, cURL, and mbstring), MySQL 8, and Node.js 20.19 or 22.12 and later with npm. The PHP SQLite extension is also needed for the default test configuration.

1. Create a dedicated MySQL database and user. Run these as a MySQL administrator and replace the example password.

   ```sql
   CREATE DATABASE projecthub CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   CREATE USER 'projecthub'@'localhost' IDENTIFIED BY 'replace-with-a-local-password';
   GRANT ALL PRIVILEGES ON projecthub.* TO 'projecthub'@'localhost';
   ```

2. Install and configure Laravel. Set the `DB_*` values in `backend/.env` before migrating.

   ```sh
   cd backend
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan migrate
   ```

3. Create staff accounts from the backend directory. The command prompts for the password.

   ```sh
   php artisan hub:create-staff admin admin@example.edu "CIT Administrator"
   php artisan hub:create-staff teacher teacher@example.edu "CIT Teacher"
   ```

   For a local demo, run `php artisan db:seed --class=DemoSeeder` instead. It creates MySQL records for all three roles. The demo seeder only runs in local and test environments.

4. Run the API and the mail worker in separate terminals from `backend/`.

   ```sh
   ./bin/dev-server
   # Separate terminal:
   php artisan queue:work --tries=3
   ```

5. In a third terminal, start React from the repository root.

   ```sh
   cd frontend
   npm ci
   cp .env.example .env
   ```

   If you ran the demo seeder, set `VITE_DEMO_ACCOUNTS=true` in `frontend/.env`. Run `npm run dev` and open [http://localhost:5173/](http://localhost:5173/). Vite forwards `/api` and `/sanctum` to the Laravel server at `127.0.0.1:8000`; set `HUB_API_TARGET` to override the development target.

## Email and storage

Local development writes mail to the Laravel log. To deliver through SMTP, set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, and `MAIL_FROM_ADDRESS` in `backend/.env`. Set `MAIL_SCHEME` to match the provider (for example, `smtps` for implicit TLS). Restart the API and queue worker after changing mail settings.

The platform sends verification decisions and relevant project and submission updates. The default database queue uses the same connection as the application so mail jobs and their associated records commit together. Files are kept in `backend/storage/app/private`. Make the directory writable by Laravel and include it in backups with the database.

## Build and deployment

Run `npm run build` from `frontend/` and serve `frontend/dist` with a fallback to `index.html` for client routes. Serve `/api/*` and `/sanctum/*` through Laravel on the same HTTPS origin as the frontend. Serve Laravel from `backend/public`. Set `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, and `APP_URL` to the public HTTPS origin. Configure PHP and the web server to accept uploads up to 10 MB plus request overhead (for example, a 12 MB request limit). Keep the Laravel worker supervised and keep demo sign-in disabled.

## Checks

```sh
cd backend
php artisan test
vendor/bin/pint --test
# Optional MySQL verification: create a separate disposable test database first.
DB_CONNECTION=mysql DB_DATABASE=projecthub_test php artisan test

cd ../frontend
npm run lint
npm run build
```

The Laravel tests cover access by role, private file downloads, verification decisions, notifications, comment pagination, and the submission revision flow.


<!-- /coderabbit-ai-generated:v1 -->