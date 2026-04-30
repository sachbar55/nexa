"""
Hiraf AI Engine — FastAPI Application
Exposes all AI modules through a REST API.
"""

import sys
import os

# Allow running from the ai/ directory
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

from modules.nlp_analyzer import NLPAnalyzer
from modules.whitespace_mapper import WhitespaceMapper
from modules.anomaly_detector import AnomalyDetector
from modules.profile_generator import ProfileGenerator

app = FastAPI(
    title="Hiraf AI Engine",
    description="AI modules for the Hiraf artisan marketplace (Morocco/Algeria)",
    version="1.0.0",
)

# ── Singletons (constructed once at startup) ──────────────────────────────────
nlp = NLPAnalyzer()
mapper = WhitespaceMapper()
detector = AnomalyDetector()
generator = ProfileGenerator()


# ── Request / Response models ─────────────────────────────────────────────────

class ReviewRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Review text")
    metier: str = Field(..., description="Artisan trade/profession")


class EmergingServicesRequest(BaseModel):
    reviews: list = Field(..., description="List of review dicts with 'text' and 'metier' keys")


class WhitespaceRequest(BaseModel):
    requests: list = Field(..., description="List of service request dicts with GPS coords")


class AnomalyScanRequest(BaseModel):
    missions: list = Field(default=[], description="List of mission dicts")
    reviews: list = Field(default=[], description="List of review dicts")
    artisan_ids: list = Field(default=[], description="Artisan IDs to scan")


class GenerateProfileRequest(BaseModel):
    artisan: dict = Field(..., description="Artisan data dict")
    reviews: list = Field(default=[], description="List of review dicts")


class ClientProfileRequest(BaseModel):
    client: dict = Field(..., description="Client data dict")
    missions: list = Field(default=[], description="List of mission dicts")


class UpdateCheckRequest(BaseModel):
    artisan_id: str
    last_review_time: datetime
    last_update_time: datetime


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/ai/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "claude_enabled": nlp._use_claude,
        "modules": ["nlp_analyzer", "whitespace_mapper", "anomaly_detector", "profile_generator"],
    }


@app.post("/ai/analyze-review")
def analyze_review(payload: ReviewRequest):
    """Analyze a single artisan review for sentiment, language, and emerging services."""
    try:
        result = nlp.analyze_review(payload.text, payload.metier)
        return {"success": True, "data": result}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/emerging-services")
def get_emerging_services(payload: EmergingServicesRequest):
    """Get top-10 emerging services from a batch of reviews."""
    try:
        result = nlp.get_top_emerging_services(payload.reviews)
        return {"success": True, "data": result}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/whitespace")
def get_whitespace_zones(payload: WhitespaceRequest):
    """Identify geographic zones with unmet service demand (zones blanches)."""
    try:
        zones = mapper.identify_whitespace_zones(payload.requests)
        report = mapper.generate_weekly_report(payload.requests)
        priorities = mapper.get_recruitment_priorities(zones)
        return {
            "success": True,
            "data": {
                "zones": zones,
                "weekly_report": report,
                "recruitment_priorities": priorities,
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/anomalies/scan")
def anomaly_scan(payload: AnomalyScanRequest):
    """Run a full anomaly scan across missions, reviews, and artisans."""
    try:
        anomalies = detector.run_full_scan(
            {
                "missions": payload.missions,
                "reviews": payload.reviews,
                "artisan_ids": payload.artisan_ids,
            }
        )
        return {
            "success": True,
            "data": {
                "anomaly_count": len(anomalies),
                "anomalies": anomalies,
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/generate-profile")
def generate_profile(payload: GenerateProfileRequest):
    """Generate or update an artisan's professional bio."""
    try:
        bio = generator.generate_artisan_bio(payload.artisan, payload.reviews)
        return {"success": True, "data": {"bio": bio}}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/generate-client-profile")
def generate_client_profile(payload: ClientProfileRequest):
    """Generate a confidential client profile for artisans."""
    try:
        profile = generator.generate_client_profile(payload.client, payload.missions)
        return {"success": True, "data": {"profile": profile}}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/ai/profile/should-update")
def should_update_profile(payload: UpdateCheckRequest):
    """Check whether an artisan's profile is due for an update."""
    try:
        result = generator.should_update_profile(
            payload.artisan_id, payload.last_review_time, payload.last_update_time
        )
        return {"success": True, "data": {"should_update": result}}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
