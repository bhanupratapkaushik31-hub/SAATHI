from typing import Dict, Any, List, Optional

class ExplainabilityEngine:
    """
    Explainability Engine for SAATHI.
    Generates transparent, evidence-backed breakdowns:
    1. WHAT CHANGED? (Differential delta between sessions)
    2. WHY NOW? (Explicit causal drivers of current alert)
    3. WHAT WAS HEARD? (Evidence traceability with exact quotes & timestamps)
    4. WHAT IS UNKNOWN? (Assessment gaps, non-punitive incomplete domains)
    5. PROVENANCE GRAPH (Nodes & edges linking indicator -> quote -> risk -> support)
    """

    def generate_what_changed(
        self,
        current_indicators: List[Dict[str, Any]],
        previous_indicators: Optional[List[Dict[str, Any]]] = None,
        protective_factors: Optional[List[Dict[str, Any]]] = None
    ) -> List[Dict[str, str]]:
        changes = []
        prev_names = {i.get("indicator_name") for i in (previous_indicators or [])}
        curr_names = {i.get("indicator_name") for i in current_indicators}

        # Newly disclosed signals
        for ind in current_indicators:
            name = ind.get("indicator_name")
            if name not in prev_names:
                label_map = {
                    "intimidation_disclosure": "New intimidation disclosure reported",
                    "recent_threat_escalation": "New direct threat within last 48 hours",
                    "fear_reported": "Situational fear newly reported",
                    "sleep_disturbance": "Sleep disturbance & distressing thoughts newly reported",
                    "social_isolation": "Community isolation or boycott reported",
                    "hopelessness_indicator": "Feelings of hopelessness emerging"
                }
                changes.append({
                    "type": "NEW_DISCLOSURE",
                    "label": name,
                    "change_text": label_map.get(name, f"New indicator observed: {name}"),
                    "impact": "HIGH" if "threat" in name or "intimidation" in name else "MODERATE"
                })

        # Protective factor retention
        if protective_factors:
            for pf in protective_factors:
                changes.append({
                    "type": "PROTECTIVE_FACTOR",
                    "label": pf.get("factor_name", "support_network"),
                    "change_text": f"✓ Protective factor intact: {pf.get('description', 'Family or community support present')}",
                    "impact": "POSITIVE"
                })
        else:
            changes.append({
                "type": "PROTECTIVE_FACTOR",
                "label": "isolated_environment",
                "change_text": "⚠ Limited protective network identified in current check-in",
                "impact": "MODERATE"
            })

        if not changes:
            changes.append({
                "type": "STABLE",
                "label": "no_major_shift",
                "change_text": "Responses remain largely consistent with previous session baseline.",
                "impact": "POSITIVE"
            })

        return changes

    def generate_why_now(
        self,
        risk_score: float,
        risk_category: str,
        indicators: List[Dict[str, Any]],
        case_stage: str = "INVESTIGATION",
        rate_of_change: float = 0.0
    ) -> List[Dict[str, Any]]:
        triggers = []
        step = 1

        has_threat = any(i.get("indicator_name") == "recent_threat_escalation" for i in indicators)
        has_intimidation = any(i.get("indicator_name") == "intimidation_disclosure" for i in indicators)
        has_sleep = any(i.get("indicator_name") == "sleep_disturbance" for i in indicators)

        if has_threat or has_intimidation:
            triggers.append({
                "step": step,
                "title": "Direct Intimidation / Threat Disclosed",
                "description": "Complainant explicitly disclosed renewed threatening conduct since last interaction.",
                "evidence_source": "Victim Voice Interaction",
                "weight": 35.0
            })
            step += 1

        if rate_of_change > 10.0:
            triggers.append({
                "step": step,
                "title": "Rapid Vulnerability Acceleration",
                "description": f"Distress score accelerated by +{rate_of_change:.1f} points exceeding stability tolerance.",
                "evidence_source": "Longitudinal Trajectory Engine",
                "weight": 25.0
            })
            step += 1

        if has_sleep:
            triggers.append({
                "step": step,
                "title": "Severe Sleep Disturbance & Cognitive Distress",
                "description": "Reported repeated nightmares and inability to rest, indicating heightened physiological hyperarousal.",
                "evidence_source": "Conversational Assessment",
                "weight": 20.0
            })
            step += 1

        if case_stage in ["INVESTIGATION", "COURT_TRIAL"]:
            triggers.append({
                "step": step,
                "title": f"High-Stress Case Stage: {case_stage.replace('_', ' ').title()}",
                "description": "Case is currently in an active legal phase known to correlate with increased external pressure.",
                "evidence_source": "Case Management Context",
                "weight": 15.0
            })
            step += 1

        if not triggers:
            triggers.append({
                "step": 1,
                "title": "Routine Baseline Check-in",
                "description": "Vulnerability metrics remain within monitored parameters.",
                "evidence_source": "Routine Check-in",
                "weight": 10.0
            })

        return triggers

    def generate_what_was_heard(
        self,
        indicators: List[Dict[str, Any]],
        responses: Optional[List[Dict[str, Any]]] = None
    ) -> List[Dict[str, Any]]:
        evidence_items = []
        for ind in indicators:
            quote = ind.get("quote")
            if quote:
                evidence_items.append({
                    "indicator": ind.get("indicator_name", "Observed signal"),
                    "domain": ind.get("domain", "GENERAL"),
                    "quote": f'"{quote}"',
                    "source_type": ind.get("source_type", "VOICE_TRANSCRIPT"),
                    "timestamp": ind.get("timestamp", "Recent check-in"),
                    "confidence": ind.get("confidence", "HIGH")
                })

        if not evidence_items and responses:
            for resp in responses:
                if resp.get("response_text"):
                    evidence_items.append({
                        "indicator": f"Response to {resp.get('question_id', 'Q')}",
                        "domain": resp.get("domain", "GENERAL"),
                        "quote": f'"{resp.get("response_text")}"',
                        "source_type": "CHECKIN_RESPONSE",
                        "timestamp": "Current session",
                        "confidence": "MODERATE"
                    })
        return evidence_items

    def generate_what_is_unknown(
        self,
        assessed_domains: List[str],
        skipped_questions: List[str]
    ) -> List[Dict[str, str]]:
        """
        Identifies assessment gaps. Explicitly adheres to rule:
        Unanswered questions are NOT treated as negative evidence; rather, they mark uncertainty.
        """
        gaps = []
        all_core_domains = ["SAFETY", "PSYCHOLOGICAL", "SOCIAL", "FUNCTIONAL", "SELF_HARM_SCREEN"]

        for dom in all_core_domains:
            if dom not in assessed_domains:
                reason = "Domain was not probed or victim opted to skip."
                rec = "Recommend gentle human enquiry during next follow-up call without putting pressure."
                if dom == "SELF_HARM_SCREEN":
                    reason = "Explicit self-harm screening skipped to maintain trauma-informed pacing."
                    rec = "Counsellor review to assess if clinical triage is warranted based on contextual distress."
                
                gaps.append({
                    "domain": dom,
                    "status": "UNASSESSED",
                    "reason": reason,
                    "recommendation": rec
                })

        return gaps

    def generate_provenance_graph(
        self,
        indicators: List[Dict[str, Any]],
        risk_category: str
    ) -> Dict[str, Any]:
        nodes = []
        links = []

        # Root Risk Node
        nodes.append({"id": "risk_svi", "label": f"Risk: {risk_category}", "type": "score_impact"})

        for idx, ind in enumerate(indicators):
            ind_id = f"ind_{idx}"
            quote_id = f"quote_{idx}"
            rec_id = f"rec_{idx}"

            nodes.append({"id": ind_id, "label": ind.get("indicator_name", "Signal"), "type": "indicator"})
            nodes.append({"id": quote_id, "label": f'"{ind.get("quote", "")[:45]}..."', "type": "quote"})

            # Recommendation link
            rec_label = "Safety & Protection Review" if "threat" in ind.get("indicator_name", "") else "Supportive Counselling"
            nodes.append({"id": rec_id, "label": rec_label, "type": "recommendation"})

            # Links: Quote -> Indicator -> Risk -> Recommendation
            links.append({"source": quote_id, "target": ind_id, "label": "observed in utterance"})
            links.append({"source": ind_id, "target": "risk_svi", "label": "elevates score"})
            links.append({"source": "risk_svi", "target": rec_id, "label": "triggers action"})

        return {"nodes": nodes, "links": links}

explainability_engine = ExplainabilityEngine()
