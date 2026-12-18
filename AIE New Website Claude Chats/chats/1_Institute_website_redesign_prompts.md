# Institute website redesign prompts
Chat link: https://claude.ai/chat/3583a8ac-f33c-4d07-a409-19ffae20aa04
Last updated: 07-12-2026

Messages and replies are copied below. Tool activity and code are left out; the files they produced are in the other folders.

---
## You
https://ahmedsinstitute.in/ here is the our institute website which is static now we have to make a new dynamic website for institute so I want yo to make images first for each page seperately in a way that no one can imagine, also write what type of animation will happen on what above that image only , by using AI we have to create a website animated superb UI and all go through deep search for on website add your thinking and make a pages image seperately we have to take this dynamic website another level ok, i am also providing the video for reference website but tht video is of different domain not education

## Claude
Pehle main aapki current website aur reference video dono dhyan se dekhta hoon, phir research karke har page ka alag visual banaunga, aur uske upar animation notes likhunga.

Pehle chaar pages achhe aaye. Kuch overlap theek karke baaki saat pages (Careers, About, Results, Campus, Admission, Student Portal, Mobile) bana raha hoon.

Do-teen overlaps aur kuch aisi lines thi jo maine apne se maan li thi (teacher ke topics, course ka project, branch timing). Unko placeholder bana raha hoon, taaki koi galat claim public na ho.

Aapki website ke **11 pages ki alag images** ban gayi hain, har ek ke upar animation plan aur page par matching number pins. Yeh canvas par bhi hain aur PNG/ZIP me bhi, saath me AI se website banwane ka master prompt (project me bhi save hai).

**Main idea, "AIE Line Map":** student batata hai "main abhi Diploma me hoon", aur uska route (ECET → B.E → Job) map par gold me jal jaata hai. Wahin se WhatsApp admission. Baaki pages me ticket builder, exam countdown with free DPP, blueprint wale skill courses aur "sentence poora karo" admission form hai.

**Jahan main aapse sehmat nahi hoon**
- **Reference video ko copy mat karo.** Uska pill menu aur number counting achhe hain, par recording me kuch jagah screen khali ya kaali dikhti hai jab tak content aata hai. Student itna wait nahi karega.
- **Sirf animation se website "next level" nahi hogi.** Asli farq admin panel se aayega: fees, notices, results aur enquiry follow-up office khud sambhale.
- **11 pages ek saath mat banwao.** Pehle Home, Programs, Admission, admin panel aur DPP login. Baaki uske baad.

**Current website me yeh abhi theek karwa lo**
- **Fees do jagah alag hain.** Home par Engineering/Diploma ₹5000 per subject hai, Coaching page par ₹3,000 per subject. Isliye maine un fees ki jagah `[fee]` rakha hai.
- **"Enroll Now" button** "contaact.html" par ja raha hai (spelling galat). Click karke check karein.
- **Counters** mere reading me 0 aaye. Ho sakta hai script se chalte hon, phone par dekh lein.

**Dhyan rahe:** yeh design images hain, animation abhi chalti nahi. Photos, logo aur `[ ]` wali jagah placeholder hain.

**Mujhe chahiye**
1. Sahi fee list
2. Official logo aur 15-20 asli photos
3. Dono branches ke naam aur address (maine Malakpet (Chaderghat) aur Mehdipatnam maana hai)
4. Faizan Weekend Islamic Classes is website me chahiye ya alag? Meri salah **alag** rakhne ki hai, kyunki audience aur maqsad dono alag hain. Zyada se zyada footer me ek link.

Agla step: **Home page ka chalta hua animated prototype** bana doon, taaki Line Map ko phone par dekh kar final kar sakein?

---
## You
ok this file is for instructions and images are also good now i want you to make a super detailed prompt for all pages seperately so while creating pages i will give that prompt which should include each and evrthng animation and all super detail dont miss any minor thing also ok now make it

## Claude
Har page ka alag prompt banata hoon, saath me ek **Foundation prompt** (jo sabse pehle chalega) aur **Admin Panel prompt**, kyunki uske bina website dynamic nahi banegi. Student data wale ek rule ko pehle verify kar leta hoon.

Ek zaroori baat mili hai (under-18 students ke data ka kanoon), use prompts me daal raha hoon. Ab likhna shuru.

Ek cheez Foundation me reh gayi thi (banane ka order). Use jodkar images ke saath text cross-check karta hoon.

**13 prompts** ban gaye hain: Foundation, 11 pages aur Admin Panel, alag files me aur ZIP me bhi (project me bhi save hain). Har page prompt me layout, exact text, animation ki timing, mobile behaviour, data, error states aur checklist hai.

**Use kaise karein**
1. Sabse pehle `00_Foundation` do, bina image ke.
2. Phir har page ke liye us page ka prompt aur uski PNG saath do.
3. Pehle AI ka plan dekho, tabhi "haan" bolo. Aakhir me checklist ka PASS / FAIL maango.

**Order:** 00 → 12 (sirf zaroori modules) → 01 → 02 → 09 → 11, phir launch. Baaki pages baad me. Sab 13 ek saath diye to AI aadhi details chhod dega.

**Prompts me maine images se kuch cheezein badli hain**
- **Result search:** sirf ID se marks nahi dikhenge, OTP ya dusra verification lagega. Warna koi bhi kisi ke marks dekh lega.
- **Admission chat:** simple WhatsApp link se automatic reply nahi aata, isliye enquiry number website par hi dikhega.
- **MEC / CEC students:** unko EAPCET engineering wala route nahi dikhega.
- **Under-18 students:** parent consent joda hai. Iske kanooni niyam 13.05.2027 se lagu honge; wording lawyer se confirm karwa lein.

**Detail kitni bhi ho, AI galti karega.** Har page apne phone par khud test karwana, khaaskar admission form aur fees.

**Build shuru karne se pehle yeh jama karo**
- Final fee list
- Official logo
- Asli photos
- Mehdipatnam ka address
- Admission ke liye ek pakka WhatsApp number (…311 ya …611)
- Purane DPP portal ka code aur access

---
## You
To start Prompt 00, I still need

1. Styling: plain CSS files with shared variables (CSS Modules, my recommendation) or Tailwind?
2. Supabase: do you already have a project, or should I plan for a new one? nedd answer of this two

## Claude
Dono ke jawab: **CSS Modules** lo, aur **naya, alag Supabase project** banao. AI ko yeh paste kar do:

```
1. Styling: CSS Modules with shared CSS variables for the design tokens. No Tailwind.
2. Supabase: plan a NEW, separate project in the Mumbai region (ap-south-1), on the Free plan during development. Do not connect to any existing ERP database. I will create the project and put the keys in .env.local myself; never ask for secret keys in chat or commit them. Keep the database schema as SQL migration files in the repo. Do not assume Vercel hosting; compare hosting options with monthly cost before deployment.
```

**Kyun**
- **CSS Modules:** hamare design me Line Map, SVG drawing aur custom animations hain, jo saaf CSS me samajhna aur theek karna aasaan hai. Tailwind tabhi lo jab team roz usi me kaam karti ho.
- **Alag Supabase:** website public hai, aur ERP me pehle data leak wale bugs aa chuke hain. Dono ko abhi mat jodo. Pehle se koi Supabase project ho, tab bhi naya hi banao.

**Kharcha pehle samajh lo**
- Free plan banane ke liye theek hai, par 1 week of inactivity ke baad project pause ho jaata hai aur Automatic backups | Not included in free.
- Asli students ka data aane se pehle Pro lo, jo $25 a month se shuru hota hai (extra usage alag).
- Vercel ka free plan institute ki website ke liye allowed nahi hai, kyunki woh sirf non-commercial, personal use ke liye hai. ERP me Vercel ka bill pehle hi zyada pad chuka hai, isliye hosting launch se pehle tay karo.
