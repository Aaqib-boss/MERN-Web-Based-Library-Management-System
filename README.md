# 📚 MERN Web-Based Library Management System

A full-stack Library Management System built with the MERN Stack.

## 🌐 Live Demo

| Service | Link |
|---------|------|
| **Web App** | https://mern-web-based-library-management-s.vercel.app |
| **Backend API** | https://mern-web-based-library-management-system.onrender.com |

## 🚀 Features
- Book catalog with ISBN auto-fill metadata lookup (Google Books API)
- Member management with automated returns
- Payment gateway for overdue library fines
- Study Space & Desk booking system
- Admin dashboard with database backup and restoration console
- JWT Authentication with role-based access and staff 2FA controls

## 🛠️ Tech Stack
- **Frontend:** React (Vite)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT & bcryptjs

## ⚙️ Installation

### Backend
Make sure MongoDB is running locally on port `27017` before starting the server.
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 🔑 Default Login
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@library.com | admin123 |
| Librarian | librarian@library.com | librarian123 |
| Member | john.doe@email.com | member123 |
