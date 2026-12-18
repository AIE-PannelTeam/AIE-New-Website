# PROMPT 05: Career Guidance — "Branch Constellation"
Route `/careers` (`?branch=cse`) · Attach: `AIE_05_Career_Guidance.png`

## Goal
Branch chunne me madad, EAPCET counselling ka saaf checklist, 1-to-1 guidance booking.

## SEO
Title: "Engineering Branch and EAPCET Counselling Guide | AIE" · Har branch ka server-rendered text page me ho (sirf canvas me nahi)

## Layout
### S1. Constellation (navy-deep)
- H1: "Pick a star. See the life behind it."
- Sub: "Explore engineering branches: what you study, what you can become, what comes after."
- Left (840×620): nodes (x,y,radius): CSE 390,270,58 (default selected) · IT 190,150,34 · AI & ML 580,130,40 · Data Science 660,320,36 · ECE 160,370,42 · EEE 320,500,34 · Mechanical 540,470,44 · Civil 720,520,40 · IoT 90,540,28 · Aeronautical 740,180,28
- Links: CSE-IT, CSE-AI&ML, CSE-Data Science, CSE-ECE, ECE-EEE, EEE-Mechanical, Mechanical-Civil, AI&ML-Aeronautical, ECE-IoT, CSE-Mechanical
- Background 70 chhote stars (40% opacity)
- Current site "12 B.Tech branches" kehti hai; baaki 2 admin add kare, layout 12+ nodes sambhale
- Search box + filter chips: "All Branches", "Software & IT", "Core Engineering", "Emerging Tech"
- Har node asli `<button>`; list view toggle "View as list"

### S2. Info panel (right, white 456×640, radius 24)
"SELECTED BRANCH" · name · 3 groups chips:
- "You study" · "You can become" · "After B.Tech"
- CSE seed: study: Programming, Data Structures, DBMS, Networks, OS · roles: Developer, Data Analyst, Cloud Engineer, Tester · after: M.Tech (GATE), MBA (CAT), MS abroad, PSU jobs
- Button "Free 1-to-1 guidance" → WhatsApp "Hello AIE, I want career guidance about {branch}." (free nahi ho to admin label badle)
- Baaki branches ka content database se; faculty review ke baad publish
- **Salary numbers aur "demand" claims mat daalo** jab tak source aur saal saath me na ho

### S3. "EAPCET counselling, step by step" (paper)
Sub: "Tick each step. Your progress is saved on this phone."
7 steps: Pay fee → Slot booking → Certificate verification → Candidate registration → Option entry → Print saved options → Log out properly
Har step click par 2 line help (admin se). Official counselling website link + "Confirm dates on the official notification."

### S4. "Documents bag"
Counter "{n} of {total} packed". Seed 12: SSC marks memo, Inter / Diploma memo, EAPCET hall ticket, EAPCET rank card, Residence certificate, Caste certificate, Income certificate, PH certificate, Aadhaar card, Passport photos, Bank passbook, Transfer certificate. Current site 16 documents kehti hai: baaki 4 office se; total database count se.
Sab unchecked se shuru. Tick sirf localStorage me (server par kuch nahi bhejna). "Reset", "Share list on WhatsApp", "Print" buttons. **Document upload bilkul nahi.**

## Animations
1. **Stars float:** har node ±4px sine drift (6-9s, random phase), CSS transform. Pointer 120px ke andar: node max 8px khinche. Offscreen pause. Koi canvas library nahi.
2. **Select:** map group scale 1→1.15 aur selected node ki taraf pan (700ms inOut, clamp taaki nodes bahar na jaayein); selected se judi lines gold DrawSVG 400ms; halo `pop`; baaki opacity .5.
3. **Panel:** translateX 40→0 + fade 350ms; chips stagger 40ms.
4. **Guidance button:** sirf press scale.
5. **Counselling track:** tick par gold line `scaleX` agle step tak 400ms; dot navy + gold ✓ `pop`. Saatvan step poora: confetti 1s ek baar.
6. **Documents bag:** tick par chhota document icon counter ki taraf gire (350ms, bounce), counter RollingNumber. Sab 100%: "Bag ready" badge.

## Responsive
- Mobile: constellation ki jagah 2-column branch tiles (ya horizontal chips); panel bottom sheet; steps vertical; documents 1 column

## Checklist
- [ ] Har branch keyboard aur list view se khulti hai
- [ ] `?branch=` deep link
- [ ] Checklist refresh ke baad yaad; Reset kaam kare
- [ ] Khali branch me "Guide coming soon" + guidance button
