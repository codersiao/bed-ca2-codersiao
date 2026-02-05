# Starter Repository for Assignment  
## Express.js + MySQL RESTful API  
### Wellness Challenge, Pets, Shop & Badge System

This repository contains a backend RESTful API built using **Express.js** and **MySQL**.  
The system supports a gamified wellness platform where users can complete challenges to earn points, adopt and manage pets, purchase items from a shop, and earn badges based on achievements.

---

## Project Demonstrates

- RESTful API design and routing
- Middleware chaining using `next()` for validation and business logic
- Secure authentication using **JWT** and **bcrypt**
- Secure database access using `.env`
- Relational database design with foreign key relationships
- Role-based access control (Admin vs User)
- API testing using **Postman / Thunder Client**

---

## Folder Structure
project-root/
│
├── src/
│ ├── controllers/ # Request handling & business logic
│ ├── routes/ # API route definitions
│ ├── models/ # SQL queries & database logic
│ ├── middlewares/ # JWT, bcrypt & validation middleware
│ ├── services/ # Shared services (database connection)
│ ├── config/ # Database schema & seed scripts
│ └── screenshots/ # API testing screenshots (Postman)
│
├── public/ # Frontend files (HTML, CSS, JS)
│ ├── css/ # Stylesheets
│ ├── js/ # Frontend JavaScript
│ └── *.html # Frontend pages
│
├── index.js # Server entry point
├── package.json
├── .env # Environment variables (not committed)
└── README.md


---

## Technologies Used

- Node.js
- Express.js
- MySQL
- mysql2
- jsonwebtoken (JWT)
- bcrypt
- dotenv
- nodemon
- Postman / Thunder Client

---

## Prerequisites

- Node.js (v14 or higher)
- npm
- MySQL Server
- Postman or Thunder Client

---

## Clone the Repository

1. Open **Visual Studio Code (VSCode)**.
2. Open the terminal (`View` → `Terminal`).
3. Run:

```bash
git clone https://github.com/ST0503-BED/bed-ca2-codersiao.git
cd wellness-challenge-app


## Installing Dependencies 
npm install


Setting Up Environment Variables (.env)

Create a .env file in the project root directory.

Copy and paste the following configuration:

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_database_password
DB_DATABASE=wellness_system
JWT_SECRET_KEY=your_secret_key
JWT_EXPIRES_IN=1h
JWT_ALGORITHM=HS256


---

## 🗄️ Database Tables Created

The following tables are created during database initialization:

- **users** – User accounts and roles  
- **challenges** – Wellness challenges  
- **completions** – Challenge completion records  
- **pets** – User-owned pets and progression  
- **shop_items** – Items available in the pet shop  
- **user_purchases** – Purchase history  
- **inventory** – User-owned shop items  
- **badges** – Badge definitions  
- **user_badges** – Badges earned by users  
- **reviews** – User reviews for completed challenges  

---

## 🚀 Running the Server

### Development Mode (Auto-restart)

```bash
npm run dev


🌐 Base Routing

All API routes are prefixed with:

/api

Available Base Paths

/api/users

/api/player

/api/challenges

/api/completions

/api/pets

/api/shop

/api/inventory

/api/badges

Health Check

GET / → Returns "Server running"

📊 API Endpoints (Exact Routes)
Users (/api/users)

POST /login

POST /register

GET / (Admin only)

GET /:user_id (Admin only)

POST / (Admin only)

PUT /:user_id

DELETE /:user_id

Player (/api/player)

GET /me

PUT /me

DELETE /me

GET /points

POST /points

Challenges (/api/challenges)

GET /

GET /:challenge_id

POST /

PUT /:challenge_id

DELETE /:challenge_id

DELETE /admin/:challenge_id

Completions & Reviews (/api/completions)

POST /

GET /my

POST /:completion_id/review

PUT /review/:review_id

DELETE /review/:review_id

Pets (/api/pets)

GET /species

POST /adopt

GET /my

PUT /:petId/rename

POST /upgrade/:pet_id

POST /:petId/add-exp

DELETE /:petId/release

Shop (/api/shop)

GET /

POST /buy

Inventory (/api/inventory)

GET /

POST /use

Badges (/api/badges)

GET /

GET /:id

GET /user/my-badges

GET /progress

🔗 Middleware Chaining

Middleware is chained to separate responsibilities and improve code maintainability:

JWT verification

Input validation

Ownership and permission checks

Business logic execution

Response handling

Middleware Usage Examples

Challenge completion workflow

Pet adoption and upgrades

Shop purchases

Badge eligibility checks and awarding

❗ Error Handling

Standard HTTP response codes are used:

400 – Invalid input

401 – Unauthorized access

403 – Forbidden action

404 – Resource not found

500 – Server or database error

All errors return structured JSON responses for consistency.