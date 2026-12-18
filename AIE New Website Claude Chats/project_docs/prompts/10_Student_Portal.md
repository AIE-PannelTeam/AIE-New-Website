# PROMPT 10: Student Portal — "AIE Learn"
Route `/learn` (login required, `noindex`) · Attach: `AIE_10_Student_Portal.png`

## Pehle yeh karo (code likhne se pehle)
AIE ka ek **purana DPP portal** pehle se hai. Uska code, login, database aur questions dekho (main access dunga). Phir 3 options compare karke recommend karo: (a) is site me migrate, (b) single sign-on se jodo, (c) abhi sirf link + same header. Meri haan ke bina kuch delete ya migrate nahi. Pehle chaar sawaal poochho: tech stack, kitne students, login kaise hota hai, purana data kya rakhna hai.

## Login
Student ID ya mobile + OTP (ya password + reset). Account office banata hai; open signup nahi. Session 30 din, "Log out" saaf. 5 galat try → lock.

## Layout (bg #EEF1F7)
### Sidebar (248px, navy-deep)
"AIE Learn" (gold) · My Day (active) · DPP Practice · Tests & Ranks · Notes · Doubts · Attendance [LATER] · Fees [LATER]
"LATER" wale disabled (ERP ke baad). Admin flag se on honge.

### Top
"Good evening, {name}" (time ke hisaab se morning/afternoon/evening) · "{level} {stream} · {batch}" · streak pill "{n}-day streak" + 7 blocks

### Cards
1. **Today's DPP** (navy 712×330): "TODAY'S DPP · {total} QUESTIONS", topic, question, 4 options (2×2), neeche progress segments. Sample: "Which structure follows Last In, First Out order?" Queue, **Stack**, Tree, Graph
2. **Syllabus covered** ring (376×330): % + "Next: {topic}". % = completed topics / total topics
3. **Last 6 weekly tests** bar chart: value labels, latest gold; neeche W1-W6. Text table bhi (screen reader)
4. **Batch leaderboard:** top ranks + "You" highlighted. Naam sirf first name + initial; admin leaderboard band kar sake. Neeche walon ko public sharminda mat karo: sirf top 3 aur apni rank
5. **Your line:** Joined → Sem 3 → Sem 4 → TG ECET → B.E, marker current position par (student ke level se dynamic)

## DPP engine
- Set: date, batch, questions (MCQ, 4 options, 1 correct, explanation, difficulty, verified_by)
- Ek question ek screen; "Check" ke baad jawab lock; sahi/galat + explanation; "Next"
- Autosave har jawab (server); refresh/net jaane par wahi se
- Correct answer client ko jawab submit se **pehle mat bhejo**
- Score server par calculate
- Streak: IST din me set poora = +1; ek din miss = 0 (admin holiday mark kar sake, streak na toote)
- Review screen: score, galat sawaal, "Practice again" (streak/rank me count nahi)
- Pichle 7 din ke sets "Practice" me
- Question report button "Report a mistake"
- Math KaTeX, images supported, bulk import Excel se (admin prompt)

## Empty / error states
DPP nahi: "No DPP today. Revise yesterday's mistakes." · Tests nahi: "Your first test score will appear here." · Offline: banner + answers queue

## Animations
1. **Login → dashboard:** header ke "Student Login" button se View Transition (600ms); fallback fade.
2. **Streak:** set poora hone par naya block gold `pop`; 7, 30 din par chhota confetti.
3. **Question swipe:** lock ke baad "Next": card translateX 0→-100%, naya 100%→0, 300ms; progress segment `scaleX`. Mobile swipe gesture (answer lock ke baad hi).
4. **Ring:** stroke 0→value 800ms, number RollingNumber.
5. **Bars:** `scaleY 0→1` stagger 60ms; leaderboard rank badle to Flip 500ms.
6. **Your line:** line draw 1000ms, marker `pop` aur halka bounce.

## Responsive
Mobile: sidebar → bottom tabs (My Day, DPP, Tests, Notes, More); cards 1 column; DPP full screen mode (header/marketing hide)

## Security
RLS: student sirf apni attempts/scores; dusre ki ID URL me daalne par 403 (test karo). Marketing analytics aur ad pixels portal me band.

## Checklist
- [ ] Network tab me answer pehle se nahi dikhta
- [ ] Beech me band karke wapas: progress safe
- [ ] Streak IST midnight test
- [ ] Dusre student ka data access nahi
- [ ] Mobile par ek haath se poora DPP
