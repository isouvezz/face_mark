import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';

export interface VideoPanelHandle {
  getVideoElement(): HTMLVideoElement | null;
}

export const VideoPanel = forwardRef<VideoPanelHandle>(function VideoPanel(_, ref) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasStream, setHasStream] = useState(false);

  useImperativeHandle(ref, () => ({
    getVideoElement() {
      return videoRef.current;
    },
  }));

  useEffect(() => {
    let stream: MediaStream | null = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setHasStream(true);
          setError(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Permission') || msg.includes('NotAllowed')) {
          setError('Camera permission denied. Please allow camera access and reload.');
        } else if (msg.includes('NotFound') || msg.includes('DevicesNotFound')) {
          setError('No camera found. Please connect a camera and reload.');
        } else {
          setError(`Camera error: ${msg}`);
        }
      }
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (error) {
    return <div className="video-placeholder video-error">{error}</div>;
  }

  if (!hasStream) {
    return <div className="video-placeholder">Requesting camera access...</div>;
  }

  return (
    <div className="video-container">
      <video ref={videoRef} muted playsInline />
    </div>
  );
});
