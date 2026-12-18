# PROMPT 04: Skill Courses — "Drafting Table"
Route `/skills` (`?course=slug` se syllabus sheet khule) · Attach: `AIE_04_Skill_Courses.png`

## Goal
CSE, Civil, Mechanical students ko apni field turant dikhe, syllabus dekhein, next batch join karein.

## SEO
Title: "Python, AutoCAD, ANSYS Courses in Hyderabad | AIE" · Har course ka Course JSON-LD aur apna URL `/skills/{slug}`

## Look
Page background #0B3A75 + blueprint grid: 32px squares, rgba(255,255,255,.07) lines. Accent #FFD65C.

## Layout
### S1. Hero
- H1: "Drawn on paper." (white) / "Built by you." (#FFD65C), 84px
- Sub: "Offline job-skill courses for CSE, Civil and Mechanical students."
- Right: isometric building SVG (520×330): 5 floor plates, neeche 3 solid white 2px, upar 2 dashed 35% opacity; vertical edges; yellow dot + leader line + mono label "AutoCAD · BIM"
- Lane in view ke hisaab se label aur drawing badle: CSE = code window wireframe, Civil = building, Mechanical = gear pair

### S2. Teen lanes
Lane header: mono yellow label + 2px line: "COMPUTER SCIENCE", "CIVIL", "MECHANICAL"
Cards 316×200, radius 14, border rgba(255,255,255,.35), bg rgba(255,255,255,.07)
Content: name, mono "{days} days · ₹{fee}", button "View syllabus"
Data:
- CSE: HTML & CSS (60), Python & Java (60), MySQL & PHP (60), Web Designing (30)
- Civil: AutoCAD BIM, E-TABS, Quantity Survey, Total Station Survey (30 each)
- Mechanical: AutoCAD 2D/3D, ANSYS, HVAC, MEP (30 each)
- Fee ₹10,000 each (database se)
Hover/focus card state: white bg, navy text, 14px upar, 4 week progress segments, line "Week 4: {final project}" (week data na ho to yeh hissa mat dikhao)

### S3. Syllabus sheet (card se khulne wala)
Full-screen paper sheet: course name, days, fee, week-wise list, tools needed, eligibility, next batch date + timing + branch, "Join this batch" (enquiry), "Ask on WhatsApp", close (×, Esc, browser back). Khali field chhupao.

### S4. Certificate card (paper, radius 24)
- H2: "Leave with proof, not just attendance."
- Button "Join the next batch"
- Tilted certificate mock (-4°, gold 3px border): "CERTIFICATE" / "Student Name" (yeh sample hai, saaf "Sample" watermark)
- Photo: student project work
- Certificate kis condition par milta hai: ek line `[office se]`

## Animations
1. **Headline pencil draw:** H1 ke upar same text ka SVG outline overlay: stroke-dashoffset se draw 1000ms, phir overlay fade 200ms aur asli text pehle se neeche solid. Asli HTML text kabhi hidden nahi (SEO/LCP).
2. **Building:** scroll-linked (hero top → hero bottom): har floor DrawSVG, dashed se solid; yellow dot aakhir me `pop` aur leader line draw. Lane badalne par drawing morph nahi, cross-draw: purani erase 250ms, nayi draw 600ms.
3. **Lanes:** scroll-in: header line `scaleX 0→1` 400ms, phir cards: CSE left se, Civil neeche se, Mech right se (translate 40px, 500ms, stagger 70ms).
4. **Card hover:** translateY -14, shadow, bg white 300ms; progress segments ek ek gold (80ms gap).
5. **Syllabus open:** View Transition: card → sheet (450ms inOut); fallback scale .96→1 + fade. Week rows stagger 40ms. Focus sheet me trap, band hone par usi card par wapas.
6. **Certificate:** pointer ke hisaab se rotateX/Y max ±8°, perspective 800; ek diagonal gold shine (gradient mask translate) 800ms jab view me aaye. Touch par sirf shine.

## Responsive
- Tablet: 2 cards per row
- Mobile: har lane horizontal swipe carousel (scroll-snap, 82% width card, agla card jhaankta hua); building hero ke neeche chhoti; hover content card me pehle se khula

## Checklist
- [ ] 12 courses sahi spelling (MySQL, Survey) aur days
- [ ] `?course=` link seedha sheet kholta hai; back button sheet band karta hai
- [ ] Syllabus data na ho to "Syllabus on request" + WhatsApp
- [ ] Reduced motion me drawing static poori dikhe
