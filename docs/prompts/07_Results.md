# PROMPT 07: Results & Notices — "Departure Board"
Route `/results` · Attach: `AIE_07_Results_and_Notices.png`

## Goal
Result season me sabse tez page: official links, apna AIE score, verified toppers.

## SEO
Title: "OU, JNTU, Diploma, Inter and SSC Results Links | AIE" · Page static + revalidate; traffic spike jhel sake (CDN cache)

## Layout
### S1. (navy)
- H1: "Results, without the hunting."
- Sub: "University links, board links and your AIE test scores in one place."
- Search card (white): input "Enter your AIE student ID or hall ticket number" (visible label bhi) + gold button "Show my result"

**Privacy (zaroori; image me sirf ek field hai):** sirf ID se marks kabhi mat dikhao. Submit ke baad step 2: registered mobile par OTP (ya date of birth + last 4 digits). 5 galat try par 15 min lock; server rate limit; "student not found" aur "verification failed" ka same message taaki ID guess na ho. Result sirf us session me, URL me ID nahi, cache nahi.

Result card: naam, batch, test list (date, subject, marks/max, batch rank optional), "Download PDF". Khali: "No scores published yet."

### S2. Departure board
Columns: "EXAM BOARD", "WHAT", "STATUS"
Rows: Osmania University (B.E semester) · JNTU Hyderabad (B.Tech semester) · SBTET Telangana (Diploma) · TG BIE (Intermediate) · BSE Telangana (SSC)
Har row `↗` ke saath **official** URL, new tab, `rel="noopener noreferrer"`. URLs admin se; agent apne se URL na banaye. URL khali → row me "LINK SOON", click band.
Status: "LIVE" (green), "AWAITED", "CLOSED". Neeche "Last updated {date time}".

### S3. "AIE toppers" (paper)
Sub: "Only verified marks, published with student permission."
Podium: 2 (left, 190px), 1 (center, 260px, gold), 3 (right, 140px); upar round photo 120; naam · exam · marks
Year + exam filter. 3 se kam consented toppers → podium ki jagah simple cards; 0 → poora section chhupao.
Under-18: guardian consent record ke bina publish button disabled.

### S4. "What students say on Google"
Review cards: stars, **exact** review text (office copy kare, edit nahi), author, "View on Google" link. Asli rating jitni ho utne stars. Reviews na hon to section chhupao. Seed authors site par: Al Haseeb, Hashim Ali Khan, Ali Abdulhameed (text aur permission office se).

## Animations
1. **Search:** button loading spinner; card height Flip se khule 400ms; skeleton 3 lines; marks rows stagger 50ms.
2. **Board:** SplitFlap pehli baar, total ≤800ms; links animation ke dauran bhi clickable.
3. **Status live:** badle to row 3 baar gold border blink (600ms each) phir stop; "LIVE" dot pulse 1.5s. `aria-live`.
4. **Podium:** blocks `scaleY 0→1` bottom se: 3, 2, 1 (300ms gap, `pop`), phir photos drop-in. Total 1.2s.
5. **Confetti:** rank 1 ke upar, gold + white, 1s, session me ek baar.
6. **Reviews:** 3 se zyada hon to dheere marquee (40px/s); hover, focus, touch par pause; visible pause button.

## Responsive
Mobile: search sabse upar (above fold); board rows cards (board name, what, status, arrow); podium vertical 1,2,3; reviews swipe snap

## Checklist
- [ ] Bina OTP/verification koi marks nahi
- [ ] Rate limit test
- [ ] Har external link admin data se, sahi khulta hai
- [ ] Consent ke bina topper publish nahi ho sakta
- [ ] JS band: board links chalte hain
