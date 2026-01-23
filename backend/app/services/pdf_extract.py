from __future__ import annotations

import re

import pdfplumber


def extract_text_from_pdf(path: str) -> str:
    text_parts: list[str] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            text_parts.append(page_text)

    text = "\n".join(text_parts)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text
