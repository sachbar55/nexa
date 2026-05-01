"""
Tests for NLPAnalyzer (rule-based, no API key required).
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from modules.nlp_analyzer import NLPAnalyzer


@pytest.fixture
def analyzer():
    return NLPAnalyzer()


# ── Sentiment Analysis ────────────────────────────────────────────────────────

class TestSentimentAnalysis:
    def test_positive_review(self, analyzer):
        result = analyzer.analyze_review(
            "Excellent travail, très professionnel et ponctuel. Je recommande vivement !",
            "electricien",
        )
        assert result["sentiment"] == "positive"
        assert result["score"] > 0

    def test_negative_review(self, analyzer):
        result = analyzer.analyze_review(
            "Très décevant, travail médiocre et très en retard. Je ne recommande pas.",
            "plombier",
        )
        assert result["sentiment"] == "negative"
        assert result["score"] < 0

    def test_neutral_review(self, analyzer):
        result = analyzer.analyze_review(
            "Le travail a été fait dans les délais.",
            "peintre",
        )
        # Could be neutral or slightly positive – should not be strongly negative
        assert result["sentiment"] in ("neutral", "positive")

    def test_result_has_required_keys(self, analyzer):
        result = analyzer.analyze_review("Bon artisan.", "menuisier")
        assert "sentiment" in result
        assert "score" in result
        assert "emerging_services" in result
        assert "language" in result

    def test_score_range(self, analyzer):
        result = analyzer.analyze_review(
            "Parfait, impeccable, top, recommande, qualité, excellent!", "peintre"
        )
        assert -1.0 <= result["score"] <= 1.0

    def test_empty_emerging_services_when_none(self, analyzer):
        result = analyzer.analyze_review(
            "Très bon travail, rapide et propre.", "electricien"
        )
        assert isinstance(result["emerging_services"], list)


# ── Language Detection ────────────────────────────────────────────────────────

class TestLanguageDetection:
    def test_french_detected(self, analyzer):
        assert analyzer.detect_language(
            "Excellent travail, très professionnel et ponctuel."
        ) == "fr"

    def test_darija_detected(self, analyzer):
        assert analyzer.detect_language(
            "mzyan bzzaf, 3jbni zwina, walu machi mushkil"
        ) == "darija"

    def test_mixed_leans_darija(self, analyzer):
        lang = analyzer.detect_language("travail mzyan bzzaf walu 3jbni")
        assert lang == "darija"

    def test_language_in_analyze_result(self, analyzer):
        result = analyzer.analyze_review("Bon travail, merci.", "electricien")
        assert result["language"] in ("fr", "darija")


# ── Emerging Services Detection ───────────────────────────────────────────────

class TestEmergingServicesDetection:
    def test_dommage_pattern_detected(self, analyzer):
        result = analyzer.analyze_review(
            "Super électricien ! Dommage qu'il ne fasse pas aussi la peinture.",
            "electricien",
        )
        assert len(result["emerging_services"]) > 0
        assert any("peinture" in svc for svc in result["emerging_services"])

    def test_ne_propose_pas_pattern(self, analyzer):
        result = analyzer.analyze_review(
            "Excellent plombier. Dommage qu'il ne propose pas aussi la climatisation.",
            "plombier",
        )
        assert any("climatisation" in svc for svc in result["emerging_services"])

    def test_no_emerging_services_when_none(self, analyzer):
        result = analyzer.analyze_review(
            "Très bon artisan, je recommande.", "menuisier"
        )
        assert result["emerging_services"] == []

    def test_get_top_emerging_services_returns_list(self, analyzer):
        reviews = [
            {
                "text": "Dommage qu'il ne fasse pas aussi la peinture.",
                "metier": "electricien",
            },
            {
                "text": "Dommage qu'il ne propose pas aussi la peinture.",
                "metier": "electricien",
            },
            {
                "text": "Excellent plombier. Dommage qu'il ne fasse pas aussi le carrelage.",
                "metier": "plombier",
            },
        ]
        top = analyzer.get_top_emerging_services(reviews)
        assert isinstance(top, list)
        assert len(top) <= 10
        # peinture should appear with count 2
        peinture = next((s for s in top if "peinture" in s["service"]), None)
        assert peinture is not None
        assert peinture["count"] == 2

    def test_top_emerging_services_max_10(self, analyzer):
        reviews = [
            {
                "text": f"Dommage qu'il ne fasse pas aussi le service{i}.",
                "metier": "electricien",
            }
            for i in range(20)
        ]
        top = analyzer.get_top_emerging_services(reviews)
        assert len(top) <= 10

    def test_top_emerging_services_structure(self, analyzer):
        reviews = [
            {
                "text": "Dommage qu'il ne fasse pas aussi la plomberie.",
                "metier": "electricien",
            }
        ]
        top = analyzer.get_top_emerging_services(reviews)
        if top:
            assert "service" in top[0]
            assert "count" in top[0]
            assert "metier" in top[0]
