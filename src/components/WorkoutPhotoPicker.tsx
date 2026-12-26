import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera as CameraIcon, Image as ImageIcon, SwitchCamera, X } from 'lucide-react';
import {
  compressImageDataUrl,
  estimateDataUrlKb,
  pickNativePhoto,
  readFileAsCompressedDataUrl,
} from '../utils/photo';

interface WorkoutPhotoPickerProps {
  photoDataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
  compact?: boolean;
}

export const WorkoutPhotoPicker: React.FC<WorkoutPhotoPickerProps> = ({
  photoDataUrl,
  onChange,
  compact = false,
}) => {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!cameraModalOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    const startStream = async () => {
      stopCameraStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        // Fallback to native file capture if browser camera stream isn't accessible
        setCameraModalOpen(false);
        cameraInputRef.current?.click();
      }
    };

    void startStream();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraModalOpen, facingMode]);

  const handleTakePhoto = async () => {
    setErrorMsg(null);
    if (Capacitor.isNativePlatform()) {
      setBusy(true);
      try {
        const url = await pickNativePhoto('camera');
        if (url) onChange(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Camera cancelled.';
        if (!msg.toLowerCase().includes('cancel')) {
          setErrorMsg(msg);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function'
    ) {
      setCameraModalOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  };

  const handlePickGallery = async () => {
    setErrorMsg(null);
    if (Capacitor.isNativePlatform()) {
      setBusy(true);
      try {
        const url = await pickNativePhoto('gallery');
        if (url) onChange(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gallery cancelled.';
        if (!msg.toLowerCase().includes('cancel')) {
          setErrorMsg(msg);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    galleryInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const compressed = await readFileAsCompressedDataUrl(file);
      onChange(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      setBusy(false);
    }
  };

  const handleSnapFromVideo = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const rawUrl = canvas.toDataURL('image/jpeg', 0.85);
    const compressed = await compressImageDataUrl(rawUrl);
    setCameraModalOpen(false);
    onChange(compressed);
  };

  return (
    <div className="space-y-2">
      {/* Hidden browser fallbacks */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {photoDataUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-neutral-800 bg-black">
          <img
            src={photoDataUrl}
            alt="Workout preview"
            className={compact ? 'max-h-44 w-full object-cover' : 'max-h-64 w-full object-cover'}
          />
          <div className="flex items-center justify-between border-t border-neutral-800 bg-[#0D0D0D] px-3 py-2 text-[11px] text-neutral-400">
            <span>Workout photo ready ({estimateDataUrlKb(photoDataUrl)} KB)</span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 font-bold text-orange-400 hover:text-orange-300"
            >
              <X className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleTakePhoto()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-black px-3 py-2.5 text-xs font-bold text-white transition hover:border-orange-500 hover:text-orange-400 disabled:opacity-50"
          >
            <CameraIcon className="h-4 w-4 text-orange-400" />
            <span>{busy ? 'Opening...' : 'Take Photo'}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePickGallery()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-black px-3 py-2.5 text-xs font-bold text-white transition hover:border-orange-500 hover:text-orange-400 disabled:opacity-50"
          >
            <ImageIcon className="h-4 w-4 text-orange-400" />
            <span>Gallery</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="text-[11px] font-medium text-orange-400">{errorMsg}</p>
      )}

      {/* In-app Camera Viewfinder Modal for browsers */}
      {cameraModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="In-App Workout Camera"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-800 bg-[#0D0D0D]">
            <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
              <span className="text-sm font-extrabold text-white">Take Workout Photo</span>
              <button
                type="button"
                onClick={() => setCameraModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
                aria-label="Close camera"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className="max-h-96 w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                }
                className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-black px-3 py-2 text-xs font-bold text-white"
              >
                <SwitchCamera className="h-4 w-4 text-orange-400" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSnapFromVideo()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 py-2.5 text-sm font-extrabold text-black hover:bg-orange-400"
              >
                <CameraIcon className="h-4 w-4" />
                <span>Capture Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
