# PROMPT 11: Mobile Experience (har phase ke pages ban jaane ke baad chalao)
Attach: `AIE_11_Mobile_Screens.png`

## Goal
Mobile "chhota desktop" nahi. Ek haath, ek angootha, slow net.

Test widths: 320, 360, 390, 412, 768. Devices: ek mid-range Android (Chrome) aur ek iPhone (Safari).

## A. Home: vertical route
- H1 "Where are you now?" (40px)
- Chips 2×2: Class 10, Intermediate, Diploma, B.E / B.Tech + paanchvan full width "I want a job skill"
- Vertical track (6px, left 50px), station dots 30px, har station ke saath card (246×70). Diploma example: "Diploma · you" → "TG ECET" → "B.E 2nd year" → "Career"
- Paanchon routes wahi logic jo Prompt 01 me
- Card tap → expand: 1 line + "See batch"

## B. Sticky action bar (public pages)
- 80px white, bottom, `padding-bottom: env(safe-area-inset-bottom)`
- "Call" (grey) · "WhatsApp" (wa) · "Apply" (gold), har ek 48px high
- Content ke aakhir me bar ke barabar padding (kuch chhupe nahi)
- Programs page par is bar ki jagah ticket summary bar; portal me bottom tabs; ek time par sirf ek bar

## C. DPP one-thumb
Question upar, options neeche aadhe me, har option 62px; "swipe for next question"; button neeche

## D. Admission
4 blanks, label upar, full width 56px; sahi keyboard (`inputmode`, `autocomplete="name"`, `"tel-national"`)

## Global mobile rules
- Tap target ≥44px, 8px gap
- Input font ≥16px
- `100dvh` use karo, `100vh` nahi
- Hover par kuch zaroori chhupa nahi
- Modals = bottom sheets (drag handle, swipe down band, scroll lock)
- Horizontal carousels `scroll-snap`, agla card jhaankta rahe
- Pinned scroll, magnetic button, 3D tilt, lanyard swing: mobile par **band**

## Animations
1. **Vertical line:** `scaleY` scroll-linked; station aate hi card translateX 24→0.
2. **Action bar:** neeche scroll > 40px → translateY 100%; upar scroll → wapas, 200ms. Page ke top aur bottom par hamesha dikhe.
3. **DPP swipe:** 80px threshold, card finger ke saath, sahi par `navigator.vibrate(30)` (jahan support ho; iPhone Safari me nahi hota).
4. **Streak save:** block fill `pop`.
5. **Form focus:** active blank center me (`scrollIntoView`).
6. **Low-end mode:** Foundation ka rule; debug ke liye `?motion=off`.

## Slow network
- Throttled "Slow 4G" par text 2.5s me
- GSAP page paint ke baad load; na load ho to bhi sab kaam kare
- Maps, videos, lightbox tap par load

## PWA (optional, Phase 3)
Manifest + "Add to home screen" portal students ke liye; offline me aaj ka DPP

## Checklist
- [ ] 320px par har page bina horizontal scroll
- [ ] Bar koi button ya text dhakta nahi
- [ ] iPhone notch / home indicator safe
- [ ] Keyboard khulne par submit button pahunch me
- [ ] Har page mobile Lighthouse Performance ≥90
- [ ] Asli phone par test (sirf browser emulator nahi)
