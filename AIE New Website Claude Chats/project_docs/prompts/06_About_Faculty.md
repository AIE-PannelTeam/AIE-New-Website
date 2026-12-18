# PROMPT 06: About & Faculty — "ID Card Wall"
Route `/about` (`#faculty`) · Attach: `AIE_06_About_and_Faculty.png`

## Goal
Teacher par bharosa banana.

## SEO
Title: "About AIE and Our Faculty | Hyderabad" · EducationalOrganization + Person JSON-LD (sirf publish consent wale faculty)

## Layout
### S1. Hero (navy-deep, 700px)
- H1: "Since 2015, one promise:" (white 76px) + "move up." (gold 120px)
- Para: "Affordable, high-quality coaching and practical courses that build skill and confidence. Weekly tests and quizzes track every student."
- Right: bada photo 616×420 "Chairman with students"
- Gold plate (photo ke corner par): "Er. Salman Ahmed" · "Chairman & Managing Director" · "DCE, B.E, M.E, (PhD)"

### S1b. Mission & Vision (image me nahi; hero ke baad 2 chhote cards)
- "Our mission": "Accessible, high-quality coaching and practical courses that build skill and confidence."
- "Our vision": "A legacy of excellence in education through technology."

### S2. "Meet your mentors" (paper, id="faculty")
Filter chips: All, CSE, Mechanical, Civil, ECE, Inter & School (department database se; khali department ka chip nahi)
Cards 316×376, 4 per row, upar lanyard clip (60×16 navy), 6px department colour bar (CSE sky, Mech violet, Civil teal, Inter coral), photo 276×200, name, role, qualification (mono)
Seed (office verify kare): 
| Name | Role | Qualification |
|---|---|---|
| Mr. Mohammed Rasool | Managing Director | DCSE, B.E (CSE), M.Tech |
| Mr. Ghouse Ahmed | Mechanical HOD | DME, B.E, M.Tech |
| Mr. Wajid | CSE Incharge | B.E, M.E (CSE) |
| Mr. Affan | Intermediate Incharge | B.Tech, M.Sc (Mech) |
| Mr. Mohd Sultan | Civil Faculty | B.E, M.Tech (Civil) |
| Mr. Abdul Rahman | Mathematics | B.Tech (ME) |
| Mr. Shafi Ullah | AutoCAD / BIM | B.E (Civil) |
| Mr. Mohammed Aman | CSE Faculty | DCSE, B.E (CSE) |
Current site par aur naam bhi hain (kuch duplicate lagte hain): admin se final list. "Show all" button 8 ke baad.
Brackets wali degree jaise "(PhD)", "(M.Tech)" ka matlab (pursuing ya complete) office se confirm karke likho.

### Card back
Navy: "ASK ME ABOUT" · 2-3 topics (teacher khud dega; apne se mat likho) · naam · qualification · gold button "Book a doubt session" (enquiry, faculty prefilled). Topics na hon to card flip hi na ho.

### S3. Highlights strip
"Top-quality education" · "Skilled instructors" · "Weekly tests and quizzes" · "Certification courses"
Phir CTA: "Visit a branch" → /admission

## Animations
1. **"move up.":** words alag span, har ek translateY 40→0 seedhi ki tarah (150ms gap, 600ms each, out).
2. **Photo:** clip-path `inset(12% 12% round 24px)` → `inset(0)` scroll-in 900ms; scroll par andar ki image translateY -4%→4%.
3. **Plate:** translateX -40→0, 500ms, photo reveal ke 200ms baad.
4. **Filter:** GSAP Flip 450ms; hatne wale scale .9 + fade 200ms. `aria-live` "Showing {n} teachers".
5. **Hanging swing:** transform-origin top center; scroll velocity se rotate max 3°, spring se 0 (≈800ms). Sirf desktop, viewport wale cards.
6. **Flip:** rotateY 180°, 600ms inOut, backface hidden, perspective 1000. Click/Enter se; dusra card khulne par pehla band. Hidden face par focus na jaaye (`inert`).

## Responsive
Tablet 2-3 cards; mobile 2 per row chhote cards (photo square), tap → bottom sheet (flip ki jagah)

## Checklist
- [ ] Sirf consent wali photos; photo na ho to initials avatar
- [ ] Filter + deep link `#faculty`
- [ ] Flip keyboard se
- [ ] Admin order badal sakta hai
