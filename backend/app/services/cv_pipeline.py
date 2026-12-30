"""Real-time OpenCV Multi-Region Camera Intelligence & Image Quality Assessment (IQA).

MEDICAL SAFETY BOUNDARY:
Color indices produced here (CIELAB b*, YCbCr Cr/Cb balance, HSV yellow-hue fraction)
are strictly EXPERIMENTAL VISUAL OBSERVATION METRICS.
They DO NOT measure blood bilirubin (mg/dL), DO NOT confirm or rule out jaundice,
and must NEVER replace laboratory testing or clinical evaluation — especially in newborns.
"""
from __future__ import annotations

import base64
from typing import Any

import cv2
import numpy as np

SUPPORTED_REGIONS = {"sclera", "face", "skin", "palm"}


def _load_cascade(filename: str) -> cv2.CascadeClassifier | None:
    try:
        path = cv2.data.haarcascades + filename
        clf = cv2.CascadeClassifier(path)
        return None if clf.empty() else clf
    except Exception:
        return None


_FACE_CASCADE = _load_cascade("haarcascade_frontalface_default.xml")
_EYE_CASCADE = _load_cascade("haarcascade_eye.xml")


def _encode_png_data_url(bgr: np.ndarray, max_dim: int = 560) -> str:
    h, w = bgr.shape[:2]
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        bgr = cv2.resize(bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".png", bgr)
    if not ok:
        return ""
    return "data:image/png;base64," + base64.b64encode(buf.tobytes()).decode("ascii")


def _detect_roi(bgr: np.ndarray, region: str) -> tuple[tuple[int, int, int, int], str, float]:
    """Detect best region of interest using OpenCV Haar cascades with honest fallback labeling."""
    h, w = bgr.shape[:2]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    if region in {"sclera", "face"} and _FACE_CASCADE is not None:
        faces = _FACE_CASCADE.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5, minSize=(80, 80))
        if len(faces) > 0:
            fx, fy, fw, fh = max(faces, key=lambda r: r[2] * r[3])
            if region == "face":
                return (int(fx), int(fy), int(fw), int(fh)), "haar_face_detected", 0.90
            if _EYE_CASCADE is not None:
                eye_roi_gray = gray[fy : fy + int(fh * 0.6), fx : fx + fw]
                eyes = _EYE_CASCADE.detectMultiScale(eye_roi_gray, scaleFactor=1.1, minNeighbors=4, minSize=(24, 18))
                if len(eyes) > 0:
                    ex, ey, ew, eh = max(eyes, key=lambda r: r[2] * r[3])
                    return (int(fx + ex), int(fy + ey), int(ew), int(eh)), "haar_eye_detected", 0.85
            # Estimate upper eye band inside detected face
            return (int(fx + fw * 0.15), int(fy + fh * 0.25), int(fw * 0.70), int(fh * 0.22)), "face_guided_eye_band", 0.62

    if region == "sclera":
        # Central oval guide fallback
        rw, rh = int(w * 0.42), int(h * 0.26)
        return ((w - rw) // 2, (h - rh) // 2, rw, rh), "center_guide_fallback", 0.42
    if region == "face":
        rw, rh = int(w * 0.50), int(h * 0.62)
        return ((w - rw) // 2, (h - rh) // 2, rw, rh), "center_guide_fallback", 0.45
    if region == "palm":
        rw, rh = int(w * 0.46), int(h * 0.48)
        return ((w - rw) // 2, (h - rh) // 2, rw, rh), "center_guide_fallback", 0.50
    # skin patch
    rw, rh = int(w * 0.36), int(h * 0.36)
    return ((w - rw) // 2, (h - rh) // 2, rw, rh), "center_guide_fallback", 0.52


def _segment_observation_pixels(roi_bgr: np.ndarray, region: str) -> tuple[np.ndarray, float]:
    """Create pixel mask inside ROI focusing on likely relevant tissue (excludes extreme glare/shadow)."""
    hsv = cv2.cvtColor(roi_bgr, cv2.COLOR_BGR2HSV)
    v = hsv[:, :, 2]
    s = hsv[:, :, 1]
    not_glare = v < 245
    not_dark = v > 35

    if region == "sclera":
        # Sclera tends to be brighter and lower saturation than iris/eyelash
        mask = not_glare & (v > 95) & (s < 120)
    else:
        # Skin / palm YCrCb broad range inclusive of diverse skin tones (Fitzpatrick I–VI)
        ycrcb = cv2.cvtColor(roi_bgr, cv2.COLOR_BGR2YCrCb)
        cr = ycrcb[:, :, 1]
        cb = ycrcb[:, :, 2]
        skin_mask = (cr >= 128) & (cr <= 180) & (cb >= 72) & (cb <= 135)
        mask = not_glare & not_dark & skin_mask

    coverage = float(np.mean(mask))
    if coverage < 0.08:
        # Fall back to non-extreme pixels inside ROI while flagging lower visibility
        mask = not_glare & not_dark
    return mask, round(coverage, 3)


def analyze_image_bytes(image_bytes: bytes, region: str = "sclera", lighting_note: str = "unknown") -> dict[str, Any]:
    region = region.lower().strip()
    if region not in SUPPORTED_REGIONS:
        region = "sclera"

    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None or bgr.size == 0:
        raise ValueError("Unable to decode image. Please upload or capture a valid JPG/PNG image.")

    h, w = bgr.shape[:2]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # 1. Image-Quality Assessment (IQA)
    blur_laplacian = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness_mean = float(np.mean(gray))
    contrast_std = float(np.std(gray))
    overexposed_frac = float(np.mean(gray >= 248))
    underexposed_frac = float(np.mean(gray <= 15))
    min_dim = min(h, w)

    # White balance / illuminant color cast estimate (Gray-world deviation)
    b_mean, g_mean, r_mean = [float(x) for x in np.mean(bgr.reshape(-1, 3), axis=0)]
    channel_avg = max((r_mean + g_mean + b_mean) / 3.0, 1.0)
    rg_ratio = r_mean / max(g_mean, 1.0)
    bg_ratio = b_mean / max(g_mean, 1.0)
    warm_cast_index = float((r_mean - b_mean) / channel_avg)

    # 2. ROI detection & preprocessing
    (rx, ry, rw, rh), roi_method, roi_confidence = _detect_roi(bgr, region)
    rx, ry = max(0, rx), max(0, ry)
    rw, rh = max(1, min(rw, w - rx)), max(1, min(rh, h - ry))
    roi_bgr = bgr[ry : ry + rh, rx : rx + rw]

    # Check framing & ROI visibility
    roi_area_frac = float((rw * rh) / max(h * w, 1))
    roi_mask, mask_coverage = _segment_observation_pixels(roi_bgr, region)

    # 3. Color observation indices (NOT bilirubin concentration!)
    lab = cv2.cvtColor(roi_bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    # OpenCV LAB b*: 0..255 centered at 128 -> convert to standard [-128, +127]
    b_star_vals = lab[:, :, 2][roi_mask] - 128.0
    a_star_vals = lab[:, :, 1][roi_mask] - 128.0
    l_star_vals = (lab[:, :, 0][roi_mask] / 255.0) * 100.0

    hsv = cv2.cvtColor(roi_bgr, cv2.COLOR_BGR2HSV)
    hue_vals = hsv[:, :, 0][roi_mask]
    sat_vals = hsv[:, :, 1][roi_mask]
    # Hue 15..38 in OpenCV (30°..76° yellow band) with visible saturation
    yellow_band_frac = float(np.mean((hue_vals >= 15) & (hue_vals <= 38) & (sat_vals >= 30))) if hue_vals.size else 0.0

    b_star_mean = float(np.mean(b_star_vals)) if b_star_vals.size else 0.0
    b_star_std = float(np.std(b_star_vals)) if b_star_vals.size else 0.0
    a_star_mean = float(np.mean(a_star_vals)) if a_star_vals.size else 0.0
    l_star_mean = float(np.mean(l_star_vals)) if l_star_vals.size else 0.0

    # Gray-world lighting-compensated b* approximation (experimental diagnostic metric only)
    white_balanced_roi = roi_bgr.astype(np.float32).copy()
    white_balanced_roi[:, :, 0] *= channel_avg / max(b_mean, 1.0)
    white_balanced_roi[:, :, 1] *= channel_avg / max(g_mean, 1.0)
    white_balanced_roi[:, :, 2] *= channel_avg / max(r_mean, 1.0)
    white_balanced_roi = np.clip(white_balanced_roi, 0, 255).astype(np.uint8)
    wb_lab = cv2.cvtColor(white_balanced_roi, cv2.COLOR_BGR2LAB).astype(np.float32)
    wb_b_star_mean = float(np.mean(wb_lab[:, :, 2][roi_mask] - 128.0)) if roi_mask.any() else 0.0

    # 4. Transparent Quality Scoring (0-100)
    issues: list[str] = []
    recommendations: list[str] = []
    score = 100.0

    if min_dim < 320:
        score -= 28
        issues.append(f"Low resolution ({w}×{h}px).")
        recommendations.append("Use a higher-resolution capture (at least 640×480px).")
    elif min_dim < 480:
        score -= 10
        issues.append(f"Moderate resolution ({w}×{h}px).")

    if blur_laplacian < 35:
        score -= 32
        issues.append("Image appears noticeably blurred or out of focus.")
        recommendations.append("Hold the device steady and tap to focus before capturing.")
    elif blur_laplacian < 75:
        score -= 14
        issues.append("Slight motion blur or soft focus detected.")
        recommendations.append("Move slightly closer and keep steady for a sharper capture.")

    if brightness_mean < 65:
        score -= 26
        issues.append("Lighting is too dark / underexposed.")
        recommendations.append("Move near natural daylight or turn on even white room lighting.")
    elif brightness_mean > 205:
        score -= 22
        issues.append("Image is overexposed / washed out.")
        recommendations.append("Avoid direct flash or staring toward a bright window/lamp.")

    if overexposed_frac > 0.14:
        score -= 18
        issues.append("Strong specular glare or clipped highlights detected.")
        recommendations.append("Tilt slightly to reduce reflection or flash glare.")

    if underexposed_frac > 0.25:
        score -= 15
        issues.append("Large dark shadow region present.")
        recommendations.append("Light both sides of the area evenly to minimize shadows.")

    if abs(warm_cast_index) > 0.24:
        score -= 18
        if warm_cast_index > 0:
            issues.append("Strong warm/yellow ambient light cast detected (can mimic yellow tint).")
            recommendations.append("Switch from warm incandescent/yellow bulbs to neutral white or daylight.")
        else:
            issues.append("Strong cool/blue ambient light cast detected (can mask yellow tint).")
            recommendations.append("Use neutral daylight or balanced white indoor lighting.")

    if roi_method == "center_guide_fallback" and region in {"sclera", "face"}:
        score -= 14
        issues.append(f"Automatic {region} framing could not lock tightly; used center guide region.")
        recommendations.append(f"Center the {region} clearly inside the frame and fill 40–60% of the view.")

    if mask_coverage < 0.12:
        score -= 18
        issues.append("Limited visible target pixels inside the selected region.")
        recommendations.append("Avoid obstructions (hair, shadows, glasses) and retake closer.")

    if contrast_std < 18:
        score -= 10
        issues.append("Low tonal contrast in the frame.")

    score = max(0.0, min(100.0, round(score, 1)))
    if score >= 75 and len([i for i in issues if "blurred" in i.lower() or "too dark" in i.lower()]) == 0:
        quality_status = "pass"
    elif score >= 50:
        quality_status = "warn"
    else:
        quality_status = "retake"

    # Visual observation summary (STRICTLY NON-DIAGNOSTIC)
    if quality_status == "retake":
        visual_note = (
            "Image quality is too low for a reliable visual color observation. "
            "Please retake the image under balanced daylight."
        )
    elif wb_b_star_mean >= 18.0 and region == "sclera":
        visual_note = (
            "Noticeable warm/yellow chromatic shift observed in the cropped sclera region after white-balance "
            "compensation. Camera tint alone cannot confirm jaundice — consider a bilirubin blood test or medical review."
        )
    elif wb_b_star_mean >= 11.0 and region == "sclera":
        visual_note = (
            "Mild warm chromatic index observed in the sclera region. Ambient lighting, eye irritation, and camera "
            "processing strongly affect this metric. Pair with symptoms and laboratory testing."
        )
    elif region == "sclera":
        visual_note = (
            "Low warm/yellow chromatic shift observed in the cropped sclera region. "
            "IMPORTANT: Normal-looking camera output does NOT rule out jaundice or elevated bilirubin."
        )
    else:
        visual_note = (
            f"Recorded experimental chromatic observation for the {region} region. Skin pigmentation, "
            "camera white balance, and ambient bulbs strongly affect surface color metrics — use as supplementary context only."
        )

    if not recommendations:
        recommendations.append("Capture quality is suitable for experimental observation logging.")
    recommendations.append("Always confirm suspected jaundice with clinical evaluation and bilirubin measurement.")

    # Draw annotated overlay preview
    annotated = bgr.copy()
    box_color = (140, 127, 8) if quality_status == "pass" else (73, 185, 233) if quality_status == "warn" else (68, 68, 220)
    cv2.rectangle(annotated, (rx, ry), (rx + rw, ry + rh), box_color, 3)
    label = f"ROI: {region.upper()} | IQA: {score:.0f}/100 ({quality_status.upper()})"
    cv2.rectangle(annotated, (rx, max(0, ry - 26)), (min(w, rx + 360), ry), box_color, -1)
    cv2.putText(annotated, label, (rx + 6, max(18, ry - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 255, 255), 1, cv2.LINE_AA)

    annotated_url = _encode_png_data_url(annotated, max_dim=560)
    roi_url = _encode_png_data_url(roi_bgr, max_dim=220)

    return {
        "region": region,
        "lighting_note": lighting_note,
        "quality_status": quality_status,
        "quality_score": score,
        "roi_detection_method": roi_method,
        "roi_confidence": roi_confidence,
        "visual_observation_summary": visual_note,
        "issues": issues,
        "recommendations": recommendations,
        "metrics": {
            "resolution_width": w,
            "resolution_height": h,
            "blur_laplacian_var": round(blur_laplacian, 2),
            "brightness_mean": round(brightness_mean, 2),
            "contrast_std": round(contrast_std, 2),
            "overexposed_fraction": round(overexposed_frac, 4),
            "underexposed_fraction": round(underexposed_frac, 4),
            "warm_ambient_cast_index": round(warm_cast_index, 3),
            "rg_ratio": round(rg_ratio, 3),
            "bg_ratio": round(bg_ratio, 3),
            "roi_area_fraction": round(roi_area_frac, 3),
            "valid_pixel_coverage": mask_coverage,
            "cielab_l_star": round(l_star_mean, 2),
            "cielab_a_star": round(a_star_mean, 2),
            "cielab_b_star_raw": round(b_star_mean, 2),
            "cielab_b_star_white_balanced": round(wb_b_star_mean, 2),
            "cielab_b_star_std": round(b_star_std, 2),
            "hsv_yellow_band_fraction": round(yellow_band_frac, 4),
        },
        "annotated_preview_data_url": annotated_url,
        "roi_preview_data_url": roi_url,
        "disclaimer": (
            "Experimental computer-vision observation only. Camera color indices cannot measure blood bilirubin "
            "and must never confirm or rule out jaundice, especially in newborns."
        ),
    }
