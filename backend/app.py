"""
Vision Narrator Backend - YOLOv8 Object Detection Server

This Flask application provides real-time object detection using YOLOv8.
It receives base64-encoded images from the frontend and returns detected objects.
"""

import os
import sys
import time
import torch
import base64
import logging
from io import BytesIO
from datetime import datetime
from PIL import Image
from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Flask app setup
app = Flask(__name__)
CORS(app)

# Configuration
DEBUG_MODE = os.getenv('DEBUG', 'True').lower() == 'true'
MODEL_NAME = os.getenv('YOLO_MODEL', 'yolov8n.pt')  # Use nano model for speed
CONFIDENCE_THRESHOLD = float(os.getenv('CONFIDENCE_THRESHOLD', '0.5'))
IOU_THRESHOLD = float(os.getenv('IOU_THRESHOLD', '0.45'))

# Device setup (CPU or CUDA)
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
logger.info(f"Using device: {DEVICE}")

# Load YOLOv8 model
logger.info(f"Loading YOLOv8 model: {MODEL_NAME}")
try:
    model = YOLO(MODEL_NAME)
    model.to(DEVICE)
    logger.info("Model loaded successfully")
except Exception as e:
    logger.error(f"Failed to load model: {e}")
    sys.exit(1)


def decode_image(base64_str):
    """Decode base64-encoded image."""
    try:
        # Remove data URI prefix if present
        if ',' in base64_str:
            base64_str = base64_str.split(',')[1]
        
        image_data = base64.b64decode(base64_str)
        image = Image.open(BytesIO(image_data))
        return image
    except Exception as e:
        logger.error(f"Failed to decode image: {e}")
        return None


def normalize_detections(results, image_width, image_height):
    """
    Convert YOLOv8 results to normalized coordinates.
    
    Returns detections with normalized coordinates (0-1 range)
    and confidence scores.
    """
    detections = []
    
    if results[0].boxes is None:
        return detections
    
    for box in results[0].boxes:
        # Get box coordinates
        x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
        
        # Get class label and confidence
        cls = int(box.cls[0].cpu().item())
        conf = float(box.conf[0].cpu().item())
        label = model.names[cls]
        
        # Normalize coordinates
        x_center = ((x1 + x2) / 2) / image_width
        y_center = ((y1 + y2) / 2) / image_height
        width = (x2 - x1) / image_width
        height = (y2 - y1) / image_height
        
        detection = {
            'label': label,
            'confidence': round(conf, 3),
            'x': round(x_center, 3),
            'y': round(y_center, 3),
            'width': round(width, 3),
            'height': round(height, 3)
        }
        
        detections.append(detection)
    
    return detections


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'model': MODEL_NAME,
        'device': DEVICE,
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/detect', methods=['POST'])
def detect():
    """
    Object detection endpoint.
    
    Expects JSON with:
    - image: Base64-encoded image data
    
    Returns:
    - detections: List of detected objects with labels, confidence, and bounding boxes
    - timestamp: Server timestamp
    - processingTime: Inference time in milliseconds
    """
    try:
        data = request.get_json()
        
        if not data or 'image' not in data:
            return jsonify({
                'error': 'No image data provided',
                'detections': [],
                'timestamp': int(time.time() * 1000),
                'processingTime': 0
            }), 400
        
        # Decode image
        image = decode_image(data['image'])
        if image is None:
            return jsonify({
                'error': 'Failed to decode image',
                'detections': [],
                'timestamp': int(time.time() * 1000),
                'processingTime': 0
            }), 400
        
        # Get image dimensions
        image_width, image_height = image.size
        
        # Resize for faster inference (optional)
        # Reduces size while maintaining aspect ratio
        max_size = 640
        if max(image_width, image_height) > max_size:
            image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
            image_width, image_height = image.size
        
        # Run inference
        start_time = time.time()
        results = model(
            image,
            conf=CONFIDENCE_THRESHOLD,
            iou=IOU_THRESHOLD,
            verbose=False
        )
        processing_time = int((time.time() - start_time) * 1000)
        
        # Process results
        detections = normalize_detections(results, image_width, image_height)
        
        # Log detection if debugging
        if DEBUG_MODE and detections:
            logger.info(f"Detected {len(detections)} objects in {processing_time}ms")
        
        response = {
            'detections': detections,
            'timestamp': int(time.time() * 1000),
            'processingTime': processing_time
        }
        
        return jsonify(response)
    
    except Exception as e:
        logger.error(f"Detection error: {e}", exc_info=True)
        return jsonify({
            'error': str(e),
            'detections': [],
            'timestamp': int(time.time() * 1000),
            'processingTime': 0
        }), 500


@app.route('/api/models', methods=['GET'])
def list_models():
    """List available models and their descriptions."""
    models = {
        'yolov8n.pt': {
            'name': 'YOLOv8 Nano',
            'size': '3.2 MB',
            'speed': '3-5ms',
            'accuracy': 'Good',
            'recommended': True
        },
        'yolov8s.pt': {
            'name': 'YOLOv8 Small',
            'size': '22.5 MB',
            'speed': '5-7ms',
            'accuracy': 'Very Good'
        },
        'yolov8m.pt': {
            'name': 'YOLOv8 Medium',
            'size': '49.4 MB',
            'speed': '10-15ms',
            'accuracy': 'Excellent'
        },
        'yolov8l.pt': {
            'name': 'YOLOv8 Large',
            'size': '101 MB',
            'speed': '20-25ms',
            'accuracy': 'Excellent'
        }
    }
    return jsonify(models)


@app.route('/api/stats', methods=['GET'])
def stats():
    """Get server statistics."""
    gpu_available = torch.cuda.is_available()
    gpu_name = torch.cuda.get_device_name(0) if gpu_available else None
    
    return jsonify({
        'device': DEVICE,
        'gpu_available': gpu_available,
        'gpu_name': gpu_name,
        'model': MODEL_NAME,
        'confidence_threshold': CONFIDENCE_THRESHOLD,
        'iou_threshold': IOU_THRESHOLD,
        'debug_mode': DEBUG_MODE
    })


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors."""
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def server_error(error):
    """Handle 500 errors."""
    logger.error(f"Server error: {error}")
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', '5000'))
    logger.info(f"Starting Vision Narrator Backend on port {port}")
    app.run(
        host='0.0.0.0',
        port=port,
        debug=DEBUG_MODE,
        use_reloader=False  # Disable reloader to prevent model reloading
    )
