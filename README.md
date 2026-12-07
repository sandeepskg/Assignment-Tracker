# Student Assignment Tracker

A MERN-style assignment dashboard with a separate React frontend and Express backend.

## Run

### Backend

```powershell
cd D:\Demo_Project\backend
npm install
npm run dev
```

The API runs at `http://localhost:5000`. Configure MongoDB with `MONGODB_URI` or copy `.env.example` to `.env`.
If MongoDB is unavailable, the API automatically uses temporary in-memory storage.
Set `FRONTEND_URL` to the frontend's origin to configure API CORS.

### Frontend

```powershell
cd D:\Demo_Project\frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
Set `VITE_API_URL` in the frontend `.env` to the backend's public URL when deploying separately.

## Features

- Create, edit, and delete assignments
- Set assignment deadlines
- Mark assignments Pending or Completed
- Filter and view assignments on the dashboard
"# Assignment-Tracker" 
