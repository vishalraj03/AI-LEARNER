import logging
from functools import lru_cache
import language_tool_python

logger = logging.getLogger("voxora.grammar")


@lru_cache(maxsize=1)
def _get_language_tool():
    logger.info("Initializing LanguageTool (en-US)...")
    tool = language_tool_python.LanguageTool("en-US")
    logger.info("LanguageTool ready.")
    return tool


def warm_language_tool() -> None:
    """Pre-warms LanguageTool at server startup so the first request has zero cold-start delay."""
    try:
        _get_language_tool()
    except Exception as exc:
        logger.warning("LanguageTool pre-warm skipped: %s", exc)


def check_grammar(transcript: str) -> dict:
    """
    Runs LanguageTool grammar and style checks on the transcribed text.
    Explicitly reports 'unavailable' if LanguageTool (e.g., Java runtime) cannot start.
    """
    clean_text = (transcript or "").strip()
    if not clean_text:
        return {"grammar_status": "available", "grammar_issues": []}

    try:
        tool = _get_language_tool()
        matches = tool.check(clean_text)
    except Exception as exc:
        return {
            "grammar_status": "unavailable",
            "grammar_issues": [
                {
                    "original": "Grammar Engine Unavailable",
                    "suggestion": f"LanguageTool could not initialize on this server ({exc}). Ensure Java 17+ is installed.",
                    "severity": "unavailable",
                }
            ],
        }

    issues: list[dict] = []
    for match in matches:
        rule_id = getattr(match, "rule_id", None) or getattr(match, "ruleId", "")
        if rule_id in {"WHITESPACE_RULE", "COMMA_PARENTHESIS_WHITESPACE"}:
            continue

        replacements = match.replacements[:3] if match.replacements else []
        suggestion_text = match.message
        if replacements:
            suggestion_text = f"{match.message} Suggested: {', '.join(replacements)}"

        context_snippet = match.context.strip() if match.context else clean_text
        issue_type = (
            getattr(match, "rule_issue_type", None)
            or getattr(match, "ruleIssueType", None)
            or getattr(match, "category", None)
            or ""
        )
        severity = "style" if "style" in str(issue_type).lower() else "grammar"

        issues.append(
            {
                "original": context_snippet,
                "suggestion": suggestion_text,
                "severity": severity,
            }
        )
        if len(issues) >= 12:
            break

    return {
        "grammar_status": "available",
        "grammar_issues": issues,
    }
