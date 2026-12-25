from typing import Dict, Any, List
from app.models.candidate import Candidate
from app.models.internship import Internship

def calculate_match(candidate: Candidate, internship: Internship) -> Dict[str, Any]:
    """
    Transparently score the match between a candidate and an internship (0 to 100).
    Weights:
      - Skills match: up to 40 points
      - Domain match: up to 20 points
      - Location / Work Mode match: up to 15 points
      - Education & Status match: up to 15 points
      - Compensation / Paid priority: up to 10 points
    """
    score = 0
    match_reasons: List[str] = []
    missing_skills: List[str] = []
    eligibility_issues: List[str] = []
    recommended_improvements: List[str] = []

    cand_skills = [s.strip().lower() for s in (candidate.skills or [])]
    cand_domains = [d.strip().lower() for d in (candidate.preferred_domains or [])]
    cand_locations = [l.strip().lower() for l in (candidate.preferred_locations or [])]
    
    # 1. Technical Skills Match (up to 40 points)
    req_skills = [s.strip().lower() for s in (internship.required_skills or [])]
    if req_skills:
        matched = []
        for req in req_skills:
            if any(req in cs or cs in req for cs in cand_skills):
                matched.append(req)
            else:
                missing_skills.append(req)
        
        ratio = len(matched) / len(req_skills)
        skill_score = int(ratio * 40)
        score += skill_score
        if matched:
            match_reasons.append(f"Matched {len(matched)} of {len(req_skills)} required skills: {', '.join(matched).title()}")
        if missing_skills:
            recommended_improvements.append(f"Consider learning or building projects in: {', '.join(missing_skills).title()}")
    else:
        # If no specific skills listed, default to 30 points if domain aligns
        score += 30
        match_reasons.append("General opportunity requirements open to relevant computing students")

    # 2. Domain Match (up to 20 points)
    internship_domain = (internship.domain or "").lower()
    domain_matched = False
    for cd in cand_domains:
        if cd in internship_domain or internship_domain in cd or any(word in internship_domain for word in cd.split()):
            domain_matched = True
            break
            
    if domain_matched:
        score += 20
        match_reasons.append(f"Opportunity domain aligns directly with preferred field: {internship.domain}")
    else:
        score += 8
        recommended_improvements.append(f"Review if you want to branch into domain: {internship.domain}")

    # 3. Location & Work Mode Match (up to 15 points)
    work_mode = (internship.work_mode or "").lower()
    internship_loc = (internship.location or "").lower()
    
    if "remote" in work_mode or "remote" in internship_loc:
        score += 15
        match_reasons.append("Remote work mode fully matches candidate accessibility")
    elif any(pref in internship_loc for pref in cand_locations):
        score += 15
        match_reasons.append(f"Location '{internship.location}' is among candidate's preferred locations (Bangalore/Kochi)")
    elif "india" in internship_loc:
        score += 10
        match_reasons.append(f"Opportunity is based in India ({internship.location})")
    else:
        score += 5
        eligibility_issues.append(f"Location is '{internship.location}'. Relocation or work permit check may be needed.")

    # 4. Education & Status Eligibility (up to 15 points)
    cand_edu = (candidate.education or "").lower()
    cand_status = (candidate.status or "").lower()
    eligibility_str = (internship.eligibility or "").lower()

    if not eligibility_str or "any" in eligibility_str or "bca" in eligibility_str or "computer" in eligibility_str or "tech" in eligibility_str or "fresher" in eligibility_str:
        score += 15
        match_reasons.append(f"Educational criteria accommodates {candidate.education or 'BCA'} students and freshers")
    elif "final-year" in cand_status and ("final" in eligibility_str or "student" in eligibility_str or "intern" in eligibility_str):
        score += 15
        match_reasons.append("Accepts final-year undergraduate students")
    else:
        score += 7
        eligibility_issues.append(f"Check degree eligibility criteria: '{internship.eligibility}'")

    # 5. Compensation / Genuine Paid Internship (up to 10 points)
    if internship.stipend_type and internship.stipend_type.lower() == "paid":
        score += 10
        match_reasons.append(f"Verified Paid Internship with stipend: {internship.stipend or 'Competitive'}")
    else:
        score += 5
        if internship.stipend_type and internship.stipend_type.lower() == "unpaid":
            eligibility_issues.append("Unpaid internship opportunity")

    # Clamp score between 0 and 100
    final_score = max(0, min(100, score))

    if final_score >= 80:
        recommendation = "Strong Match"
    elif final_score >= 65:
        recommendation = "Good Match"
    elif final_score >= 50:
        recommendation = "Consider"
    else:
        recommendation = "Skill Gap"

    return {
        "match_score": final_score,
        "match_reasons": match_reasons,
        "missing_skills": missing_skills,
        "eligibility_issues": eligibility_issues,
        "recommended_improvements": recommended_improvements,
        "recommendation": recommendation,
    }
