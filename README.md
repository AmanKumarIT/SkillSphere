# SkillSphere

<p align="center">
  <h1 align="center">🌐 SkillSphere</h1>
  <p align="center">
    <strong>A Production-Grade AI-Powered Hyperlocal Freelance Marketplace</strong>
  </p>
</p>

---

## 📖 Overview

SkillSphere is a full-stack MERN marketplace that connects local clients with skilled freelancers. It combines AI-powered freelancer matching, real-time communication, secure escrow payments, milestone tracking, and reputation management into a modern web application.

Designed with scalability, security, and maintainability in mind, SkillSphere follows industry-standard architecture using React, Node.js, Express, MongoDB Atlas, Socket.IO, Cloudinary, Razorpay, and Hugging Face AI.

---

## ✨ Features

### 🔐 Authentication

* Email & Password Registration
* Secure JWT Authentication
* Email Verification
* Password Reset
* Google OAuth Login
* Two-Factor Authentication (2FA)
* Role-Based Access Control (Client, Freelancer, Admin)

---

### 👤 User Profiles

#### Freelancer Profiles

* Portfolio
* Skills
* Certifications
* Experience
* Resume Upload
* Availability Schedule
* Ratings & Reviews

#### Client Profiles

* Company Information
* Contact Details
* Posted Gigs
* Payment History

---

### 💼 Gig Marketplace

* Create Gig
* Edit Gig
* Delete Gig
* Browse Gigs
* Search Gigs
* Filter by Skills
* Pagination
* Gig Status Management

---

### 📩 Proposal Management

* Submit Proposal
* Withdraw Proposal
* Accept Proposal
* Reject Proposal
* Proposal Tracking

---

### 🤖 AI Skill Matching

Powered by Hugging Face sentence embeddings.

Features include:

* Freelancer Recommendation
* Skill Similarity Matching
* AI Match Scores
* Keyword Fallback Matching

---

### 🔍 Search Engine

* MongoDB Atlas Search
* Skill Filters
* Category Filters
* City Filters
* Experience Filters
* Pagination

---

### 💬 Real-Time Chat

Powered by Socket.IO.

Features:

* Instant Messaging
* Typing Indicators
* Read Receipts
* Conversation History
* Notifications

---

### 🔔 Notification System

* Real-time Notifications
* Email Notifications
* Proposal Alerts
* Payment Alerts
* Deadline Reminders

---

### 💳 Escrow Payment System

Powered by Razorpay.

Features:

* Secure Escrow
* Milestone Payments
* Payment Verification
* Webhook Validation
* Payment Release

---

### ⭐ Reputation System

* Freelancer Reviews
* Client Reviews
* Weighted Ratings
* Fraud Detection
* Reputation Score

---

### 📈 Progress Tracker

* Milestones
* File Uploads
* Approval Workflow
* Activity Logs
* Completion Tracking

---

### 📅 Availability Scheduler

* Weekly Availability
* Booking Slots
* Automatic Updates
* Conflict Prevention

---

### ⚖️ Dispute Resolution

* Raise Dispute
* Upload Evidence
* Admin Review
* Resolution Workflow

---

### 🛡 Admin Dashboard

* User Management
* Gig Moderation
* Payment Monitoring
* Platform Analytics
* Report Management

---

### 📊 Freelancer Analytics

* Earnings
* Completed Projects
* Success Rate
* Proposal Statistics
* Revenue Charts

---

# 🏗 System Architecture

```text
React (Vite)
      │
Redux Toolkit + React Query
      │
Axios API Client
      │
Node.js + Express
      │
Socket.IO
      │
MongoDB Atlas
      │
Cloudinary
Razorpay
Hugging Face
Nodemailer
```

---

# 🛠 Tech Stack

## Frontend

* React 18
* Vite
* React Router v6
* Redux Toolkit
* React Query
* Tailwind CSS
* React Hook Form
* Axios

---

## Backend

* Node.js
* Express.js
* Socket.IO
* JWT Authentication
* Express Validator
* Helmet
* CORS
* Rate Limiting
* Node Cron

---

## Database

* MongoDB Atlas
* Mongoose

---

## Cloud Services

* Cloudinary
* Razorpay
* Hugging Face Inference API
* Nodemailer
* Google OAuth

---

# 📁 Repository Structure

```text
skillsphere/
│
├── client/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── socket/
│   │   └── utils/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── jobs/
│   │   ├── socket/
│   │   └── utils/
│   └── package.json
│
├── .env.example
└── README.md
```

---

# ⚙️ Environment Variables

Create the following files:

```
server/.env
client/.env
```

### Server

```env
PORT=

MONGO_URI=

JWT_SECRET=

CLIENT_URL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASS=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

HF_API_KEY=
```

### Client

```env
VITE_API_URL=
```

---

# 🚀 Installation

Clone the repository

```bash
git clone https://github.com/yourusername/skillsphere.git
```

Move into the project

```bash
cd skillsphere
```

Install backend dependencies

```bash
cd server
npm install
```

Install frontend dependencies

```bash
cd ../client
npm install
```

---

# ▶️ Running the Application

### Backend

```bash
cd server
npm run dev
```

### Frontend

```bash
cd client
npm run dev
```

---

# 🔒 Security Features

* Helmet Security Headers
* JWT Authentication
* Role-Based Authorization
* Rate Limiting
* Password Hashing (bcrypt)
* Input Validation
* Cloudinary Secure Uploads
* Razorpay Webhook Verification
* Socket Authentication
* Environment Variable Protection

---

# 📦 Core Modules

* Authentication
* User Profiles
* Gig Marketplace
* Proposal System
* AI Matching
* Search Engine
* Real-Time Chat
* Notifications
* Escrow Payments
* Reviews
* Progress Tracking
* Availability Scheduler
* Dispute Resolution
* Admin Dashboard
* Freelancer Analytics

---

# 📡 API Overview

| Module         | Endpoint Prefix      |
| -------------- | -------------------- |
| Authentication | `/api/auth`          |
| Users          | `/api/users`         |
| Profiles       | `/api/profiles`      |
| Gigs           | `/api/gigs`          |
| Proposals      | `/api/proposals`     |
| Chat           | `/api/chat`          |
| Notifications  | `/api/notifications` |
| Payments       | `/api/payments`      |
| Reviews        | `/api/reviews`       |
| Milestones     | `/api/milestones`    |
| Availability   | `/api/availability`  |
| Disputes       | `/api/disputes`      |
| Admin          | `/api/admin`         |

---

# 🧪 Development Scripts

### Backend

```bash
npm run dev
npm run start
npm run seed:admin
```

### Frontend

```bash
npm run dev
npm run build
npm run preview
```

---

# 🎯 Future Enhancements

* Mobile Application
* AI Interview Assistant
* AI Resume Builder
* Video Consultations
* Multi-language Support
* International Payments
* Recommendation Engine Improvements

---

# 🤝 Contributing

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

# 📄 License

This project is licensed under the **MIT License**.

---

# 👨‍💻 Author

Developed as **SkillSphere**, a production-grade AI-powered freelance marketplace built with the MERN stack, modern cloud services, and scalable software engineering practices.

---

<p align="center">
Made with ❤️ using React, Node.js, Express, MongoDB, Socket.IO, Cloudinary, Razorpay, and Hugging Face AI.
</p>
