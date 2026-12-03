
# Smarter Prompt System

An AI-powered prompt engineering platform designed to help users create, optimize, compare, manage, and reuse high-quality AI prompts.

## Live Application

- **Live Website:** https://smarter-prompt-system-pi.vercel.app
- **GitHub Repository:** https://github.com/alisher612/smarter-prompt-system
- **Backend API:** https://smarter-prompt-system-w0le.onrender.com/api/v1
- **API Health Check:** https://smarter-prompt-system-w0le.onrender.com/api/v1/health

## Features

- **AI Prompt Generation:** Generate structured prompts from user instructions.
- **Prompt Builder:** Create customized prompts using guided inputs.
- **Prompt Optimizer:** Improve prompt clarity, structure, and effectiveness.
- **Prompt Comparison:** Compare original and optimized prompts.
- **Prompt Templates:** Explore and use reusable prompt templates.
- **Personal Prompt Library:** Save and manage personal prompts.
- **Collections:** Organize saved prompts into collections.
- **User Dashboard:** Access prompt activity and platform features.
- **Admin Dashboard:** Manage users, prompts, templates, and platform analytics.
- **Theme Support:** Dark and light appearance.

## Technology Stack

### Frontend

- Next.js
- React
- Tailwind CSS
- Lucide React
- Recharts
- React Hook Form
- Zod

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs
- Zod

### AI Integration

- Google Gemini API
- Google GenAI SDK

## Project Structure

```text
Smarter-Prompt-System/
├── backend/
│   ├── scripts/
│   ├── src/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB
- Google Gemini API key

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/alisher612/smarter-prompt-system.git
cd smarter-prompt-system
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure your MongoDB connection, JWT secret, Gemini API key, and administrator credentials.

Start MongoDB before running the backend.

### 3. Configure the Frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
```

Create `.env.local` using `.env.example` as a reference.

Configure the backend API URL.

### 4. Run the Application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open the application:

http://localhost:3000

Backend API:

http://localhost:5000/api/v1

Health Check:

http://localhost:5000/api/v1/health

## Backend Commands

| Command | Description |
|---|---|
| `npm run dev` | Start backend in development mode |
| `npm start` | Start backend |
| `npm test` | Run configured backend tests |
| `npm run seed:admin` | Create the administrator account |

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `FRONTEND_URL` | Frontend origin |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | Authentication token expiry |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model identifier |
| `ADMIN_NAME` | Initial administrator name |
| `ADMIN_EMAIL` | Initial administrator email |
| `ADMIN_PASSWORD` | Initial administrator password |

### Frontend

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |

**Security:** Never commit `.env`, `.env.local`, API keys, JWT secrets, or administrator passwords.

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **AI Services:** Google Gemini API

## License

This project is currently developed as an academic and portfolio project.
```

