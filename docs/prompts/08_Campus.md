# PROMPT 08: Campus Life — "Train Windows"
Route `/campus` · Attach: `AIE_08_Campus_Life.png`

## Goal
Parent aur student institute ko "mehsoos" karein: ek din subah se raat tak.

## SEO
Title: "Campus Life, Labs and Events | AIE Hyderabad" · Har photo ka descriptive alt

## Layout (background #0D1117)
### S1
- H1 centred 96px: "A day at AIE"
- Sub: "Scroll and the day moves: morning classes to night tuition."
- Windows strip: bade rounded "metro windows" (radius 90, 10px frame #2A354A, bg #1B2433), 360-440 wide × 420-520 high, side wale screen se thoda bahar
- Order: entrance gate (morning) → classroom → computer lab → drawing / CAD practice → test hall → night tuition (6-8 windows, admin se)

### S2. Day line
6px line; 4 stops: "MORNING · Day college forwarding", "AFTERNOON · Practical courses", "EVENING · Weekly tests", "NIGHT · Night tuition". Timings office confirm kare.

### S3. "Moments"
Filter: All, Classes, Labs, Events, Videos
Masonry/bento grid (mixed sizes), radius 18; video tile par ▶ aur duration
24 items per load + "Load more" (infinite scroll nahi)

### Lightbox
Full screen, caption + date, prev/next, swipe, arrow keys, Esc, focus trap, browser back se band.

Photos na hon (launch time): windows aur grid ki jagah chhoti simple gallery; **stock photo ko AIE ki photo mat dikhao**. Minimum 12 asli photos ke baad hi windows experience on karo.

## Animations
1. **Title mask:** letters ke andar campus video/photo (`background-clip:text` ya SVG mask); scroll par media translate. Video muted, loop, ≤1.5 MB, poster; low-end/saveData par static photo; fallback solid white text.
2. **Pinned horizontal windows (desktop only):** section pin, vertical scroll → strip translateX (scrub 0.5). Andar ki image ulti taraf 8% parallax. Pin length ≤ 2.5 viewport. "Skip" link aur keyboard focus par window apne aap view me.
3. **Day line:** scroll progress se `scaleX`; background tint subah (#F7C66B halka) → dopahar → shaam → raat (overlay opacity animate, colour property nahi); active stop gold `pop`.
4. **Filter:** Flip shuffle 400ms.
5. **Open photo:** View Transition tile → lightbox; fallback fade-scale 300ms.
6. **Video preview:** IntersectionObserver 60% visible → muted preview; bahar → pause. Tap → controls + sound. Source tabhi load jab paas aaye.

## Responsive
- Tablet/mobile: pin **nahi**; windows native horizontal scroll-snap swipe; day line vertical ya 2×2; grid 2 column

## Performance
Images responsive sizes, lazy; ek time par ek hi video chale; total initial media ≤1.5 MB

## Checklist
- [ ] Desktop pin se scroll atakta nahi; footer tak pahunchta hai
- [ ] Mobile par native swipe
- [ ] Lightbox keyboard + back button
- [ ] Har photo me `consent_ok` true
- [ ] Reduced motion: normal grid, koi pin nahi
