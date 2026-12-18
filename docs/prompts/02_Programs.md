# PROMPT 02: Programs — "Build your batch"
Route `/programs` · Attach: `AIE_02_Programs.png`

## Goal
Student khud level, branch, subjects, timing chune; ticket bane; ek tap me office ko poori detail mile.

## SEO
Title: "Coaching Programs: School, Inter, Diploma, B.Tech | AIE" · Description: "Choose your subjects and timing, and send your admission request in one tap." · FAQ block (admin se) ho to FAQPage JSON-LD

## Layout
### S1. Header band (navy-deep, ~380px)
- H1 (76px white): "Build your own batch."
- Sub: "Pick your level, tap your subjects. Your admission ticket writes itself."
- Level tabs (`role="tablist"`): "School", "Intermediate", "Diploma", "B.E / B.Tech"

### S2. Builder (paper) — left 828px, right ticket 432px
Step labels mono gold-text: "1 · BRANCH", "2 · SUBJECTS", "3 · TIMING"

**Step 1** (level ke hisaab se label aur options):
- School: "1 · BOARD": SSC, ICSE, CBSE (+ class select 8/9/10 `[office confirm]`)
- Intermediate: "1 · STREAM": MPC, MEC, CEC
- Diploma / B.E: "1 · BRANCH": CSE, Civil, Mechanical, EEE, ECE, AI (+ semester select)

**Step 2:** subject cards, 2 column, 112px, radius 18. Name (21px), meta mono "{batch days} · ₹{fee} per subject", right me 40px round toggle "+" / "✓". Selected: bg #FFF9E6, border gold, toggle navy with gold tick. Card poora clickable, `aria-pressed`.
Subjects database se (image wale CSE subjects sirf sample hain). "Select all" link jab 4+ subjects.
Koi subject na ho: "Tell us your subject" text input + WhatsApp button.

**Step 3:** 3 cards (264×150) ghadi icon ke saath, single select: "Night tuition" (after college hours), "Day college forwarding" (full-day support), "Job-skill batch" (30 to 60 days; click par /skills ka link). Sirf woh timings dikhao jo us branch me active batch me hain.
Branch location select: "Malakpet (Chaderghat)" / "Mehdipatnam".

### S3. Admission ticket (sticky, top 112px)
Navy, radius 24, shadow `0 30px 60px rgba(6,23,51,.3)`
- "ADMISSION TICKET" (mono gold)
- Title "{Level} · {Stream}" · line "{Timing} · {Location}"
- Selected subject lines: name + ₹fee + remove (×) button
- Perforation: 3px dashed gold + do paper-colour half circles side me
- "TOTAL · {n} SUBJECTS" · bada gold total
- Barcode (decorative, aria-hidden)
- Primary (wa): "Send ticket on WhatsApp" · outline: "Request a callback"
- Chhota note: "Final fee is confirmed at the branch."

**Total logic:** `per_subject` → sum; `per_month` → "₹X / month"; `full_course` → ek hi amount; mixed units alag-alag lines; koi fee null → total ki jagah "Fee on request". Discount apne se mat banao. Indian format (₹12,000).

**WhatsApp message:**
```
Hello AIE, I want admission.
Level: {level}
Stream: {stream}
Subjects: {list}
Timing: {timing}
Branch: {location}
Ticket: {short code}
```
Tap se pehle enquiry database me save ho (name + mobile ka chhota sheet: 2 fields + under-18 consent). Phir WhatsApp khule. "Request a callback" same sheet, WhatsApp ke bina, success: "Request received. Your enquiry number is {public_id}."

### Zero state ticket
"Pick at least one subject." buttons disabled, par "Ask a counsellor" link active.

## Animations
1. **Level tabs:** gold pill Flip se slide 350ms inOut. Neeche ka content: purana fade-out 120ms, naye cards stagger 50ms translateY 16→0.
2. **Subject select:** card ka naam ka clone (fixed position) ticket ki nayi line tak curve me ude 500ms out; pahunchte hi line `clip-path` se left→right "print" ho (250ms). Deselect: line collapse + fade 200ms. Tick `pop`.
3. **Clocks:** selected ghadi ki minute aur hour sui apne time tak rotate 600ms (night 8:00, day 9:00, job 5:00).
4. **Ticket entry:** page load par upar ke slot se translateY -100%→0 800ms, mask ke andar. Reload par har baar, tab change par nahi.
5. **Total:** RollingNumber 400ms purani value se nayi par.
6. **Send:** ticket ka niche wala hissa perforation se 6° ghoom kar 24px gire (tear) 600ms, phir WhatsApp. Popup blocker se bachne ke liye window user tap par hi kholo; animation ke wait me link block na ho (≤600ms ya skip). Wapas aane par ticket jud jaaye.

## Responsive
- Tablet: ticket neeche, full width
- Mobile: builder single column; ticket ki jagah **bottom summary bar** "{n} subjects · ₹total · View ticket" → bottom sheet me poora ticket. Subject cards 1 column. Fly animation ki jagah bar ka count bounce.

## Data & state
Selections URL me (`?level=diploma&stream=cse&s=12,15&t=night&b=malakpet`) taaki share/refresh par rahein. Fees server se; client par hardcode nahi. Cache revalidate jab admin fee badle.

## Checklist
- [ ] Har level ka step 1 sahi
- [ ] Total teeno fee units aur null fee par sahi
- [ ] Refresh aur share link par selection wapas
- [ ] Enquiry save hui, ID mila, WhatsApp message sahi
- [ ] Mobile bottom bar aur sheet
- [ ] Keyboard se poora ticket ban jaata hai
