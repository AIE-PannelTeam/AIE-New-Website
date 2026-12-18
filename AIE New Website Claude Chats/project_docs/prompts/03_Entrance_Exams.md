# PROMPT 03: Entrance Exams — "Mission Control"
Route `/entrance` (`?exam=eapcet|ecet|polycet`) · Attach: `AIE_03_Entrance_Exams.png`

## Goal
Exam ki urgency ko action me badalna: countdown, ek free sawaal, kya pehle padhein, demo booking.

## SEO
Title: "TG EAPCET, ECET and POLYCET Coaching in Hyderabad | AIE" · Har exam ka apna indexable URL (`/entrance/eapcet` bhi chalega) + Course JSON-LD

## Layout (poora page navy-deep)
### S1. Hero: left content, right DPP card
- Exam switcher chips: "TG EAPCET", "TG ECET", "POLYCET"
- H1 (84px): "Every day counts." (white) / "Literally." (gold)
- Countdown: 4 flip cards 168×164, navy, border #2B466F: DAYS, HOURS, MINUTES, SECONDS; beech me 2px split line
- Note: "Countdown to {exam name} {year} · date set by AIE office after official notification"
- **Date null ho:** countdown ki jagah card "Exam date to be announced" + "Get notified on WhatsApp"
- **Date nikal chuki:** "Exam completed. Counselling help is open." + /careers link
- Timezone Asia/Kolkata fix

### S2. DPP card (white, 526×512, radius 24)
- "TODAY'S DPP · FREE · NO LOGIN" · topic tag
- Question (30px) + 4 option buttons (50px)
- Seed question (EAPCET, Matrices): "A is a 3×3 matrix with |A| = 2. Then |adj A| = ?" Options 2, 4, 8, 16. Correct: **4**. Hint: "For an n×n matrix, |adj A| = |A|^(n−1)." Solution: "n = 3, so |adj A| = 2² = 4."
- ECET aur POLYCET ke sawaal database se; na ho to card me "Practice paper coming soon" + portal link
- Initial state me **koi option selected nahi** (image me answered state dikhayi gayi hai)
- Answer ke baad: explanation + "Solve 5 more inside the DPP portal →" (/learn)
- Maths ke liye KaTeX (server render)
- Roz ek sawaal (IST midnight par badle); question publish se pehle faculty "verified" flag zaroori

### S3. "Chapter heat map"
- Sub: "Bigger and brighter = study first." 
- Subject chips: "Maths", "Physics", "Chemistry" (ECET/POLYCET ke subjects database se)
- Treemap tiles (radius 16, 12 gap): priority 3 = gold bg, navy text, badge "FIRST"; 2 = #7C6A2E, white, "NEXT"; 1 = #17325C, "LATER"
- Maths sample chapters: Integration, Vectors, Probability, Matrices, Limits, Differential Equations, Complex Numbers, Circles, Trigonometry, Parabola
- **Priority AIE weightage blueprint se admin bharega.** Jab tak na bhare, sab tiles equal aur badge ke bina. Image ke sizes sirf layout example hain.
- Tile click: expand panel: sub-topics, "Notes" aur "Practice" links
- Screen reader / reduced layout ke liye same data ki list bhi (visually hidden)

### S4. "Your track to exam day"
5 stations line par: 1 "Notes" (chapter-wise, AIE made) · 2 "DPP" (daily practice paper) · 3 "Weekly test" (rank inside batch) · 4 "Mock exam" (exam-day pattern) · 5 "Counselling" (option entry help)

### S5. Gold CTA card
"Full course ₹ {fee}" (null → "Fee on request") · "TG EAPCET · TG ECET · POLYCET batches · {branch and timing}" · navy button "Book a free demo" (demo free nahi ho to admin text badle) → enquiry sheet (name, mobile, exam prefilled, consent)

## Animations
1. **Exam switch:** chip pill slide 250ms; content View Transition cross-fade 400ms (support na ho to opacity fade). Countdown, DPP, heat map, fee sab saath badlein. Scroll position wahi rahe.
2. **Flip countdown:** value badalne par upar ka half `rotateX 0→-90` (150ms), niche ka `90→0` (150ms), perspective 600px. Sirf badla hua card flip. Tab hidden → interval band; wapas aane par server time se recalculate. SSR value + hydration mismatch handle.
3. **DPP:** option press scale .98. Sahi: bg success 300ms, tick SVG draw 350ms. Galat: card translateX 0,-8,8,-4,4,0 (320ms), option error colour, hint neeche slide; ek retry, phir solution. `aria-live` se result bole.
4. **Heat map:** scroll-in par tiles scale .85→1 + fade, stagger 60ms, priority 3 pehle. Subject switch: Flip se nayi jagah (500ms). Expand: Flip 450ms, baaki dim .4. Esc se band.
5. **Exam track:** gold line `scaleX 0→1` scroll-linked (start top 80%, end center center); line station tak pahunche to dot gold fill + `pop`.
6. **Demo CTA:** MagneticButton: pointer 80px ke andar ho to max 6px khinche (desktop fine-pointer only), 200ms wapas. Mobile: press scale .97.

## Responsive
- Tablet: DPP card countdown ke neeche
- Mobile: order: switcher → H1 (44px) → countdown 4 chhote cards ek row (har ek ~78px) → DPP → heat map 2-column equal tiles (priority order me) → vertical track → CTA

## Analytics
`dpp_answer {exam, topic, correct}`, `enquiry_start {source: entrance}`

## Checklist
- [ ] Date null, future, past teeno states
- [ ] |adj A| sawaal ka answer 4 mark hai
- [ ] Priority khali hone par jhooth ranking nahi dikhti
- [ ] Bina login ek sawaal solve ho jaata hai
- [ ] Reduced motion: flip nahi, sirf number badle
