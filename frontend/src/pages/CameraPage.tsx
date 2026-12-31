import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  VideoOff,
  RotateCcw,
  RefreshCw,
  Upload,
  Eye,
  User,
  Hand,
  Sun,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { I18N } from '../lib/i18n';
import type { CameraAnalysisResult, Language, PatientProfile } from '../types';
import { EmptyState, StatusBadge } from '../components/StateViews';

interface CameraPageProps {
  language: Language;
  patient: PatientProfile | null;
}

const REGIONS = [
  { id: 'sclera' as const, role: 'primary' as const, icon: Eye },
  { id: 'face' as const, role: 'supplementary' as const, icon: User },
  { id: 'skin' as const, role: 'supplementary' as const, icon: Sun },
  { id: 'palm' as const, role: 'supplementary' as const, icon: Hand },
];

export const CameraPage: React.FC<CameraPageProps> = ({ language, patient }) => {
  const t = I18N[language];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [region, setRegion] = useState('sclera');
  const [lightingNote, setLightingNote] = useState('Natural daylight');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraActive, setCameraActive] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const capturedUrlRef = useRef<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<CameraAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{
    id: number;
    region: string;
    lighting_note: string;
    quality_status: string;
    quality_score: number;
    is_demo: boolean;
    created_at: string | null;
  }>>([]);

  useEffect(() => {
    capturedUrlRef.current = capturedUrl;
  }, [capturedUrl]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setVideoReady(false);
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      if (capturedUrlRef.current) {
        URL.revokeObjectURL(capturedUrlRef.current);
      }
    };
  }, []);

  // Attach MediaStream AFTER <video> is mounted and ensure playback begins reliably.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!cameraActive || !video || !stream) return;

    let cancelled = false;
    const markReady = () => {
      if (!cancelled && video.videoWidth > 0 && video.videoHeight > 0) {
        setVideoReady(true);
      }
    };

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }
    video.onloadedmetadata = () => {
      video.play().then(markReady).catch(() => {});
    };
    video.oncanplay = markReady;
    video.onplaying = markReady;

    video.play().then(markReady).catch(() => {
      // Fallback: wait for loadedmetadata/canplay event or user interaction
    });

    const timer = window.setInterval(markReady, 250);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      video.onloadedmetadata = null;
      video.oncanplay = null;
      video.onplaying = null;
    };
  }, [cameraActive]);

  const loadHistory = async (pid: number) => {
    try {
      const res = await apiFetch<{ observations: typeof history }>(`/api/camera/history/${pid}`);
      setHistory(res.observations);
    } catch {
      // ignore non-fatal history load
    }
  };

  useEffect(() => {
    if (patient) {
      loadHistory(patient.id);
    }
  }, [patient]);

  const startCamera = async (overrideFacing?: 'user' | 'environment') => {
    setPermissionError(null);
    setError(null);
    setVideoReady(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionError('Live camera API is unavailable in this browser context. Use Upload Photo below.');
      return;
    }
    // Clean up any previous stream before opening a new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    const desiredFacing =
      overrideFacing ?? (region === 'sclera' || region === 'face' ? 'user' : 'environment');
    setFacingMode(desiredFacing);

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: desiredFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (constraintErr) {
        // Retry with generic video constraint if device rejects facingMode / resolution
        if (
          constraintErr instanceof DOMException &&
          (constraintErr.name === 'OverconstrainedError' || constraintErr.name === 'NotFoundError')
        ) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }
      streamRef.current = stream;
      // Attach immediately if video element is already mounted (it always is now)
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
          if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
            setVideoReady(true);
          }
        } catch {
          // Will complete in the cameraActive effect when metadata loads
        }
      }
      setCameraActive(true);
    } catch (e) {
      setPermissionError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in browser settings or upload a photo below.'
          : e instanceof DOMException && e.name === 'NotReadableError'
          ? 'Camera is currently busy in another app/tab. Close other camera apps or upload a photo below.'
          : 'Could not open camera device. Check device connection or upload a photo below.'
      );
    }
  };

  const switchCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    void startCamera(next);
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) {
      setError('Camera stream is still starting up. Wait a moment until you see the live image, then tap Take Photo.');
      return;
    }
    setError(null);
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, vw, vh);
    canvas.toBlob((blob) => {
      if (blob) {
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedBlob(blob);
        setCapturedUrl(URL.createObjectURL(blob));
        setAnalysis(null);
        stopCamera();
      } else {
        setError('Could not capture frame from camera. Please try again or upload a photo.');
      }
    }, 'image/png');
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedBlob(f);
    setCapturedUrl(URL.createObjectURL(f));
    setAnalysis(null);
    setError(null);
    stopCamera();
  };

  const handleAnalyze = async () => {
    if (!patient || !capturedBlob) return;
    setAnalyzing(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('patient_id', String(patient.id));
      fd.append('region', region);
      fd.append('lighting_note', lightingNote);
      fd.append('device_label', navigator.userAgent.slice(0, 60));
      fd.append('file', capturedBlob, `${region}_capture.png`);
      const res = await apiFetch<CameraAnalysisResult>('/api/camera/analyze', {
        method: 'POST',
        body: fd,
      });
      setAnalysis(res);
      await loadHistory(patient.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Camera image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedBlob(null);
    setCapturedUrl(null);
    setAnalysis(null);
    setError(null);
  };

  if (!patient) {
    return (
      <EmptyState
        title={t.common.selectProfileTitle}
        description={t.common.selectProfileDesc}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">{t.camera.title}</h2>
          <p className="text-sm text-[#52677C] mt-0.5">{t.camera.subtitle}</p>
        </div>
        <span className="text-xs text-[#52677C]">{t.cameraNoteShort}</span>
      </div>

      {patient.patient_group === 'newborn' && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FDF5DF] border border-[#E9B949] text-[#5C4A00] text-xs font-medium">
          {t.newbornNoteShort}
        </div>
      )}

      {/* Region Selection */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {REGIONS.map((r) => {
          const selected = region === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRegion(r.id);
                setAnalysis(null);
              }}
              className={`p-3.5 rounded-xl border text-left transition ${
                selected ? 'bg-[#E6F4F5] border-[#087F8C]' : 'bg-white border-[#DDE6EC] hover:border-[#087F8C]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <r.icon className={`w-5 h-5 ${selected ? 'text-[#087F8C]' : 'text-[#627D98]'}`} />
                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${r.role === 'primary' ? 'bg-[#087F8C] text-white' : 'bg-[#EDF2F6] text-[#52677C]'}`}>
                  {r.role === 'primary' ? t.camera.primary : t.camera.supplementary}
                </span>
              </div>
              <div className="text-sm font-bold text-[#142B45]">{t.camera.regions[r.id]}</div>
            </button>
          );
        })}
      </div>

      {/* Main Capture & Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Live Camera / Preview */}
        <div className="jauvi-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-[#142B45]">{t.camera.capturePreview}</h3>
            <select
              aria-label="Ambient lighting condition"
              value={lightingNote}
              onChange={(e) => setLightingNote(e.target.value)}
              className="text-xs font-medium border border-[#DDE6EC] rounded-lg px-2.5 py-1 bg-[#F5F8FA] text-[#142B45]"
            >
              <option>Natural daylight</option>
              <option>Cool white LED</option>
              <option>Warm indoor bulb</option>
              <option>Dim / mixed lighting</option>
            </select>
          </div>

          <div className="relative aspect-[4/3] rounded-xl bg-[#142B45] overflow-hidden flex items-center justify-center">
            {/* Keep <video> always mounted so videoRef.current is never null when attaching srcObject */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className={`border-2 border-dashed border-[#E9B949] ${region === 'sclera' ? 'w-48 h-24 rounded-full' : 'w-52 h-64 rounded-2xl'}`} />
              </div>
            )}
            {cameraActive && !videoReady && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-white text-xs font-medium pointer-events-none">
                Starting live camera preview...
              </div>
            )}
            {!cameraActive && capturedUrl && (
              <img src={capturedUrl} alt={`Captured ${region} preview`} className="w-full h-full object-contain bg-[#0E1E31]" />
            )}
            {!cameraActive && !capturedUrl && (
              <div className="text-center p-6 text-[#CFE6EA] space-y-2">
                <Camera className="w-10 h-10 mx-auto text-[#E9B949]" />
                <p className="text-sm font-medium">{t.camera.emptyPreview}</p>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />

          {permissionError && (
            <div className="p-3 rounded-xl bg-[#FDF5DF] border border-[#E9B949] text-xs text-[#5C4A00]">{permissionError}</div>
          )}
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

          <div className="flex flex-wrap gap-2.5">
            {!cameraActive && !capturedBlob && (
              <button type="button" onClick={() => void startCamera()} className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-2">
                <Camera className="w-4 h-4" /> {t.camera.enableCamera}
              </button>
            )}
            {cameraActive && (
              <>
                <button
                  type="button"
                  onClick={captureFrame}
                  disabled={!videoReady}
                  className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <Camera className="w-4 h-4" /> {videoReady ? t.camera.captureFrame : 'Loading video...'}
                </button>
                <button type="button" onClick={switchCamera} className="jauvi-btn-secondary px-3.5 py-2.5 text-sm flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" /> {facingMode === 'user' ? 'Back Cam' : 'Front Cam'}
                </button>
                <button type="button" onClick={stopCamera} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
                  <VideoOff className="w-4 h-4" /> {t.camera.stopCamera}
                </button>
              </>
            )}
            {capturedBlob && (
              <>
                <button type="button" onClick={handleAnalyze} disabled={analyzing} className="jauvi-btn-primary px-5 py-2.5 text-sm">
                  {analyzing ? t.camera.analyzing : t.camera.analyze}
                </button>
                <button type="button" onClick={handleRetake} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" /> {t.camera.retake}
                </button>
              </>
            )}
            <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFilePick} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
              <Upload className="w-4 h-4" /> {t.camera.uploadImage}
            </button>
          </div>
        </div>

        {/* Right: Analysis & Quality Feedback */}
        <div className="jauvi-card p-5 space-y-4">
          <h3 className="font-bold text-sm text-[#142B45]">{t.camera.qualityOutput}</h3>
          {!analysis ? (
            <div className="py-12 text-center text-sm text-[#627D98] border border-dashed border-[#DDE6EC] rounded-xl px-6">
              {t.camera.emptyResult}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {analysis.quality_status === 'pass' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : analysis.quality_status === 'warn' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="font-bold text-[#142B45]">
                    IQA Score: {analysis.quality_score}/100
                  </span>
                </div>
                <StatusBadge
                  label={analysis.quality_status === 'pass' ? t.camera.pass : analysis.quality_status === 'warn' ? t.camera.warn : t.camera.retakeBadge}
                  tone={analysis.quality_status === 'pass' ? 'green' : analysis.quality_status === 'warn' ? 'gold' : 'red'}
                />
              </div>

              {analysis.body_part_detected === false && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 font-medium">
                  <strong>Invalid {analysis.region.toUpperCase()} image:</strong>{' '}
                  {analysis.body_part_reason ||
                    `No valid human ${analysis.region} was detected in this photo. Please capture the selected body part clearly in daylight.`}
                </div>
              )}

              {analysis.annotated_preview_data_url && (
                <div className="grid grid-cols-3 gap-2 items-center">
                  <img
                    src={analysis.annotated_preview_data_url}
                    alt="Annotated ROI detection preview"
                    className="col-span-2 rounded-xl border border-[#DDE6EC] w-full max-h-52 object-contain bg-[#F5F8FA]"
                  />
                  {analysis.roi_preview_data_url && (
                    <div className="text-center space-y-1">
                      <img
                        src={analysis.roi_preview_data_url}
                        alt="Cropped target region"
                        className="rounded-xl border border-[#087F8C] w-full h-28 object-cover"
                      />
                      <div className="text-[10px] font-semibold text-[#52677C]">{analysis.roi_detection_method}</div>
                    </div>
                  )}
                </div>
              )}

              <div className="p-3 rounded-xl bg-[#F5F8FA] border border-[#E5EDF2] text-xs text-[#243B53] leading-relaxed">
                <strong>Visual Observation Summary:</strong> {analysis.visual_observation_summary}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {[
                  { k: 'Blur (Laplacian)', v: analysis.metrics.blur_laplacian_var },
                  { k: 'Brightness', v: `${analysis.metrics.brightness_mean}/255` },
                  { k: 'Warm Cast Index', v: analysis.metrics.warm_ambient_cast_index },
                  { k: 'Resolution', v: `${analysis.metrics.resolution_width}×${analysis.metrics.resolution_height}` },
                  { k: 'Glare Fraction', v: `${(analysis.metrics.overexposed_fraction * 100).toFixed(1)}%` },
                  { k: 'CIELAB b* (WB)', v: analysis.metrics.cielab_b_star_white_balanced },
                ].map((m) => (
                  <div key={m.k} className="p-2.5 rounded-lg bg-[#F5F8FA] border border-[#E5EDF2]">
                    <div className="text-[#627D98] text-[10px] font-medium">{m.k}</div>
                    <div className="font-bold text-[#142B45] mt-0.5">{m.v}</div>
                  </div>
                ))}
              </div>

              {analysis.issues.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <div className="font-bold mb-1">Quality Issues Detected:</div>
                  <ul className="list-disc pl-4 space-y-0.5 m-0">
                    {analysis.issues.map((iss, i) => <li key={i}>{iss}</li>)}
                  </ul>
                </div>
              )}

              <div className="text-[11px] text-[#52677C] border-t border-[#EDF2F6] pt-2.5">
                {analysis.disclaimer}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Observation History */}
      {history.length > 0 && (
        <div className="jauvi-card p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#142B45]">{t.camera.recentHistory}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#52677C] border-b border-[#DDE6EC]">
                <tr>
                  <th className="py-2 pr-3">Region</th>
                  <th className="py-2 pr-3">Lighting</th>
                  <th className="py-2 pr-3">IQA Score</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Captured</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F8]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 pr-3 font-semibold capitalize text-[#142B45]">{h.region}</td>
                    <td className="py-2 pr-3 text-[#52677C]">{h.lighting_note}</td>
                    <td className="py-2 pr-3 font-bold">{h.quality_score}/100</td>
                    <td className="py-2 pr-3">
                      <StatusBadge label={h.quality_status.toUpperCase()} tone={h.quality_status === 'pass' ? 'green' : h.quality_status === 'warn' ? 'gold' : 'red'} />
                    </td>
                    <td className="py-2 text-[#627D98]">{h.created_at ? new Date(h.created_at).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
