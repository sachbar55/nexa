# Hiraf AI Engine

AI engine for the **Hiraf Marketplace** — a platform connecting artisans and local service providers in Morocco and Algeria.

## Modules

| Module | File | Description |
|---|---|---|
| NLP Analyzer | `modules/nlp_analyzer.py` | Sentiment analysis, language detection (French/Darija), emerging service extraction from reviews |
| Whitespace Mapper | `modules/whitespace_mapper.py` | Geographic zones with unmet demand (zones blanches), recruitment priorities |
| Anomaly Detector | `modules/anomaly_detector.py` | Delayed validations, quote/invoice gaps, consecutive cancellations, rating drops |
| Profile Generator | `modules/profile_generator.py` | AI-powered artisan bios and confidential client profiles |

## Setup

```bash
cd ai/
pip install -r requirements.txt
cp .env.example .env
# Edit .env — add ANTHROPIC_API_KEY for enhanced Claude-powered analysis (optional)
```

## Running the API

```bash
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive docs: http://localhost:8000/docs

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/ai/health` | Health check |
| POST | `/ai/analyze-review` | Analyze a single review |
| POST | `/ai/emerging-services` | Top-10 emerging services from a batch of reviews |
| POST | `/ai/whitespace` | Whitespace zone map + recruitment priorities |
| POST | `/ai/anomalies/scan` | Full anomaly scan |
| POST | `/ai/generate-profile` | Generate/update artisan bio |
| POST | `/ai/generate-client-profile` | Confidential client profile |
| POST | `/ai/profile/should-update` | Check if profile update is due |

## Running Tests

```bash
cd ai/
pytest tests/ -v
```

## Architecture

```
ai/
├── modules/
│   ├── nlp_analyzer.py       # Module 1: NLP Reviews Analyzer
│   ├── whitespace_mapper.py  # Module 2: Whitespace/Zone Blanches Mapper
│   ├── anomaly_detector.py   # Module 3: Anomaly Detector
│   └── profile_generator.py  # Module 4: Dynamic Profile Generator
├── api/
│   └── main.py               # FastAPI application
├── tests/
│   ├── test_nlp_analyzer.py
│   ├── test_anomaly_detector.py
│   └── test_profile_generator.py
├── requirements.txt
├── .env.example
└── README.md
```

## AI Fallback Strategy

All modules are fully functional **without any API keys** using rule-based and template-based logic.

When `ANTHROPIC_API_KEY` is set:
- `NLPAnalyzer` calls **Claude 3 Haiku** for review analysis
- `ProfileGenerator` calls **Claude 3 Haiku** for bio and profile generation

The Claude-based path always falls back silently to rule-based logic on error.
