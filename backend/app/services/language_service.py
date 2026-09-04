from app.schemas.schemas import LanguageDetectInput, LanguageDetectOutput
from app.services.ai.factory import get_language_provider

class LanguageService:
    def detect_language(self, payload: LanguageDetectInput) -> LanguageDetectOutput:
        provider = get_language_provider()
        res = provider.detect_language(payload.text)
        return LanguageDetectOutput(
            language_code=res.get("language_code", "hi"),
            language_name=res.get("language_name", "Hindi"),
            confidence=float(res.get("confidence", 0.95)),
            is_indic=bool(res.get("is_indic", True)),
            is_code_switched=bool(res.get("is_code_switched", False))
        )

language_service = LanguageService()
