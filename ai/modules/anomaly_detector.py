"""
Anomaly Detector - Module 3
Detects platform anomalies: delayed validations, quote/invoice gaps,
consecutive cancellations, and sudden rating drops.
"""

from datetime import datetime, timezone
from typing import Optional


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _parse_dt(value) -> Optional[datetime]:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        # Try fromisoformat first (handles microseconds and +HH:MM offsets in Python 3.7+)
        try:
            # Python 3.11+ fromisoformat handles Z suffix; normalise it for older versions
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
        # Fallback strptime patterns
        for fmt in (
            "%Y-%m-%dT%H:%M:%S",
            "%Y-%m-%d %H:%M:%S",
            "%Y-%m-%d",
        ):
            try:
                dt = datetime.strptime(value, fmt)
                return dt.replace(tzinfo=timezone.utc)
            except ValueError:
                continue
    return None


class AnomalyDetector:
    """
    Detects anomalies across missions, artisans, and reviews.

    Anomaly dict shape:
        {
            "type": str,
            "level": "high" | "medium" | "low",
            "description": str,
            "recommended_action": str,
            "entity_id": str | None,
            "details": dict,
        }
    """

    VALIDATION_DELAY_HOURS = 48
    QUOTE_INVOICE_GAP_THRESHOLD = 0.20  # 20 %
    CANCELLATION_THRESHOLD = 3
    RATING_DROP_THRESHOLD = 1.0

    # ── Public API ────────────────────────────────────────────────────────────

    def check_mission_validation_delay(self, missions: list) -> list:
        """
        Return anomalies for missions that were marked completed but the client
        has not validated them after more than 48 hours.

        Each mission dict should have:
            - id (str)
            - status (str): "completed"
            - completed_at (str | datetime)
            - validated_at (str | datetime | None)
        """
        anomalies = []
        now = _utcnow()
        for mission in missions:
            if mission.get("status") != "completed":
                continue
            validated_at = _parse_dt(mission.get("validated_at"))
            if validated_at is not None:
                continue  # already validated
            completed_at = _parse_dt(mission.get("completed_at"))
            if completed_at is None:
                continue
            delay_hours = (now - completed_at).total_seconds() / 3600
            if delay_hours > self.VALIDATION_DELAY_HOURS:
                anomalies.append(
                    {
                        "type": "mission_validation_delay",
                        "level": "medium",
                        "description": (
                            f"Mission {mission.get('id')} completed "
                            f"{delay_hours:.1f}h ago but not yet validated by client."
                        ),
                        "recommended_action": (
                            "Send reminder to client; auto-validate after 72h if no response."
                        ),
                        "entity_id": str(mission.get("id")),
                        "details": {
                            "mission_id": mission.get("id"),
                            "delay_hours": round(delay_hours, 1),
                            "completed_at": completed_at.isoformat(),
                        },
                    }
                )
        return anomalies

    def check_quote_invoice_gap(self, mission: dict) -> Optional[dict]:
        """
        Return an anomaly if the final invoice deviates from the initial quote by > 20%.

        Mission dict should have:
            - id (str)
            - quote_amount (float)
            - invoice_amount (float)
        """
        quote = mission.get("quote_amount")
        invoice = mission.get("invoice_amount")
        if quote is None or invoice is None or float(quote) == 0:
            return None
        gap = abs(float(invoice) - float(quote)) / float(quote)
        if gap <= self.QUOTE_INVOICE_GAP_THRESHOLD:
            return None
        direction = "higher" if float(invoice) > float(quote) else "lower"
        return {
            "type": "quote_invoice_gap",
            "level": "high",
            "description": (
                f"Mission {mission.get('id')}: invoice ({invoice}) is {gap * 100:.1f}% "
                f"{direction} than quote ({quote})."
            ),
            "recommended_action": (
                "Flag for manual review. Contact artisan to justify price difference. "
                "Enforce platform pricing policy."
            ),
            "entity_id": str(mission.get("id")),
            "details": {
                "mission_id": mission.get("id"),
                "quote_amount": quote,
                "invoice_amount": invoice,
                "gap_percent": round(gap * 100, 2),
            },
        }

    def check_consecutive_cancellations(
        self, artisan_id: str, missions: list
    ) -> Optional[dict]:
        """
        Return an anomaly (and recommend suspension) if the artisan has 3 or more
        consecutive cancelled missions.

        Each mission dict should have:
            - artisan_id (str)
            - status (str)
            - created_at (str | datetime, for ordering)
        """
        artisan_missions = [
            m for m in missions if str(m.get("artisan_id")) == str(artisan_id)
        ]
        # Sort chronologically so we count the latest streak
        artisan_missions.sort(
            key=lambda m: _parse_dt(m.get("created_at")) or datetime.min.replace(tzinfo=timezone.utc)
        )

        consecutive = 0
        for m in reversed(artisan_missions):
            if m.get("status") == "cancelled":
                consecutive += 1
            else:
                break  # streak broken

        if consecutive < self.CANCELLATION_THRESHOLD:
            return None

        return {
            "type": "consecutive_cancellations",
            "level": "high",
            "description": (
                f"Artisan {artisan_id} has {consecutive} consecutive cancellations."
            ),
            "recommended_action": (
                "Automatically suspend artisan account pending review. "
                "Send warning notification."
            ),
            "entity_id": artisan_id,
            "details": {
                "artisan_id": artisan_id,
                "consecutive_cancellations": consecutive,
            },
        }

    def check_rating_drop(
        self, artisan_id: str, reviews: list
    ) -> Optional[dict]:
        """
        Return an anomaly if the artisan's average rating over the last 5 reviews
        has dropped by more than 1 point compared to their overall average.

        Each review dict should have:
            - artisan_id (str)
            - rating (float, 1–5)
            - created_at (str | datetime)
        """
        artisan_reviews = [
            r for r in reviews if str(r.get("artisan_id")) == str(artisan_id)
        ]
        if len(artisan_reviews) < 6:
            # Need at least 6 reviews to compare last-5 vs overall meaningfully
            return None

        artisan_reviews.sort(
            key=lambda r: _parse_dt(r.get("created_at")) or datetime.min.replace(tzinfo=timezone.utc)
        )

        all_ratings = [float(r["rating"]) for r in artisan_reviews if "rating" in r]
        if not all_ratings:
            return None

        overall_avg = sum(all_ratings) / len(all_ratings)
        last5_avg = sum(all_ratings[-5:]) / 5
        drop = overall_avg - last5_avg

        if drop <= self.RATING_DROP_THRESHOLD:
            return None

        return {
            "type": "rating_drop",
            "level": "medium",
            "description": (
                f"Artisan {artisan_id}'s rating dropped {drop:.2f} points in the last 5 reviews "
                f"(overall avg {overall_avg:.2f} → last-5 avg {last5_avg:.2f})."
            ),
            "recommended_action": (
                "Review recent reviews for complaints. Consider reaching out to artisan "
                "with improvement suggestions."
            ),
            "entity_id": artisan_id,
            "details": {
                "artisan_id": artisan_id,
                "overall_avg": round(overall_avg, 2),
                "last5_avg": round(last5_avg, 2),
                "drop": round(drop, 2),
            },
        }

    def run_full_scan(self, data: dict) -> list:
        """
        Run all anomaly checks and return a combined list of anomaly dicts.

        Expected data keys:
            - missions (list)
            - artisan_ids (list[str])  — artisan IDs to check for cancellations/ratings
            - reviews (list)
        """
        anomalies: list = []

        missions = data.get("missions", [])
        reviews = data.get("reviews", [])
        artisan_ids = data.get("artisan_ids", [])

        # 1. Mission validation delays
        anomalies.extend(self.check_mission_validation_delay(missions))

        # 2. Quote / invoice gaps (per mission)
        for mission in missions:
            anomaly = self.check_quote_invoice_gap(mission)
            if anomaly:
                anomalies.append(anomaly)

        # 3. Consecutive cancellations (per artisan)
        for aid in artisan_ids:
            anomaly = self.check_consecutive_cancellations(aid, missions)
            if anomaly:
                anomalies.append(anomaly)

        # 4. Rating drops (per artisan)
        for aid in artisan_ids:
            anomaly = self.check_rating_drop(aid, reviews)
            if anomaly:
                anomalies.append(anomaly)

        # Sort: high → medium → low
        level_order = {"high": 0, "medium": 1, "low": 2}
        anomalies.sort(key=lambda a: level_order.get(a.get("level", "low"), 2))
        return anomalies
