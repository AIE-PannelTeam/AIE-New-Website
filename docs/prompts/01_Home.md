# PROMPT 01: Home — "Where are you now?"
Route `/` · Attach: `AIE_01_Home.png`


## Context (har page prompt me same)
Tum senior full-stack developer + motion designer ho. Ahmed's Institute of Excellence (AIE), Hyderabad ki dynamic website par kaam kar rahe ho (coaching since 2015: School, Intermediate, Diploma, Engineering, entrance exams, job-skill courses).

**Pehle check karo:** Foundation (Prompt 00) codebase me bana hua hai: tokens, header, footer, motion hooks, database. Agar nahi hai to ruk jao aur mujhse Prompt 00 maango.

**Attached image** is page ka design reference hai. Image ke upar wala "Animation Plan" panel aur pink number pins sirf instructions hain, website me nahi banane. Image me `[ ]` wali cheezein database se aayengi.

**Short rules**
- Colours: navy #0A2240, deep #061733, gold #C9A227, gold-text #7A6110, paper #F6F7FA. Fonts: Bricolage Grotesque (heading), Manrope (body), JetBrains Mono (labels)
- Website ka text English me, bilkul waisa jaisa neeche quotes me hai
- Content bina animation ke bhi dikhe; sirf transform / opacity / clip-path / SVG stroke animate karo
- `prefers-reduced-motion` aur low-end phone: movement band, final state turant
- Data khali ho to block chhupao; fake fee, date, naam, number kabhi nahi
- Breakpoints: desktop ≥1200, tablet 768-1199, mobile 360-767

**Kaam ka tareeka:** pehle component list aur plan dikhao → meri haan → static layout (image jaisa) → data jodo → animation lagao → checklist par PASS / FAIL report do.

---

## Goal
Visitor 10 second me apna raasta dekhe aur WhatsApp ya admission par jaaye. Homepage brochure nahi, **route finder** hai.

## SEO
Title: "Ahmed's Institute of Excellence | Coaching in Hyderabad" · Description: "SSC, Intermediate, Diploma, Engineering and entrance exam coaching in Hyderabad since 2015." · H1: pehli headline (dono lines ek hi H1)

## Layout (upar se neeche)

### S1. Hero (background navy-deep)
- Header (shared)
- H1 line 1, white: "Where are you now?"
- H1 line 2, gold: "We know your next station."
- Sub (19px, #C5D2EA): "SSC, Intermediate, Diploma, Engineering and entrance coaching in Hyderabad since 2015."
- 5 chips (44px high, 12px gap, `role="radiogroup"` label "Where are you now"):
  1. "I finished Class 10"  2. "I'm in Intermediate"  3. "I'm in Diploma"  4. "I'm doing B.E / B.Tech"  5. "I want a job skill"
- Default selected: "I'm in Diploma" (admin setting se badal sake). URL `?stage=diploma` aur localStorage me yaad rahe; URL ko priority

### S2. Line Map card (hero ke andar)
Card: 1312×520, navy, border #24406B, radius 28. Top-left label (mono, gold): "THE AIE LINE MAP". Map **inline SVG**, viewBox 0 0 1312 520.

Stations (x,y · title · subtitle):
| id | pos | title | subtitle |
|---|---|---|---|
| c10 | 90,230 | Class 10 | SSC · ICSE · CBSE |
| inter | 300,105 | Intermediate | MPC · MEC · CEC |
| eapcet | 520,105 | TG EAPCET | entrance |
| polycet | 230,350 | POLYCET | entrance |
| diploma | 420,350 | Diploma | |
| ecet | 660,350 | TG ECET | lateral entry |
| be | 780,230 | B.E / B.Tech | |
| skill | 1000,230 | Job skills | 30–60 day courses |
| career | 1220,230 | Career | |

Track paths (stroke 9, round caps, dim opacity .35):
- coral: M90 230 L200 105 H520 L780 230
- sky: M90 230 L200 350 H420
- gold-able main: M420 350 H660 L780 230 H1000 H1220
- violet (Diploma se seedha job skills): M420 350 L500 440 H880 L1000 230

Station dot: r15, fill navy-deep, stroke 6 (off #8EA3C8, on gold). Active route: 11px gold stroke + 26px gold glow at .22. "you are here": 2 rings r30 aur r44, subtitle "you are here". White train dot r9.

**Paanchon routes (yeh zaroor sahi banao):**
- Class 10: do raaste ek saath light: `c10→inter→eapcet→be` aur `c10→polycet→diploma→ecet→be`, phir `be→skill→career`. Marker c10. Card: "Class 10 → Inter or Diploma"
- Intermediate: pehle chhota toggle "MPC" / "MEC · CEC".
  - MPC: `inter→eapcet→be→skill→career`, be subtitle "joins at 1st year". Card: "Inter → EAPCET → B.E"
  - MEC · CEC: EAPCET engineering route **mat** dikhao. Sirf `inter` highlight, card: "Board coaching for MEC and CEC"
- Diploma: `diploma→ecet→be→skill→career`, be subtitle "joins at 2nd year"; violet seedha raasta halka gold dashed (alternative). Card: "Diploma → ECET → B.E"
- B.E / B.Tech: `be→skill→career`. Card: "Subjects → Skills → Career"
- Job skill: `skill→career`. Card: "Skill course → Career"

### Route card (map ke upar-right, white, 368×150, radius 18)
"YOUR ROUTE · {n} STOPS" (mono, gold-text) · route title (23px) · button "Talk on WhatsApp" (message: "Hello AIE, I am at: {stage}. Please guide me about {route}.") · outline "See batch" (→ `/programs?level=…` ya `/skills`)

Station click: chhota popover: 1 line explanation + "See programs" link. Keyboard se bhi (har station focusable, aria-label).

### S3. Gold number strip (170px)
"2015" coaching since · "6" engineering branches · "12" job-skill courses · "3" entrance exams. Values database count se (since_year settings se). Numbers 66px, divider lines.

### S4. "Four lines. One destination." (paper background)
4 cards (316 wide, 16 gap): har ek par 8px colour bar, photo 268×150, title, description, link "Open this line →"
1. teal · "School" · "SSC, ICSE, CBSE · all subjects" · → /programs?level=school
2. coral · "Intermediate" · "MPC, MEC, CEC · board + EAPCET" · → ?level=intermediate
3. sky · "Diploma & Engineering" · "Civil, CSE, Mech, EEE, ECE, AI" · → ?level=diploma
4. violet · "Job Skills" · "Python, AutoCAD, ANSYS, E-TABS" · → /skills
Chune hue chip wali line ka card 18px upar aur shadow ke saath.

### S5. "Today at AIE" departure board (navy)
Sub: "Updates the moment the office posts them."
Rows (60px, navy-deep, mono uppercase 19px): TYPE (gold) · TITLE (white) · DATE · STATUS (green #7EE2A8). Max 4 active notices, `publish_from/to` ke hisaab se, naya sabse upar. Row click → notice link. Sample types: NEW BATCH, RESULT, TEST, EVENT. Status: OPEN, LIVE, SOON.
Koi notice nahi: ek row "NO NEW UPDATES · CALL US" + phone.

### S6. Footer

## Animations (detail)
1. **H1 reveal:** har line `clip-path: inset(0 0 100% 0)` → `inset(0)` + translateY 24→0. 700ms, out, line 2 delay 120ms. CSS only, page load. LCP delay nahi hona chahiye (agar hota hai to opacity/clip hata do, sirf translate rakho).
2. **Chips:** selected gold background ek chip se dusre par slide (Flip) 250ms; press scale .96. Arrow keys se selection.
3. **Line Map (signature):** load par saari dim tracks pehle se dikhein. Phir active route DrawSVG 0%→100% 1400ms inOut. Train dot MotionPath se route par chale, har station par 120ms ruke, station dot `pop` scale 1→1.25→1 aur rang gold. Rings: scale .8→1.4, opacity .7→0, 1.8s loop (map screen se bahar ho to pause). Chip badalne par purana route 200ms me dim, naya draw 900ms.
4. **Route card:** text 150ms fade-slide har route change par.
5. **Number strip:** RollingNumber, har digit column 900ms, stagger 90ms, ek baar. SSR me asli number; JS "0" kabhi na dikhaye.
6. **Line cards:** hover/focus: colour bar `scaleX 0→1` left se (300ms), card translateY -8, photo scale 1.05 (600ms). Scroll-in: stagger 80ms translateY 32→0.
7. **Departure board:** SplitFlap: har character 2-3 random letters palat kar sahi par ruke, 60ms per letter, row stagger 150ms, total ≤1.5s. Live naya notice (realtime subscription ya 60s polling): sirf wahi row flip + 2s gold border. Screen reader ko poora final text (`aria-label`), flipping letters `aria-hidden`.

## Responsive
- Tablet: map `viewBox` scale; route card map ke neeche full width; line cards 2×2
- Mobile: horizontal map **mat** dikhao; vertical route (Prompt 11 section A). Chips 2 column wrap. Number strip 2×2. Cards single column. Board row 2 lines: TYPE + STATUS upar, TITLE + DATE neeche

## States
Loading: board skeleton 4 rows (map static hai, load ka wait nahi). Notices fetch fail: board chhupao, console log. Photo missing: navy gradient frame, broken icon nahi.

## Checklist
- [ ] 5 chips + MPC/MEC-CEC toggle, har route sahi
- [ ] `?stage=` link share karne par wahi route
- [ ] WhatsApp message me stage aur route aata hai
- [ ] Keyboard se chips aur stations
- [ ] Reduced motion: route turant gold, train dot station par static, board bina flip
- [ ] Mobile par koi horizontal scroll nahi
