# PROMPT 09: Admission & Contact — "Finish the sentence"
Route `/admission` (`?interest=&branch=&level=` prefill) · Attach: `AIE_09_Admission_and_Contact.png`

## Goal
Sabse important conversion page. 1 minute se kam me enquiry, har enquiry ko ID aur follow-up.

## SEO
Title: "Admission and Contact | Ahmed's Institute of Excellence" · LocalBusiness/EducationalOrganization JSON-LD har branch ka

## Layout
### S1. Gold section: left sentence form, right message preview
H1: "Just finish the sentence."
Lines (36px labels, 66px blanks, 5px navy underline, radius top 12):
1. "Hi, I am" [Your name] — text, required, 2-60 chars, Urdu/Hindi/English letters allow
2. "and I study" [select] — Class 8, 9, 10, Intermediate MPC/MEC/CEC, Diploma (branch), B.E/B.Tech (branch), Passed out
3. "I want" [select] — level ke hisaab se: School coaching, Board coaching, TG EAPCET, TG ECET, POLYCET, Semester subjects, Job-skill course, Career guidance
4. "at the" [select] — Malakpet (Chaderghat) branch, Mehdipatnam branch
5. "Call me on" [Mobile number] — `inputmode="numeric"`, Indian 10 digit starting 6-9, +91 auto

**Under-18 block:** checkbox "I am under 18" (ya class se auto-suggest) → "My parent or guardian is" [name] "on" [mobile] + checkbox "My parent or guardian agrees that AIE may contact us about admission." Adults ke liye: "I agree that AIE may contact me about admission." Privacy Policy link. Checkbox pehle se ticked **nahi**.

Button (navy, 62px): "Send my admission request →"
Note: "4 fields. No password. No long form." (consent checkbox alag)
Accessibility: visually sentence, par har blank ka asli `<label>`.

### Right: message preview (phone frame, radius 44, navy 10px border)
Header "Ahmed's Institute · Admissions"
Live bubble: "Hello! I am {name}, studying {study}. I want {interest} at {branch}. Please call me."
**Submit ke baad** site ka apna confirmation bubble: "Thank you. Your enquiry number is {public_id}. Our counsellor will call within {time}." + button "Also send on WhatsApp" (wa.me prefilled, enquiry number ke saath).
Dhyan: wa.me link se WhatsApp par **automatic reply nahi** aata; uske liye WhatsApp Business app auto-reply ya Cloud API (paid) chahiye. Preview ko asli auto-reply jaisa claim mat karo. "Demo class: {day, time}" bubble sirf jab admin ne slot set kiya ho.

### S2. "Visit us"
2 cards (648×380): map (static image; tap par interactive map load), branch name, address, timings, "Directions" (Google Maps), "Call".
- Malakpet (Chaderghat): Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad 500024
- Mehdipatnam: `[office se]` (address na ho to card par sirf phone)
Neeche phones, email, social.

### S3. FAQ (image me nahi, zaroor jodo)
5-6 sawaal: fees, timings, demo, documents, certificate, refund. Jawab admin se; khali ho to section chhupao.

## Submit logic
Client + server validation → rate limit (3 per mobile per day) → duplicate check (same mobile + interest 24h me: nayi entry nahi, purana ID dikhao) → insert → `AIE-YYYY-NNNN` → counsellor ko notification (email; WhatsApp/SMS baad me) → success.
Errors field ke neeche saaf: "Enter a 10-digit mobile number." Network fail: data na mite, "Try again" + "Call us" buttons.
Success refresh par dobara submit na kare.

## Animations
1. **Blanks:** inactive bg rgba(255,255,255,.45); active/filled white 250ms; ek bharne par agle par focus (select ke liye auto; text field me Enter/blur par, typing ke beech nahi). Active underline `scaleX 0→1`.
2. **Dropdown:** options chips ki tarah neeche se stagger 30ms; chuna chip blank me Flip 350ms. Mobile: native select ya bottom sheet.
3. **Send:** button icon paper plane ban kar preview tak curve me ude 800ms (request saath chalti rahe, animation ka wait nahi).
4. **Preview:** type karte hi text live; naya word par koi bounce nahi (sirf bubble height smooth).
5. **Reply:** 3 typing dots 700ms → confirmation bubble `pop`. Fail ho to dots hata kar error.
6. **Maps:** pin translateY -30→0 bounce scroll-in; chune hue branch ka card 2px gold border.

## Responsive
Mobile: preview form ke neeche (submit ke baad hi full dikhe); sentence har line label upar, blank full width; keyboard khulne par active field center (`scrollIntoView({block:'center'})`); bottom bar form focus ke time chhupe

## Checklist
- [ ] Galat mobile, khali field, no consent: submit nahi
- [ ] Under-18 me guardian fields required aur consent time save
- [ ] Duplicate aur rate limit
- [ ] Network off karke test: data safe
- [ ] Admin me enquiry turant dikhe
- [ ] `?interest=` prefill baaki pages se
