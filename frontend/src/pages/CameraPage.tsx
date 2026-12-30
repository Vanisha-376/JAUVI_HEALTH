import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  VideoOff,
  RotateCcw,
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
import type { CameraAnalysisResult, PatientProfile } from '../types';
import { EmptyState, StatusBadge } from '../components/StateViews';

interface CameraPageProps {
  patient: PatientProfile | null;
}

const REGIONS = [
  { id: 'sclera', label: 'Sclera (Eye White)', role: 'Primary', icon: Eye, tip: 'Look gently aside in even natural daylight so the white portion of the eye is visible without flash.' },
  { id: 'face', label: 'Face', role: 'Supplementary', icon: User, tip: 'Center the face evenly without harsh side shadows or warm incandescent bulbs.' },
  { id: 'skin', label: 'Visible Skin', role: 'Supplementary', icon: Sun, tip: 'Capture inner forearm or forehead patch steadily from 15–25 cm away.' },
  { id: 'palm', label: 'Palm', role: 'Supplementary', icon: Hand, tip: 'Keep palm open and flat under neutral white or daylight illumination.' },
];

export const CameraPage: React.FC<CameraPageProps> = ({ patient }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [region, setRegion] = useState('sclera');
  const [lightingNote, setLightingNote] = useState('Natural daylight');
  const [cameraActive, setCameraActive] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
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

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const startCamera = async () => {
    setPermissionError(null);
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionError('Live camera API is unavailable in this browser context. Use the image upload option below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: region === 'sclera' || region === 'face' ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e) {
      setPermissionError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in browser settings or upload a photo below.'
          : 'Could not open webcam/camera device. Check device connection or upload a photo below.'
      );
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) {
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedBlob(blob);
        setCapturedUrl(URL.createObjectURL(blob));
        setAnalysis(null);
        stopCamera();
      }
    }, 'image/png');
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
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
        title="Select a patient profile first"
        description="Create or choose an Adult, Child, or Newborn profile in My Health before capturing a camera observation."
      />
    );
  }

  const activeRegion = REGIONS.find((r) => r.id === region) || REGIONS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">Real-Time Multi-Region Camera Intelligence</h2>
          <p className="text-sm text-[#52677C] mt-1">
            Active Profile: <strong className="text-[#142B45]">{patient.display_name}</strong> ({patient.patient_group}) · OpenCV Image-Quality Assessment & ROI Detection
          </p>
        </div>
        <StatusBadge label="NON-DIAGNOSTIC OBSERVATION" tone="gold" />
      </div>

      {patient.patient_group === 'newborn' && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm font-medium">
          <strong>CRITICAL NEWBORN CAUTION:</strong> Never use camera screening to rule out neonatal jaundice or replace recommended bilirubin measurement (TcB/TSB) and pediatric evaluation.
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
                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${r.role === 'Primary' ? 'bg-[#087F8C] text-white' : 'bg-[#EDF2F6] text-[#52677C]'}`}>
                  {r.role}
                </span>
              </div>
              <div className="text-sm font-bold text-[#142B45]">{r.label}</div>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#52677C] bg-white border border-[#DDE6EC] rounded-xl px-4 py-2.5">
        <strong>Guidance:</strong> {activeRegion.tip} Note: Nails and tongue are educational references only and are not used as standalone indicators.
      </p>

      {/* Main Capture & Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Live Camera / Preview */}
        <div className="jauvi-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-[#142B45]">Capture Preview</h3>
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
            {cameraActive && (
              <>
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className={`border-2 border-dashed border-[#E9B949] ${region === 'sclera' ? 'w-48 h-24 rounded-full' : 'w-52 h-64 rounded-2xl'}`} />
                </div>
              </>
            )}
            {!cameraActive && capturedUrl && (
              <img src={capturedUrl} alt={`Captured ${region} preview`} className="w-full h-full object-contain bg-[#0E1E31]" />
            )}
            {!cameraActive && !capturedUrl && (
              <div className="text-center p-6 text-[#CFE6EA] space-y-2">
                <Camera className="w-10 h-10 mx-auto text-[#E9B949]" />
                <p className="text-sm font-medium">Start live camera or upload a photo to run OpenCV quality checks.</p>
                <p className="text-xs text-[#9FB3C8]">Images are analyzed strictly for quality & experimental chromatic indices.</p>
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
              <button type="button" onClick={startCamera} className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-2">
                <Camera className="w-4 h-4" /> Enable Live Camera
              </button>
            )}
            {cameraActive && (
              <>
                <button type="button" onClick={captureFrame} className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-2">
                  <Camera className="w-4 h-4" /> Capture Frame
                </button>
                <button type="button" onClick={stopCamera} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
                  <VideoOff className="w-4 h-4" /> Stop Camera
                </button>
              </>
            )}
            {capturedBlob && (
              <>
                <button type="button" onClick={handleAnalyze} disabled={analyzing} className="jauvi-btn-primary px-5 py-2.5 text-sm">
                  {analyzing ? 'Analyzing with OpenCV...' : 'Analyze Image Quality'}
                </button>
                <button type="button" onClick={handleRetake} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" /> Retake
                </button>
              </>
            )}
            <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFilePick} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="jauvi-btn-secondary px-4 py-2.5 text-sm flex items-center gap-2">
              <Upload className="w-4 h-4" /> Upload Image
            </button>
          </div>
        </div>

        {/* Right: Analysis & Quality Feedback */}
        <div className="jauvi-card p-5 space-y-4">
          <h3 className="font-bold text-sm text-[#142B45]">Image-Quality Assessment & ROI Output</h3>
          {!analysis ? (
            <div className="py-12 text-center text-sm text-[#627D98] border border-dashed border-[#DDE6EC] rounded-xl px-6">
              Capture or upload an image and click <strong>Analyze Image Quality</strong> to evaluate lighting, blur, exposure, glare, resolution, white-balance cast, and ROI framing.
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
                  label={analysis.quality_status === 'pass' ? 'QUALITY PASS' : analysis.quality_status === 'warn' ? 'FAIR / WARN' : 'PLEASE RETAKE'}
                  tone={analysis.quality_status === 'pass' ? 'green' : analysis.quality_status === 'warn' ? 'gold' : 'red'}
                />
              </div>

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
          <h3 className="font-bold text-sm text-[#142B45]">Recent Observation History</h3>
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
                    <td className="py-2 pr-3 font-semibold capitalize text-[#142B45]">{h.region} {h.is_demo && <span className="text-[#9A7209]">(DEMO)</span>}</td>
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
