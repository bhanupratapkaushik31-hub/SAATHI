import re
from typing import Dict, Any, List
import datetime
from app.services.provider_abstraction import get_llm_provider

class NLPEngine:
    def __init__(self):
        self.llm = get_llm_provider()
        
        # Multilingual lexical patterns for Hindi, Hinglish, and English
        self.keywords = {
            "fear": [
                r"\bdarr\b", r"\bdarna\b", r"\bkhauf\b", r"\bafraid\b", r"\bscared\b", 
                r"\bfear\b", r"\bterror\b", r"\bpanic\b", r"\bghabrahat\b", r"\bseham\b"
            ],
            "intimidation": [
                r"\bthreat\b", r"\bthreaten\b", r"\bdhamki\b", r"\bdhamkaya\b", r"\bpressure\b",
                r"\bwarning\b", r"\bintimidation\b", r"\bmarne ki dhamki\b", r"\brok-tok\b", r"\bhathapai\b"
            ],
            "recent_threat": [
                r"\bkal\b", r"\byesterday\b", r"\brecently\b", r"\bphir se\b", r"\baaj\b", 
                r"\btoday\b", r"\blast night\b", r"\bdo din pehle\b"
            ],
            "sleep_disturbance": [
                r"\bneend\b", r"\bsleep\b", r"\binsomnia\b", r"\bnightmare\b", r"\bkhayal\b",
                r"\bjaagta\b", r"\bjaagti\b", r"\bso nahi pa\b", r"\bchamakk\b"
            ],
            "social_isolation": [
                r"\bakela\b", r"\balone\b", r"\bisolated\b", r"\bkoi nahi\b", r"\bshunned\b",
                r"\bbahishkar\b", r"\bbahishkrit\b", r"\bchhod diya\b", r"\bcut off\b"
            ],
            "hopelessness": [
                r"\bkoi rasta nahi\b", r"\bhopeless\b", r"\bsab bekaar\b", r"\bnothing left\b",
                r"\bgive up\b", r"\bkuch nahi bacha\b", r"\bummeed nahi\b", r"\bdespair\b"
            ],
            "self_harm_concern": [
                r"\bmarne ka man\b", r"\bsuicide\b", r"\bjeena nahi\b", r"\bend my life\b",
                r"\bkhudkushi\b", r"\bjaan de\b", r"\bkill myself\b", r"\bchale jaana chahta\b"
            ],
            "protective_support": [
                r"\bparivar\b", r"\bfamily\b", r"\bmadad\b", r"\bsupport\b", r"\bsaath\b",
                r"\bdost\b", r"\bfriend\b", r"\bwakeel\b", r"\blawyer\b", r"\bpolice help\b",
                r"\bsurakshit ghar\b", r"\bsafe shelter\b"
            ]
        }

    def analyze_text(self, text: str, language: str = "hi") -> Dict[str, Any]:
        """
        Analyzes victim text/transcript, extracts trauma-informed structured indicators,
        captures exact quotes and protective factors.
        """
        if not text or not text.strip():
            return {
                "indicators": [],
                "protective_factors": [],
                "has_self_harm_signal": False,
                "has_safety_signal": False,
                "raw_text": text
            }

        cleaned = text.strip()
        lower_text = cleaned.lower()
        now = datetime.datetime.utcnow()

        detected_indicators = []
        protective_factors = []

        # 1. Regex & Semantic pattern matching
        matched_tags = {}
        for category, patterns in self.keywords.items():
            for pattern in patterns:
                if re.search(pattern, lower_text):
                    matched_tags[category] = True
                    break

        # 2. LLM semantic extraction verification
        llm_out = self.llm.extract_semantic_indicators(cleaned, language)
        for k, v in llm_out.items():
            if v is True and k in self.keywords:
                matched_tags[k] = True

        # 3. Assemble structured indicators with provenance quote
        if matched_tags.get("fear"):
            detected_indicators.append({
                "domain": "SAFETY",
                "indicator_name": "fear_reported",
                "value": 0.85,
                "confidence": "HIGH",
                "source_type": "VOICE_TRANSCRIPT" if language != "en" else "TEXT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("intimidation"):
            detected_indicators.append({
                "domain": "SAFETY",
                "indicator_name": "intimidation_disclosure",
                "value": 0.95,
                "confidence": "HIGH",
                "source_type": "VOICE_TRANSCRIPT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("recent_threat"):
            detected_indicators.append({
                "domain": "SAFETY",
                "indicator_name": "recent_threat_escalation",
                "value": 1.0,
                "confidence": "HIGH",
                "source_type": "VOICE_TRANSCRIPT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("sleep_disturbance"):
            detected_indicators.append({
                "domain": "PSYCHOLOGICAL",
                "indicator_name": "sleep_disturbance",
                "value": 0.70,
                "confidence": "MODERATE",
                "source_type": "VOICE_TRANSCRIPT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("social_isolation"):
            detected_indicators.append({
                "domain": "SOCIAL",
                "indicator_name": "social_isolation",
                "value": 0.75,
                "confidence": "MODERATE",
                "source_type": "VOICE_TRANSCRIPT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("hopelessness"):
            detected_indicators.append({
                "domain": "PSYCHOLOGICAL",
                "indicator_name": "hopelessness_indicator",
                "value": 0.80,
                "confidence": "MODERATE",
                "source_type": "VOICE_TRANSCRIPT",
                "quote": cleaned,
                "timestamp": now.isoformat()
            })

        if matched_tags.get("protective_support"):
            protective_factors.append({
                "factor_name": "trusted_support_network",
                "description": "Victim explicitly mentioned family or trusted support helping them.",
                "confidence": "HIGH",
                "timestamp": now.isoformat()
            })

        has_self_harm = bool(matched_tags.get("self_harm_concern"))
        has_safety = bool(matched_tags.get("intimidation") or matched_tags.get("recent_threat") or matched_tags.get("fear"))

        return {
            "indicators": detected_indicators,
            "protective_factors": protective_factors,
            "has_self_harm_signal": has_self_harm,
            "has_safety_signal": has_safety,
            "raw_text": cleaned
        }

nlp_engine = NLPEngine()
