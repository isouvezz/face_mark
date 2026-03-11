import { useState, useCallback, useRef, useEffect } from 'react';

interface MediaStreamState {
  videoStream: MediaStream | null;
  audioStream: MediaStream | null;
  cameraGranted: boolean;
  micGranted: boolean;
  error: string | null;
}

export function useMediaStream() {
  const [state, setState] = useState<MediaStreamState>({
    videoStream: null,
    audioStream: null,
    cameraGranted: false,
    micGranted: false,
    error: null,
  });
  const videoRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<MediaStream | null>(null);

  const requestPermissions = useCallback(async () => {
    try {
      // Request camera
      const videoStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      videoRef.current = videoStream;

      // Request mic
      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      audioRef.current = audioStream;

      setState({
        videoStream,
        audioStream,
        cameraGranted: true,
        micGranted: true,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '권한 요청에 실패했습니다';
      setState((prev) => ({ ...prev, error: message }));
    }
  }, []);

  const stopAll = useCallback(() => {
    videoRef.current?.getTracks().forEach((t) => t.stop());
    audioRef.current?.getTracks().forEach((t) => t.stop());
    videoRef.current = null;
    audioRef.current = null;
    setState({
      videoStream: null,
      audioStream: null,
      cameraGranted: false,
      micGranted: false,
      error: null,
    });
  }, []);

  useEffect(() => {
    return () => {
      videoRef.current?.getTracks().forEach((t) => t.stop());
      audioRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return { ...state, requestPermissions, stopAll };
}
