# TaskFlow

A full-stack task management application designed to help you organize tasks, manage priorities, and stay productive.

## Features

- Create, edit, and delete tasks
- Organize tasks by category
- Track active and completed tasks
- Set task due dates
- User authentication and account management
- Personal task ownership
- Persistent SQLite database
- Responsive interface
- Light and dark themes

## Tech Stack

**Frontend**

- React
- Vite
- Tailwind CSS
- Redux Toolkit
- React Router
- Framer Motion

**Backend**

- Node.js
- Express
- SQLite (better-sqlite3)
- Express Session

## Getting Started

### Prerequisites

- Node.js 22.12 or later
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/nimasharifi1/TaskFlow.git
cd TaskFlow
```

Install dependencies:

```bash
npm install
npm --prefix server install
```

Configure environment variables in `server/.env`:

```env
NODE_ENV=development
PORT=3001
SESSION_SECRET=your_secure_random_secret
```

Start the backend and frontend in separate terminals:

```bash
npm --prefix server run dev
```

```bash
npm
```

A full-stack task management application built with React, Express, and SQLite.
