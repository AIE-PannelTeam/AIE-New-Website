# PROMPT 00: Foundation (sabse pehle yahi chalana hai)

## 0. Tumhara role aur kaam karne ka tareeka
Tum senior full-stack developer + motion designer ho. Ahmed's Institute of Excellence (AIE), Hyderabad ki nayi **dynamic** website banani hai, jo static site `ahmedsinstitute.in` ko replace karegi.

Is prompt me sirf **neev** banani hai: project setup, design system, shared components, motion system, database, auth aur global behaviour. Koi page poora mat banao.

Kaam ka tareeka:
1. Pehle apna plan aur folder structure dikhao, meri haan ka wait karo.
2. Phir step by step banao. Har step ke baad batao kya bana, kaise test karun.
3. Koi cheez saaf na ho to poochho. Fact apne se mat banao.
4. Aakhir me section 14 ka checklist chala kar har point par PASS / FAIL likho.

## Banane ka order (is order ko follow karo)
- **Phase 1:** Prompt 00 → 12 (sirf Login, Enquiries, Programs & Fees, Branches, Notices, Settings) → 01 Home → 02 Programs → 09 Admission → header se purane DPP portal ka link → 11 Mobile (in pages par) → launch
- **Phase 2:** 03 → 04 → 05 → 06 → 07 → 08, har page ke saath uska admin module (Prompt 12) → 11 dobara
- **Phase 3:** 10 Student Portal
- **Baad me:** ERP (attendance, fees)

## 1. Business context
- Multi-branch coaching institute, 2015 se. 30+ staff.
- Programs: SSC / ICSE / CBSE, Intermediate (MPC, MEC, CEC), Diploma, Engineering (Civil, CSE, Mechanical, EEE, ECE, AI), entrance coaching (TG EAPCET, TG ECET, POLYCET), job-skill courses, day college forwarding, night tuition.
- Goals (priority order): (1) admission enquiries badhana aur unka follow-up, (2) fees, notices, results office khud update kare, (3) students ke liye DPP practice, (4) brand trust.
- Visitor: students (14 se 24 saal) aur parents, zyada tar phone par (assumption; analytics se verify karna).

## 2. Tech stack
- Next.js (App Router), TypeScript strict. Public pages server-rendered / statically regenerated.
- Styling: CSS variables + CSS Modules ya Tailwind (ek hi chuno, poore project me wahi).
- Database + Auth + Storage: Postgres (Supabase ya equivalent) with Row Level Security.
- Animation: GSAP + ScrollTrigger, DrawSVGPlugin, MotionPathPlugin, Flip; baaki CSS. View Transitions API sirf progressive enhancement.
- Forms: schema validation (Zod) client aur server dono par.
- Heavy 3D / WebGL / video background library nahi.
- Secrets sirf environment variables me; repo me kabhi nahi.

## 3. Design tokens
### Colours
| Token | Hex | Use |
|---|---|---|
| navy | #0A2240 | headings, buttons, dark cards |
| navy-deep | #061733 | hero, footer |
| gold | #C9A227 | primary CTA, highlights |
| gold-text | #7A6110 | light background par gold text |
| ink | #10213C | body text |
| mute | #51607A | secondary text |
| paper | #F6F7FA | page background |
| line | #DDE2EC | borders |
| on-dark | #E7ECF6 / #C5D2EA / #93A7CC | dark par text (3 levels) |
| dark-line | #2B466F | dark par borders |
| sky | #5AA0F2 | Diploma line |
| coral | #F07A5C | Intermediate line |
| teal | #2BC0AC | School line |
| violet | #A98BFA | Job-skill line |
| wa | #1FAF55 (text #04210E) | WhatsApp buttons |
| success | bg #E3F6EA, text #10552E | sahi jawab, success |
| selected | bg #FFF9E6, border gold | selected cards |
| error | text #A3122E, bg #FDECEF | errors |

Page-specific: blueprint #0B3A75 + yellow #FFD65C (Skills), night #0D1117 (Campus).

### Type
- Headings: **Bricolage Grotesque** 800, letter-spacing -0.02em, line-height 1.03
- Body: **Manrope** 400 / 600 / 700 / 800, line-height 1.5
- Labels, boards, numbers: **JetBrains Mono** 400 / 700
- Fonts self-host (next/font), `font-display: swap`, ₹ symbol har font me sahi dikhe (fallback set karo)
- Scale (fluid `clamp`, mobile → desktop): display 40→96px · h1 36→84 · h2 28→52 · h3 20→30 · body 16→19 · small 14 · label 12→14. Body kabhi 16px se chhota nahi; inputs 16px+ (iOS zoom rokne ke liye)

### Space, shape, depth
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96
- Container max 1312px; side padding 64 (desktop), 32 (tablet), 16 (mobile)
- Radius: input 12-14, card 16-24, pill 999
- Shadow: raised `0 18px 40px rgba(10,34,64,.16)`, floating nav `0 10px 30px rgba(6,23,51,.18)`

### Breakpoints
desktop ≥1200 · tablet 768-1199 · mobile 360-767 · 320px par bhi horizontal scroll nahi

## 4. Motion system
Tokens: `fast 150ms`, `base 300ms`, `slow 600ms`, `story 1200ms`
Easing: `out cubic-bezier(.22,1,.36,1)` · `inOut cubic-bezier(.65,0,.35,1)` · `pop` = GSAP `back.out(1.6)`

Non-negotiable rules:
1. Content HTML me hamesha visible. Animation ke liye pehle `opacity:0` karna ho to sirf tab, jab JS chal chuka ho aur element screen ke neeche ho. Hero text kabhi invisible nahi.
2. Sirf `transform`, `opacity`, `clip-path`, SVG stroke animate karo. `width/height/top/left` nahi.
3. `prefers-reduced-motion: reduce` par: koi movement, parallax, confetti, auto-scroll, split-flap nahi. Final state turant.
4. Low-end mode: `navigator.hardwareConcurrency <= 4` ya `deviceMemory <= 3` ya `connection.saveData` → reduced motion jaisa.
5. Scroll-in animation ek baar (`once: true`), trigger `top 80%`.
6. Page badalte waqt ScrollTrigger instances kill karo (memory leak nahi).
7. Tab hidden ho to timers aur loops pause.
8. Scroll hijack / smooth-scroll library nahi.
9. Har hover effect ka tap aur keyboard-focus equivalent ho.

Reusable hooks/components banao: `useMotionAllowed`, `RevealOnScroll`, `SplitFlap`, `RollingNumber`, `DrawPath`, `MagneticButton`, `Confetti` (lazy).

## 5. Shared components
### 5.1 Header (floating pill)
- Desktop: top 24px, height 68, max-width 1312, white, 1px line border, pill, shadow. Sticky.
- Left: official logo (light background wala version) + "Ahmed's" / "Institute of Excellence"
- Links: Programs, Entrance, Skills, Careers, Results, Campus, About. Active link: navy 800 + 3px gold underline jo ek link se dusre par slide kare (300ms, out)
- Right: outline button "Student Login · DPP", gold button "Admission"
- Behaviour: top par full size; 80px scroll ke baad height 68→58 (transform scale se); neeche scroll par chhupe, upar scroll par wapas (200ms). Keyboard focus andar ho to kabhi na chhupe.
- Tablet/mobile: logo + "Admission" + menu button. Menu = full-screen navy sheet, links stagger 40ms, focus trap, Esc se band, background scroll lock.

### 5.2 Footer (navy-deep)
- "Ahmed's Institute of Excellence", address, phones, email (sab `tel:` / `mailto:` links, data settings table se)
- Line: "Coaching since 2015 · Join Us & Move Towards Excellence"
- Columns: Learn (Programs, Entrance Exams, Skill Courses) · Explore (Career Guidance, Results, Campus Life) · Portal (Student Login, DPP Practice, Staff ERP → erp.ahmedsinstitute.in)
- Social links, Privacy Policy, Terms, Refund policy `[office se text]`, current year auto

### 5.3 Floating actions
- Desktop: bottom-right 56px WhatsApp circle. Pehli visit par 4s baad ek chhota "Chat with us" label 5s ke liye.
- Mobile: iski jagah bottom bar (Prompt 11). Dono ek saath kabhi nahi.
- WhatsApp number settings table se. Message page ke hisaab se pre-filled (`https://wa.me/<number>?text=<encodeURIComponent>`).

### 5.4 Base UI
Button (gold, navy, outline, ghost, whatsapp; sizes 44 / 52 / 62px; states hover, active scale .97, focus-visible 3px outline, disabled, loading spinner), Chip (default, selected, on-dark), Card, Input, Select, Checkbox, Modal / Bottom sheet, Toast, Tabs, Skeleton, EmptyState, ErrorState, PhotoFrame (next/image, blur placeholder).

## 6. Data model (starting point; behtar ho to suggest karo)
- `settings` (phones, whatsapp, email, social, since_year)
- `branches` (name, address, map_url, phone, timings, active)
- `levels`, `streams` (programs ka tree) · `subjects` (stream, name, fee, fee_unit: per_subject | per_month | full_course, active)
- `batches` (type: night | day_forwarding | job_skill | entrance, branch, start_date, days, time, seats)
- `skill_courses` (department, name, days, fee, syllabus_by_week[], active)
- `exams` (code, name, date nullable, fee, active) · `chapters` (exam, subject, name, priority 1-3)
- `notices` (type: new_batch | result | test | event, title, date, status: open | live | soon | closed, link, publish_from, publish_to)
- `result_links` (board, label, url, status)
- `toppers` (name, exam, marks, year, photo, consent_record_id, published)
- `reviews` (author, text, rating, source_url)
- `faculty` (name, role, qualification, department, photo, ask_me_about[], order, active)
- `careers_branches` (name, study[], roles[], after[])
- `counselling_steps`, `counselling_documents`
- `gallery` (type: photo | video, category, url, alt, taken_on, consent_ok)
- `enquiries` (public_id AIE-YYYY-NNNN, name, mobile, level, stream, interest, branch, source_page, is_minor, guardian_name, guardian_mobile, consent_at, status: new | called | demo | joined | lost, assigned_to, follow_up_at, notes)
- `students`, `dpp_sets`, `questions`, `attempts`, `streaks`, `tests`, `test_scores`
- `users` + `roles` (admin, counsellor, faculty, student) · `audit_log`

RLS: public sirf published public data padh sakta hai; enquiries public sirf **insert** kare, padh na sake; student sirf apna data.

Seed data: sirf section 12 ka verified content. Baaki khali rakho.

## 7. Empty-data rule
Jis block ka data khali ho (fee, date, topper, review), woh block ya line **chhup jaaye** ya saaf message dikhe ("Fee on request", "Date to be announced"). `[fee]`, `[name]` jaise brackets live site par kabhi na dikhein.

## 8. Privacy aur security
- India ke DPDP Rules 2025 me 18 saal se kam wale "child" hain aur unke data ke liye verifiable parental consent chahiye; main obligations 13 May 2027 se lagu hongi. Isliye: form me "I am under 18" → guardian name + mobile + consent checkbox; consent ka time aur text version save karo; guardian OTP verification ke liye jagah rakho. Final wording lawyer se confirm karwana.
- Minors par behavioural ad tracking / ad pixels nahi.
- Student ki photo, naam, marks sirf recorded consent ke saath publish.
- Forms: server-side validation, rate limit (per IP aur per mobile), honeypot, zaroorat par captcha.
- HTTPS, secure cookies, security headers (CSP, HSTS), admin ke liye strong password + OTP.
- Daily database backup; restore ek baar test karo.

## 9. SEO
- Har page: unique title (≤60 chars), meta description (≤155), canonical, Open Graph image 1200×630
- JSON-LD: EducationalOrganization (har branch), Course, FAQPage (jahan FAQ ho), BreadcrumbList
- `sitemap.xml`, `robots.txt`; admin aur portal `noindex`
- Purane URLs 301 redirect: `/index.html`→`/`, `/about.html`→`/about`, `/gallery.html`→`/campus`, `/courses.html`→`/skills`, `/coaching.html`→`/programs` (`#engg #inter #school` bhi sahi tab khole), `/instructor.html`→`/about#faculty`, `/contact.html` aur `/contaact.html`→`/admission`, `/career.html`→`/careers`
- Routes: `/ /programs /entrance /skills /careers /about /results /campus /admission /learn /admin`

## 10. Accessibility
WCAG 2.1 AA: contrast 4.5:1 (bada text 3:1), tap target ≥44px, poora keyboard se chale, visible focus, skip link, sahi heading order, har image alt, form label (placeholder label nahi), error text field se juda, colour akela matlab na bataye, live updates ke liye `aria-live="polite"`.

## 11. Performance, errors, analytics
- Mobile mid-range Android, throttled 4G: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1
- First load JS public page par ≤170 KB gzip (target); GSAP plugins sirf jis page par chahiye wahan lazy
- Images AVIF/WebP, sizes set, hero image preload, baaki lazy
- 404 page: "This station doesn't exist." + chhota Line Map + Home / Programs / WhatsApp buttons
- 500 page: retry + phone number. Offline: saaf message
- Favicon, app icons, theme-color navy
- Analytics events (naam same rakho): `route_chip_select`, `whatsapp_click`, `call_click`, `enquiry_start`, `enquiry_submit`, `dpp_answer`, `syllabus_open`, `directions_click`. Personal data events me kabhi nahi.

## 12. Verified content (current site se; publish se pehle office confirm kare)
- Coaching since 2015
- Address: Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad, Telangana 500024
- Phones: +91 814 2625 611, +91 814 2625 311 · Email: info.ahmedsinstitute@gmail.com
- Dusri branch: Mehdipatnam (address `[office se]`)
- Skill courses, fee ₹10,000 each: HTML & CSS 60d, Python & Java 60d, MySQL & PHP 60d, Web Designing 30d; AutoCAD BIM, E-TABS, Quantity Survey, Total Station Survey (30d); AutoCAD 2D/3D, ANSYS, HVAC, MEP (30d)
- Coaching fees current site par do jagah alag hain, isliye seed **mat** karo; office se final list aayegi
- Logo: office se official file (light aur dark background versions, transparent)

## 13. Don'ts
Fake stats, ranks, reviews, countdown dates, "limited seats" jhooth, auto-play awaaz, entry popup, kisi aur site ka design/text/image copy, reference images ke pink pins aur "Animation Plan" panel ko website me banana.

## 14. Acceptance checklist
- [ ] Tokens CSS variables me; koi random hex components me nahi
- [ ] Header, footer, floating button teeno breakpoints par sahi
- [ ] Reduced motion par site poori usable
- [ ] JavaScript band karke header links aur text dikhte hain
- [ ] RLS test: logged-out user enquiries padh nahi sakta
- [ ] Purane URLs redirect hote hain
- [ ] 404 page chalta hai
- [ ] Lighthouse mobile: Performance, Accessibility, SEO ≥90
