FROM python:3.10-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy app
COPY . .

# Pre-download YOLOv8 model
RUN python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')" || true

# Expose port
EXPOSE 5000

# Start Flask app
CMD ["python", "app.py"]
