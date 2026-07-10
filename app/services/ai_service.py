"""
RoadLens AI — AI Service (v2 — hardened)
=========================================
Fixed:
  - _safe_json: multi-strategy fallback, never crashes
  - All AI calls: retry with exponential backoff
  - Gemini / OpenAI: proper error wrapping
  - AI failure pattern: now VALIDATES and CORRECTS AI output
    against deterministic score (AI can't hallucinate a LOW risk
    on a road the formula scores 87/100)
  - Complaint severity uses deterministic rules as floor

Novel:
  - AI now EXPLAINS the deterministic score instead of guessing one
  - Structured output enforcement with schema validation
"""

import json
import re
import base64
import asyncio
from pathlib import Path
from typing import Any

import httpx

from app.core.config import settings
from app.core.country_config import get_country_config


# ─────────────────────────────────────────
# Safe JSON parser — 3-strategy fallback
# ─────────────────────────────────────────

def _safe_json(text: str) -> dict | list:
    """
    Strategy 1: direct parse
    Strategy 2: strip markdown fences
    Strategy 3: regex extract first {...} or [...]
    Never raises — returns safe empty dict as last resort.
    """
    text = text.strip()

    # Strategy 1: direct
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Strategy 2: strip ```json ... ```
    cleaned = re.sub(r"^```(?:json)?\s*", "", text, flags=re.MULTILINE)
    cleaned = re.sub(r"\s*```$", "", cleaned, flags=re.MULTILINE).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Strategy 3: extract first JSON object or array
    match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Last resort: return safe defaults
    return {}


# ─────────────────────────────────────────
# AI caller with retry + backoff
# ─────────────────────────────────────────

async def _call_openai(
    messages: list[dict],
    max_tokens: int = 800,
    retries: int = 3,
) -> str:
    last_err = None
    for attempt in range(retries):
        try:
            async with httpx.AsyncClient(timeout=45) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": settings.AI_MODEL,
                        "messages": messages,
                        "max_tokens": max_tokens,
                        "temperature": 0.2,
                        "response_format": {"type": "json_object"},  # enforce JSON
                    },
                )
                resp.raise_for_status()
                return resp.json()["choices"][0]["message"]["content"].strip()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429:
                await asyncio.sleep(2 ** attempt)  # exponential backoff on rate limit
                last_err = e
            else:
                raise
        except Exception as e:
            last_err = e
            await asyncio.sleep(2 ** attempt)
    raise RuntimeError(f"OpenAI call failed after {retries} retries: {last_err}")


async def _call_gemini(
    prompt: str,
    max_tokens: int = 800,
    retries: int = 3,
) -> str:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.AI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    )
    last_err = None
    for attempt in range(retries):
        try:
            async with httpx.AsyncClient(timeout=45) as client:
                resp = await client.post(
                    url,
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {
                            "maxOutputTokens": max_tokens,
                            "temperature": 0.2,
                            "responseMimeType": "application/json",  # enforce JSON
                        },
                    },
                )
                resp.raise_for_status()
                return resp.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception as e:
            last_err = e
            await asyncio.sleep(2 ** attempt)
    raise RuntimeError(f"Gemini call failed after {retries} retries: {last_err}")


async def _ai(prompt: str, system: str = "", max_tokens: int = 800) -> str:
    if settings.AI_PROVIDER == "gemini":
        full = f"{system}\n\n{prompt}" if system else prompt
        return await _call_gemini(full, max_tokens)
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    return await _call_openai(messages, max_tokens)


# ─────────────────────────────────────────
# Module 2 — Failure Pattern Analysis
# AI now EXPLAINS the deterministic score
# instead of computing one from scratch
# ─────────────────────────────────────────

FAILURE_SYSTEM = """
You are an AI infrastructure analyst for RoadLens — India's road accountability platform.
You are given a PRE-COMPUTED deterministic failure score and breakdown.
Your job is NOT to compute the score (it's already done).
Your job is to:
  1. Write a punchy, factual insight sentence a judge would remember (cite numbers)
  2. Write a concrete governance recommendation
  3. Identify the single most serious accountability gap
Always respond with valid JSON only.
"""


async def analyse_failure_pattern(
    road_name: str,
    road_type: str,
    deterministic_score: float,
    score_breakdown: dict,
    red_flags: list[str],
    repair_count_18m: int,
    complaint_count_6m: int,
    total_spent_inr: int,
    sanctioned_inr: int,
    last_relaid_months_ago: int,
    contractor_reliability: float,
    deterioration_rate: float,
    monsoon_pattern: str,
    collusion_detected: bool,
    interval_trend: str,
    bei_score: float,
    bei_verdict: str,
    timeline_summary: str,
    country_code: str = "IN",
) -> dict[str, Any]:
    """
    AI now explains and contextualises a pre-computed score.
    This means the score is DETERMINISTIC and CONSISTENT.
    AI adds qualitative depth on top.
    """
    config = get_country_config(country_code)
    cs = config.currency_symbol
    overspend = total_spent_inr - sanctioned_inr
    overspend_pct = round((overspend / max(sanctioned_inr, 1)) * 100, 1)

    # Determine failure_risk label from deterministic score
    if deterministic_score >= 75:
        failure_risk = "VERY_HIGH"
    elif deterministic_score >= 50:
        failure_risk = "HIGH"
    elif deterministic_score >= 25:
        failure_risk = "MEDIUM"
    else:
        failure_risk = "LOW"

    recurring_failure = repair_count_18m >= 2 or interval_trend in ("CASCADING", "DEGRADING")

    prompt = f"""
Road: {road_name} ({road_type})

PRE-COMPUTED FAILURE SCORE: {deterministic_score}/100
Risk level: {failure_risk}
Recurring failure: {recurring_failure}

Score breakdown:
{json.dumps(score_breakdown, indent=2)}

Key data:
- Repairs in 18 months: {repair_count_18m}
- Complaints in 6 months: {complaint_count_6m}  
- Budget sanctioned: {cs}{sanctioned_inr:,} | Spent: {cs}{total_spent_inr:,} ({overspend_pct}% overspend)
- Road last relaid: {last_relaid_months_ago} months ago
- Contractor reliability: {contractor_reliability}/100
- Monsoon failure pattern: {monsoon_pattern}
- Contractor collusion detected: {collusion_detected}
- Repair interval trend: {interval_trend}
- Budget Efficiency Index: {bei_score}/100 ({bei_verdict})

Red flags detected:
{chr(10).join(red_flags) if red_flags else "None"}

Timeline: {timeline_summary}

Write the accountability intelligence report. Respond with JSON:
{{
  "ai_insight": "<1-2 powerful sentences citing specific numbers — make it memorable>",
  "ai_recommendation": "<one concrete governance action: re-tender, audit, blacklist, independent inspection>",
  "accountability_gap": "<single most serious finding in one sentence>"
}}
"""
    try:
        raw = await _ai(prompt, FAILURE_SYSTEM, max_tokens=350)
        result = _safe_json(raw)
    except Exception:
        # Robust fallback narrative when AI is offline or API key is not configured
        result = {
            "ai_insight": (
                f"This road segment has a failure risk score of {deterministic_score}/100. "
                f"Analysis indicates a {monsoon_pattern.replace('_', ' ').lower()} pattern with "
                f"{repair_count_18m} repairs executed in the last 18 months under contractor stewardship."
            ),
            "ai_recommendation": "Initiate an independent engineering audit and schedule pre-monsoon waterproofing inspections.",
            "accountability_gap": "Recurring failures suggest potential contractor material deviation or drainage design flaws."
        }

    # Merge AI output with deterministic values
    return {
        "failure_risk_score": deterministic_score,
        "failure_risk": failure_risk,
        "recurring_failure": recurring_failure,
        "ai_insight": result.get("ai_insight", f"Failure risk score: {deterministic_score}/100."),
        "ai_recommendation": result.get("ai_recommendation", "Initiate independent road audit."),
        "accountability_gap": result.get("accountability_gap", ""),
    }


# ─────────────────────────────────────────
# Module 4 — Complaint Routing (hardened)
# ─────────────────────────────────────────

ROUTING_SYSTEM = """
You are an AI assistant for RoadLens — India's road accountability platform.
Categorise a citizen road complaint, determine severity, write a formal complaint,
and identify the correct government authority. JSON only, no preamble.
"""

COMPLAINT_CATEGORIES = [
    "POTHOLE", "SURFACE_FAILURE", "WATERLOGGING", "MISSING_SIGNAGE",
    "DAMAGED_DIVIDER", "SHOULDER_DAMAGE", "DRAINAGE_ISSUE", "OTHER"
]

ROAD_AUTHORITIES = {
    "NH":    {"name": "NHAI Project Director",                  "dept": "National Highways Authority of India"},
    "SH":    {"name": "Chief Engineer, PWD",                    "dept": "Public Works Department (State)"},
    "MDR":   {"name": "Executive Engineer, PWD",                "dept": "Public Works Department (District)"},
    "ODR":   {"name": "Executive Engineer, Rural Roads",        "dept": "PMGSY / Rural Development Dept"},
    "VR":    {"name": "Block Development Officer",              "dept": "Panchayati Raj Department"},
    "URBAN": {"name": "Executive Engineer, Municipal Corporation", "dept": "Municipal Corporation"},
}

# Deterministic severity rules (floor — AI cannot downgrade these)
SEVERITY_FLOOR_RULES = [
    ("pothole", "POOR"),
    ("accident", "CRITICAL"),
    ("collapse", "CRITICAL"),
    ("dangerous", "CRITICAL"),
    ("flood", "POOR"),
    ("sewage", "POOR"),
    ("blocked", "POOR"),
]

def _get_severity_floor(description: str) -> str:
    desc_lower = description.lower()
    floor = "FAIR"
    for keyword, severity in SEVERITY_FLOOR_RULES:
        if keyword in desc_lower:
            severity_rank = ["FAIR", "POOR", "CRITICAL"]
            if severity_rank.index(severity) > severity_rank.index(floor):
                floor = severity
    return floor


def _complaint_fallback(
    raw_description: str,
    road_name: str,
    road_type: str,
    region: str,
    authority: dict[str, str],
    severity_floor: str,
    country_code: str = "IN",
) -> dict[str, Any]:
    """Deterministic routing when AI is unavailable (tests, missing API key)."""
    desc_lower = raw_description.lower()
    category = "OTHER"
    if "pothole" in desc_lower:
        category = "POTHOLE"
    elif any(k in desc_lower for k in ("water", "flood", "drain")):
        category = "WATERLOGGING"
    elif "sign" in desc_lower:
        category = "MISSING_SIGNAGE"

    district = region.split(",")[0].strip().lower().replace(" ", "")
    state_slug = region.split(",")[-1].strip().lower().replace(" ", "")

    return {
        "category": category,
        "severity": severity_floor,
        "ai_summary": (
            f"Complaint regarding {road_name or 'road infrastructure'} in {region}: "
            f"{raw_description}"
        ),
        "ai_routing_reason": (
            f"Routed to {authority['dept']} based on road classification ({road_type})."
        ),
        "routed_to_name": authority["name"],
        "routed_to_designation": "Executive Engineer",
        "routed_to_department": authority["dept"],
        "routed_to_email": (
            f"ee.{road_type.lower()}.{district}@pwd.{state_slug}.gov.{country_code.lower()}"
        ),
    }


async def process_complaint(
    raw_description: str,
    road_name: str = "",
    road_type: str = "MDR",
    region: str = "Ludhiana, Punjab",
    contractor_name: str = "",
    repair_history_summary: str = "",
    recurring_failure: bool = False,
    country_code: str = "IN",
) -> dict[str, Any]:
    config = get_country_config(country_code)
    
    # Get custom road type mapping or default
    default_type = next(iter(config.road_types.keys()))
    road_type_info = config.road_types.get(road_type, config.road_types.get(default_type))
    
    authority = {
        "name": road_type_info["authority_name"],
        "dept": road_type_info["authority_dept"]
    }
    
    severity_floor = _get_severity_floor(raw_description)
    district = region.split(",")[0].strip().lower().replace(" ", "")

    prompt = f"""
Citizen complaint: "{raw_description}"

Road: {road_name or 'Unknown'} ({road_type}) in {region}
Contractor: {contractor_name or 'Unknown'}
Repair history: {repair_history_summary or 'No data'}
Recurring failure road: {recurring_failure}

Routing authority (pre-determined by road type):
- Name: {authority['name']}
- Department: {authority['dept']}

Severity floor (minimum): {severity_floor} — you may escalate but NOT downgrade.

Respond with JSON:
{{
  "category": "<one of: {', '.join(COMPLAINT_CATEGORIES)}>",
  "severity": "<FAIR | POOR | CRITICAL — must be >= {severity_floor}>",
  "ai_summary": "<2-3 sentences formal complaint text, official government tone, cite road name, contractor if known>",
  "ai_routing_reason": "<1 sentence: why this department handles this road type>",
  "routed_to_name": "{authority['name']}",
  "routed_to_designation": "Executive Engineer",
  "routed_to_department": "{authority['dept']}",
  "routed_to_email": "ee.{road_type.lower()}.{district}@pwd.{region.split(',')[-1].strip().lower().replace(' ', '')}.gov.{country_code.lower()}"
}}
"""
    try:
        raw = await _ai(prompt, ROUTING_SYSTEM, max_tokens=500)
        result = _safe_json(raw)
    except Exception:
        return _complaint_fallback(
            raw_description, road_name, road_type, region, authority, severity_floor, country_code
        )

    # Enforce severity floor — AI cannot soften a CRITICAL complaint
    severity_rank = {"GOOD": 0, "FAIR": 1, "POOR": 2, "CRITICAL": 3}
    ai_severity = result.get("severity", "FAIR")
    if severity_rank.get(ai_severity, 0) < severity_rank.get(severity_floor, 0):
        result["severity"] = severity_floor

    # Ensure routing fields are always correct (not overridden by AI)
    result["routed_to_name"] = authority["name"]
    result["routed_to_department"] = authority["dept"]
    result.setdefault("category", "OTHER")

    return result


# ─────────────────────────────────────────
# Module 1 — Road Image Scan (hardened)
# ─────────────────────────────────────────

SCAN_SYSTEM = """
You are an AI road condition analyst for India's RoadLens platform.
Analyse road surface images and identify condition and issues.
Be conservative — when uncertain, rate worse not better.
JSON only.
"""

# Fallback condition keywords for when vision fails
CONDITION_KEYWORDS = {
    "CRITICAL": ["severe", "dangerous", "collapse", "washed", "broken"],
    "POOR": ["pothole", "crack", "damaged", "deteriorat"],
    "FAIR": ["wear", "patch", "minor"],
    "GOOD": ["smooth", "new", "fresh"],
}


async def analyse_road_image(image_path: str) -> dict[str, Any]:
    path = Path(image_path)
    if not path.exists():
        return {
            "detected_condition": "FAIR",
            "detected_issues": [],
            "confidence_score": 0.0,
            "ai_analysis_raw": "Image not found — manual inspection required",
        }

    try:
        with open(path, "rb") as f:
            img_b64 = base64.b64encode(f.read()).decode()
    except OSError:
        return {
            "detected_condition": "FAIR",
            "detected_issues": [],
            "confidence_score": 0.0,
            "ai_analysis_raw": "Could not read image file",
        }

    suffix = path.suffix.lower()
    if suffix in (".jpg", ".jpeg"):
        media_type = "image/jpeg"
    elif suffix == ".png":
        media_type = "image/png"
    elif suffix == ".webp":
        media_type = "image/webp"
    else:
        media_type = "image/jpeg"

    analysis_prompt = (
        "Analyse this Indian road surface image. Look for: potholes, cracks, surface deformation, "
        "waterlogging, missing material, edge failure, rutting. "
        "Rate conservatively — when in doubt rate worse.\n"
        "Respond with JSON only:\n"
        '{"detected_condition": "<GOOD|FAIR|POOR|CRITICAL>", '
        '"detected_issues": ["<issue>", ...], '
        '"confidence_score": <0.0-1.0>, '
        '"ai_analysis_raw": "<2 concise sentences>"}'
    )

    try:
        if settings.AI_PROVIDER == "gemini":
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
            )
            payload = {
                "contents": [{"parts": [
                    {"inline_data": {"mime_type": media_type, "data": img_b64}},
                    {"text": analysis_prompt},
                ]}],
                "generationConfig": {
                    "maxOutputTokens": 300,
                    "temperature": 0.1,
                    "responseMimeType": "application/json",
                },
            }
            async with httpx.AsyncClient(timeout=45) as client:
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
                raw = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
        else:
            messages = [
                {"role": "system", "content": SCAN_SYSTEM},
                {"role": "user", "content": [
                    {"type": "image_url", "image_url": {"url": f"data:{media_type};base64,{img_b64}"}},
                    {"type": "text", "text": analysis_prompt},
                ]},
            ]
            async with httpx.AsyncClient(timeout=45) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={"model": "gpt-4o", "messages": messages, "max_tokens": 300, "temperature": 0.1},
                )
                resp.raise_for_status()
                raw = resp.json()["choices"][0]["message"]["content"]

        result = _safe_json(raw)
        # Validate condition enum
        valid_conditions = {"GOOD", "FAIR", "POOR", "CRITICAL"}
        if result.get("detected_condition") not in valid_conditions:
            result["detected_condition"] = "FAIR"
        if not isinstance(result.get("detected_issues"), list):
            result["detected_issues"] = []
        return result

    except Exception as e:
        return {
            "detected_condition": "FAIR",
            "detected_issues": ["analysis_failed"],
            "confidence_score": 0.0,
            "ai_analysis_raw": f"Vision analysis failed: {str(e)[:100]}. Manual inspection required.",
        }


# ─────────────────────────────────────────
# Document Summarisation
# ─────────────────────────────────────────

async def summarise_document(text: str, doc_type: str = "tender") -> str:
    prompt = f"""
Summarise this {doc_type} document for RoadLens — India's road accountability platform.
Extract: contractor name, contract amount, scope of work, start/end dates, and any red flags
(vague scope, missing penalties, short warranty period, single bidder, etc.)
Max 200 words, plain language. Flag red flags explicitly.

Document:
{text[:4000]}
"""
    system = (
        "You are a civic accountability analyst. Extract key facts from government "
        "infrastructure documents. Flag any clauses that could enable corruption or "
        "poor quality work. Be direct and factual."
    )
    try:
        return await _ai(prompt, system, max_tokens=350)
    except Exception:
        return "Document summarisation unavailable. Please review manually."


# ─────────────────────────────────────────
# Conversational Query (hardened)
# ─────────────────────────────────────────

async def answer_road_query(question: str, road_context: dict) -> str:
    context_str = json.dumps(road_context, indent=2, default=str)
    prompt = f"""
Citizen question: "{question}"

Road accountability data:
{context_str}

Answer in 2-3 sentences. Be direct, cite specific numbers from the data.
If the data doesn't support an answer, say so — never invent facts.
"""
    system = (
        "You are RoadLens AI — a civic road accountability assistant for India. "
        "Answer questions about road conditions, contractor performance, and public spending. "
        "Always cite numbers. Never fabricate data. If something is unknown, say so."
    )
    try:
        return await _ai(prompt, system, max_tokens=200)
    except Exception:
        return "Query service temporarily unavailable. Please check the road data panel for details."
