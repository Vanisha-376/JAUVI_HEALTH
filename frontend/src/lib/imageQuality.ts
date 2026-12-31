/**
 * Real client-side Image-Quality Assessment (IQA) & Human Body-Part Validation.
 *
 * Used by the static offline adapter (Netlify) so every uploaded or captured
 * image is genuinely inspected pixel-by-pixel — never hardcoded as "GOOD".
 *
 * MEDICAL SAFETY BOUNDARY:
 * Chromatic indices (CIELAB b*, warm cast) are strictly experimental visual
 * observation metrics and CANNOT measure blood bilirubin or diagnose jaundice.
 */

export type BodyRegion = 'sclera' | 'face' | 'skin' | 'palm';

export interface ClientImageAnalysis {
  region: BodyRegion;
  lighting_note: string;
  quality_status: 'pass' | 'warn' | 'retake';
  quality_score: number;
  roi_detection_method: string;
  roi_confidence: number;
  body_part_detected: boolean;
  body_part_reason: string;
  visual_observation_summary: string;
  issues: string[];
  recommendations: string[];
  metrics: Record<string, number>;
  annotated_preview_data_url: string;
  roi_preview_data_url: string;
  disclaimer: string;
}

interface NativeFaceBox {
  boundingBox: { x: number; y: number; width: number; height: number };
  landmarks?: Array<{ type: string; locations: Array<{ x: number; y: number }> }>;
}

interface NativeFaceDetectorCtor {
  new (options?: { fastMode?: boolean; maxDetectedFaces?: number }): {
    detect: (image: ImageBitmap | HTMLCanvasElement | HTMLImageElement) => Promise<NativeFaceBox[]>;
  };
}

function rgbToYcbcr(r: number, g: number, b: number): [number, number, number] {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cr, cb];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 255;
  const v = max * 255;
  return [h, s, v];
}

/** Strict-but-inclusive human skin pixel check across Fitzpatrick I–VI. */
function isSkinPixel(r: number, g: number, b: number): boolean {
  const [y, cr, cb] = rgbToYcbcr(r, g, b);
  const [h, s, v] = rgbToHsv(r, g, b);
  if (v < 45 || v > 248 || y < 38) return false;
  // Reject flat neutral gray/white/black surfaces (laptop screens, walls, paper)
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (maxC - minC < 14) return false;
  // Broad YCbCr cluster inclusive of light, tan, brown, and deep skin tones
  const ycbcrOk = cr >= 132 && cr <= 178 && cb >= 76 && cb <= 130;
  // Hue in red/orange/warm-peach band (avoid pure yellow walls, green, blue)
  const hueOk = h <= 46 || h >= 332;
  const satOk = s >= 28 && s <= 215;
  // Natural skin almost always has R > B and R >= G - 6
  const rgbOrder = r > b + 8 && r >= g - 4;
  return ycbcrOk && hueOk && satOk && rgbOrder;
}

/** Approximate sRGB -> CIELAB b* in [-128, +127]. */
function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const rl = lin(r);
  const gl = lin(g);
  const bl = lin(b);
  const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
  const y = 0.2126729 * rl + 0.7151522 * gl + 0.072175 * bl;
  const z = (0.0193339 * rl + 0.119192 * gl + 0.9503041 * bl) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image. Please capture or upload a valid photo.'));
    };
    img.src = url;
  });
}

async function tryNativeFaceDetect(
  canvas: HTMLCanvasElement
): Promise<NativeFaceBox | null> {
  const win = window as unknown as { FaceDetector?: NativeFaceDetectorCtor };
  if (!win.FaceDetector) return null;
  try {
    const detector = new win.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
    const faces = await detector.detect(canvas);
    if (!faces || faces.length === 0) return null;
    return faces.reduce((best, cur) =>
      cur.boundingBox.width * cur.boundingBox.height >
      best.boundingBox.width * best.boundingBox.height
        ? cur
        : best
    );
  } catch {
    return null;
  }
}

export async function analyzeImageBlob(
  blob: Blob,
  regionInput: string,
  lightingNote: string
): Promise<ClientImageAnalysis> {
  const region: BodyRegion = (['sclera', 'face', 'skin', 'palm'].includes(regionInput)
    ? regionInput
    : 'sclera') as BodyRegion;

  const img = await loadImageFromBlob(blob);
  const origW = img.naturalWidth || 0;
  const origH = img.naturalHeight || 0;
  if (origW < 16 || origH < 16) {
    throw new Error('Image is empty or unreadable. Please retake or upload a valid photo.');
  }

  // Work at a clean bounded size (max 640px) for fast deterministic analysis
  const maxWork = 640;
  const scale = Math.min(1, maxWork / Math.max(origW, origH));
  const w = Math.max(16, Math.round(origW * scale));
  const h = Math.max(16, Math.round(origH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const totalPixels = w * h;

  // Grayscale + global stats
  const gray = new Float32Array(totalPixels);
  let graySum = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let overexposed = 0;
  let underexposed = 0;
  let globalSkinCount = 0;
  let blueGrayNeutralCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const gy = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = gy;
    graySum += gy;
    rSum += r;
    gSum += g;
    bSum += b;
    if (gy >= 246) overexposed++;
    if (gy <= 18) underexposed++;
    if (isSkinPixel(r, g, b)) globalSkinCount++;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat < 22 || (b > r + 8 && sat < 85)) blueGrayNeutralCount++;
  }

  const brightnessMean = graySum / totalPixels;
  let varSum = 0;
  for (let i = 0; i < totalPixels; i++) {
    const d = gray[i] - brightnessMean;
    varSum += d * d;
  }
  const contrastStd = Math.sqrt(varSum / totalPixels);
  const overexposedFrac = overexposed / totalPixels;
  const underexposedFrac = underexposed / totalPixels;
  const globalSkinFrac = globalSkinCount / totalPixels;
  const neutralFrac = blueGrayNeutralCount / totalPixels;

  const rMean = rSum / totalPixels;
  const gMean = gSum / totalPixels;
  const bMean = bSum / totalPixels;
  const channelAvg = Math.max((rMean + gMean + bMean) / 3, 1);
  const rgRatio = rMean / Math.max(gMean, 1);
  const bgRatio = bMean / Math.max(gMean, 1);
  const warmCastIndex = (rMean - bMean) / channelAvg;

  // Real 3x3 Laplacian variance for blur detection
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] +
        gray[idx + w] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }
  const lapMean = lapSum / Math.max(lapCount, 1);
  const blurLaplacian = Math.max(0, lapSqSum / Math.max(lapCount, 1) - lapMean * lapMean);

  // Attempt native browser FaceDetector if available
  const nativeFace =
    region === 'face' || region === 'sclera'
      ? await tryNativeFaceDetect(workCanvas)
      : null;

  // Determine ROI box
  let rx: number;
  let ry: number;
  let rw: number;
  let rh: number;
  let roiMethod = 'center_guide_fallback';
  let roiConfidence = 0.4;

  if (nativeFace) {
    const fb = nativeFace.boundingBox;
    if (region === 'face') {
      rx = Math.max(0, Math.round(fb.x));
      ry = Math.max(0, Math.round(fb.y));
      rw = Math.max(10, Math.min(w - rx, Math.round(fb.width)));
      rh = Math.max(10, Math.min(h - ry, Math.round(fb.height)));
      roiMethod = 'browser_face_detected';
      roiConfidence = 0.9;
    } else {
      const eyeLandmark = nativeFace.landmarks?.find((l) => l.type === 'eye');
      if (eyeLandmark && eyeLandmark.locations.length > 0) {
        const pt = eyeLandmark.locations[0];
        rw = Math.max(24, Math.round(fb.width * 0.28));
        rh = Math.max(16, Math.round(fb.height * 0.16));
        rx = Math.max(0, Math.min(w - rw, Math.round(pt.x - rw / 2)));
        ry = Math.max(0, Math.min(h - rh, Math.round(pt.y - rh / 2)));
        roiMethod = 'browser_eye_detected';
        roiConfidence = 0.86;
      } else {
        rx = Math.max(0, Math.round(fb.x + fb.width * 0.14));
        ry = Math.max(0, Math.round(fb.y + fb.height * 0.24));
        rw = Math.max(10, Math.min(w - rx, Math.round(fb.width * 0.72)));
        rh = Math.max(10, Math.min(h - ry, Math.round(fb.height * 0.22)));
        roiMethod = 'face_guided_eye_band';
        roiConfidence = 0.68;
      }
    }
  } else if (region === 'sclera') {
    rw = Math.round(w * 0.44);
    rh = Math.round(h * 0.28);
    rx = Math.round((w - rw) / 2);
    ry = Math.round((h - rh) / 2);
  } else if (region === 'face') {
    rw = Math.round(w * 0.50);
    rh = Math.round(h * 0.62);
    rx = Math.round((w - rw) / 2);
    ry = Math.round((h - rh) / 2);
  } else if (region === 'palm') {
    rw = Math.round(w * 0.48);
    rh = Math.round(h * 0.50);
    rx = Math.round((w - rw) / 2);
    ry = Math.round((h - rh) / 2);
  } else {
    rw = Math.round(w * 0.40);
    rh = Math.round(h * 0.40);
    rx = Math.round((w - rw) / 2);
    ry = Math.round((h - rh) / 2);
  }

  // Analyze pixels inside ROI + surrounding ring for anatomical validation
  const roiPixels = Math.max(1, rw * rh);
  let roiSkin = 0;
  let roiBrightLowSat = 0; // sclera-like pixels
  let roiDark = 0; // pupil/iris/brow-like pixels
  let roiGraySum = 0;
  let roiEdgeCount = 0;
  let roiSatSum = 0;
  const qSkin = [0, 0, 0, 0];
  const qSize = [0, 0, 0, 0];

  let bStarSum = 0;
  let aStarSum = 0;
  let lStarSum = 0;
  let wbBStarSum = 0;
  let yellowBand = 0;
  let maskCount = 0;
  let validTargetCount = 0;

  // Color-bin histogram on skin pixels to reject flat single-color walls/paper
  const skinLumaBins = new Int32Array(8);

  for (let y = ry; y < ry + rh; y++) {
    const qy = y < ry + rh / 2 ? 0 : 2;
    for (let x = rx; x < rx + rw; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const gy = gray[idx];
      const [hue, sat, val] = rgbToHsv(r, g, b);
      const qx = x < rx + rw / 2 ? 0 : 1;
      const qi = qy + qx;
      qSize[qi]++;

      const skin = isSkinPixel(r, g, b);
      if (skin) {
        roiSkin++;
        qSkin[qi]++;
        const bin = Math.min(7, Math.floor((gy / 256) * 8));
        skinLumaBins[bin]++;
      }
      if (val > 110 && val < 248 && sat < 85) roiBrightLowSat++;
      if (gy < 75) roiDark++;
      roiGraySum += gy;
      roiSatSum += sat;

      if (x > rx && x < rx + rw - 1 && y > ry && y < ry + rh - 1) {
        const gx = Math.abs(gray[idx + 1] - gray[idx - 1]);
        const gyGrad = Math.abs(gray[idx + w] - gray[idx - w]);
        if (gx + gyGrad > 28) roiEdgeCount++;
      }

      const notGlare = val < 245;
      const notDark = val > 35;
      const inTargetMask =
        region === 'sclera'
          ? notGlare && val > 100 && sat < 110
          : notGlare && notDark && skin;

      if (inTargetMask) {
        validTargetCount++;
        maskCount++;
        const [lS, aS, bS] = rgbToLab(r, g, b);
        lStarSum += lS;
        aStarSum += aS;
        bStarSum += bS;
        const wr = Math.min(255, Math.max(0, r * (channelAvg / Math.max(rMean, 1))));
        const wg = Math.min(255, Math.max(0, g * (channelAvg / Math.max(gMean, 1))));
        const wb = Math.min(255, Math.max(0, b * (channelAvg / Math.max(bMean, 1))));
        const [, , wbB] = rgbToLab(wr, wg, wb);
        wbBStarSum += wbB;
        if (hue >= 30 && hue <= 76 && sat >= 30) yellowBand++;
      }
    }
  }

  // Surrounding ring skin fraction (used to tell an eye on a face from a laptop screen!)
  const ringPadX = Math.max(8, Math.round(rw * 0.25));
  const ringPadY = Math.max(8, Math.round(rh * 0.35));
  const sx0 = Math.max(0, rx - ringPadX);
  const sy0 = Math.max(0, ry - ringPadY);
  const sx1 = Math.min(w, rx + rw + ringPadX);
  const sy1 = Math.min(h, ry + rh + ringPadY);
  let ringSkin = 0;
  let ringTotal = 0;
  for (let y = sy0; y < sy1; y += 2) {
    for (let x = sx0; x < sx1; x += 2) {
      if (x >= rx && x < rx + rw && y >= ry && y < ry + rh) continue;
      const p = (y * w + x) * 4;
      ringTotal++;
      if (isSkinPixel(data[p], data[p + 1], data[p + 2])) ringSkin++;
    }
  }

  // ROI tonal variance (std)
  const roiMean = roiGraySum / roiPixels;
  let roiVar = 0;
  for (let y = ry; y < ry + rh; y++) {
    for (let x = rx; x < rx + rw; x++) {
      const d = gray[y * w + x] - roiMean;
      roiVar += d * d;
    }
  }
  const roiStd = Math.sqrt(roiVar / roiPixels);
  const roiSkinFrac = roiSkin / roiPixels;
  const roiBrightFrac = roiBrightLowSat / roiPixels;
  const roiDarkFrac = roiDark / roiPixels;
  const roiEdgeDensity = roiEdgeCount / roiPixels;
  const roiSatMean = roiSatSum / roiPixels;
  const ringSkinFrac = ringTotal > 0 ? ringSkin / ringTotal : 0;
  const qSkinFracs = qSkin.map((c, i) => c / Math.max(1, qSize[i]));
  const quadrantsWithSkin = qSkinFracs.filter((f) => f >= 0.14).length;
  const activeSkinBins = Array.from(skinLumaBins).filter((c) => c > roiSkin * 0.04).length;
  const maskCoverage = validTargetCount / roiPixels;

  // --- Human Body-Part Presence Validation ---
  let bodyPartDetected = true;
  let bodyPartReason = '';
  let maxAllowedScore = 100;

  const isTooBlankOrDark =
    brightnessMean < 30 ||
    brightnessMean > 246 ||
    (contrastStd < 6 && roiStd < 6) ||
    (contrastStd < 14 && globalSkinFrac < 0.25);

  if (isTooBlankOrDark) {
    bodyPartDetected = false;
    bodyPartReason = 'Frame appears blank, overly dark, or washed out — no human body part visible.';
    maxAllowedScore = 25;
  } else if (region === 'face') {
    if (nativeFace && roiSkinFrac >= 0.18) {
      bodyPartDetected = true;
      bodyPartReason = 'Human face detected.';
    } else if (roiSkinFrac < 0.28 || quadrantsWithSkin < 3 || neutralFrac > 0.72 || roiStd < 18) {
      bodyPartDetected = false;
      bodyPartReason =
        'No clear human face detected. Non-face objects (screens, rooms, walls, furniture) are rejected. Center your face in even daylight.';
      maxAllowedScore = 34;
    } else if (roiSkinFrac < 0.42 || activeSkinBins < 2) {
      bodyPartDetected = false;
      bodyPartReason =
        'Face framing is uncertain or too much background/object is visible. Move closer so your face fills the guide box.';
      maxAllowedScore = 44;
    } else {
      bodyPartDetected = true;
      roiMethod = 'skin_region_heuristic';
      roiConfidence = 0.62;
      bodyPartReason = 'Facial skin-tone distribution detected (unverified without ML landmark model).';
      maxAllowedScore = 88;
    }
  } else if (region === 'sclera') {
    const hasNativeEye = roiMethod === 'browser_eye_detected' || roiMethod === 'face_guided_eye_band';
    const hasEyeContext =
      (roiSkinFrac >= 0.16 || ringSkinFrac >= 0.28) &&
      roiBrightFrac >= 0.06 &&
      roiBrightFrac <= 0.82 &&
      roiDarkFrac >= 0.04 &&
      roiDarkFrac <= 0.70 &&
      neutralFrac < 0.70;
    if (hasNativeEye && (roiSkinFrac >= 0.10 || ringSkinFrac >= 0.20)) {
      bodyPartDetected = true;
      bodyPartReason = 'Eye region located inside detected face.';
    } else if (!hasEyeContext) {
      bodyPartDetected = false;
      bodyPartReason =
        'No clear human eye / sclera region detected. Screens, laptops, rooms, and distant objects cannot be checked as Eye White. Hold the camera close so your eye and eyelids fill the oval guide.';
      maxAllowedScore = 34;
    } else {
      bodyPartDetected = true;
      roiMethod = 'eye_tone_heuristic';
      roiConfidence = 0.56;
      bodyPartReason = 'Likely eye-and-skin close-up region detected.';
      maxAllowedScore = 84;
    }
  } else if (region === 'palm') {
    if (roiSkinFrac < 0.36 || quadrantsWithSkin < 3 || neutralFrac > 0.68 || activeSkinBins < 2 || roiEdgeDensity < 0.015) {
      bodyPartDetected = false;
      bodyPartReason =
        'No clear open human palm detected. Place your open palm flat inside the guide box under neutral daylight (avoid walls, laptops, or blankets).';
      maxAllowedScore = 35;
    } else if (roiSkinFrac < 0.50) {
      bodyPartDetected = false;
      bodyPartReason =
        'Only partial skin/palm area found inside the guide. Move closer so your palm fills most of the frame.';
      maxAllowedScore = 46;
    } else {
      bodyPartDetected = true;
      roiMethod = 'palm_skin_heuristic';
      roiConfidence = 0.65;
      bodyPartReason = 'Palm skin-tone coverage and crease texture detected.';
      maxAllowedScore = 90;
    }
  } else {
    // skin patch (forearm / forehead)
    if (roiSkinFrac < 0.45 || quadrantsWithSkin < 3 || neutralFrac > 0.65 || roiSatMean < 26) {
      bodyPartDetected = false;
      bodyPartReason =
        'No clear human skin patch detected. Point the camera directly at your inner forearm or forehead (15–25 cm away), not objects or backgrounds.';
      maxAllowedScore = 35;
    } else if (roiEdgeDensity > 0.24 || roiStd > 62) {
      // Very cluttered scene with brown/beige bedsheets, wood grain, laptops, text, etc.
      bodyPartDetected = false;
      bodyPartReason =
        'Image looks like a cluttered scene or non-skin object rather than a close-up skin patch. Fill the guide box evenly with plain skin.';
      maxAllowedScore = 38;
    } else {
      bodyPartDetected = true;
      roiMethod = 'skin_patch_heuristic';
      roiConfidence = 0.66;
      bodyPartReason = 'Human skin-tone patch coverage detected.';
      maxAllowedScore = 90;
    }
  }

  // Also reject severe non-human clutter when global skin is nearly absent
  if (globalSkinFrac < 0.08 && bodyPartDetected && roiMethod !== 'browser_eye_detected') {
    bodyPartDetected = false;
    bodyPartReason = `Very little human skin tone detected (${Math.round(globalSkinFrac * 100)}%). Please capture a clear ${region} photo.`;
    maxAllowedScore = Math.min(maxAllowedScore, 32);
  }

  // --- Transparent Quality Scoring (0–100) ---
  const issues: string[] = [];
  const recommendations: string[] = [];
  let score = 100;

  if (!bodyPartDetected) {
    score -= 60;
    issues.push(bodyPartReason);
    recommendations.push(
      region === 'sclera'
        ? 'Move closer so your eye white, iris, and eyelids fill the dashed oval.'
        : region === 'face'
        ? 'Face the camera straight-on in even daylight so your face fills the box.'
        : region === 'palm'
        ? 'Hold your open palm flat inside the guide box from 15–25 cm away.'
        : 'Hold the camera 15–25 cm from clean forearm or forehead skin with no objects in the frame.'
    );
  }

  const minDim = Math.min(origW, origH);
  if (minDim < 320) {
    score -= 28;
    issues.push(`Low resolution (${origW}×${origH}px).`);
    recommendations.push('Use a higher-resolution capture (at least 640×480px).');
  } else if (minDim < 480) {
    score -= 10;
    issues.push(`Moderate resolution (${origW}×${origH}px).`);
  }

  if (blurLaplacian < 35) {
    score -= 30;
    issues.push('Image appears noticeably blurred or out of focus.');
    recommendations.push('Hold the device steady and tap to focus before capturing.');
  } else if (blurLaplacian < 75) {
    score -= 12;
    issues.push('Slight motion blur or soft focus detected.');
  }

  if (brightnessMean < 65) {
    score -= 26;
    issues.push('Lighting is too dark / underexposed.');
    recommendations.push('Move near natural daylight or turn on even white room lighting.');
  } else if (brightnessMean > 208) {
    score -= 22;
    issues.push('Image is overexposed / washed out.');
    recommendations.push('Avoid direct flash or facing a bright window/lamp.');
  }

  if (overexposedFrac > 0.14) {
    score -= 16;
    issues.push('Strong glare or clipped highlights detected.');
    recommendations.push('Tilt slightly to reduce reflection or flash glare.');
  }

  if (underexposedFrac > 0.25) {
    score -= 15;
    issues.push('Large dark shadow region present.');
  }

  const warmThreshold =
    (region === 'skin' || region === 'palm') && globalSkinFrac > 0.4 ? 0.58 : 0.24;
  if (warmCastIndex > warmThreshold || warmCastIndex < -0.24) {
    score -= 16;
    issues.push(
      warmCastIndex > 0
        ? 'Strong warm/yellow ambient light cast detected (can mimic yellow tint).'
        : 'Strong cool/blue ambient light cast detected (can mask yellow tint).'
    );
    recommendations.push('Use neutral daylight or balanced white indoor lighting.');
  }

  if (contrastStd < 18 && !(bodyPartDetected && (region === 'skin' || region === 'palm'))) {
    score -= 14;
    issues.push('Low tonal contrast in the frame.');
  }

  if (maskCoverage < 0.12 && bodyPartDetected) {
    score -= 18;
    issues.push('Limited visible target pixels inside the selected region.');
  }

  score = Math.max(0, Math.min(maxAllowedScore, Math.round(score)));

  let qualityStatus: 'pass' | 'warn' | 'retake';
  if (!bodyPartDetected) {
    qualityStatus = 'retake';
  } else if (
    score >= 75 &&
    !issues.some((i) => i.toLowerCase().includes('blurred') || i.toLowerCase().includes('too dark'))
  ) {
    qualityStatus = 'pass';
  } else if (score >= 50) {
    qualityStatus = 'warn';
  } else {
    qualityStatus = 'retake';
  }

  const bStarMean = maskCount > 0 ? bStarSum / maskCount : 0;
  const aStarMean = maskCount > 0 ? aStarSum / maskCount : 0;
  const lStarMean = maskCount > 0 ? lStarSum / maskCount : 0;
  const wbBStarMean = maskCount > 0 ? wbBStarSum / maskCount : 0;
  const yellowBandFrac = maskCount > 0 ? yellowBand / maskCount : 0;

  // Honest visual observation summary
  let visualNote: string;
  if (!bodyPartDetected) {
    visualNote = `REJECTED — ${bodyPartReason}`;
  } else if (qualityStatus === 'retake') {
    visualNote =
      'Image quality is too low for a reliable visual observation. Please retake under balanced daylight.';
  } else if (region === 'sclera' && wbBStarMean >= 18) {
    visualNote =
      'Noticeable warm/yellow shift observed in the eye-white region after light compensation. Camera tint alone cannot confirm jaundice — consider a bilirubin blood test.';
  } else if (region === 'sclera' && wbBStarMean >= 11) {
    visualNote =
      'Mild warm chromatic shift observed in the eye-white region. Lighting and camera processing affect this reading; pair with symptoms and lab tests.';
  } else if (region === 'sclera') {
    visualNote =
      'Low warm/yellow shift observed in the cropped eye region. IMPORTANT: A normal-looking camera check does NOT rule out jaundice or elevated bilirubin.';
  } else {
    visualNote = `Local on-device quality check completed for ${region}. Skin tone, camera auto-white-balance, and room bulbs affect color metrics — use only as supplementary context.`;
  }

  if (recommendations.length === 0) {
    recommendations.push('Capture quality looks acceptable for logging an experimental observation.');
  }
  recommendations.push('Always confirm suspected jaundice with clinical evaluation and bilirubin testing.');

  // Generate annotated preview + cropped ROI preview data URLs
  const annotCanvas = document.createElement('canvas');
  annotCanvas.width = w;
  annotCanvas.height = h;
  const actx = annotCanvas.getContext('2d');
  let annotatedUrl = '';
  let roiUrl = '';
  if (actx) {
    actx.drawImage(workCanvas, 0, 0);
    const stroke =
      qualityStatus === 'pass' ? '#087F8C' : qualityStatus === 'warn' ? '#D97706' : '#DC2626';
    actx.strokeStyle = stroke;
    actx.lineWidth = Math.max(3, Math.round(Math.min(w, h) / 140));
    actx.strokeRect(rx, ry, rw, rh);

    const tag = bodyPartDetected
      ? `ROI: ${region.toUpperCase()} | IQA: ${score}/100 (${qualityStatus.toUpperCase()})`
      : `INVALID ${region.toUpperCase()} | RETAKE (${score}/100)`;
    actx.font = 'bold 13px sans-serif';
    const textW = Math.min(w - rx, Math.max(200, actx.measureText(tag).width + 14));
    const barY = Math.max(0, ry - 24);
    actx.fillStyle = stroke;
    actx.fillRect(rx, barY, textW, 24);
    actx.fillStyle = '#FFFFFF';
    actx.fillText(tag, rx + 6, barY + 16);
    annotatedUrl = annotCanvas.toDataURL('image/png');

    const roiCanvas = document.createElement('canvas');
    roiCanvas.width = rw;
    roiCanvas.height = rh;
    const rctx = roiCanvas.getContext('2d');
    if (rctx) {
      rctx.drawImage(workCanvas, rx, ry, rw, rh, 0, 0, rw, rh);
      roiUrl = roiCanvas.toDataURL('image/png');
    }
  }

  return {
    region,
    lighting_note: lightingNote,
    quality_status: qualityStatus,
    quality_score: score,
    roi_detection_method: roiMethod,
    roi_confidence: Number(roiConfidence.toFixed(2)),
    body_part_detected: bodyPartDetected,
    body_part_reason: bodyPartReason,
    visual_observation_summary: visualNote,
    issues,
    recommendations,
    metrics: {
      resolution_width: origW,
      resolution_height: origH,
      blur_laplacian_var: Number(blurLaplacian.toFixed(2)),
      brightness_mean: Number(brightnessMean.toFixed(2)),
      contrast_std: Number(contrastStd.toFixed(2)),
      overexposed_fraction: Number(overexposedFrac.toFixed(4)),
      underexposed_fraction: Number(underexposedFrac.toFixed(4)),
      warm_ambient_cast_index: Number(warmCastIndex.toFixed(3)),
      rg_ratio: Number(rgRatio.toFixed(3)),
      bg_ratio: Number(bgRatio.toFixed(3)),
      roi_skin_fraction: Number(roiSkinFrac.toFixed(3)),
      global_skin_fraction: Number(globalSkinFrac.toFixed(3)),
      valid_pixel_coverage: Number(maskCoverage.toFixed(3)),
      cielab_l_star: Number(lStarMean.toFixed(2)),
      cielab_a_star: Number(aStarMean.toFixed(2)),
      cielab_b_star_raw: Number(bStarMean.toFixed(2)),
      cielab_b_star_white_balanced: Number(wbBStarMean.toFixed(2)),
      hsv_yellow_band_fraction: Number(yellowBandFrac.toFixed(4)),
    },
    annotated_preview_data_url: annotatedUrl,
    roi_preview_data_url: roiUrl,
    disclaimer:
      'On-device experimental visual quality check only. Camera metrics cannot measure blood bilirubin and must never confirm or rule out jaundice, especially in newborns.',
  };
}
