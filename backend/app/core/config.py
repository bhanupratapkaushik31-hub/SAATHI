import os
from typing import List, Union
from pydantic_settings import BaseSettings
from pydantic import field_validator

class Settings(BaseSettings):
    PROJECT_NAME: str = "SAATHI"
    PROJECT_EXPANSION: str = (
        "AI-Powered Dynamic Mental Health Monitoring and Distress Prediction "
        "System for Victims of Atrocities"
    )
    SIH_PROBLEM_STATEMENT: str = "26094"
    VERSION: str = "2.0.0-PROD"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # Security & JWT
    SECRET_KEY: str = "saarthi_super_secret_session_key_production_grade_change_me"
    JWT_SECRET: str = "saarthi_sih_2024_secure_jwt_secret_key_prod_fallback"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DATABASE_URL: str = "sqlite:///./saathi.db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # CORS
    CORS_ORIGINS: Union[str, List[str]] = (
        "http://localhost:5173,http://localhost:5174,http://localhost:5175,"
        "http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:5175"
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    # AI Provider Modes & Part 3 Configuration
    AI_MOCK_MODE: bool = True
    AI_PROVIDER: str = "mock"              # mock, local, external
    STT_PROVIDER: str = "mock"             # mock, local, external
    TTS_PROVIDER: str = "browser"          # browser, mock, external
    LANGUAGE_PROVIDER: str = "local"       # local, mock, external
    AI_PROCESSING_ENABLED: bool = True
    EXTERNAL_AI_ENABLED: bool = False
    CONFIDENCE_THRESHOLD_HUMAN_REVIEW: float = 0.70

    # Backward-compatible provider aliases
    LLM_PROVIDER: str = "mock"
    ASR_PROVIDER: str = "mock"
    LANGUAGE_DETECTION_PROVIDER: str = "local"

    # Optional External AI API Configuration
    EXTERNAL_LLM_ENDPOINT: str = ""
    EXTERNAL_STT_ENDPOINT: str = ""
    EXTERNAL_TTS_ENDPOINT: str = ""
    LLM_API_KEY: str = ""
    STT_API_KEY: str = ""
    TTS_API_KEY: str = ""
    BHASHINI_API_KEY: str = ""
    BHASHINI_USER_ID: str = ""

    # Real LLM Provider Keys & Endpoints (Groq, Gemini, OpenAI, OpenRouter)
    GROQ_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""
    LLM_MODEL: str = ""
    LLM_TEMPERATURE: float = 0.3
    LLM_MAX_TOKENS: int = 800
    LLM_TIMEOUT_SECONDS: int = 25

    # Whisper STT Configuration (OpenAI-compatible)
    WHISPER_API_KEY: str = ""
    WHISPER_API_BASE: str = "https://api.openai.com/v1"
    WHISPER_MODEL: str = "whisper-1"
    WHISPER_TIMEOUT_SECONDS: int = 15

    # HuggingFace STT Configuration (free inference API)
    HUGGINGFACE_API_KEY: str = ""
    HUGGINGFACE_API_BASE: str = "https://router.huggingface.co/hf-inference/models"
    HUGGINGFACE_STT_MODEL: str = "openai/whisper-large-v3-turbo"
    HUGGINGFACE_TIMEOUT_SECONDS: int = 60

    # HuggingFace Emotion/Sentiment Configuration (RoBERTa-based)
    HUGGINGFACE_EMOTION_MODEL: str = "cardiffnlp/twitter-roberta-base-sentiment"
    HUGGINGFACE_EMOTION_ENABLED: bool = False

    # Audio Validation & Limits
    AUDIO_MAX_SIZE_BYTES: int = 15728640  # 15 MB
    AUDIO_ALLOWED_MIME_TYPES: List[str] = [
        "audio/webm",
        "audio/wav",
        "audio/wave",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp3",
        "audio/ogg",
        "audio/mp4",
        "audio/x-m4a",
        "audio/m4a"
    ]
    AUDIO_ALLOWED_EXTENSIONS: List[str] = [".webm", ".wav", ".mp3", ".ogg", ".m4a", ".mp4"]

    # Storage
    STORAGE_BACKEND: str = "local"
    STORAGE_LOCAL_DIR: str = "./uploads"
    STORAGE_ENDPOINT: str = ""
    STORAGE_ACCESS_KEY: str = ""
    STORAGE_SECRET_KEY: str = ""
    STORAGE_BUCKET_NAME: str = "saarthi-evidence"

    # Helplines
    NHAA_HELPLINE: str = "14566"
    TELE_MANAS_HELPLINE: str = "14416"
    EMERGENCY_POLICE_HELPLINE: str = "112"
    WOMEN_HELPLINE: str = "181"

    # Part 4: Stress Vulnerability Index (SVI) Configuration
    SVI_WEIGHT_IMMEDIATE_SAFETY: float = 0.25
    SVI_WEIGHT_CRISIS_INDICATORS: float = 0.20
    SVI_WEIGHT_EMOTIONAL_DISTRESS: float = 0.15
    SVI_WEIGHT_THREAT_INTIMIDATION: float = 0.15
    SVI_WEIGHT_SOCIAL_VULNERABILITY: float = 0.10
    SVI_WEIGHT_FUNCTIONAL_IMPACT: float = 0.05
    SVI_WEIGHT_SUPPORT_AVAILABILITY: float = 0.05
    SVI_WEIGHT_ENGAGEMENT_CHANGE: float = 0.02
    SVI_WEIGHT_SPEECH_SIGNALS: float = 0.01
    SVI_WEIGHT_LONGITUDINAL_CHANGE: float = 0.02

    # SVI Risk Thresholds (0-24 LOW, 25-49 MODERATE, 50-74 HIGH, 75-100 CRITICAL)
    SVI_THRESHOLD_LOW: float = 24.0
    SVI_THRESHOLD_MODERATE: float = 25.0
    SVI_THRESHOLD_HIGH: float = 50.0
    SVI_THRESHOLD_CRITICAL: float = 75.0

    # Model Versioning
    SVI_MODEL_VERSION: str = "SVI_RULE_V1"
    SVI_NLP_VERSION: str = "NLP_MODEL_V1"
    SVI_PROMPT_VERSION: str = "PROMPT_V1"
    SVI_RULE_VERSION: str = "RULE_V1.2"
    ENABLE_HARD_SAFETY_OVERRIDES: bool = True

    # Part 5: Dynamic Mental Health Monitoring & Early Warning Score (EWS)
    EWS_WEIGHT_SVI_INCREASE: float = 0.25
    EWS_WEIGHT_VELOCITY: float = 0.20
    EWS_WEIGHT_PERSISTENT_DISTRESS: float = 0.15
    EWS_WEIGHT_DIMENSION_SPIKE: float = 0.15
    EWS_WEIGHT_BASELINE_DEVIATION: float = 0.10
    EWS_WEIGHT_MISSED_CHECKIN: float = 0.08
    EWS_WEIGHT_ENGAGEMENT_CHANGE: float = 0.07

    # EWS Risk Thresholds (0-39 GREEN, 40-59 WATCH, 60-79 ELEVATED, 80-100 URGENT)
    EWS_THRESHOLD_WATCH: float = 40.0
    EWS_THRESHOLD_ELEVATED: float = 60.0
    EWS_THRESHOLD_URGENT: float = 80.0

    # Escalation Velocity Thresholds
    RAPID_ESCALATION_DELTA_THRESHOLD: float = 12.0
    RAPID_ESCALATION_WINDOW_HOURS: int = 72

    # Persistent Distress Criteria
    PERSISTENT_DISTRESS_MIN_SESSIONS: int = 3
    PERSISTENT_DISTRESS_SVI_CUTOFF: float = 60.0

    # Alert Deduplication Window (Minutes)
    ALERT_DEDUPLICATION_WINDOW_MINUTES: int = 120

    # Part 6: Command Center & Operational Prioritisation SLAs (hours)
    SLA_P1_CRITICAL_HOURS: int = 4
    SLA_P2_URGENT_HOURS: int = 24
    SLA_P3_PRIORITY_HOURS: int = 48
    SLA_P4_ROUTINE_HOURS: int = 72

    # Workload & Capacity Thresholds
    COUNSELLOR_MAX_ACTIVE_CASES: int = 15
    DISTRICT_RESOURCE_PRESSURE_THRESHOLD: float = 0.85

    # Part 8: Government Integration Adapter Configuration
    # Mode flags: demo | production
    # In demo mode (default), all adapters return structured synthetic data.
    # Set to 'production' and provide API URL/KEY for live integration.
    INTEGRATION_MODE: str = "demo"  # demo | production
    DEMO_RESET_ENABLED: bool = True  # Disable in production deployments

    # NHAA 14566 Adapter
    NHAA_API_URL: str = ""
    NHAA_API_KEY: str = ""

    # Identity Reconciliation Adapter
    IDENTITY_API_URL: str = ""
    IDENTITY_API_KEY: str = ""

    # Legal / FIR Status Adapter
    LEGAL_API_URL: str = ""
    LEGAL_API_KEY: str = ""

    # Protection Services Adapter
    PROTECTION_API_URL: str = ""
    PROTECTION_API_KEY: str = ""

    # Tele-MANAS Counselling Adapter
    TELE_MANAS_API_URL: str = ""
    TELE_MANAS_API_KEY: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
