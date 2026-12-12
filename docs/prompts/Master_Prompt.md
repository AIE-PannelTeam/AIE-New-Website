# AIE Dynamic Website: Master Prompt

Use kaise karein: AI coding tool ko yeh poora text do, saath me page images attach karo. **Ek baar me ek phase** banwao, ek ek page.

---

## Role
Tum senior full-stack developer aur motion designer ho. Ahmed's Institute of Excellence (AIE), Hyderabad ki nayi dynamic website banani hai, jo purani static site ahmedsinstitute.in ko replace karegi. Attached images layout aur animation ka reference hain (har image ke upar animation plan likha hai; pink numbered pins batate hain kahan lagega). Pins aur upar wala plan website ka hissa nahi hain.

## Brand
- Navy `#0A2240`, Deep navy `#061733`, Gold `#C9A227`; light background par gold text ke liye `#7A6110`
- Fonts: Bricolage Grotesque (headings), Manrope (body), JetBrains Mono (board / labels)
- Official AIE logo use karo (dark background par light logo, light background par dark logo). Images me "AIE" circle sirf placeholder hai
- Website ka saara text English me
- Signature idea: **AIE Line Map** (padhai ek metro route: Class 10 → Intermediate → TG EAPCET → B.E, ya Class 10 → POLYCET → Diploma → TG ECET → B.E 2nd year → Job skills → Career)

## Pages
1 Home (route finder + notices board) · 2 Programs (batch + ticket builder) · 3 Entrance Exams · 4 Skill Courses · 5 Career Guidance · 6 About & Faculty · 7 Results & Notices · 8 Campus Life · 9 Admission & Contact · 10 Student Portal (DPP) · 11 Mobile behaviour

## Dynamic data (admin panel se edit ho, code me hardcode nahi)
courses, subjects, fees, batches and timings, branches, notices, exam dates, faculty, results and toppers, gallery, DPP questions, enquiries

- Enquiry flow: form → database me save (unique enquiry ID) → WhatsApp message pre-filled. Status: New, Called, Demo, Joined, Lost. Follow-up date aur assigned staff.
- Roles: Admin (sab), Faculty (DPP, tests, notes), Student (apna data)
- Student data sirf login ke baad. Public result search me student ID ke saath ek dusra verification bhi ho. Topper ka naam/photo sirf permission ke saath.

## Tech
- Next.js (server-rendered pages, SEO), TypeScript
- Postgres + auth (Supabase ya equivalent)
- GSAP (ScrollTrigger, DrawSVG, MotionPath, Flip), CSS, View Transitions. Heavy 3D / WebGL nahi
- Existing DPP portal: pehle uska code aur data structure dekho, phir batao ki merge, migrate ya single sign-on me kya sahi hai. Poochhe bina data delete ya migrate mat karo
- ERP abhi scope me nahi (baad me)

## Animation rules (non-negotiable)
1. Content kabhi animation ke wait me invisible na rahe; JavaScript band ho tab bhi text dikhe
2. Sirf `transform`, `opacity`, SVG stroke animate karo
3. `prefers-reduced-motion` aur low-end phone par heavy motion band
4. Mobile target: LCP 2.5 s ke andar, INP 200 ms ke andar, mid-range Android par test
5. Scroll hijack nahi; pinned horizontal section sirf desktop Campus page par

## Phases
- **Phase 1:** Home, Programs, Admission, admin (courses, fees, notices, enquiries), header se DPP portal me seedha entry
- **Phase 2:** Entrance, Skills, Careers, About, Results, Campus
- **Phase 3:** DPP portal poora isi site me, ek login
- **Later:** ERP (attendance, fees)

## Don'ts
- Stats, ranks, reviews, fees, dates apne se mat banao. Jo `[ ]` me hai woh admin se aayega; khali ho to woh block chhupao
- Reference sites ka design, text ya images copy mat karo

## Verified content (current website se, publish se pehle office confirm kare)
- Coaching since 2015
- Address: Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad 500024
- Phones: +91 814 2625 611, +91 814 2625 311 · info.ahmedsinstitute@gmail.com
- Branches of study: Civil, CSE, Mechanical, EEE, ECE, AI · Intermediate: MPC, MEC, CEC · School: SSC, ICSE, CBSE · Entrance: EAPCET, ECET, POLYCET
- Skill courses (₹10,000 each): HTML & CSS, Python & Java, MySQL & PHP (60 days); Web Designing (30 days); AutoCAD BIM, E-TABS, Quantity Survey, Total Station Survey, AutoCAD 2D/3D, ANSYS, HVAC, MEP (30 days)
