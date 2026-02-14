# Adaptive Clarity System

A modern full-stack application with React frontend and Python Flask backend.

## Project Structure

```
portfolio/
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
├── backend/
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api_routes.py
│   ├── main.py
│   └── requirements.txt
└── README.md
```

## Setup Instructions

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

The frontend will be available at `http://localhost:3000`

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **Windows:**
     ```bash
     venv\Scripts\activate
     ```
   - **macOS/Linux:**
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Run the backend server:
   ```bash
   python main.py
   ```

The backend API will be available at `http://localhost:5000`

## API Endpoints

- `GET /health` - Health check endpoint
- `GET /api/data` - Get sample data
- `GET /api/status` - Get API status
- `GET /api/info` - Get API information

## Features

- React-based modern UI
- Flask REST API backend
- CORS enabled for frontend-backend communication
- Error handling and state management
- Modular route structure

## Development

Both frontend and backend support hot-reload during development:
- Frontend: Changes to React files will auto-refresh
- Backend: Flask debug mode will auto-reload on Python file changes

## License

MIT License
