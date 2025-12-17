import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  Square,
  Volume2,
  VolumeX,
  Eye,
  AlertCircle,
  Loader,
} from "lucide-react";

interface Detection {
  label: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface NarrationState {
  isNarrating: boolean;
  currentText: string;
}

export default function Camera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [narration, setNarration] = useState<NarrationState>({
    isNarrating: false,
    currentText: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const frameCountRef = useRef(0);
  const narrationQueueRef = useRef<string[]>([]);

  // Start camera
  const startCamera = async () => {
    try {
      setCameraError("");
      setIsProcessing(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        // Set camera active first to render video element
        setCameraActive(true);

        // Then ensure video plays with proper timing
        const playVideo = async () => {
          try {
            await videoRef.current?.play();
          } catch (playError) {
            console.error("Auto-play failed, retrying:", playError);
            // Retry with a small delay
            setTimeout(async () => {
              try {
                await videoRef.current?.play();
              } catch (retryError) {
                setCameraError(
                  "Could not play video stream. Please try refreshing the page."
                );
                console.error("Video play retry error:", retryError);
              }
            }, 100);
          }
        };

        // Try to play immediately, but also wait for metadata
        if (videoRef.current.readyState >= 2) {
          // Already have data
          await playVideo();
        } else {
          // Wait for metadata
          const onLoadedMetadata = async () => {
            videoRef.current?.removeEventListener('loadedmetadata', onLoadedMetadata);
            await playVideo();
          };
          videoRef.current.addEventListener('loadedmetadata', onLoadedMetadata);
        }
      }
    } catch (error) {
      let errorMessage = "Camera access error occurred";

      if (error instanceof DOMException) {
        switch (error.name) {
          case "NotAllowedError":
            errorMessage =
              "Camera permission denied. A popup should have appeared asking for permission. Please click 'Allow' when the permission prompt appears, then try again.";
            break;
          case "NotFoundError":
            errorMessage =
              "No camera found. Please check your device has a camera.";
            break;
          case "NotReadableError":
            errorMessage =
              "Camera is already in use by another application. Please close other apps using your camera.";
            break;
          case "OverconstrainedError":
            errorMessage =
              "Camera does not support the requested video quality settings. Try a different browser.";
            break;
          case "SecurityError":
            errorMessage =
              "Camera access requires HTTPS. Please ensure you're using a secure connection.";
            break;
        }
      }

      setCameraActive(false);
      setCameraError(errorMessage);
      console.error("Camera error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setDetections([]);
    stopNarration();
  };

  // Speak narration
  const speakNarration = (text: string) => {
    if (!narrationEnabled) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.lang = "en-US";

    utterance.onstart = () => {
      setNarration({ isNarrating: true, currentText: text });
    };

    utterance.onend = () => {
      setNarration({ isNarrating: false, currentText: "" });
      // Process next item in queue
      if (narrationQueueRef.current.length > 0) {
        const nextText = narrationQueueRef.current.shift();
        if (nextText) {
          speakNarration(nextText);
        }
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopNarration = () => {
    window.speechSynthesis.cancel();
    setNarration({ isNarrating: false, currentText: "" });
    narrationQueueRef.current = [];
  };

  // Generate narration from detections
  const generateNarration = (detections: Detection[]): string => {
    if (detections.length === 0) {
      return "No objects detected. Your environment appears clear.";
    }

    // Group detections by label
    const grouped = detections.reduce(
      (acc, det) => {
        if (!acc[det.label]) {
          acc[det.label] = [];
        }
        acc[det.label].push(det);
        return acc;
      },
      {} as Record<string, Detection[]>
    );

    const descriptions: string[] = [];

    // Safety critical items first
    const safetyLabels = ["person", "car", "vehicle", "obstacle", "door"];
    safetyLabels.forEach((label) => {
      if (grouped[label]) {
        const count = grouped[label].length;
        const position = grouped[label][0].x < 0.3 ? "left" : "right";
        descriptions.push(
          `${count} ${label}${count > 1 ? "s" : ""} on your ${position}`
        );
      }
    });

    // Other items
    Object.entries(grouped).forEach(([label, items]) => {
      if (!safetyLabels.includes(label)) {
        const count = items.length;
        descriptions.push(`${count} ${label}${count > 1 ? "s" : ""}`);
      }
    });

    return descriptions.slice(0, 3).join(". ") + ".";
  };

  // Draw bounding boxes
  useEffect(() => {
    if (
      !cameraActive ||
      !videoRef.current ||
      !canvasRef.current ||
      detections.length === 0
    )
      return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    ctx.strokeStyle = "#00ff00";
    ctx.lineWidth = 3;
    ctx.font = "bold 16px Arial";
    ctx.fillStyle = "#00ff00";

    detections.forEach((det) => {
      const x = det.x * canvas.width;
      const y = det.y * canvas.height;
      const w = det.width * canvas.width;
      const h = det.height * canvas.height;

      ctx.strokeRect(x, y, w, h);
      ctx.fillRect(x, y - 25, w, 25);
      ctx.fillStyle = "#000000";
      ctx.fillText(
        `${det.label} ${(det.confidence * 100).toFixed(0)}%`,
        x + 5,
        y - 5
      );
      ctx.fillStyle = "#00ff00";
    });
  }, [detections, cameraActive]);

  // Ensure video plays when it becomes available
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !cameraActive || !video.srcObject) return;

    const ensurePlayback = async () => {
      try {
        // Small delay to ensure element is fully rendered
        await new Promise(resolve => setTimeout(resolve, 50));

        if (video.paused && video.srcObject) {
          await video.play();
          console.log("Video playback started successfully");
        }
      } catch (error) {
        console.error("Failed to ensure video playback:", error);
      }
    };

    ensurePlayback();
  }, [cameraActive]);

  // Frame capture and inference
  useEffect(() => {
    if (!cameraActive || !videoRef.current) return;

    const interval = setInterval(async () => {
      frameCountRef.current++;
      // Process every 3rd frame for performance
      if (frameCountRef.current % 3 !== 0) return;

      setIsProcessing(true);
      try {
        // Convert video frame to canvas
        const canvas = document.createElement("canvas");
        canvas.width = videoRef.current!.videoWidth;
        canvas.height = videoRef.current!.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(videoRef.current!, 0, 0);
        const imageData = canvas.toDataURL("image/jpeg", 0.8);

        // Send to backend for YOLO inference
        const response = await fetch("/api/detect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: imageData }),
        });

        if (!response.ok) throw new Error("Detection API failed");

        const data = await response.json();
        setDetections(data.detections || []);

        // Generate narration if detections changed significantly
        if (data.detections && data.detections.length > 0) {
          const narrationText = generateNarration(data.detections);
          if (
            narration.currentText !== narrationText &&
            !narration.isNarrating &&
            narrationQueueRef.current.length === 0
          ) {
            speakNarration(narrationText);
          }
        }
      } catch (error) {
        console.error("Detection error:", error);
      } finally {
        setIsProcessing(false);
      }
    }, 500); // Process every 500ms

    return () => clearInterval(interval);
  }, [cameraActive, narration.currentText, narrationEnabled]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Header */}
      <header className="bg-black border-b-2 border-primary sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-3 hover:opacity-75 transition-opacity"
          >
            <Eye className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold text-white">Vision Narrator</h1>
          </Link>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setNarrationEnabled(!narrationEnabled)}
              className={`p-3 rounded-lg border-2 font-bold transition-all ${
                narrationEnabled
                  ? "bg-primary text-white border-primary hover:brightness-110"
                  : "bg-transparent text-white border-primary hover:bg-primary/20"
              }`}
              aria-label={narrationEnabled ? "Mute narration" : "Unmute narration"}
            >
              {narrationEnabled ? (
                <Volume2 className="w-6 h-6" />
              ) : (
                <VolumeX className="w-6 h-6" />
              )}
            </button>
            {cameraActive && (
              <button
                onClick={stopCamera}
                className="p-3 rounded-lg bg-destructive text-white border-2 border-destructive font-bold hover:brightness-110 transition-all"
                aria-label="Stop camera"
              >
                <Square className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row gap-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {/* Video Section */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Video Container */}
          <div className="relative bg-black rounded-xl overflow-hidden border-2 border-primary aspect-video">
            {!cameraActive ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-black to-gray-900">
                <Eye className="w-24 h-24 text-primary mb-6 opacity-50" />
                <p className="text-white text-center font-bold text-lg mb-8 max-w-md">
                  Camera is not active. Click the button below to enable your
                  webcam.
                </p>
                <button
                  onClick={startCamera}
                  disabled={isProcessing}
                  className="flex items-center gap-3 bg-primary text-white px-8 py-4 rounded-lg font-bold text-lg hover:brightness-110 transition-all border-2 border-primary disabled:opacity-50"
                  aria-label="Start camera"
                >
                  <Play className="w-6 h-6" />
                  Start Camera
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay={true}
                  playsInline={true}
                  muted={true}
                  controls={false}
                  className="w-full h-full object-cover"
                  aria-label="Camera video stream"
                  onPlay={() => console.log("Video playing")}
                  onError={(e) => {
                    console.error("Video element error:", e);
                    setCameraError("Video playback error. Please try again.");
                  }}
                />
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full"
                  aria-hidden="true"
                />
                {isProcessing && (
                  <div className="absolute top-4 right-4 bg-accent text-black px-4 py-2 rounded-lg flex items-center gap-2 font-bold">
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </div>
                )}
              </>
            )}
          </div>

          {/* Error Messages */}
          {cameraError && (
            <div className="bg-destructive text-white p-4 rounded-lg border-2 border-destructive flex items-start gap-3 font-semibold">
              <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <p className="font-bold mb-1">Camera Error</p>
                <p className="mb-3">{cameraError}</p>
                {cameraError.includes("permission") && (
                  <div className="bg-black/30 rounded p-3 mt-3 text-sm">
                    <p className="font-bold mb-2">How to fix:</p>
                    <ol className="list-decimal list-inside space-y-1 text-white">
                      <li>Click "Start Camera" below</li>
                      <li>Look for a permission popup from your browser</li>
                      <li>Click "Allow" to grant camera access</li>
                      <li>The camera should start immediately</li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Start Button */}
          {!cameraActive && !cameraError && (
            <button
              onClick={startCamera}
              disabled={isProcessing}
              className="w-full bg-primary text-white px-8 py-4 rounded-lg font-bold text-lg hover:brightness-110 transition-all border-2 border-primary disabled:opacity-50 flex items-center justify-center gap-3"
              aria-label="Start camera"
            >
              <Play className="w-6 h-6" />
              Start Camera
            </button>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          {/* Narration Status */}
          <div className="bg-black border-2 border-primary rounded-xl p-6">
            <h3 className="text-lg font-bold text-primary mb-4 flex items-center gap-2">
              <Volume2 className="w-5 h-5" />
              Narration
            </h3>
            <div className="bg-gray-900 rounded-lg p-4 min-h-24 border border-gray-700">
              {narration.isNarrating ? (
                <p className="text-white font-semibold">{narration.currentText}</p>
              ) : detections.length > 0 ? (
                <p className="text-gray-400 text-sm">
                  {generateNarration(detections)}
                </p>
              ) : (
                <p className="text-gray-400 text-sm">
                  {cameraActive
                    ? "Waiting for objects to detect..."
                    : "Start camera to begin narration"}
                </p>
              )}
            </div>
            <button
              onClick={() =>
                detections.length > 0
                  ? speakNarration(generateNarration(detections))
                  : null
              }
              disabled={!cameraActive || detections.length === 0}
              className="w-full mt-4 bg-primary text-white px-4 py-2 rounded-lg font-bold hover:brightness-110 transition-all border border-primary disabled:opacity-50"
              aria-label="Repeat narration"
            >
              Repeat Narration
            </button>
          </div>

          {/* Detections List */}
          <div className="bg-black border-2 border-primary rounded-xl p-6">
            <h3 className="text-lg font-bold text-primary mb-4">Detected Objects</h3>
            {detections.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {detections.map((det, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-900 p-3 rounded-lg border border-gray-700 text-sm"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-primary">{det.label}</span>
                      <span className="text-gray-400">
                        {(det.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">
                {cameraActive
                  ? "No objects detected yet"
                  : "Start camera to detect objects"}
              </p>
            )}
          </div>

          {/* Help Section */}
          <div className="bg-accent text-black rounded-xl p-6 border-2 border-accent">
            <h4 className="font-bold mb-2 text-lg">Tips</h4>
            <ul className="text-sm space-y-2 font-semibold">
              <li>✓ First time? A permission popup will appear - click "Allow"</li>
              <li>✓ Look for the permission prompt in your browser</li>
              <li>✓ Ensure good lighting for better detection</li>
              <li>✓ Keep camera steady for clear narration</li>
              <li>✓ Audio will pause other sounds</li>
              <li>✓ Use keyboard accessible controls</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
