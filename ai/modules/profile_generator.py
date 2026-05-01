"""
Profile Generator - Module 4
Generates and updates artisan bios and confidential client profiles.
Falls back to template-based generation; uses Claude API when key is set.
"""

import os
import re
import json
from datetime import datetime, timezone
from typing import Optional

try:
    import anthropic
    _anthropic_available = True
except ImportError:
    _anthropic_available = False


# ── Template helpers ──────────────────────────────────────────────────────────

_METIER_LABELS = {
    "electricien": "electrician",
    "plombier": "plumber",
    "peintre": "painter",
    "menuisier": "carpenter",
    "carreleur": "tiler",
    "maçon": "mason",
    "jardinier": "gardener",
    "serrurier": "locksmith",
    "climatisation": "HVAC technician",
    "nettoyage": "cleaning professional",
}


def _label(metier: str) -> str:
    return _METIER_LABELS.get(metier.lower(), metier)


def _avg_rating(reviews: list) -> Optional[float]:
    ratings = [float(r["rating"]) for r in reviews if "rating" in r]
    return round(sum(ratings) / len(ratings), 1) if ratings else None


def _positive_themes(reviews: list) -> list:
    positive_kw = [
        "ponctuel", "rapide", "propre", "sérieux", "professionnel",
        "efficace", "qualité", "honnête", "recommande",
    ]
    theme_counts: dict = {}
    for review in reviews:
        text = review.get("text", "").lower()
        for kw in positive_kw:
            if kw in text:
                theme_counts[kw] = theme_counts.get(kw, 0) + 1
    sorted_themes = sorted(theme_counts.items(), key=lambda x: x[1], reverse=True)
    return [t for t, _ in sorted_themes[:3]]


class ProfileGenerator:
    """Generates and refreshes artisan bios and confidential client profiles."""

    UPDATE_SLA_HOURS = 2  # maximum hours before profile must be updated after a new review

    def __init__(self):
        api_key = os.getenv("ANTHROPIC_API_KEY")
        self._use_claude = _anthropic_available and bool(api_key)
        if self._use_claude:
            self._client = anthropic.Anthropic(api_key=api_key)

    # ── Public API ────────────────────────────────────────────────────────────

    def generate_artisan_bio(self, artisan: dict, reviews: list) -> str:
        """
        Generate or update a professional bio for an artisan.

        artisan dict expected keys:
            - name (str)
            - metier (str)
            - city (str)
            - years_experience (int, optional)
            - specialties (list[str], optional)

        reviews list items expected keys:
            - text (str)
            - rating (float)
        """
        if self._use_claude:
            try:
                return self._generate_artisan_bio_claude(artisan, reviews)
            except Exception:
                pass
        return self._generate_artisan_bio_template(artisan, reviews)

    def generate_client_profile(self, client: dict, missions: list) -> str:
        """
        Generate a confidential client profile for artisans to consult.

        client dict expected keys:
            - name (str)
            - city (str)
            - client_since (str, optional)

        missions list items expected keys:
            - metier (str)
            - status (str)
            - amount (float, optional)
        """
        if self._use_claude:
            try:
                return self._generate_client_profile_claude(client, missions)
            except Exception:
                pass
        return self._generate_client_profile_template(client, missions)

    def should_update_profile(
        self,
        artisan_id: str,
        last_review_time: datetime,
        last_update_time: datetime,
    ) -> bool:
        """
        Return True if the profile should be updated:
        - A new review was received (last_review_time > last_update_time)
        - AND it has been more than UPDATE_SLA_HOURS since the review
        """
        def _ensure_tz(dt: datetime) -> datetime:
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)

        last_review_time = _ensure_tz(last_review_time)
        last_update_time = _ensure_tz(last_update_time)

        if last_review_time <= last_update_time:
            return False  # profile already updated after the last review

        now = datetime.now(timezone.utc)
        hours_since_review = (now - last_review_time).total_seconds() / 3600
        return hours_since_review >= self.UPDATE_SLA_HOURS

    # ── Template-based generation ─────────────────────────────────────────────

    def _generate_artisan_bio_template(self, artisan: dict, reviews: list) -> str:
        name = artisan.get("name", "The artisan")
        metier = _label(artisan.get("metier", "professional"))
        city = artisan.get("city", "Morocco")
        years = artisan.get("years_experience")
        specialties = artisan.get("specialties", [])

        experience_part = f" with {years} years of experience" if years else ""
        city_part = f" based in {city}"

        bio = f"{name} is a skilled {metier}{experience_part}{city_part}."

        if specialties:
            bio += f" Specializing in {', '.join(specialties)}."

        avg = _avg_rating(reviews)
        if avg is not None:
            bio += f" Rated {avg}/5 by clients"
            if len(reviews) >= 5:
                bio += f" across {len(reviews)} completed missions"
            bio += "."

        themes = _positive_themes(reviews)
        if themes:
            theme_str = ", ".join(themes)
            bio += f" Clients consistently highlight {theme_str}."

        bio += " Available for new projects — contact for a free quote."
        return bio

    def _generate_client_profile_template(self, client: dict, missions: list) -> str:
        name = client.get("name", "Client")
        city = client.get("city", "Unknown city")
        since = client.get("client_since", "")

        completed = [m for m in missions if m.get("status") == "completed"]
        total_spent = sum(float(m.get("amount", 0)) for m in completed)
        metiers_used = list({m.get("metier", "unknown") for m in completed})

        profile = f"[CONFIDENTIAL] Client: {name} — {city}"
        if since:
            profile += f", member since {since}"
        profile += ".\n"

        profile += f"Total missions: {len(missions)} ({len(completed)} completed).\n"

        if metiers_used:
            profile += f"Services used: {', '.join(metiers_used)}.\n"

        if total_spent > 0:
            profile += f"Total platform spend: {total_spent:.0f} MAD.\n"

        cancelled = [m for m in missions if m.get("status") == "cancelled"]
        if cancelled:
            rate = len(cancelled) / len(missions) * 100
            profile += f"Cancellation rate: {rate:.0f}% ({len(cancelled)} missions).\n"
        else:
            profile += "No cancellation history.\n"

        return profile.strip()

    # ── Claude-based generation ───────────────────────────────────────────────

    def _generate_artisan_bio_claude(self, artisan: dict, reviews: list) -> str:
        review_texts = [r.get("text", "") for r in reviews[:10]]
        avg = _avg_rating(reviews)
        prompt = (
            "You are writing a professional bio for an artisan on Hiraf, a Moroccan/Algerian "
            "marketplace for local service providers.\n\n"
            f"Artisan data: {json.dumps(artisan, ensure_ascii=False)}\n"
            f"Average rating: {avg}\n"
            f"Recent review excerpts: {json.dumps(review_texts, ensure_ascii=False)}\n\n"
            "Write a 2-3 sentence professional bio in French that highlights their skills, "
            "experience, location, and rating. Be warm and trustworthy. Return only the bio text."
        )
        message = self._client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=200,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text.strip()

    def _generate_client_profile_claude(self, client: dict, missions: list) -> str:
        prompt = (
            "You are generating a confidential client profile for an artisan on Hiraf marketplace.\n\n"
            f"Client data: {json.dumps(client, ensure_ascii=False)}\n"
            f"Mission history: {json.dumps(missions, ensure_ascii=False)}\n\n"
            "Write a brief, professional confidential summary (3-5 sentences) about this client "
            "including their service history, reliability, and spending patterns. "
            "Mark it clearly as [CONFIDENTIAL]. Return only the profile text."
        )
        message = self._client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=200,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text.strip()
