# Vision Narrator - Complete Setup Guide

A high-accuracy web-based AI narration platform for blind and visually impaired users using real-time webcam, YOLOv8 object detection, MediaPipe pose recognition, and voice narration.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Architecture Overview](#architecture-overview)
4. [Frontend Setup](#frontend-setup)
5. [Backend Setup](#backend-setup)
6. [Running Locally](#running-locally)
7. [Running with Docker](#running-with-docker)
8. [Deployment](#deployment)
9. [Troubleshooting](#troubleshooting)
10. [API Documentation](#api-documentation)

## Prerequisites

### System Requirements

- Node.js 18+ (for frontend)
- Python 3.8+ (for backend)
- Modern web browser with camera access
- 4GB+ RAM (8GB recommended for faster inference)
- Webcam or camera device

### Optional but Recommended

- CUDA 11.8+ (for GPU acceleration)
- Docker & Docker Compose (for containerized deployment)

## Quick Start

The fastest way to get started is using Docker Compose:

```bash
# Clone the repository
git clone <repo-url>
cd vision-narrator

# Start both frontend and backend
docker-compose up

# Frontend: http://localhost:3000
# Backend: http://localhost:5000
```

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend (Vite)                 │
│  - Camera access & video streaming                      │
│  - MediaPipe Pose for activity recognition             │
│  - Web Speech API for narration                         │
│  - WebSocket/API communication                          │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/REST API
                     ↓
┌─────────────────────────────────────────────────────────┐
│                   Express.js Backend                     │
│  - API routing & frame handling                         │
│  - Request forwarding to Python service                 │
└────────────────────┬────────────────────────────────────┘
                     │ gRPC/HTTP
                     ↓
┌─────────────────────────────────────────────────────────┐
│              Python Flask Detection Server              │
│  - YOLOv8 object detection                             │
│  - Real-time inference pipeline                        │
│  - Bounding box normalization                          │
└─────────────────────────────────────────────────────────┘
```

## Frontend Setup

### 1. Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install

# Or using yarn
yarn install
```

### 2. Start Development Server

```bash
pnpm dev
```

The frontend will be available at `http://localhost:5173`

### 3. Build for Production

```bash
pnpm build
```

Builds are output to `dist/spa/`

## Backend Setup

### 1. Create Python Virtual Environment

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate
```

### 2. Install Python Dependencies

```bash
pip install -r requirements.txt
```

This installs:
- PyTorch (deep learning framework)
- YOLOv8 (object detection)
- Flask (web server)
- Pillow (image processing)
- And other utilities

### 3. Configure Environment

```bash
# Copy example config
cp .env.example .env

# Edit .env with your settings (optional)
# - YOLO_MODEL: yolov8n.pt (nano), yolov8s.pt (small), yolov8m.pt (medium), yolov8l.pt (large)
# - CONFIDENCE_THRESHOLD: 0.3-0.7 (lower = more detections)
# - FLASK_PORT: 5000 (or any available port)
```

### 4. Start Backend Server

```bash
python app.py

# Or with specific port:
FLASK_PORT=8000 python app.py
```

The backend API will be available at `http://localhost:5000`

## Running Locally

### Option 1: Separate Terminal Windows

**Terminal 1 - Frontend:**
```bash
pnpm dev
# Frontend: http://localhost:5173
```

**Terminal 2 - Backend:**
```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python app.py
# Backend: http://localhost:5000
```

Then open http://localhost:5173 in your browser.

### Option 2: Using Docker Compose (Recommended)

```bash
docker-compose up

# Stop with:
docker-compose down
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Running with Docker

### Prerequisites

- Install Docker Desktop from https://www.docker.com/products/docker-desktop
- Ensure docker-compose is installed

### Build and Run

```bash
# Build images
docker-compose build

# Run containers
docker-compose up

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

### Rebuild After Changes

```bash
# Rebuild frontend
docker-compose build frontend
docker-compose up frontend

# Rebuild backend
docker-compose build backend
docker-compose up backend

# Rebuild both
docker-compose up --build
```

## Deployment

### Deploy Frontend

#### Netlify (Recommended)

1. Connect your GitHub repository to Netlify
2. Set build command: `pnpm build`
3. Set publish directory: `dist/spa`
4. Deploy!

#### Vercel

1. Import project to Vercel
2. Configure build settings automatically detected
3. Deploy!

#### Other Platforms

```bash
# Build the app
pnpm build

# The dist/spa folder can be hosted on any static hosting:
# - GitHub Pages
# - AWS S3 + CloudFront
# - Google Cloud Storage
# - Azure Static Web Apps
# - etc.
```

### Deploy Backend

#### Option 1: Cloud Function (Serverless)

The app includes `netlify/functions/api.ts` for Netlify Functions deployment.

#### Option 2: Traditional Server

```bash
# Build production version
pnpm build:server

# Start production server
npm start

# Or with PM2 for process management
npm install -g pm2
pm2 start dist/server/node-build.mjs --name "vision-narrator"
```

#### Option 3: Docker on Cloud

Deploy using:
- AWS ECS
- Google Cloud Run
- Azure Container Instances
- DigitalOcean App Platform

Example for Google Cloud Run:

```bash
# Build and push image
docker build -t gcr.io/PROJECT_ID/vision-narrator-backend ./backend
docker push gcr.io/PROJECT_ID/vision-narrator-backend

# Deploy
gcloud run deploy vision-narrator-backend \
  --image gcr.io/PROJECT_ID/vision-narrator-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

## Troubleshooting

### Camera Issues

**Problem:** Black screen after clicking "Start Camera"

**Solutions:**
1. Check browser permissions for camera access
2. Try a different browser
3. Ensure camera is not in use by another application
4. Restart the browser or device
5. Check if camera device is detected: `navigator.mediaDevices.enumerateDevices()`

**Problem:** "Permission denied" error

**Solution:** Grant camera permission:
1. Click the camera/permission icon in browser address bar
2. Select "Allow" for camera access
3. Refresh the page
4. Try again

### Backend Issues

**Problem:** YOLO model won't download

```bash
# Manual download
python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"
```

**Problem:** Out of memory errors

**Solutions:**
1. Use smaller model: `YOLO_MODEL=yolov8n.pt`
2. Reduce frame size in frontend
3. Increase swap space
4. Use GPU: Install CUDA

**Problem:** Port already in use

```bash
# Find process using port 5000
lsof -i :5000  # macOS/Linux
netstat -ano | findstr :5000  # Windows

# Change to different port
FLASK_PORT=8000 python app.py
```

### Frontend Issues

**Problem:** API calls fail to backend

**Solution:** Ensure backend is running and CORS is enabled:
```bash
# Check backend health
curl http://localhost:5000/health
```

**Problem:** Narration not working

**Solutions:**
1. Check browser audio permissions
2. Verify Web Speech API support in browser
3. Check browser console for errors
4. Test: `window.speechSynthesis.speak(new SpeechSynthesisUtterance("test"))`

## API Documentation

### Frontend to Backend Communication

#### `/api/detect` - Object Detection

**Method:** `POST`

**Request:**
```json
{
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```

**Response:**
```json
{
  "detections": [
    {
      "label": "person",
      "confidence": 0.95,
      "x": 0.5,
      "y": 0.3,
      "width": 0.4,
      "height": 0.6
    }
  ],
  "timestamp": 1704067200000,
  "processingTime": 45
}
```

#### `/health` - Health Check

**Method:** `GET`

**Response:**
```json
{
  "status": "healthy",
  "model": "yolov8n.pt",
  "device": "cpu",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

#### `/api/models` - Available Models

**Method:** `GET`

**Response:**
```json
{
  "yolov8n.pt": {
    "name": "YOLOv8 Nano",
    "size": "3.2 MB",
    "speed": "3-5ms",
    "accuracy": "Good"
  }
}
```

#### `/api/stats` - Server Statistics

**Method:** `GET`

**Response:**
```json
{
  "device": "cpu",
  "gpu_available": false,
  "model": "yolov8n.pt",
  "confidence_threshold": 0.5
}
```

## Performance Metrics

### Expected Performance

| Component | Speed | Accuracy |
|-----------|-------|----------|
| Camera capture | Real-time | N/A |
| MediaPipe Pose | 30 FPS | ~85% |
| YOLOv8n inference | 3-5ms | ~80% |
| Narration generation | <50ms | N/A |
| Speech synthesis | ~2-3 sec | N/A |

### Optimization Tips

1. **Use YOLOv8n** for fastest inference
2. **Process every 3rd frame** to reduce computation
3. **Enable GPU** if available (10x+ faster)
4. **Compress images** to reduce bandwidth
5. **Cache model** to avoid reloading

## Future Improvements

1. **Depth Camera Support** - Add depth sensing for distance measurement
2. **Wearable Integration** - Support AR glasses and smart devices
3. **Edge AI** - Deploy models to Raspberry Pi / Jetson devices
4. **Multi-frame Tracking** - Track objects across multiple frames
5. **Activity Recognition** - Enhanced pose-based activity detection
6. **Language Support** - Multi-language narration
7. **Custom Models** - Allow training on domain-specific data
8. **Real-time Optimization** - Model quantization and pruning

## Support & Resources

- **Documentation**: See AGENTS.md
- **Backend Documentation**: See backend/README.md
- **Issues**: Check TROUBLESHOOTING section
- **Code Style**: Follows TypeScript/Python best practices
- **Testing**: Run `pnpm test` for unit tests

## License

This project is open source and available under MIT License.

## Contributors

Built with accessibility in mind for the visually impaired community.
