"""
Whitespace Mapper - Module 2
Identifies geographic zones with unmet service demand (zones blanches).
"""

from collections import defaultdict
from typing import Optional


class WhitespaceMapper:
    """
    Maps geographic areas where service requests exist but receive zero quotes.

    Each request dict is expected to have:
        - latitude (float)
        - longitude (float)
        - metier (str)
        - quote_count (int)
        - city (str) or will be approximated from coordinates
        - quartier (str, optional)
        - created_at (str, ISO 8601, optional)
        - creneau (str, optional) – e.g. "matin", "soir", "weekend"
    """

    # Morocco / Algeria bounding boxes for city approximation (lat_min, lat_max, lon_min, lon_max)
    _CITY_BOXES = {
        "Casablanca":   (33.4, 33.8, -7.8, -7.4),
        "Rabat":        (33.9, 34.1, -6.9, -6.7),
        "Marrakech":    (31.5, 31.8, -8.1, -7.9),
        "Fès":          (33.9, 34.2, -5.1, -4.8),
        "Tanger":       (35.6, 35.8, -5.9, -5.7),
        "Agadir":       (30.3, 30.5, -9.7, -9.4),
        "Alger":        (36.6, 36.9,  2.9,  3.2),
        "Oran":         (35.6, 35.8, -0.7, -0.5),
        "Constantine":  (36.3, 36.5,  6.5,  6.8),
        "Annaba":       (36.8, 37.0,  7.7,  7.9),
    }

    # ── Public API ────────────────────────────────────────────────────────────

    def identify_whitespace_zones(self, requests: list) -> list:
        """
        Return zones where there are requests but 0 quotes.

        Returns list of dicts:
            {
                "city": str,
                "quartier": str,
                "metier": str,
                "creneau": str,
                "request_count": int,
                "coordinates": {"lat_center": float, "lon_center": float},
            }
        """
        # Group by (city, quartier, metier, creneau)
        groups: dict = defaultdict(list)
        for req in requests:
            if req.get("quote_count", 0) == 0:
                key = (
                    req.get("city") or self._approximate_city(
                        req.get("latitude", 0), req.get("longitude", 0)
                    ),
                    req.get("quartier", "unknown"),
                    req.get("metier", "unknown"),
                    req.get("creneau", "any"),
                )
                groups[key].append(req)

        zones = []
        for (city, quartier, metier, creneau), reqs in groups.items():
            lats = [r["latitude"] for r in reqs if "latitude" in r]
            lons = [r["longitude"] for r in reqs if "longitude" in r]
            zones.append(
                {
                    "city": city,
                    "quartier": quartier,
                    "metier": metier,
                    "creneau": creneau,
                    "request_count": len(reqs),
                    "coordinates": {
                        "lat_center": round(sum(lats) / len(lats), 6) if lats else 0.0,
                        "lon_center": round(sum(lons) / len(lons), 6) if lons else 0.0,
                    },
                }
            )

        # Sort by request_count descending so highest-priority zones come first
        zones.sort(key=lambda z: z["request_count"], reverse=True)
        return zones

    def generate_weekly_report(self, requests: list) -> dict:
        """
        Produce a human-readable summary of unmet demand for the current week.

        Returns:
            {
                "total_unmet_requests": int,
                "top_zones": list[str],   # e.g. ["47 electricity requests without response in Ain Chock"]
                "by_metier": dict,        # {metier: count}
                "by_city": dict,          # {city: count}
            }
        """
        zones = self.identify_whitespace_zones(requests)
        total = sum(z["request_count"] for z in zones)

        by_metier: dict = defaultdict(int)
        by_city: dict = defaultdict(int)
        top_zones = []

        for zone in zones:
            by_metier[zone["metier"]] += zone["request_count"]
            by_city[zone["city"]] += zone["request_count"]
            label = (
                f"{zone['request_count']} {zone['metier']} request(s) without response "
                f"in {zone['quartier']}, {zone['city']}"
            )
            if zone["creneau"] != "any":
                label += f" ({zone['creneau']})"
            top_zones.append(label)

        return {
            "total_unmet_requests": total,
            "top_zones": top_zones[:10],
            "by_metier": dict(by_metier),
            "by_city": dict(by_city),
        }

    def get_recruitment_priorities(self, zones: list) -> list:
        """
        From a list of whitespace zones, return a ranked list of (city, metier) pairs
        to prioritize artisan recruitment.

        Returns list of dicts sorted by priority score:
            [{"city": str, "metier": str, "score": int, "reason": str}]
        """
        score_map: dict = defaultdict(int)
        for zone in zones:
            key = (zone["city"], zone["metier"])
            score_map[key] += zone["request_count"]

        return [
            {
                "city": city,
                "metier": metier,
                "score": score,
                "reason": f"{score} unmet request(s) — high recruitment priority",
            }
            for (city, metier), score in sorted(
                score_map.items(), key=lambda x: x[1], reverse=True
            )
        ]

    # ── Internals ─────────────────────────────────────────────────────────────

    def _approximate_city(self, lat: float, lon: float) -> str:
        """Return the city name for given coordinates, or 'Unknown'."""
        for city, (lat_min, lat_max, lon_min, lon_max) in self._CITY_BOXES.items():
            if lat_min <= lat <= lat_max and lon_min <= lon <= lon_max:
                return city
        return "Unknown"
