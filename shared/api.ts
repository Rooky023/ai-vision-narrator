/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Detection result from YOLOv8
 */
export interface Detection {
  label: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Request for object detection
 */
export interface DetectionRequest {
  image: string; // Base64 encoded image
}

/**
 * Response from detection API
 */
export interface DetectionResponse {
  detections: Detection[];
  timestamp: number;
  processingTime: number;
}
