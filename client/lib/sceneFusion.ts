/**
 * Scene Fusion Logic
 * 
 * Combines YOLOv8 object detection with MediaPipe pose recognition
 * to generate intelligent, contextual narration about the environment.
 */

import { Detection } from "@shared/api";
import { Activity, PoseDetectionResult } from "./poseDetector";

export interface SceneContext {
  objects: Detection[];
  activities: Activity[];
  threats: string[];
  opportunities: string[];
  summary: string;
}

/**
 * Safety-critical object labels
 */
const SAFETY_CRITICAL = [
  "person",
  "car",
  "vehicle",
  "bicycle",
  "motorcycle",
  "bus",
  "truck",
  "obstacle",
  "door",
  "stairs",
  "traffic light",
];

/**
 * Threat assessment labels
 */
const THREAT_LABELS = [
  "car",
  "vehicle",
  "bicycle",
  "motorcycle",
  "truck",
  "bus",
  "obstacle",
];

/**
 * Categorize detection by type
 */
function categorizeDetection(
  detection: Detection
): "safety" | "person" | "furniture" | "environment" | "other" {
  const label = detection.label.toLowerCase();

  if (SAFETY_CRITICAL.includes(label)) {
    if (label === "person") return "person";
    return "safety";
  }

  if (["chair", "table", "bed", "couch", "desk", "sofa"].includes(label)) {
    return "furniture";
  }

  if (
    [
      "building",
      "window",
      "wall",
      "floor",
      "ceiling",
      "grass",
      "tree",
      "sky",
    ].includes(label)
  ) {
    return "environment";
  }

  return "other";
}

/**
 * Get spatial position description
 */
function getSpatialPosition(detection: Detection): string {
  const { x } = detection;

  if (x < 0.33) return "on your left";
  if (x > 0.67) return "on your right";
  return "ahead";
}

/**
 * Generate threat assessment
 */
function assessThreats(objects: Detection[]): string[] {
  const threats: string[] = [];

  objects.forEach((obj) => {
    if (THREAT_LABELS.includes(obj.label.toLowerCase())) {
      const position = getSpatialPosition(obj);
      const confidence = (obj.confidence * 100).toFixed(0);

      // Prioritize by proximity (y-position in many cases indicates distance)
      const isClose = obj.y > 0.6;

      if (isClose) {
        threats.push(
          `⚠️ ${obj.label} ${position} (${confidence}% confidence - CLOSE)`
        );
      } else {
        threats.push(`${obj.label} ${position}`);
      }
    }
  });

  return threats.sort((a) => (a.includes("CLOSE") ? -1 : 1));
}

/**
 * Generate opportunities (helpful information)
 */
function identifyOpportunities(objects: Detection[]): string[] {
  const opportunities: string[] = [];

  // Find furniture for sitting
  const chairs = objects.filter((o) => o.label.toLowerCase() === "chair");
  if (chairs.length > 0) {
    opportunities.push(`${chairs.length} chair${chairs.length > 1 ? "s" : ""}`);
  }

  // Find tables
  const tables = objects.filter((o) => o.label.toLowerCase() === "table");
  if (tables.length > 0) {
    opportunities.push(`${tables.length} table${tables.length > 1 ? "s" : ""}`);
  }

  // Find doors
  const doors = objects.filter((o) => o.label.toLowerCase() === "door");
  if (doors.length > 0) {
    opportunities.push(`${doors.length} door${doors.length > 1 ? "s" : ""}`);
  }

  return opportunities;
}

/**
 * Generate contextual narration from scene data
 */
export function generateNarration(
  detections: Detection[],
  poseResult?: PoseDetectionResult
): string {
  if (detections.length === 0) {
    return "Your environment appears clear. No objects detected nearby.";
  }

  const narrationParts: string[] = [];

  // 1. Safety-critical alerts (highest priority)
  const threats = assessThreats(detections);
  if (threats.length > 0) {
    // Include only top threat
    const topThreat = threats[0].replace("⚠️ ", "").replace(" (CLOSE)", "");
    narrationParts.push(`Alert: ${topThreat}.`);
  }

  // 2. Activity context from pose if available
  if (poseResult && poseResult.confidence > 0.6) {
    if (poseResult.activity === "waving") {
      narrationParts.push("You are waving.");
    } else if (poseResult.activity === "sitting") {
      narrationParts.push("You are seated.");
    } else if (poseResult.activity === "raising_hand") {
      narrationParts.push("Your hand is raised.");
    }
  }

  // 3. People and activity
  const people = detections.filter((o) => o.label.toLowerCase() === "person");
  if (people.length > 0) {
    const position = getSpatialPosition(people[0]);
    narrationParts.push(
      `${people.length} person${people.length > 1 ? "s" : ""} ${position}.`
    );
  }

  // 4. Relevant opportunities
  const opportunities = identifyOpportunities(detections);
  if (opportunities.length > 0 && narrationParts.length < 3) {
    narrationParts.push(opportunities.slice(0, 2).join(", ") + ".");
  }

  // Combine narration, limiting to 2-3 seconds of speech
  return narrationParts.slice(0, 3).join(" ");
}

/**
 * Analyze scene for comprehensive understanding
 */
export function analyzeScene(
  detections: Detection[],
  poseResult?: PoseDetectionResult
): SceneContext {
  const context: SceneContext = {
    objects: detections,
    activities: poseResult ? [poseResult.activity] : [],
    threats: assessThreats(detections),
    opportunities: identifyOpportunities(detections),
    summary: generateNarration(detections, poseResult),
  };

  return context;
}

/**
 * Determine if scene has changed significantly
 * Used to avoid repeated narration of the same scene
 */
export function hasSceneChanged(
  oldDetections: Detection[],
  newDetections: Detection[],
  threshold: number = 0.3
): boolean {
  if (oldDetections.length === 0 && newDetections.length === 0) {
    return false;
  }

  if (Math.abs(oldDetections.length - newDetections.length) > 2) {
    return true;
  }

  // Check if key objects changed
  const oldLabels = new Set(oldDetections.map((o) => o.label));
  const newLabels = new Set(newDetections.map((o) => o.label));

  // Safety-critical object changes
  const oldCritical = new Set(
    oldDetections
      .filter((o) => SAFETY_CRITICAL.includes(o.label))
      .map((o) => o.label)
  );
  const newCritical = new Set(
    newDetections
      .filter((o) => SAFETY_CRITICAL.includes(o.label))
      .map((o) => o.label)
  );

  if (oldCritical.size !== newCritical.size) {
    return true;
  }

  // Check position changes for safety-critical objects
  const criticalObjects = newDetections.filter((o) =>
    SAFETY_CRITICAL.includes(o.label)
  );

  const movedSignificantly = criticalObjects.some((newObj) => {
    const oldObj = oldDetections.find((o) => o.label === newObj.label);
    if (!oldObj) return true;

    const xDiff = Math.abs(newObj.x - oldObj.x);
    const yDiff = Math.abs(newObj.y - oldObj.y);

    return xDiff > threshold || yDiff > threshold;
  });

  return movedSignificantly;
}

/**
 * Get detailed object description for a detection
 */
export function describeObject(detection: Detection): string {
  const { label, confidence, x, y } = detection;
  const position = getSpatialPosition(detection);
  const confidenceStr = (confidence * 100).toFixed(0);
  const distance = y > 0.6 ? "nearby" : y > 0.3 ? "at a distance" : "far away";

  return `${label} ${position}, ${distance} (${confidenceStr}% confident)`;
}

/**
 * Filter detections by category
 */
export function filterByCategory(
  detections: Detection[],
  category: "safety" | "person" | "furniture" | "environment" | "other"
): Detection[] {
  return detections.filter((d) => categorizeDetection(d) === category);
}

/**
 * Sort detections by relevance
 */
export function sortByRelevance(detections: Detection[]): Detection[] {
  return [...detections].sort((a, b) => {
    // Safety-critical first
    const aCritical = SAFETY_CRITICAL.includes(a.label) ? 1 : 0;
    const bCritical = SAFETY_CRITICAL.includes(b.label) ? 1 : 0;

    if (aCritical !== bCritical) return bCritical - aCritical;

    // Then by confidence
    if (a.confidence !== b.confidence) return b.confidence - a.confidence;

    // Then by proximity (y position)
    return b.y - a.y;
  });
}
