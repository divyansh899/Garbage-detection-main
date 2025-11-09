import { useState, useRef, useEffect, useCallback } from "react";
import { Camera, CameraOff, Circle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CameraCaptureProps {
  onImageCapture: (imageData: string) => void;
  isProcessing: boolean;
}

export const CameraCapture = ({ onImageCapture, isProcessing }: CameraCaptureProps) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Handle video element when stream is set
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamRef.current || !isStreaming) return;

    const handleLoadedMetadata = async () => {
      console.log('Video metadata loaded, attempting to play...');
      try {
        await video.play();
        console.log('Video playing successfully');
        setIsVideoReady(true);
      } catch (err) {
        console.error('Error playing video:', err);
        setError('Unable to play video stream. Please try again.');
        setIsVideoReady(false);
      }
    };

    const handlePlaying = () => {
      console.log('Video is playing');
      setIsVideoReady(true);
    };

    const handleError = (e: Event) => {
      console.error('Video error:', e);
      setError('Error loading video stream.');
      setIsVideoReady(false);
    };

    // Set up event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('error', handleError);

    // Try to play immediately if stream is already set
    if (video.srcObject && video.readyState >= 2) {
      video.play().catch(err => {
        console.log('Immediate play failed, waiting for metadata:', err);
      });
    }

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('error', handleError);
    };
  }, [isStreaming]);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      setIsVideoReady(false);
      
      // Try to get user media with preferred settings
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment', // Use back camera on mobile if available
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        });
      } catch (err) {
        // Fallback to user camera if environment camera fails (e.g., on desktop)
        console.log('Environment camera not available, trying user camera...');
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        });
      }

      // Store stream reference
      streamRef.current = stream;
      
      // Set stream to video element
      setIsStreaming(true);
      
      // Use setTimeout to ensure video element is rendered
      setTimeout(() => {
        if (videoRef.current) {
          console.log('Setting video srcObject');
          videoRef.current.srcObject = stream;
          
          // Try to play immediately
          videoRef.current.play()
            .then(() => {
              console.log('Video play successful');
              setIsVideoReady(true);
            })
            .catch(err => {
              console.log('Initial play failed, waiting for loadedmetadata:', err);
              // Don't set error here, let the event handlers handle it
            });
        } else {
          console.error('Video element not found');
          setError('Video element not available. Please refresh the page.');
          setIsStreaming(false);
        }
      }, 50);
    } catch (err) {
      console.error('Error accessing camera:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      if (errorMessage.includes('Permission denied') || errorMessage.includes('NotAllowedError')) {
        setError('Camera permission denied. Please allow camera access in your browser settings.');
      } else if (errorMessage.includes('NotFoundError') || errorMessage.includes('DevicesNotFoundError')) {
        setError('No camera found. Please connect a camera and try again.');
      } else {
        setError('Unable to access camera. Please check permissions and try again.');
      }
      setIsStreaming(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.pause();
    }
    setIsStreaming(false);
    setIsVideoReady(false);
  }, []);

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) {
      setError('Video not ready. Please wait for camera to load.');
      return;
    }

    const video = videoRef.current;
    
    // Check if video is ready
    if (video.readyState !== video.HAVE_ENOUGH_DATA && video.readyState !== video.HAVE_CURRENT_DATA) {
      setError('Video not ready. Please wait a moment and try again.');
      return;
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      setError('Unable to capture image. Please try again.');
      return;
    }

    // Set canvas dimensions to match video
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    
    if (width === 0 || height === 0) {
      setError('Video dimensions not available. Please wait for camera to fully load.');
      return;
    }

    canvas.width = width;
    canvas.height = height;

    // Draw the current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Resize image to max 1920x1920 to reduce payload size (OpenCV will resize to 224x224 anyway)
    const maxDimension = 1920;
    let finalWidth = width;
    let finalHeight = height;
    let outputCanvas = canvas;
    
    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        finalWidth = maxDimension;
        finalHeight = (height * maxDimension) / width;
      } else {
        finalHeight = maxDimension;
        finalWidth = (width * maxDimension) / height;
      }
      
      // Create a temporary canvas for resizing
      const tempCanvas = document.createElement('canvas');
      const tempContext = tempCanvas.getContext('2d');
      if (tempContext) {
        tempCanvas.width = finalWidth;
        tempCanvas.height = finalHeight;
        tempContext.drawImage(canvas, 0, 0, finalWidth, finalHeight);
        outputCanvas = tempCanvas;
      }
    }

    // Convert to base64 image data with reduced quality (0.7) to reduce payload size
    const imageData = outputCanvas.toDataURL('image/jpeg', 0.7);
    setCapturedImage(imageData);
    onImageCapture(imageData);
    stopCamera();
  }, [onImageCapture, stopCamera]);

  const resetCapture = useCallback(() => {
    setCapturedImage(null);
    setError(null);
    setIsVideoReady(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Create canvas element (hidden)
  useEffect(() => {
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.style.display = 'none';
      document.body.appendChild(canvas);
      canvasRef.current = canvas;
    }
    return () => {
      if (canvasRef.current && canvasRef.current.parentNode) {
        canvasRef.current.parentNode.removeChild(canvasRef.current);
      }
    };
  }, []);

  if (capturedImage) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4 animate-fade-in">
        <div className="relative rounded-2xl overflow-hidden bg-muted shadow-glow">
          <img 
            src={capturedImage} 
            alt="Captured garbage" 
            className="w-full h-auto max-h-96 object-contain"
          />
          <div className="absolute top-4 right-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={resetCapture}
              disabled={isProcessing}
            >
              <X className="w-4 h-4 mr-2" />
              Retake
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {error && (
        <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
          {error}
        </div>
      )}

      {!isStreaming ? (
        <div className="border-2 border-dashed rounded-2xl p-12 border-border bg-card hover:border-primary/50 transition-all cursor-pointer group">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <div className="p-6 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <Camera className="w-12 h-12 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">Use Camera</h3>
              <p className="text-muted-foreground mb-4">
                Click to start your camera and capture an image
              </p>
              <Button
                onClick={startCamera}
                disabled={isProcessing}
                size="lg"
                className="px-8"
              >
                <Camera className="w-5 h-5 mr-2" />
                Start Camera
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-fade-in">
          <div className="relative rounded-2xl overflow-hidden bg-black shadow-glow border-2 border-primary/20" style={{ minHeight: '400px' }}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ 
                minHeight: '400px',
                display: 'block',
                width: '100%',
                height: 'auto'
              }}
            />
            {!isVideoReady && isStreaming && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10">
                <div className="text-white text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                  <p>Loading camera...</p>
                </div>
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
              <div className="border-2 border-primary/50 rounded-lg w-64 h-64 md:w-80 md:h-80" />
            </div>
          </div>
          
          <div className="flex justify-center gap-4">
            <Button
              variant="outline"
              size="lg"
              onClick={stopCamera}
              disabled={isProcessing}
            >
              <CameraOff className="w-5 h-5 mr-2" />
              Stop Camera
            </Button>
            <Button
              size="lg"
              onClick={captureImage}
              disabled={isProcessing}
              className="px-8 shadow-glow hover:scale-105 transition-all"
            >
              <Circle className="w-5 h-5 mr-2 fill-current" />
              Capture Image
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
