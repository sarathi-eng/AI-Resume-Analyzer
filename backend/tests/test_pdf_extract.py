from app.services import pdf_extract


class _DummyPage:
    def __init__(self, text):
        self._text = text

    def extract_text(self):
        return self._text


class _DummyPdf:
    def __init__(self, pages):
        self.pages = pages

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


def test_extract_text_from_pdf_joins_pages_and_normalizes_newlines(monkeypatch):
    def fake_open(path):
        assert path.endswith(".pdf")
        return _DummyPdf([_DummyPage("Page 1"), _DummyPage(""), _DummyPage("Page 2\n\n\nDetail")])

    monkeypatch.setattr(pdf_extract.pdfplumber, "open", fake_open)

    text = pdf_extract.extract_text_from_pdf("/tmp/sample.pdf")

    assert text == "Page 1\n\nPage 2\n\nDetail"
