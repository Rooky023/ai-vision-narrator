# AI Vision Narrator Backend - YOLOv8 Setup Guide

This directory contains the Python backend for the Vision Narrator application, responsible for real-time object detection using YOLOv8.

## Prerequisites

- Python 3.8+
- pip or conda
- CUDA-capable GPU (optional but recommended for better performance)

## Installation

### 1. Create Python Virtual Environment

```bash
cd backend
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

This will install:
- `torch` - PyTorch for deep learning
- `torchvision` - Computer vision utilities
- `ultralytics` - YOLOv8 library
- `flask` - Web framework for API
- `flask-cors` - Cross-origin resource sharing
- `pillow` - Image processing
- `numpy` - Numerical computing
- `python-dotenv` - Environment variable management

### 3. Download YOLOv8 Model

The first time you run the application, YOLOv8 will automatically download the pretrained model (~135MB for YOLOv8n).

Alternatively, download manually:

```bash
from ultralytics import YOLO

# Downloads YOLOv8 nano model (smallest, fastest)
model = YOLO('yolov8n.pt')

# For better accuracy, use medium model
# model = YOLO('yolov8m.pt')  # ~49MB

# For maximum accuracy, use large model
# model = YOLO('yolov8l.pt')  # ~101MB
```

## Running the Backend

### Development Mode

```bash
python app.py
```

The server will start at `http://localhost:5000`

### Production Mode

```bash
python -m flask run --host 0.0.0.0 --port 5000
```

## API Endpoints

### POST `/api/detect`

Accepts a base64-encoded image and returns detected objects.

**Request:**
```json
{
  "image": "base64-encoded-image-data"
}
```

**Response:**
```json
{
  "detections": [
    {
      "label": "person",
      "confidence": 0.95,
      "x": 0.3,
      "y": 0.2,
      "width": 0.4,
      "height": 0.6
    }
  ],
  "timestamp": 1234567890,
  "processingTime": 45
}
```

### GET `/health`

Health check endpoint to verify the backend is running.

## Performance Optimization

### Model Selection

- **YOLOv8n** (nano): ~3ms inference, lower accuracy
- **YOLOv8s** (small): ~5ms inference, good balance
- **YOLOv8m** (medium): ~12ms inference, higher accuracy
- **YOLOv8l** (large): ~25ms inference, highest accuracy

### GPU Acceleration

If you have CUDA-capable GPU:

```bash
# Install CUDA-enabled PyTorch
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

Then in `app.py`, uncomment:
```python
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
```

### Inference Optimization

1. Resize input to smaller dimensions for faster processing
2. Batch multiple frames if possible
3. Use lower confidence thresholds to reduce false negatives
4. Run inference on every Nth frame from the frontend

## Detectable Objects

YOLOv8 can detect 80 different object classes from the COCO dataset:

**People & Activities:**
- person, bicycle, car, motorcycle, airplane, bus, train, truck, boat

**Animals:**
- cat, dog, horse, sheep, cow, elephant, bear, zebra, giraffe

**Vehicles:**
- backpack, umbrella, handbag, tie, suitcase, frisbee, skis, snowboard, sports ball, kite, baseball bat, baseball glove, skateboard, surfboard, tennis racket

**Furniture & Objects:**
- bottle, wine glass, cup, fork, knife, spoon, bowl, banana, apple, sandwich, orange, broccoli, carrot, hot dog, pizza, donut, cake, chair, couch, potted plant, bed, dining table, toilet, tv, laptop, mouse, remote, keyboard, microwave, oven, toaster, sink, refrigerator, book, clock, vase, scissors, teddy bear, hair drier, toothbrush

## Troubleshooting

### Issue: Very slow inference on CPU

**Solution:** Use the nano model (YOLOv8n) or consider using GPU acceleration.

### Issue: High memory usage

**Solution:** 
- Reduce input image size
- Use quantized models
- Process frames sequentially instead of batching

### Issue: Port 5000 already in use

**Solution:**
```bash
python app.py --port 8000
```

### Issue: CUDA out of memory

**Solution:**
- Reduce batch size
- Use smaller model
- Clear cache between inferences

## Integration with Frontend

The frontend sends camera frames to the `/api/detect` endpoint every 500ms. The backend processes each frame and returns detected objects.

For real-time narration:
1. Frontend captures video frame
2. Converts to base64 JPEG
3. Sends to backend
4. Backend runs YOLOv8 inference
5. Returns detections
6. Frontend generates narration from results

## Advanced Features

### Custom Training

To train YOLOv8 on custom datasets:

```python
from ultralytics import YOLO

model = YOLO('yolov8n.yaml')  # Build from scratch
results = model.train(data='path/to/dataset.yaml', epochs=100)
```

### Real-time Video Processing

For streaming video detection:

```python
from ultralytics import YOLO
import cv2

model = YOLO('yolov8n.pt')
cap = cv2.VideoCapture(0)

while True:
    ret, frame = cap.read()
    results = model(frame)
    # Process results...
```

## Future Improvements

1. **Depth Estimation**: Add depth perception for distance measurement
2. **Wearable Integration**: Support smartglasses with built-in cameras
3. **Edge AI**: Deploy model to edge devices (Raspberry Pi, Jetson)
4. **Multi-frame Tracking**: Use object tracking across frames
5. **Activity Recognition**: Combine with pose estimation
6. **Custom Models**: Train on domain-specific datasets
7. **Real-time Optimization**: Use model quantization and pruning

## Resources

- [YOLOv8 Documentation](https://docs.ultralytics.com/)
- [COCO Dataset](https://cocodataset.org/)
- [PyTorch Documentation](https://pytorch.org/docs/)
- [Flask Documentation](https://flask.palletsprojects.com/)

## License

This project uses YOLOv8 which is available under the GNU Affero General Public License 3.0.

## Support

For issues or questions, please refer to the main project documentation or create an issue on the project repository.
