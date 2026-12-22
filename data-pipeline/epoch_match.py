"""Strict matching of Epoch AI runs to Arena registry entries.

A run is attached to an Arena model only when the model AND its setting are clearly the same:
* same normalised base name;
* same reasoning effort (none/unspecified on both sides, or the same named level);
* same thinking budget when either side names one (e.g. "32K");
* no thinking/non-thinking ambiguity ("Thinking", "Non-Thinking", "Instant" variants need an
  explicit equivalent on the Epoch side, which Epoch does not publish, so they stay unmatched);
* dates, when both sides carry one, must agree; a dated Arena entry with an undated Epoch run is
  accepted only if no other Arena entry shares that base name (otherwise we can't tell which
  snapshot Epoch tested).
Everything else is left unmatched. There is no "nearest setting" fallback.
"""
from __future__ import annotations

import re

EFF = ["none", "minimal", "low", "medium", "high", "xhigh", "max"]
# Hosting and quantization tags are not a different model. Together and Fireworks
# are where Epoch often ran an open-weight release; FP8/GGUF are the same weights.
_HOST = re.compile(r"[-_](together|fireworks)$", re.I)
_QUANT = re.compile(r"[-_](fp8|bf16|fp16|gguf)$", re.I)
_MMDD = re.compile(r"[-_](\d{4})$")


def arena_dates(name: str) -> set[str]:
    """Dates in an Arena name as MMDD strings plus full YYYYMMDD when present."""
    out = set()
    for y, mth, d in re.findall(r"(20\d{2})-?(\d{2})-?(\d{2})", name):
        out.add(f"{y}{mth}{d}")
    for g in re.findall(r"(?<![\d-])(\d{4})(?![\d-])", re.sub(r"(20\d{2})-?(\d{2})-?(\d{2})", "", name)):
        if 1 <= int(g[:2]) <= 12 and 1 <= int(g[2:]) <= 31:
            out.add(g)  # MMDD
    return out


def _mmdd(token: str) -> str | None:
    if len(token) != 4 or not token.isdigit():
        return None
    month, day = int(token[:2]), int(token[2:])
    if 1 <= month <= 12 and 1 <= day <= 31:
        return token
    return None


def strip_release_tags(name: str) -> tuple[str, set[str]]:
    """Drop hosting and quantization tags. A trailing MMDD is a snapshot date, not part of the model key.

    YYMM stamps such as 2507 stay in the name: month 25 is not a calendar date.
    """
    v = name.split("/")[-1]
    dates: set[str] = set()
    changed = True
    while changed:
        changed = False
        for rx in (_HOST, _QUANT):
            m = rx.search(v)
            if m:
                v = v[: m.start()]
                changed = True
                break
        else:
            m = _MMDD.search(v)
            if m and _mmdd(m.group(1)):
                dates.add(m.group(1))
                v = v[: m.start()]
                changed = True
    return v, dates


def epoch_parts(version: str):
    """(name_without_suffix, suffix_lower_or_None, dates as YYYYMMDD or MMDD)."""
    v = version.split("/")[-1]
    suf = None
    if "_" in v:
        head, tail = v.rsplit("_", 1)
        if tail.lower() in EFF or re.fullmatch(r"\d+k", tail.lower()):
            v, suf = head, tail.lower()
    v, tag_dates = strip_release_tags(v)
    dates = {f"{y}{m}{d}" for y, m, d in re.findall(r"(20\d{2})-?(\d{2})-?(\d{2})", v)}
    dates |= tag_dates
    return v, suf, dates


def dates_agree(a: set[str], e: set[str]) -> bool:
    if not a or not e:
        return True
    for x in a:
        for y in e:
            if x == y:
                return True
            if len(x) == 4 and len(y) == 8 and y[4:] == x:
                return True
            if len(y) == 4 and len(x) == 8 and x[4:] == y:
                return True
    return False


def arena_setting(variant: str | None):
    """(effort or None, budget like '32k' or None, thinking_flag) from an Arena variant string."""
    v = (variant or "").lower()
    eff = next((e for e in ["xhigh", "max", "high", "medium", "low", "minimal"] if re.search(rf"\b{e}\b", v)), None)
    bud = re.search(r"\b(\d+)k\b", v)
    think = None
    if re.search(r"non-?thinking|instant", v):
        think = "off"
    elif "thinking" in v:
        think = "on"
    return eff, (bud.group(1) + "k") if bud else None, think, "codex harness" in v


def pick_latest(runs: list[dict]) -> dict:
    """When Epoch published more than one run of the same version, keep the latest run.

    The value used is that run's mean_score. A tie on the date keeps the higher mean_score.
    A row that has no mean_score falls back to score.
    """
    def key(r):
        mean = r.get("mean_score")
        if mean is None:
            mean = r.get("score") or 0
        return (r.get("run_date") or "", mean)

    return sorted(runs, key=key)[-1]


def accept(arena_name: str, variant: str | None, version: str, dated_siblings: bool, has_plain_and_none: bool) -> tuple[bool, str]:
    """Return (ok, reason). `dated_siblings`: another Arena entry shares this base name."""
    eff, bud, think, harness = arena_setting(variant)
    _, suf, edates = epoch_parts(version)
    adates = arena_dates(arena_name)
    if not dates_agree(adates, edates):
        return False, "different snapshot date"
    if adates and not edates and dated_siblings:
        return False, "Arena entry is one dated snapshot; Epoch run is undated"
    if edates and not adates and dated_siblings:
        return False, "Epoch run is a dated snapshot; Arena entry is undated"
    if think is not None and not bud:
        return False, "thinking on/off not stated by Epoch"
    if bud or (suf and suf.endswith("k")):
        if bud and suf == bud:
            return True, "same thinking budget"
        return False, "different or missing thinking budget"
    if eff:
        return (suf == eff), ("same effort" if suf == eff else "different effort")
    # Arena gives no effort
    if suf is None:
        return True, "both default"
    if suf == "none":
        if harness:
            return False, "agent harness sets its own effort"
        if has_plain_and_none:
            return False, "Epoch has both default and no-reasoning runs"
        return True, "no-reasoning run for a no-effort entry"
    return False, "Epoch ran a named effort; Arena entry has none"
