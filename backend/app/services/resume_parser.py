import os
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Dict, Any, List

def parse_docx(file_path: str) -> str:
    """Extract clean text from a DOCX file using python standard library."""
    try:
        with zipfile.ZipFile(file_path) as z:
            tree = ET.fromstring(z.read("word/document.xml"))
            texts = [
                node.text for node in tree.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t")
                if node.text
            ]
            return " ".join(texts)
    except Exception as e:
        return f"Error reading DOCX: {str(e)}"

def parse_pdf(file_path: str) -> str:
    """Extract clean text from a PDF file using pypdf."""
    try:
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        extracted = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                extracted.append(text)
        return "\n".join(extracted)
    except Exception as e:
        return f"Error reading PDF: {str(e)}"

def extract_resume_info(text: str) -> Dict[str, Any]:
    """Extract structured details without fabricating missing information."""
    info: Dict[str, Any] = {
        "raw_text": text,
        "skills_detected": [],
        "emails_detected": [],
        "phones_detected": [],
        "links_detected": [],
    }

    # Extract email addresses
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    info["emails_detected"] = list(set(re.findall(email_pattern, text)))

    # Extract Indian phone numbers (10 digits, optional +91 or 0)
    phone_pattern = r'(?:\+?91[\-\s]?)?[6-9]\d{9}'
    info["phones_detected"] = list(set(re.findall(phone_pattern, text)))

    # Common technical skills to check against the text
    known_skills = [
        "Python", "JavaScript", "TypeScript", "React", "React.js", "Node.js", "Express",
        "FastAPI", "Flask", "Django", "SQL", "MySQL", "PostgreSQL", "SQLite", "MongoDB",
        "HTML", "CSS", "Tailwind CSS", "Bootstrap", "REST API", "Git", "GitHub", "Linux",
        "AWS", "Cloud Computing", "Docker", "DevOps", "Cybersecurity", "Ethical Hacking",
        "Network Security", "SOC Analyst", "Cloud Security", "Machine Learning", "AI"
    ]

    detected = []
    text_lower = text.lower()
    for skill in known_skills:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, text_lower):
            detected.append(skill)
    info["skills_detected"] = detected

    # Extract URLs (LinkedIn, GitHub, etc.)
    url_pattern = r'https?://(?:www\.)?[a-zA-Z0-9./\-_]+'
    info["links_detected"] = list(set(re.findall(url_pattern, text)))

    return info
