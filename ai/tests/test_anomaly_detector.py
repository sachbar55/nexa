"""
Tests for AnomalyDetector — all 4 checks with sample data.
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from datetime import datetime, timezone, timedelta
from modules.anomaly_detector import AnomalyDetector


@pytest.fixture
def detector():
    return AnomalyDetector()


def utcnow():
    return datetime.now(timezone.utc)


# ── Mission Validation Delay ──────────────────────────────────────────────────

class TestMissionValidationDelay:
    def test_overdue_mission_detected(self, detector):
        missions = [
            {
                "id": "m1",
                "status": "completed",
                "completed_at": (utcnow() - timedelta(hours=72)).isoformat(),
                "validated_at": None,
            }
        ]
        result = detector.check_mission_validation_delay(missions)
        assert len(result) == 1
        assert result[0]["type"] == "mission_validation_delay"
        assert result[0]["entity_id"] == "m1"

    def test_recent_mission_not_flagged(self, detector):
        missions = [
            {
                "id": "m2",
                "status": "completed",
                "completed_at": (utcnow() - timedelta(hours=10)).isoformat(),
                "validated_at": None,
            }
        ]
        result = detector.check_mission_validation_delay(missions)
        assert len(result) == 0

    def test_validated_mission_not_flagged(self, detector):
        missions = [
            {
                "id": "m3",
                "status": "completed",
                "completed_at": (utcnow() - timedelta(hours=100)).isoformat(),
                "validated_at": (utcnow() - timedelta(hours=50)).isoformat(),
            }
        ]
        result = detector.check_mission_validation_delay(missions)
        assert len(result) == 0

    def test_non_completed_mission_ignored(self, detector):
        missions = [
            {
                "id": "m4",
                "status": "in_progress",
                "completed_at": (utcnow() - timedelta(hours=100)).isoformat(),
                "validated_at": None,
            }
        ]
        result = detector.check_mission_validation_delay(missions)
        assert len(result) == 0

    def test_anomaly_level_is_medium(self, detector):
        missions = [
            {
                "id": "m5",
                "status": "completed",
                "completed_at": (utcnow() - timedelta(hours=96)).isoformat(),
                "validated_at": None,
            }
        ]
        result = detector.check_mission_validation_delay(missions)
        assert result[0]["level"] == "medium"


# ── Quote / Invoice Gap ───────────────────────────────────────────────────────

class TestQuoteInvoiceGap:
    def test_gap_above_threshold_detected(self, detector):
        mission = {"id": "m10", "quote_amount": 1000.0, "invoice_amount": 1300.0}
        result = detector.check_quote_invoice_gap(mission)
        assert result is not None
        assert result["type"] == "quote_invoice_gap"
        assert result["details"]["gap_percent"] == pytest.approx(30.0, abs=0.1)

    def test_gap_below_threshold_returns_none(self, detector):
        mission = {"id": "m11", "quote_amount": 1000.0, "invoice_amount": 1100.0}
        result = detector.check_quote_invoice_gap(mission)
        assert result is None

    def test_exact_threshold_returns_none(self, detector):
        mission = {"id": "m12", "quote_amount": 1000.0, "invoice_amount": 1200.0}
        result = detector.check_quote_invoice_gap(mission)
        assert result is None

    def test_lower_invoice_detected(self, detector):
        mission = {"id": "m13", "quote_amount": 1000.0, "invoice_amount": 700.0}
        result = detector.check_quote_invoice_gap(mission)
        assert result is not None
        assert "lower" in result["description"]

    def test_missing_amounts_returns_none(self, detector):
        assert detector.check_quote_invoice_gap({"id": "m14"}) is None
        assert detector.check_quote_invoice_gap({"id": "m15", "quote_amount": 0}) is None

    def test_anomaly_level_is_high(self, detector):
        mission = {"id": "m16", "quote_amount": 500.0, "invoice_amount": 1000.0}
        result = detector.check_quote_invoice_gap(mission)
        assert result["level"] == "high"


# ── Consecutive Cancellations ─────────────────────────────────────────────────

class TestConsecutiveCancellations:
    def _missions(self, statuses, artisan_id="a1"):
        base = utcnow() - timedelta(days=len(statuses))
        return [
            {
                "artisan_id": artisan_id,
                "status": s,
                "created_at": (base + timedelta(days=i)).isoformat(),
            }
            for i, s in enumerate(statuses)
        ]

    def test_three_consecutive_triggers_anomaly(self, detector):
        missions = self._missions(["completed", "cancelled", "cancelled", "cancelled"])
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result is not None
        assert result["type"] == "consecutive_cancellations"
        assert result["details"]["consecutive_cancellations"] == 3

    def test_two_consecutive_no_anomaly(self, detector):
        missions = self._missions(["completed", "cancelled", "cancelled"])
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result is None

    def test_streak_broken_by_completed(self, detector):
        missions = self._missions(["cancelled", "cancelled", "completed", "cancelled"])
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result is None

    def test_four_consecutive_detected(self, detector):
        missions = self._missions(["cancelled", "cancelled", "cancelled", "cancelled"])
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result is not None
        assert result["details"]["consecutive_cancellations"] == 4

    def test_only_own_artisan_missions_counted(self, detector):
        base = utcnow() - timedelta(days=5)
        missions = [
            {"artisan_id": "a2", "status": "cancelled", "created_at": (base + timedelta(days=i)).isoformat()}
            for i in range(5)
        ]
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result is None

    def test_level_is_high(self, detector):
        missions = self._missions(["cancelled", "cancelled", "cancelled"])
        result = detector.check_consecutive_cancellations("a1", missions)
        assert result["level"] == "high"


# ── Rating Drop ───────────────────────────────────────────────────────────────

class TestRatingDrop:
    def _reviews(self, ratings, artisan_id="a1"):
        base = utcnow() - timedelta(days=len(ratings))
        return [
            {
                "artisan_id": artisan_id,
                "rating": r,
                "created_at": (base + timedelta(days=i)).isoformat(),
            }
            for i, r in enumerate(ratings)
        ]

    def test_significant_drop_detected(self, detector):
        # Overall avg ≈ 4.7, last-5 avg = 3.0 → drop > 1
        reviews = self._reviews([5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3])
        result = detector.check_rating_drop("a1", reviews)
        assert result is not None
        assert result["type"] == "rating_drop"
        assert result["details"]["drop"] > 1.0

    def test_small_drop_returns_none(self, detector):
        reviews = self._reviews([5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4])
        result = detector.check_rating_drop("a1", reviews)
        assert result is None

    def test_too_few_reviews_returns_none(self, detector):
        reviews = self._reviews([5, 1, 1, 1, 1])
        result = detector.check_rating_drop("a1", reviews)
        assert result is None

    def test_only_own_artisan_reviews_counted(self, detector):
        reviews = self._reviews([5, 5, 5, 5, 5, 5, 1, 1, 1, 1, 1], artisan_id="a2")
        result = detector.check_rating_drop("a1", reviews)
        assert result is None

    def test_level_is_medium(self, detector):
        reviews = self._reviews([5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3])
        result = detector.check_rating_drop("a1", reviews)
        assert result["level"] == "medium"


# ── Full Scan ─────────────────────────────────────────────────────────────────

class TestFullScan:
    def test_full_scan_returns_list(self, detector):
        result = detector.run_full_scan({"missions": [], "reviews": [], "artisan_ids": []})
        assert isinstance(result, list)

    def test_full_scan_detects_multiple_anomalies(self, detector):
        base = utcnow()
        missions = [
            # Overdue validation
            {
                "id": "m1",
                "artisan_id": "a1",
                "status": "completed",
                "completed_at": (base - timedelta(hours=72)).isoformat(),
                "validated_at": None,
                "quote_amount": 1000,
                "invoice_amount": 1000,
            },
            # Large invoice gap
            {
                "id": "m2",
                "artisan_id": "a1",
                "status": "completed",
                "completed_at": (base - timedelta(hours=1)).isoformat(),
                "validated_at": base.isoformat(),
                "quote_amount": 500,
                "invoice_amount": 900,
            },
        ]
        result = detector.run_full_scan(
            {"missions": missions, "reviews": [], "artisan_ids": []}
        )
        assert len(result) >= 2

    def test_full_scan_sorted_by_level(self, detector):
        base = utcnow()
        missions = [
            {
                "id": "m1",
                "artisan_id": "a1",
                "status": "completed",
                "completed_at": (base - timedelta(hours=72)).isoformat(),
                "validated_at": None,
                "quote_amount": 500,
                "invoice_amount": 900,
            },
        ]
        result = detector.run_full_scan(
            {"missions": missions, "reviews": [], "artisan_ids": []}
        )
        level_order = {"high": 0, "medium": 1, "low": 2}
        levels = [level_order[a["level"]] for a in result]
        assert levels == sorted(levels)
