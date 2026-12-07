"""
Helpers for user-supplied filenames, which are untrusted input.

A filename ends up in three places, each with its own rules:
- shown in the UI and stored in the DB    -> clean_display_name()
- part of the storage key (B2 / disk)     -> storage_safe_name()
- the Content-Disposition response header -> content_disposition()
"""
import re
import unicodedata
from urllib.parse import quote

MAX_NAME_LENGTH = 150
DEFAULT_NAME = "document.pdf"


def clean_display_name(raw: str | None) -> str:
    """Human-readable name for the UI/DB: no folder parts, no control
    characters, sane length. Unicode (e.g. "résumé.pdf") is kept."""
    name = (raw or "").replace("\\", "/").rsplit("/", 1)[-1]  # drop any client-side path
    name = re.sub(r"\s+", " ", name)  # tabs/newlines -> spaces (before control chars go)
    name = "".join(ch for ch in name if unicodedata.category(ch)[0] != "C").strip(" .")
    if not name:
        return DEFAULT_NAME

    if len(name) > MAX_NAME_LENGTH:
        stem, dot, ext = name.rpartition(".")
        if dot and len(ext) <= 10:
            name = stem[: MAX_NAME_LENGTH - len(ext) - 1].rstrip() + "." + ext
        else:
            name = name[:MAX_NAME_LENGTH]
    return name


def storage_safe_name(display_name: str) -> str:
    """ASCII-only, path-safe version for storage keys: only letters, digits,
    '.', '_' and '-', so it can never add folders or escape its prefix."""
    def sanitize(part: str) -> str:
        ascii_part = unicodedata.normalize("NFKD", part).encode("ascii", "ignore").decode()
        return re.sub(r"[^A-Za-z0-9_-]+", "_", ascii_part).strip("_")

    # Sanitize stem and extension separately so the extension survives even
    # when the whole stem is non-Latin (e.g. "日本語.pdf" -> "document.pdf").
    stem, dot, ext = display_name.rpartition(".")
    if not dot:
        stem, ext = display_name, ""
    safe_stem = sanitize(stem) or "document"
    safe_ext = sanitize(ext)
    return f"{safe_stem}.{safe_ext}" if safe_ext else safe_stem


def content_disposition(display_name: str, disposition: str = "inline") -> str:
    """Header value that works for any name. HTTP headers must be latin-1 and
    quotes would break the quoted form, so we send an ASCII fallback plus the
    exact UTF-8 name in RFC 5987 form (filename*=), which browsers prefer."""
    fallback = storage_safe_name(display_name).replace('"', "")
    return f"{disposition}; filename=\"{fallback}\"; filename*=UTF-8''{quote(display_name, safe='')}"
