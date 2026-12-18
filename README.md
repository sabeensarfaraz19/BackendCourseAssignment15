# Authentication System (Student Portal API)

A REST API built with **Node.js, Express and MongoDB** for student registration and login. It uses JWT authentication, role-based access (student / admin), profile-image upload to Cloudinary, and a welcome email on sign-up.

## Features

- Student registration with a profile image (JPG/PNG, max 2 MB) uploaded to Cloudinary
- Password hashing with **bcrypt** (10 salt rounds)
- Login with **JWT** (expires in 15 minutes)
- Protected routes via `Authorization: Bearer <token>`
- **Role-based access**: `student` and `admin`
- Input validation with **express-validator**
- Security middleware: **helmet**, **CORS** (`http://localhost:3000`), login **rate limiting** (5 attempts / 15 min)
- Welcome email via **Nodemailer** (Gmail)

## Tech stack

Node.js, Express 5, MongoDB + Mongoose, JWT, bcrypt, Multer, Cloudinary, Nodemailer, express-validator, helmet, cors, express-rate-limit.

## Project structure

```
Authentication System/
├── server.js                 # entry point (loads .env, connects DB, starts server)
└── src/
    ├── app.js                # middleware + route mounting
    ├── config/               # db, cloudinary, mailer, uploadToCloudinary
    ├── controllers/          # auth, student, admin
    ├── middlewares/          # auth (JWT), role, validation, upload (multer), error handler
    ├── models/studentModel.js
    ├── routes/               # auth, student, admin
    └── scripts/createAdmin.js
```

## Setup

```bash
npm install
cp .env.example .env     # then fill in your own values
npm run dev              # or: npm start
```

### Environment variables (`.env`)

| Variable | Purpose |
|---|---|
| `PORT` | Port the server listens on |
| `MONGO_URL` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign tokens |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail address and app password for the welcome email |

### Creating an admin

Register a normal account first, set its email in `src/scripts/createAdmin.js`, then run:

```bash
node src/scripts/createAdmin.js
```

## API overview

Base URL: `http://localhost:<PORT>`

| # | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| 1 | POST | `/api/auth/register` | Public | Register a student (form-data with image) |
| 2 | POST | `/api/auth/login` | Public | Login and receive a JWT (rate limited) |
| 3 | GET | `/api/student/profile` | Student/Admin (token) | Get own profile |
| 4 | PATCH | `/api/student/profile-image` | Student/Admin (token) | Replace own profile image |
| 5 | GET | `/api/admin/students` | Admin only | List all students |
| 6 | DELETE | `/api/admin/student:id` | Admin only | Delete a student (see Known issues) |

---

## API testing results

Every endpoint was tested with success and failure cases. Each screenshot shows the request, status code and response body.

### 1. Register — `POST /api/auth/register`

**Body type:** `form-data` — `name`, `email`, `password` (min 8 chars), `course`, `profileImage` (file: JPG/PNG, max 2 MB)

| Case | Expected | Result |
|---|---|---|
| Valid data + image | 201 | **201** |
| Email already registered | 409 | **409** |
| Invalid name/email/password/course | 400 | **400** |
| No image | 400 | **400** |
| Non-image file (.txt) | 400 | **400** |
| Image over 2 MB | 413 | **413** |

**Success (201)**

![Register success](docs/screenshots/01-register-success.png)

**Duplicate email (409)**

![Register duplicate](docs/screenshots/02-register-duplicate.png)

**Validation errors (400)**

![Register validation errors](docs/screenshots/03-register-validation.png)

**Missing image (400)**

![Register no image](docs/screenshots/04-register-no-image.png)

**Wrong file type (400)**

![Register wrong file type](docs/screenshots/05-register-wrong-type.png)

**File too large (413)**

![Register file too large](docs/screenshots/06-register-too-large.png)

### 2. Login — `POST /api/auth/login`

**Body (JSON):** `{ "email": "...", "password": "..." }`. Returns a JWT valid for 15 minutes; send it as `Authorization: Bearer <token>` on protected routes.

**Success (200)**

![Login success](docs/screenshots/07-login-success.png)

**Wrong password (401)** — the same generic message is returned for an unknown email, so it does not reveal which accounts exist.

![Login wrong password](docs/screenshots/08-login-wrong-password.png)

**Rate limit (429)** — only 5 login attempts are allowed per 15 minutes.

![Login rate limit](docs/screenshots/19-login-rate-limit.png)

### 3. Get profile — `GET /api/student/profile`

**Header:** `Authorization: Bearer <token>`

**Success (200)**

![Profile success](docs/screenshots/09-profile-success.png)

**No token (401)**

![Profile no token](docs/screenshots/10-profile-no-token.png)

**Invalid token (401)**

![Profile invalid token](docs/screenshots/11-profile-invalid-token.png)

### 4. Update profile image — `PATCH /api/student/profile-image`

**Header:** `Authorization: Bearer <token>` — **Body:** `form-data`, key `profileImage` (file)

**Success (200)**

![Profile image updated](docs/screenshots/12-profile-image-update.png)

**No file (400)**

![Profile image no file](docs/screenshots/13-profile-image-no-file.png)

### 5. Admin — list students — `GET /api/admin/students`

**Header:** `Authorization: Bearer <admin token>`

**Student token (403 Forbidden)**

![Admin route forbidden for student](docs/screenshots/14-admin-forbidden.png)

**Admin login**

![Admin login](docs/screenshots/15-admin-login.png)

**Admin token (200)**

![Admin list students](docs/screenshots/16-admin-list-students.png)

### 6. Admin — delete student — `DELETE /api/admin/student:id`

**Header:** `Authorization: Bearer <admin token>`

**Current result (500)** — see Known issues below.

![Admin delete returns 500](docs/screenshots/17-admin-delete-500.png)

**Using `/student/:id` (404)** — the route is currently defined without the slash.

![Admin delete REST style 404](docs/screenshots/18-admin-delete-404.png)

---

## Known issues found during testing

1. **Delete student returns 500.** `admin.controller.js` calls `findByByIdAndDelete` (typo). Use `findByIdAndDelete`.
2. **Delete route path.** `admin.routes.js` defines `"/student:id"`. Use `"/student/:id"`.
3. **Wrong student count.** `totalStudents` is `studentModel.length + 1`; it should be `students.length`.
4. **Password hash exposed.** `GET /api/student/profile` returns the hashed password. Add `.select("-password")`.
5. **Profile "not found" response** returns `success: true` with status 401 in `student.controller.js`; it should be `success: false` with 404.
6. **Rate limiter** counts successful logins too; consider `skipSuccessfulRequests: true`.

## How these tests were run

The project was run locally and every request above was sent to it with an HTTP client. Two things differ from a production setup: a local MongoDB-compatible database was used instead of the project's cloud database, and Cloudinary and Gmail were replaced with test stubs, so image URLs in the screenshots are placeholders and no real email was sent. To reproduce the tests in **Postman**, import `docs/Authentication_System.postman_collection.json`, set the `baseUrl` variable, and run the requests in order.
