"""Shared upload size limits.

An oversized upload failing inference and silently falling back to demo data would be
confusing — the user would see a labeled-but-unexplained demo result with no indication their
file was the problem. Reject it explicitly instead, before it ever reaches inference.
"""

MAX_IMAGE_BYTES = 20 * 1024 * 1024  # 20MB — a laparoscopic frame is a few hundred KB at most
MAX_VIDEO_BYTES = 300 * 1024 * 1024  # 300MB — generous for "a short clip", not unlimited
