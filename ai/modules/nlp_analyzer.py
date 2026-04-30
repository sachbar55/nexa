"""
NLP Analyzer - Module 1
Analyzes artisan reviews for sentiment, emerging services, and language detection.
Falls back to rule-based NLP; uses Claude API when ANTHROPIC_API_KEY is set.
"""

import os
import re
import json
from collections import Counter
from typing import Optional

try:
    import anthropic
    _anthropic_available = True
except ImportError:
    _anthropic_available = False


# ── Rule-based resources ─────────────────────────────────────────────────────

POSITIVE_KEYWORDS_FR = [
    "excellent", "parfait", "super", "génial", "bravo", "recommande", "rapide",
    "propre", "sérieux", "professionnel", "ponctuel", "satisfait", "bien",
    "bon", "qualité", "efficace", "agréable", "sympa", "honnête", "top",
    "merci", "impeccable", "formidable", "magnifique", "content", "ravi",
]
NEGATIVE_KEYWORDS_FR = [
    "mauvais", "nul", "décevant", "retard", "arnaque", "problème", "sale",
    "cher", "incompétent", "déçu", "pas bon", "médiocre", "horrible",
    "terrible", "catastrophe", "escroquerie", "malhonnête", "lent", "cassé",
]
POSITIVE_KEYWORDS_DARIJA = [
    "mzyan", "mzien", "zwina", "bzzaf", "shukran", "3jbni", "machi mushkil",
    "wakha", "mrahba", "safi", "khdam", "labas", "mezyan",
]
NEGATIVE_KEYWORDS_DARIJA = [
    "khayb", "ma3jbnish", "ghali", "battal", "flous", "khdaa", "taqil",
    "walu", "makhdamsh",
]

# Patterns that suggest an emerging service request
EMERGING_SERVICE_PATTERNS = [
    r"dommage qu(?:['']il|e (?:il|elle)) ne fasse pas (?:aussi\s+)?(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"dommage qu(?:['']il|e (?:il|elle)) ne propose pas (?:aussi\s+)?(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"j['']aurais aimé qu(?:['']il|e (?:il|elle)) fasse (?:aussi\s+)?(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"pourquoi (?:il|elle) ne fait pas (?:aussi\s+)?(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"si seulement (?:il|elle) faisait (?:aussi\s+)?(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"(?:manque|manquait)\s+(?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"(?:il|elle) devrait (?:aussi\s+)?proposer (?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
    r"(?:il|elle) ne fait pas (?:la\s+|le\s+|les\s+|l['']\s*)?([a-zàâäéèêëîïôùûü\s]+)",
]

DARIJA_MARKERS = [
    "walu", "bzzaf", "mzyan", "mzien", "zwina", "khayb", "mazal", "daba",
    "ghadi", "khdaa", "wakha", "machi", "lbladi", "derja", "chhal", "fash",
    "3jbni", "ma3jbnish", "kayn", "makaynch", "raha", "rah", "hna", "lhna",
    "ntuma", "nta", "nti", "howa", "hiya", "dial", "dyali", "dyalk",
]


class NLPAnalyzer:
    """Analyzes artisan reviews for sentiment, language, and emerging services."""

    def __init__(self):
        api_key = os.getenv("ANTHROPIC_API_KEY")
        self._use_claude = _anthropic_available and bool(api_key)
        if self._use_claude:
            self._client = anthropic.Anthropic(api_key=api_key)

    # ── Public API ────────────────────────────────────────────────────────────

    def analyze_review(self, review_text: str, metier: str) -> dict:
        """
        Analyze a review and return sentiment, score, emerging services, and language.

        Returns:
            {
                "sentiment": "positive" | "negative" | "neutral",
                "score": float (-1.0 to 1.0),
                "emerging_services": list[str],
                "language": "fr" | "darija",
            }
        """
        if self._use_claude:
            try:
                return self._analyze_with_claude(review_text, metier)
            except Exception:
                pass  # fall through to rule-based
        return self._analyze_rule_based(review_text, metier)

    def get_top_emerging_services(self, reviews: list) -> list:
        """
        Extract the top-10 emerging services mentioned across a list of review dicts.

        Each item in `reviews` must have at least "text" and "metier" keys.
        Returns a list of up to 10 dicts: [{"service": str, "count": int, "metier": str}]
        """
        counter: Counter = Counter()
        service_metier: dict = {}

        for review in reviews:
            text = review.get("text", "")
            metier = review.get("metier", "unknown")
            result = self.analyze_review(text, metier)
            for svc in result.get("emerging_services", []):
                svc_clean = svc.strip().lower()
                if svc_clean:
                    counter[svc_clean] += 1
                    service_metier[svc_clean] = metier

        return [
            {"service": svc, "count": cnt, "metier": service_metier.get(svc, "unknown")}
            for svc, cnt in counter.most_common(10)
        ]

    def detect_language(self, text: str) -> str:
        """Return 'darija' if Darija markers detected, otherwise 'fr'."""
        text_lower = text.lower()
        darija_count = sum(1 for marker in DARIJA_MARKERS if marker in text_lower)
        return "darija" if darija_count >= 2 else "fr"

    # ── Rule-based helpers ────────────────────────────────────────────────────

    def _analyze_rule_based(self, review_text: str, metier: str) -> dict:
        language = self.detect_language(review_text)
        score = self._compute_score(review_text, language)
        sentiment = self._score_to_sentiment(score)
        emerging = self._extract_emerging_services(review_text)
        return {
            "sentiment": sentiment,
            "score": round(score, 3),
            "emerging_services": emerging,
            "language": language,
        }

    def _compute_score(self, text: str, language: str) -> float:
        text_lower = text.lower()
        pos_keywords = POSITIVE_KEYWORDS_FR + (
            POSITIVE_KEYWORDS_DARIJA if language == "darija" else []
        )
        neg_keywords = NEGATIVE_KEYWORDS_FR + (
            NEGATIVE_KEYWORDS_DARIJA if language == "darija" else []
        )

        pos_count = sum(1 for kw in pos_keywords if kw in text_lower)
        neg_count = sum(1 for kw in neg_keywords if kw in text_lower)

        # Detect negation patterns that invert polarity
        negation_pattern = re.compile(
            r"\b(ne\s+pas|pas\s+très|pas\s+du\s+tout|pas\s+vraiment)\b", re.IGNORECASE
        )
        negations = len(negation_pattern.findall(text_lower))

        total = pos_count + neg_count
        if total == 0:
            return 0.0

        raw = (pos_count - neg_count) / total
        # Dampen the score slightly for each negation encountered
        penalty = min(negations * 0.1, 0.4)
        return max(-1.0, min(1.0, raw - penalty))

    @staticmethod
    def _score_to_sentiment(score: float) -> str:
        if score > 0.1:
            return "positive"
        if score < -0.1:
            return "negative"
        return "neutral"

    @staticmethod
    def _extract_emerging_services(text: str) -> list:
        text_lower = text.lower()
        found = []
        for pattern in EMERGING_SERVICE_PATTERNS:
            for match in re.finditer(pattern, text_lower):
                service = match.group(1).strip().rstrip(".,!?;:")
                # Filter out very short or very long matches
                if 3 <= len(service) <= 50:
                    found.append(service)
        return list(dict.fromkeys(found))  # deduplicate while preserving order

    # ── Claude-based analysis ─────────────────────────────────────────────────

    def _analyze_with_claude(self, review_text: str, metier: str) -> dict:
        prompt = (
            f"You are analyzing a review for a {metier} artisan on a Moroccan/Algerian marketplace.\n\n"
            f'Review: "{review_text}"\n\n'
            "Return ONLY a valid JSON object with these keys:\n"
            '  "sentiment": "positive" | "negative" | "neutral",\n'
            '  "score": float between -1.0 and 1.0,\n'
            '  "emerging_services": list of services the client wished the artisan also offered (empty list if none),\n'
            '  "language": "fr" | "darija"\n'
        )
        message = self._client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=256,
            messages=[{"role": "user", "content": prompt}],
        )
        raw = message.content[0].text.strip()
        # Extract JSON even if wrapped in markdown fences
        json_match = re.search(r"\{.*\}", raw, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
            return {
                "sentiment": data.get("sentiment", "neutral"),
                "score": float(data.get("score", 0.0)),
                "emerging_services": data.get("emerging_services", []),
                "language": data.get("language", "fr"),
            }
        raise ValueError("Claude returned unparseable response")
