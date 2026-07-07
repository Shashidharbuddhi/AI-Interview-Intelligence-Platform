import re
from typing import List, Tuple


def preprocess_text(text: str) -> str:
    """Clean and normalize resume text."""
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text)
    # Remove special characters but keep periods, commas, hyphens
    text = re.sub(r'[^\w\s.,\-+#/()@]', '', text)
    # Normalize whitespace
    text = text.strip()
    return text


def extract_sections(text: str) -> dict:
    """Extract common resume sections."""
    sections = {
        'experience': '',
        'education': '',
        'skills': '',
        'projects': '',
        'summary': '',
        'certifications': ''
    }

    section_patterns = {
        'experience': r'(?:work\s*experience|professional\s*experience|experience|employment\s*history)',
        'education': r'(?:education|academic|qualification)',
        'skills': r'(?:skills|technical\s*skills|technologies|competencies|proficiencies)',
        'projects': r'(?:projects|portfolio|personal\s*projects)',
        'summary': r'(?:summary|objective|profile|about)',
        'certifications': r'(?:certifications|certificates|licenses)'
    }

    text_lower = text.lower()
    section_positions = []

    for section_name, pattern in section_patterns.items():
        matches = list(re.finditer(pattern, text_lower))
        if matches:
            section_positions.append((matches[0].start(), section_name))

    # Sort by position
    section_positions.sort(key=lambda x: x[0])

    # Extract section content
    for i, (pos, name) in enumerate(section_positions):
        end_pos = section_positions[i + 1][0] if i + 1 < len(section_positions) else len(text)
        sections[name] = text[pos:end_pos].strip()

    # If no sections found, put everything in 'summary'
    if not section_positions:
        sections['summary'] = text

    return sections


def tokenize(text: str) -> List[str]:
    """Simple tokenization for skill matching."""
    text = text.lower()
    # Split on whitespace and punctuation
    tokens = re.findall(r'\b[\w+#./-]+\b', text)
    return tokens


def extract_ngrams(tokens: List[str], n: int = 2) -> List[str]:
    """Extract n-grams from token list."""
    ngrams = []
    for i in range(len(tokens) - n + 1):
        ngrams.append(' '.join(tokens[i:i + n]))
    return ngrams
