"""Automated end-to-end functional, security, RBAC, CV, OCR, AI, and PDF tests for JAUVI HEALTH.

Run with:
    python backend/tests/test_api.py
(Uses Python's built-in unittest + requests against an ephemeral FastAPI uvicorn server or TestClient.)
"""
from __future__ import annotations

import io
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

import cv2
import numpy as np
import requests
from fastapi import HTTPException, Request

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.services.pdf_report import _PDFCanvas  # noqa: E402
from app.config import settings  # noqa: E402
from app.routers.auth import demo_email_login  # noqa: E402
from app.schemas import LoginCodeRequest  # noqa: E402


def _make_sample_lab_pdf() -> bytes:
    """Create a real text-selectable PDF containing bilirubin & liver-panel markers."""
    c = _PDFCanvas()
    c.text(40, 740, "JAUVI DEMO LAB REPORT", size=14, bold=True)
    c.text(40, 710, "Date: 2026-12-15", size=10)
    c.text(40, 680, "Total Bilirubin: 3.1 mg/dL", size=10)
    c.text(40, 660, "Direct Bilirubin: 1.2 mg/dL", size=10)
    c.text(40, 640, "ALT (SGPT): 92 U/L", size=10)
    c.text(40, 620, "AST (SGOT): 74 U/L", size=10)
    c.text(40, 600, "ALP: 155 U/L", size=10)
    return c.build()


def _make_test_image(brightness: int = 145, blur: bool = False, warm_cast: bool = False) -> bytes:
    img = np.full((480, 640, 3), brightness, dtype=np.uint8)
    # Draw crisp features for Laplacian blur variance
    if not blur:
        for i in range(40, 600, 40):
            cv2.line(img, (i, 60), (i, 420), (max(0, brightness - 40), max(0, brightness - 40), max(0, brightness - 40)), 2)
        cv2.circle(img, (320, 240), 90, (240, 240, 240), -1)
        cv2.circle(img, (320, 240), 30, (60, 70, 90), -1)
    if warm_cast:
        img[:, :, 2] = np.clip(img[:, :, 2].astype(np.int16) + 70, 0, 255).astype(np.uint8)
        img[:, :, 0] = np.clip(img[:, :, 0].astype(np.int16) - 65, 0, 255).astype(np.uint8)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def _make_non_human_laptop_image() -> bytes:
    """Create a synthetic laptop-like gray/blue scene that must be rejected."""
    img = np.full((480, 640, 3), (195, 198, 200), dtype=np.uint8)  # neutral desk/bed
    cv2.rectangle(img, (110, 80), (470, 300), (65, 58, 52), -1)  # dark laptop lid/screen
    cv2.rectangle(img, (130, 100), (450, 280), (110, 95, 82), -1)  # glossy blue-gray display
    cv2.rectangle(img, (110, 305), (490, 410), (130, 130, 132), -1)  # keyboard deck
    for kx in range(130, 470, 24):
        for ky in range(320, 395, 22):
            cv2.rectangle(img, (kx, ky), (kx + 18, ky + 15), (40, 40, 44), -1)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def _make_skin_patch_image() -> bytes:
    """Create a realistic textured forearm-like skin image (BGR warm peach-tan tone)."""
    rng = np.random.default_rng(42)
    # Soft neutral background around a forearm patch for realistic contrast
    img = np.full((480, 640, 3), (205, 208, 210), dtype=np.uint8)
    yy, xx = np.mgrid[0:480, 0:640]
    shade = (18 * np.sin(xx / 210.0) + 10 * np.cos(yy / 180.0)).astype(np.int16)
    arm = np.zeros((480, 640, 3), dtype=np.int16)
    arm[:, :, 0] = 128 + shade  # B
    arm[:, :, 1] = 158 + shade  # G
    arm[:, :, 2] = 204 + shade  # R
    arm = np.clip(arm + rng.integers(-5, 6, size=(480, 640, 3)), 0, 255).astype(np.uint8)
    # Forearm spans center 72% vertically across full width
    img[70:410, :] = arm[70:410, :]
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


class TestJauviHealthEndToEnd(unittest.TestCase):
    BASE_URL = "http://127.0.0.1:8019"
    proc: subprocess.Popen | None = None
    tmpdir: tempfile.TemporaryDirectory | None = None

    @classmethod
    def setUpClass(cls) -> None:
        cls.tmpdir = tempfile.TemporaryDirectory()
        db_path = Path(cls.tmpdir.name) / "test_jauvi.db"
        env = os.environ.copy()
        env["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        env["JAUVI_UPLOAD_DIR"] = str(Path(cls.tmpdir.name) / "uploads")
        env["JAUVI_SEED_DEMO_DATA"] = "true"
        env["JAUVI_SECRET_KEY"] = "test-secret-key-at-least-32-characters-long"
        env["JAUVI_ENV"] = "development"
        env["JAUVI_DEMO_EMAIL_LOGIN_ENABLED"] = "true"

        cls.proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8019"],
            cwd=str(BACKEND_DIR),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        for _ in range(40):
            try:
                r = requests.get(f"{cls.BASE_URL}/api/health", timeout=1)
                if r.status_code == 200:
                    return
            except Exception:
                time.sleep(0.25)
        raise RuntimeError("Test backend server failed to start.")

    @classmethod
    def tearDownClass(cls) -> None:
        if cls.proc:
            cls.proc.terminate()
            cls.proc.wait(timeout=5)
        if cls.tmpdir:
            cls.tmpdir.cleanup()

    def _headers(self, token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {token}"}

    def test_01_health_and_info_and_research(self) -> None:
        h = requests.get(f"{self.BASE_URL}/api/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["application"], "JAUVI HEALTH")

        info = requests.get(f"{self.BASE_URL}/api/info/overview")
        self.assertEqual(info.status_code, 200)
        self.assertGreaterEqual(len(info.json()["guidelines"]), 4)

        res = requests.get(f"{self.BASE_URL}/api/research/overview")
        self.assertEqual(res.status_code, 200)
        self.assertIsNotNone(res.json()["evaluation"])
        self.assertEqual(len(res.json()["pillars"]), 8)

    def test_02_rbac_blocks_privilege_escalation_on_register(self) -> None:
        r = requests.post(f"{self.BASE_URL}/api/auth/register", json={
            "full_name": "Attacker",
            "email": "attacker@example.com",
            "password": "Password123!",
            "role": "admin",
            "consent_accepted": True,
        })
        self.assertEqual(r.status_code, 403)

    def test_03_full_patient_camera_report_assessment_monitoring_pdf_flow(self) -> None:
        # 1. Register ordinary patient
        reg = requests.post(f"{self.BASE_URL}/api/auth/register", json={
            "full_name": "Priya Test",
            "email": "priya.test@example.com",
            "password": "StrongPassword!9",
            "role": "patient",
            "consent_accepted": True,
        })
        self.assertEqual(reg.status_code, 201, reg.text)
        token = reg.json()["access_token"]
        hdr = self._headers(token)

        # 2. Verify ordinary user CANNOT access admin endpoints
        adm_deny = requests.get(f"{self.BASE_URL}/api/admin/users", headers=hdr)
        self.assertEqual(adm_deny.status_code, 403)

        # 3. Create adult & newborn profiles
        p_adult = requests.post(f"{self.BASE_URL}/api/patients", headers=hdr, json={
            "display_name": "Priya Adult",
            "patient_group": "adult",
            "age_years": 32,
            "current_symptoms": ["Dark urine", "Fatigue"],
            "known_conditions": [],
        })
        self.assertEqual(p_adult.status_code, 201)
        adult_id = p_adult.json()["patient"]["id"]

        p_nb = requests.post(f"{self.BASE_URL}/api/patients", headers=hdr, json={
            "display_name": "Baby Demo",
            "patient_group": "newborn",
            "age_hours": 48,
            "gestational_age_weeks": 37.5,
            "feeding_type": "breastfeeding",
            "newborn_risk_factors": ["Late preterm (35–37 weeks)"],
        })
        self.assertEqual(p_nb.status_code, 201)
        nb_id = p_nb.json()["patient"]["id"]

        # 4. Camera quality assessment (good, dark, blurred, warm cast)
        good_cam = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": adult_id, "region": "sclera", "lighting_note": "Natural daylight"},
            files={"file": ("good.png", _make_test_image(145, blur=False), "image/png")},
        )
        self.assertEqual(good_cam.status_code, 200, good_cam.text)
        self.assertIn("quality_score", good_cam.json())

        dark_cam = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": adult_id, "region": "sclera", "lighting_note": "Dim"},
            files={"file": ("dark.png", _make_test_image(25, blur=True, warm_cast=True), "image/png")},
        )
        self.assertEqual(dark_cam.status_code, 200)
        self.assertEqual(dark_cam.json()["quality_status"], "retake")
        self.assertGreater(good_cam.json()["quality_score"], dark_cam.json()["quality_score"])

        # 4b. Non-human laptop scene must be rejected (retake, body_part_detected=False)
        laptop_cam = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": adult_id, "region": "sclera", "lighting_note": "Natural daylight"},
            files={"file": ("laptop.png", _make_non_human_laptop_image(), "image/png")},
        )
        self.assertEqual(laptop_cam.status_code, 200, laptop_cam.text)
        self.assertFalse(laptop_cam.json()["body_part_detected"])
        self.assertEqual(laptop_cam.json()["quality_status"], "retake")
        self.assertLessEqual(laptop_cam.json()["quality_score"], 40)

        laptop_skin = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": adult_id, "region": "skin", "lighting_note": "Natural daylight"},
            files={"file": ("laptop_skin.png", _make_non_human_laptop_image(), "image/png")},
        )
        self.assertEqual(laptop_skin.status_code, 200, laptop_skin.text)
        self.assertFalse(laptop_skin.json()["body_part_detected"])
        self.assertEqual(laptop_skin.json()["quality_status"], "retake")

        # 4c. Valid textured skin patch should be accepted as detected body part
        valid_skin = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": adult_id, "region": "skin", "lighting_note": "Natural daylight"},
            files={"file": ("skin.png", _make_skin_patch_image(), "image/png")},
        )
        self.assertEqual(valid_skin.status_code, 200, valid_skin.text)
        self.assertTrue(valid_skin.json()["body_part_detected"])
        self.assertIn(valid_skin.json()["quality_status"], {"pass", "warn"})

        # 5. Newborn camera check returns explicit safety warning
        nb_cam = requests.post(
            f"{self.BASE_URL}/api/camera/analyze",
            headers=hdr,
            data={"patient_id": nb_id, "region": "face", "lighting_note": "Daylight"},
            files={"file": ("nb.png", _make_test_image(150), "image/png")},
        )
        self.assertEqual(nb_cam.status_code, 200)
        self.assertIsNotNone(nb_cam.json()["newborn_warning"])

        # 6. Medical report PDF upload + extraction + duplicate rejection + verification
        pdf_bytes = _make_sample_lab_pdf()
        up = requests.post(
            f"{self.BASE_URL}/api/reports/upload",
            headers=hdr,
            data={"patient_id": adult_id},
            files={"file": ("sample_lft.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(up.status_code, 201, up.text)
        labs = up.json()["report"]["lab_values"]
        self.assertGreaterEqual(len(labs), 4)
        self.assertFalse(labs[0]["verified_by_user"])

        # Duplicate rejected with 409
        dup = requests.post(
            f"{self.BASE_URL}/api/reports/upload",
            headers=hdr,
            data={"patient_id": adult_id},
            files={"file": ("sample_lft_copy.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(dup.status_code, 409)

        # Reject spoofed file extension (magic byte guard)
        spoof = requests.post(
            f"{self.BASE_URL}/api/reports/upload",
            headers=hdr,
            data={"patient_id": adult_id},
            files={"file": ("fake.pdf", b"not actually a pdf file!", "application/pdf")},
        )
        self.assertEqual(spoof.status_code, 400)

        # Verify first lab value
        ver = requests.patch(f"{self.BASE_URL}/api/reports/lab-values/{labs[0]['id']}", headers=hdr, json={
            "value": 3.1,
            "unit": "mg/dL",
            "verified_by_user": True,
        })
        self.assertEqual(ver.status_code, 200)
        self.assertTrue(ver.json()["lab_value"]["verified_by_user"])

        # 7. Age-specific assessments (Adult ML vs Newborn AAP 2022 guideline)
        a_adult = requests.post(f"{self.BASE_URL}/api/assessments/run", headers=hdr, json={"patient_id": adult_id})
        self.assertEqual(a_adult.status_code, 201, a_adult.text)
        ad_obj = a_adult.json()["assessment"]
        self.assertEqual(ad_obj["workflow_type"], "adult")
        self.assertEqual(ad_obj["model_status"], "experimental")
        self.assertFalse(ad_obj["reliability_breakdown"]["is_medical_risk_score"])

        # Newborn without bilirubin must be INCONCLUSIVE (never fake a score!)
        a_nb_inc = requests.post(f"{self.BASE_URL}/api/assessments/run", headers=hdr, json={"patient_id": nb_id})
        self.assertEqual(a_nb_inc.status_code, 201)
        self.assertIsNone(a_nb_inc.json()["assessment"]["risk_score"])
        self.assertEqual(a_nb_inc.json()["assessment"]["reliability_status"], "inconclusive")

        # Newborn with high TSB must escalate to urgent_clinical
        a_nb_high = requests.post(f"{self.BASE_URL}/api/assessments/run", headers=hdr, json={
            "patient_id": nb_id,
            "total_bilirubin": 16.5,
            "age_hours": 48,
            "gestational_age_weeks": 37.5,
        })
        self.assertEqual(a_nb_high.status_code, 201)
        self.assertEqual(a_nb_high.json()["assessment"]["support_tier"], "urgent_clinical")

        # 8. Multilingual assistant (EN / TA / HI) & urgent red-flag trigger
        for lang, q in [
            ("en", "Can a smartphone camera confirm jaundice?"),
            ("ta", "மஞ்சள் காமாலை என்றால் என்ன?"),
            ("hi", "नवजात में पीलिया और बुखार"),
        ]:
            ask = requests.post(f"{self.BASE_URL}/api/assistant/ask", headers=hdr, json={"message": q, "language": lang})
            self.assertEqual(ask.status_code, 200)
            self.assertTrue(ask.json()["reply"]["content"])
            if lang == "hi":
                self.assertTrue(ask.json()["reply"]["urgent_flag"])

        # 9. Monitoring + PDF & CSV export
        mon = requests.post(f"{self.BASE_URL}/api/monitoring/records", headers=hdr, json={
            "patient_id": adult_id,
            "record_type": "bilirubin",
            "title": "Follow-up lab",
            "severity": "moderate",
            "numeric_value": 2.9,
            "unit": "mg/dL",
        })
        self.assertEqual(mon.status_code, 201)

        pdf = requests.get(f"{self.BASE_URL}/api/admin/reports/patient/{adult_id}/pdf", headers=hdr)
        self.assertEqual(pdf.status_code, 200)
        self.assertTrue(pdf.content.startswith(b"%PDF-1.4"))

        csv_r = requests.get(f"{self.BASE_URL}/api/admin/reports/patient/{adult_id}/csv", headers=hdr)
        self.assertEqual(csv_r.status_code, 200)
        self.assertIn("Total Bilirubin", csv_r.text)

        # 10. Logout revokes session token
        out = requests.post(f"{self.BASE_URL}/api/auth/logout", headers=hdr)
        self.assertEqual(out.status_code, 200)
        after = requests.get(f"{self.BASE_URL}/api/auth/me", headers=hdr)
        self.assertEqual(after.status_code, 401)

    def test_04_admin_and_clinician_workflows_and_password_recovery(self) -> None:
        passwordless_login = requests.post(f"{self.BASE_URL}/api/auth/login", json={
            "email": "patient.demo@jauvi.health",
            "password": "",
            "login_type": "general",
        })
        self.assertEqual(passwordless_login.status_code, 422)

        code_response = requests.post(f"{self.BASE_URL}/api/auth/login-code/request", json={
            "email": "patient.demo@jauvi.health",
        })
        self.assertEqual(code_response.status_code, 200, code_response.text)
        code = code_response.json().get("demo_code")
        self.assertRegex(code or "", r"^\d{6}$")
        general = requests.post(f"{self.BASE_URL}/api/auth/login-code/verify", json={
            "email": "patient.demo@jauvi.health",
            "code": code,
        })
        self.assertEqual(general.status_code, 200, general.text)
        replay = requests.post(f"{self.BASE_URL}/api/auth/login-code/verify", json={
            "email": "patient.demo@jauvi.health",
            "code": code,
        })
        self.assertEqual(replay.status_code, 401)

        admin_code = requests.post(f"{self.BASE_URL}/api/auth/login-code/request", json={
            "email": "admin.demo@jauvi.health",
        })
        self.assertEqual(admin_code.status_code, 200)
        self.assertNotIn("demo_code", admin_code.json())

        # Admin login & audit log check
        adm = requests.post(f"{self.BASE_URL}/api/auth/login", json={
            "email": "admin.demo@jauvi.health",
            "password": "Admin@Jauvi2026!",
            "login_type": "admin",
        })
        self.assertEqual(adm.status_code, 200)
        adm_hdr = self._headers(adm.json()["access_token"])

        users = requests.get(f"{self.BASE_URL}/api/admin/users", headers=adm_hdr)
        self.assertEqual(users.status_code, 200)
        self.assertGreaterEqual(len(users.json()["users"]), 5)

        logs = requests.get(f"{self.BASE_URL}/api/admin/audit-logs", headers=adm_hdr)
        self.assertEqual(logs.status_code, 200)
        self.assertGreater(len(logs.json()["logs"]), 0)

        # Password reset request + confirm flow
        rst_req = requests.post(f"{self.BASE_URL}/api/auth/password-reset/request", json={"email": "patient.demo@jauvi.health"})
        self.assertEqual(rst_req.status_code, 200)
        code = rst_req.json().get("demo_recovery_code")
        self.assertTrue(code)
        rst_ok = requests.post(f"{self.BASE_URL}/api/auth/password-reset/confirm", json={
            "email": "patient.demo@jauvi.health",
            "reset_token": code,
            "new_password": "NewDemoPassword!2",
        })
        self.assertEqual(rst_ok.status_code, 200)

    def test_05_email_only_demo_login_is_local_and_never_grants_admin(self) -> None:
        response = requests.post(f"{self.BASE_URL}/api/auth/demo-login", json={
            "email": "not-a-real-inbox-42@example.invalid",
        })
        self.assertEqual(response.status_code, 200, response.text)
        demo = response.json()
        self.assertTrue(demo["user"]["is_demo"])
        self.assertEqual(demo["user"]["role"], "patient")
        self.assertIn("not verified or stored", demo["message"])

        # Entering an Admin's email still authenticates only to the synthetic patient demo.
        admin_email = requests.post(f"{self.BASE_URL}/api/auth/demo-login", json={
            "email": "admin.demo@jauvi.health",
        })
        self.assertEqual(admin_email.status_code, 200, admin_email.text)
        self.assertEqual(admin_email.json()["user"]["role"], "patient")

        token = self._headers(demo["access_token"])
        patients = requests.get(f"{self.BASE_URL}/api/patients", headers=token)
        self.assertEqual(patients.status_code, 200)
        self.assertTrue(all(patient["is_demo"] for patient in patients.json()["patients"]))

        previous_enabled = settings.DEMO_EMAIL_LOGIN_ENABLED
        previous_environment = settings.ENV
        request = Request({"type": "http", "headers": []})
        try:
            for environment, enabled in (("development", False), ("production", True)):
                settings.DEMO_EMAIL_LOGIN_ENABLED = enabled
                settings.ENV = environment
                with self.assertRaises(HTTPException) as error:
                    demo_email_login(LoginCodeRequest(email="guest@example.invalid"), request, None)
                self.assertEqual(error.exception.status_code, 403)
        finally:
            settings.DEMO_EMAIL_LOGIN_ENABLED = previous_enabled
            settings.ENV = previous_environment


if __name__ == "__main__":
    unittest.main(verbosity=2)
