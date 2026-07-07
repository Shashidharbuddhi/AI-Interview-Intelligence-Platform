from app.utils.text_processing import preprocess_text, extract_sections
import fitz


class ResumeParser:
    """Parses and preprocesses resume text for downstream analysis."""

    def parse(self, raw_text: str) -> dict:
        """Parse resume text into structured sections."""
        cleaned = preprocess_text(raw_text)
        sections = extract_sections(cleaned)

        return {
            "cleaned_text": cleaned,
            "sections": sections,
            "word_count": len(cleaned.split()),
            "char_count": len(cleaned)
        }

    def parse_pdf_bytes(self, file_bytes: bytes, file_name: str = "resume.pdf") -> dict:
        """Extract text and metadata from a PDF file."""
        with fitz.open(stream=file_bytes, filetype="pdf") as document:
            page_text = [page.get_text("text") for page in document]
            raw_text = "\n".join(page_text)
            parsed = self.parse(raw_text)
            parsed["page_count"] = len(document)
            parsed["file_name"] = file_name
            parsed["extracted_text_preview"] = parsed["cleaned_text"][:500]
            return parsed
