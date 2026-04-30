"""
Tests for ProfileGenerator — bio generation and update-check logic.
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from datetime import datetime, timezone, timedelta
from modules.profile_generator import ProfileGenerator


@pytest.fixture
def generator():
    return ProfileGenerator()


def utcnow():
    return datetime.now(timezone.utc)


# ── Artisan Bio Generation ────────────────────────────────────────────────────

class TestArtisanBioGeneration:
    def _artisan(self, **kwargs):
        base = {
            "name": "Hassan Benmoussa",
            "metier": "electricien",
            "city": "Casablanca",
            "years_experience": 10,
            "specialties": ["tableau électrique", "domotique"],
        }
        base.update(kwargs)
        return base

    def _reviews(self, count=5, rating=4.8):
        return [
            {"text": "Excellent travail, très professionnel et ponctuel.", "rating": rating}
            for _ in range(count)
        ]

    def test_bio_is_string(self, generator):
        bio = generator.generate_artisan_bio(self._artisan(), self._reviews())
        assert isinstance(bio, str)
        assert len(bio) > 20

    def test_bio_contains_name(self, generator):
        bio = generator.generate_artisan_bio(self._artisan(), self._reviews())
        assert "Hassan" in bio

    def test_bio_contains_city(self, generator):
        bio = generator.generate_artisan_bio(self._artisan(), self._reviews())
        assert "Casablanca" in bio

    def test_bio_contains_rating(self, generator):
        bio = generator.generate_artisan_bio(self._artisan(), self._reviews(5, 4.8))
        assert "4.8" in bio

    def test_bio_no_reviews(self, generator):
        bio = generator.generate_artisan_bio(self._artisan(), [])
        assert isinstance(bio, str)
        assert len(bio) > 10

    def test_bio_with_many_reviews(self, generator):
        reviews = self._reviews(20, 4.5)
        bio = generator.generate_artisan_bio(self._artisan(), reviews)
        assert "20" in bio

    def test_bio_highlights_positive_themes(self, generator):
        reviews = [
            {"text": "Très ponctuel et professionnel.", "rating": 5.0},
            {"text": "Très ponctuel, propre et rapide.", "rating": 4.5},
            {"text": "Ponctuel comme toujours, je recommande.", "rating": 5.0},
        ]
        bio = generator.generate_artisan_bio(self._artisan(), reviews)
        # At least one positive theme should be in the bio
        assert any(kw in bio for kw in ["ponctuel", "professionnel", "rapide", "propre"])

    def test_bio_without_experience(self, generator):
        artisan = {
            "name": "Fatima Zahra",
            "metier": "peintre",
            "city": "Rabat",
        }
        bio = generator.generate_artisan_bio(artisan, [])
        assert "Fatima" in bio
        assert "Rabat" in bio


# ── Client Profile Generation ─────────────────────────────────────────────────

class TestClientProfileGeneration:
    def _client(self, **kwargs):
        base = {
            "name": "Youssef El Alami",
            "city": "Marrakech",
            "client_since": "2022-01-01",
        }
        base.update(kwargs)
        return base

    def _missions(self, count=4):
        return [
            {"metier": "electricien", "status": "completed", "amount": 800.0}
            for _ in range(count)
        ]

    def test_profile_is_string(self, generator):
        profile = generator.generate_client_profile(self._client(), self._missions())
        assert isinstance(profile, str)
        assert len(profile) > 20

    def test_profile_marked_confidential(self, generator):
        profile = generator.generate_client_profile(self._client(), self._missions())
        assert "CONFIDENTIAL" in profile.upper()

    def test_profile_contains_name(self, generator):
        profile = generator.generate_client_profile(self._client(), self._missions())
        assert "Youssef" in profile

    def test_profile_shows_mission_count(self, generator):
        profile = generator.generate_client_profile(self._client(), self._missions(4))
        assert "4" in profile

    def test_profile_shows_spend(self, generator):
        profile = generator.generate_client_profile(self._client(), self._missions(4))
        # 4 missions × 800 MAD = 3200 MAD
        assert "3200" in profile

    def test_profile_no_missions(self, generator):
        profile = generator.generate_client_profile(self._client(), [])
        assert isinstance(profile, str)
        assert "0" in profile

    def test_profile_with_cancellations(self, generator):
        missions = [
            {"metier": "plombier", "status": "completed", "amount": 500},
            {"metier": "plombier", "status": "cancelled", "amount": 500},
        ]
        profile = generator.generate_client_profile(self._client(), missions)
        assert "50%" in profile or "50" in profile

    def test_profile_no_cancellation_note_when_clean(self, generator):
        missions = [{"metier": "peintre", "status": "completed", "amount": 300}]
        profile = generator.generate_client_profile(self._client(), missions)
        assert "No cancellation" in profile


# ── Should Update Profile ─────────────────────────────────────────────────────

class TestShouldUpdateProfile:
    def test_returns_true_when_overdue(self, generator):
        last_review = utcnow() - timedelta(hours=3)
        last_update = utcnow() - timedelta(hours=10)
        assert generator.should_update_profile("a1", last_review, last_update) is True

    def test_returns_false_when_profile_already_updated(self, generator):
        last_review = utcnow() - timedelta(hours=5)
        last_update = utcnow() - timedelta(hours=2)  # updated after review
        assert generator.should_update_profile("a1", last_review, last_update) is False

    def test_returns_false_when_review_too_recent(self, generator):
        # Review just happened < 2h ago, don't update yet
        last_review = utcnow() - timedelta(minutes=30)
        last_update = utcnow() - timedelta(hours=24)
        assert generator.should_update_profile("a1", last_review, last_update) is False

    def test_returns_true_exactly_at_sla(self, generator):
        last_review = utcnow() - timedelta(hours=2, minutes=1)
        last_update = utcnow() - timedelta(hours=5)
        assert generator.should_update_profile("a1", last_review, last_update) is True

    def test_handles_naive_datetimes(self, generator):
        # Should not raise even with timezone-naive datetimes
        last_review = datetime.utcnow() - timedelta(hours=3)
        last_update = datetime.utcnow() - timedelta(hours=10)
        result = generator.should_update_profile("a1", last_review, last_update)
        assert result is True
