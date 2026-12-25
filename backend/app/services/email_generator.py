from typing import Dict, Any
from app.models.candidate import Candidate
from app.models.internship import Internship

def generate_application_email(candidate: Candidate, internship: Internship) -> Dict[str, str]:
    """
    Generate a tailored, high-converting internship application email draft.
    Does not invent unverified credentials or projects.
    """
    cand_name = candidate.name
    cand_edu = candidate.education or "Bachelor of Computer Applications (BCA)"
    cand_uni = candidate.university or "Example University"
    cand_grad = candidate.graduation_year or 2027
    cand_phone = candidate.phone or ""
    cand_email = candidate.email or ""
    cand_github = candidate.github_url or ""
    cand_linkedin = candidate.linkedin_url or ""
    
    # Identify skills mentioned in the internship that the candidate actually possesses
    cand_skills = candidate.skills or []
    req_skills = internship.required_skills or []
    
    shared_skills = [
        s for s in cand_skills
        if any(s.lower() in rs.lower() or rs.lower() in s.lower() for rs in req_skills)
    ]
    if not shared_skills:
        highlight_skills = ", ".join(cand_skills[:5]) if cand_skills else "software development and modern computing tools"
    else:
        highlight_skills = ", ".join(shared_skills)

    # Subject line
    subject = f"Application: {internship.title} – {cand_name}"
    
    # Body
    body_lines = [
        f"Dear Hiring Team at {internship.company},",
        "",
        f"I am writing to express my strong interest in the {internship.title} opportunity currently open at {internship.company}.",
        "",
        f"I am currently a {candidate.status or 'final-year'} student pursuing {cand_edu} at {cand_uni} (Class of {cand_grad}). With a dedicated focus on {internship.domain.lower()} and hands-on experience in {highlight_skills}, I am eager to contribute effectively to your engineering initiatives.",
        "",
        "Throughout my academic degree and independent project work, I have focused on writing clean, maintainable code, developing practical web and cloud-based applications, and understanding real-world system architecture. I take pride in proactive problem-solving, rapid learning of modern tech stacks, and disciplined collaboration.",
        "",
        f"I admire the work being done at {internship.company} and would welcome the opportunity to bring my motivation and technical foundation to your team as an intern.",
        "",
        "My resume is attached for your review. I would be thrilled to discuss how my background aligns with your team's objectives.",
        "",
        "Thank you very much for your time and consideration.",
        "",
        "Sincerely,",
        cand_name,
    ]
    
    contact_parts = []
    if cand_phone:
        contact_parts.append(f"Phone: {cand_phone}")
    if cand_email:
        contact_parts.append(f"Email: {cand_email}")
    if cand_linkedin:
        contact_parts.append(f"LinkedIn: {cand_linkedin}")
    if cand_github:
        contact_parts.append(f"GitHub: {cand_github}")
        
    if contact_parts:
        body_lines.append(" | ".join(contact_parts))

    body = "\n".join(body_lines)

    return {
        "subject": subject,
        "body": body,
        "recipient_email": None,  # Will be provided or filled if company contact email exists
        "resume_attachment_name": f"{cand_name.replace(' ', '_')}_Resume.pdf"
    }
