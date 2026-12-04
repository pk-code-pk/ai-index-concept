# CRITIQUE 6: ciridae-launch.mp4 (round 5, "You are one dot.")

Independent cold read. Source `demo/ciridae-launch.mp4`, copied to `video/out/critic6/round5.mp4`; only the copy was touched. 83.2 s, 2496 frames, 1920x1080, 30 fps, H.264 6.2 Mbps, AAC 48 kHz stereo.
Working files in `video/out/critic6/`: `sheets/` (11 contact sheets, one frame per 0.5 s, all read), `strips/` (41 consecutive-frame strips), `full/` (15 full-resolution stills), `scan.py` and `scan.json` (every-frame luma, frame difference, blue-pixel count at 960x540), `scroll.py`.

Frame numbers are zero based; time = frame / 30. Scores were written before CRITIQUE5.md was opened. No other critique, treatment or critic folder was read.

Note on the contact sheets: the `fps=2` sampler rounds, so a sheet tile can be up to 0.25 s off its label. Every frame number below comes from the strips or the scan, not the sheets.

## Scores

| Area | Score |
|---|---|
| Hook | 8.5 |
| Story clarity | 8.5 |
| Transitions | 8.0 |
| Motion smoothness | 8.5 |
| Typography | 8.5 |
| Footage presentation | 7.5 |
| Music fit | 8.0 |
| Ending | 8.0 |
| Originality | 8.5 |
| **Overall** | **8.2** |

**Verdict: ITERATE.** Four must-fix items. One is a plain render defect (M1), one is the text collision the builder already knows about and it happens three times, not once (M2).

## Does the dot idea land?

**Mostly yes now. It is introduced, it is never lost, and the ending pays it. It is not yet a character, because for about a third of the film it is a badge on a corner.**

Would a first-time viewer notice it by 5 s? **Yes.** It appears at f94 to f97 (3.13 to 3.23 s) in the middle of the logo as the particles shed, and from f97 to f152 it is the only coloured object on screen: a 32 px blue disc (200 px of area at half resolution) dead centre in a white cloud, with a thin locator ring (still f150). "5,947 investor-backed companies. One is yours." is fully up by f115 (3.83 s), so word and object share the frame for 1.2 s before anything else changes.

Do they understand it is their company? **Probably, and certainly by 10 s.** The caption does the work at 3.8 s. The confirmation is better: "Find yours." at 7.0, the name is typed, and on the last letter (f285 to f310, 9.5 to 10.3 s) the locator ring closes on the dot. Then the button's outline leaves the search bar, shrinks onto the dot (f313 to f323) and the dot opens into the score ring on the drop. That is cause and effect, and it is the clearest twenty frames of the thread.

Are they still following at the end? **Yes, with two soft patches.** Tracker log:

| Span | Dot state | Reads as |
|---|---|---|
| 0.0 to 3.1 | absent (logo, site hero) | fine |
| 3.1 to 5.2 | 32 px, ringed, centre of the cloud | clear |
| 5.2 to 6.0 | travels right to its map position | **weak: crosses the blue quadrant while the same blue (f164 to f176)** |
| 6.0 to 10.4 | 21 px, parked right of the search bar; ring ping 9.5 | fine |
| 10.4 to 11.3 | button outline collapses onto it; opens into the ring | strong, but see M2 |
| 11.3 to 13.0 | rides the arc head to 12 o'clock | good |
| **13.4 to 24.5** | **docked on the plate's top-right corner (1824, 54), 11.1 s** | **arbitrary** |
| 24.5 to 28.7 | drops from the corner onto the site's map marker; ring ping | strong |
| 28.7 to 29.7 | iris closes on it; flies into the Field services radio | strong |
| 29.7 to 33.0 | is the radio fill | good |
| 33.0 to 40.7 | iris opens from it; docked on the corner, 7.3 s | arbitrary |
| 40.7 to 49.0 | iris closes on it; hollow centre of the nine-segment ring | good |
| 49.0 to 51.0 | fills, rides out of the ring, docks | fine, but see M2 |
| 51.0 to 54.8 | docked, then the map marker | good |
| 54.8 to 59.0 | iris closes on it; sits beside the dollar count and grows 8 to 36 px | strong |
| 59.0 to 59.6 | wanders across the calculator to the corner | **poor, see M2** |
| 59.6 to 64.7 | docked, 5.1 s | arbitrary |
| 64.7 to 68 | iris closes on it; all 5,947 dots stream out of it | strong |
| 68 to 71 and 75.5 to 77 | ringed marker on the explorer map | good |
| 71.0 to 75.5 | docked top right of the explorer, 4.5 s | arbitrary |
| 77.0 to 78.5 | holds while the cloud folds into the logo; flies to the top star | good |
| 78.5 to end | top star is blue | paid off |

It is on screen from 3.1 s to the last frame. No gap. Every section change is an iris that opens from it or closes on it, and those are consistently the best frames in the film.

Where it falls short:

1. **About 28 s as a corner badge.** On every footage plate it sits at exactly (1824, 54), a 21 px disc on the plate's corner radius (still f450). It has no relation to what the plate says. It reads as a status light or an unread marker. A viewer keeps track of it, but tracking is not caring. On the first plate it is also a mixed signal: the dot "became" the 83.1 ring, then climbs out of it and leaves the ring behind, so for 3.5 s there are two blue things that are both supposedly you.
2. **Same blue as the Star quadrant.** At 5.2 to 6.0 it moves through 900 same-coloured dots and stops 40 px off their edge. The ring has gone by then. For those 12 frames it is one more blue company.
3. **It collides with the three numbers it is supposed to be about** (M2).
4. **Identity slip, minor.** The dot is Planet DDS (83.1, Star), then "Your company" (61.9, Hail Mary, plotted at 65/59), then at 68 s it is back at the Planet DDS position. Nobody will catch it on one viewing.

Is the blue star a satisfying payoff? **Satisfying in idea, slightly small in delivery.** The flight lands on the frame (dot reaches the star f2353 to f2354, the star is blue on f2355 = 78.500 s, a thin blue ripple runs f2356 to f2363) and the blue star stays to the last frame, so the end card finally belongs to this film. But the loudest sound in the track (peak 21599 against about 12000 for every other kick) is carried by a colour change on a 170 px star and a 1 px ring. See M4.

## Audio and sync

Low band (two-pole 110 Hz) envelope, onset = first sample above half the slot peak. Time = sample_index / 48000.

- Kicks: all 88 grid slots 11.0 to 54.5 and all 40 slots 59.0 to 78.5 carry a kick (low-band peak above 6000). Onset offsets across the 128 kicks: mean minus 6.7 ms, range minus 29 to plus 2 ms, so the grid is exact to well under a frame. Breakdown 55.0 to 58.5 (low-band peak 1000 to 4100). Tail to silence by 83.0. Full-band peak 21599 / 32768, no clipping.
- Drop: sample 527809 / 48000 = 10.9960 s (0.12 frames early).
- Kick return: sample 2831815 / 48000 = 58.9961 s (0.12 frames early).
- Final hit: sample 3767819 / 48000 = 78.4962 s (0.11 frames early). Loudest second of the film (RMS 5959 against about 3700).

Picture events against the grid (negative = picture early):

| Grid | Picture event | Frames | Offset |
|---|---|---|---|
| 3.0 (no kick yet) | hero blurs, logo sheds | f91 to f93 | +1 |
| 7.0 | caption swap, search bar in | f208 to f212 | -2 to +2 |
| 11.0 drop | ring, arc and count appear | f330 | 0 |
| 13.0 | iris opens the Planet DDS plate | f390 | 0 |
| 17.0 | whip to ratings | f509 to f524, peak f513 | -1 |
| 21.0 | whip to opportunity | f629 to f643 | -1 |
| 24.5 | whip to map, dot drops in | f734 to f749 | -1 |
| 29.0 | iris closes on the dot; form in | f862 to f867; f872 | -8 to -3; +2 |
| 33.0 | iris opens from the radio | f990 | 0 |
| 35.0 | scroll to the comparables | f1045 to f1100 | -5 (eased start) |
| 41.0 | iris closes on the dot | f1221 to f1227 | -9 to -3 |
| 43.0 | quiz panel irises from the ring | f1290 | 0 |
| 45.0 to 48.5 | answer click and ring segment | f1349 + 15k | -1 |
| 45.0 to 48.5 | question crossfade | f1357 + 15k | +7 (by design, after the click) |
| 49.0 | panel off, result plate irises in | f1469 to f1475 | -1 |
| 51.0 | whip to "Where you sit" | f1528 to f1566 | -2 |
| 55.0 | iris closes on the map dot; profit card | f1643 to f1647; f1650 | -7 to -3; 0 |
| 59.0 kick return | hard cut to the calculator | f1769 | -1 |
| 65.0 | iris closes on the dot | f1941 to f1947 | -9 to -3 |
| 65.5 | index streams out of the dot | f1964 | -1 |
| (none) | **background snaps back** | **f2061** | **+6, off grid** |
| 71.0, 73.0, 75.0 | explorer view changes | f2129, f2189, f2249 | -1 |
| 77.0 | background cuts to black, cloud folds | f2310 | 0 |
| 78.5 final hit | top star turns blue | f2355 | 0 |

Cuts are on the grid. The irises deliberately finish on the kick, which is right.

Do the three key moments carry the strongest picture events? Mean frame difference at the event, for scale: whips 8 to 11, 49.0 = 14.6, 59.0 = 14.7, 68.7 glitch = 15.0, 77.0 = 16.0.

- **Drop, 11.0: on time, small.** Difference 5.0. A bright white ring with the count pops in on f330 exactly, which is correct. But the ring sits in the right third and the left 60 percent of the frame is empty pillar for the next 2 s (stills f333, f380). Four later whips move more picture than the drop does.
- **Kick return, 59.0: yes.** Difference 14.7, hard cut from the card to the full calculator on f1769. The strongest clean cut in the film. Spoilt for half a second by the cropped arrival and the dot's path (M2).
- **Final hit, 78.5: on time, smallest of the three.** Difference 0.64. The frame 1.5 s earlier (77.0, background to black) is 25 times larger. The biggest sound has the smallest picture.

## Frame scans

- **Duplicates:** none. No frame anywhere repeats its predecessor (the pillar never stops), and no isolated duplicate inside motion.
- **Blank plates:** none. Darkest mid-film frames are the Planet DDS map plate (mean luma 5.6, f748 to f860), which is content.
- **Luma discontinuities:** two.
  - **f2036 to f2061 (67.87 to 68.70 s).** As the explorer chrome fades in, the pillar background fades to near black over 25 frames (mean 21.4 down to 7.0) and then returns in a single frame at f2061 (7.0 to 21.7). It is a visible flash, and it is 6 frames off the grid. Strip `k_684.jpg`.
  - **f2310 (77.0 s).** Background drops 20.3 to 4.4 in one frame and recovers over 7 frames (f2311 to f2317). On the kick, so it can pass as an accent, but it is the mirror image of the glitch above and looks like the same layer.
- **Static holds:** the three Planet DDS plates are completely locked for 3.5 s each (frame difference 0.08 to 0.10, which is only the pillar behind the margins): 13.5 to 16.9, 17.5 to 20.9, 21.5 to 24.4. No cursor, no highlight, no push.
- **Scroll evenness:** clean. 35.0 scroll: eased in over 15 frames, constant 20 px per frame for 37 frames, eased out. 51.0 scroll: smooth bell, peak 72 px per frame. Whips at 17.0, 21.0 and 24.5: symmetric bells peaking at 188, 100 and 176 px per frame with real directional blur. No stutter, no stepped frames.
- **Sliced text:** f1769 to f1772 (59.0 to 59.1), the calculator arrives over-zoomed and shows the tail of an intro paragraph cut at the plate's top and left ("ns behind it are placeholders you can edit, so treat it as / ast or a Ciridae benchmark."). At rest: the fifth quiz answer and "How this is calculated" are cut by plate bottoms with a soft fade; they read as overflow.
- **Padding:** explorer Sectors view, last label row ends at y 1045 of 1080; explorer map axis title at y 1055. Tight but not cut.
- **Legibility:** good. Plate body copy 22 to 30 px, quiz answers 22 px, sector labels 15 px, tab labels 15 px. The only small type is on the real site hero at 0.7 to 3.0 (body 16 px, footer 11 px).
- **Banding:** none visible in the 15 full-resolution stills. My contrast-stretch test clipped and proved nothing, so this is by eye only.

## Cursor

- Quiz 44.0 to 49.0: moves and clicks one answer per kick. Good.
- **f1472 to f1481 (49.07 to 49.37):** the quiz cursor survives onto the result plate, drifts 200 px right across "Scores higher than 80%" and disappears in one frame at f1482. Stray.
- Comparables 37.5 to 40.7: hovers the three rows. Fine.
- Calculator 60.5 to 63.5: clicks two tabs. Fine.
- Explorer: appears only before each tab click. At f2170 it is parked on the "AI score" label and hides the "I" for about half a second.

## Story for a first-time viewer

Order found: "5,947 investor-backed companies. One is yours." (3.4) / "Find yours." (7.0) / score and what is behind it (11 to 29) / "Not listed? See companies like yours." (29.0) / "Or answer nine questions." (41.0) / "See what AI could add to profit." (55.0) / "The whole index, open to explore." (65.5) / "Talk to Ciridae." (78.4). That is the intended order and every "or" has something to attach to. Clear.

Small snags:

- The companies-like-yours plate says "It becomes about you once you answer **five** questions" (33.2 to 35.3, 24 px, still f1010 region) and the next headline says **nine**.
- At 49.2 the ring un-fills from full to 62 percent while the number inside counts up from 8.7 to 61.9. Two opposite motions for one result.

Dead time: 0.7 to 3.0 (static site hero, 2.3 s before anything of the film's own happens); 13.5 to 24.4 (three locked plates); 41.5 to 43.0 (caption plus an empty ring, 1.5 s). Nothing else drags.

First 5 s: logo assembles star by star in 0.6 s, the real hero page sits for 2.3 s, then at 3.07 the page blurs away, the logo sheds into 5,947 points with the blue one in the middle, and the caption rises word by word. By 5.0 the premise is stated and shown. The hold on the hero page is the only slack.

End card: blue-starred logo, "Talk to Ciridae.", `ai-index-concept.vercel.app` (legible, about 44 px). URL in by f2368, held 4.2 s, fade to black f2482 to f2493 with the audio tail. Clean.

## Taste

Launch-film grade for roughly 50 of 83 seconds: 3 to 13, 24.5 to 33, 40.7 to 59, 64.7 to 68, 77 to 83. The iris-through-the-dot system is a real authored device and it is applied without exception. The remaining 30 s (13.4 to 24.4, 33.5 to 40.7, 59.6 to 64.7, 69 to 76) is well-framed, well-cropped, legible footage that does nothing while it is on screen: a tidy slideshow with a blue badge. It is closer to the references than to a screen recording, and the gap is entirely in the holds.

Three moments that most undercut it:

1. **67.9 to 68.7.** The stage fades to black and flashes back in one frame, off the beat. The only outright defect, and it lands in the passage that sets up the finale.
2. **13.4 to 24.4.** Eleven seconds, three frozen plates, the hero parked on a corner. This directly follows the drop, so the film's energy peak is followed by its longest stillness.
3. **59.0 to 59.5.** On the kick return the calculator arrives cropped with half-lines of text, and the 36 px dot crosses the "Loaded cost" field, the "Illustrative estimate" line and then the digits of $565K on its way to the corner.

Best moments:

1. **28.7 to 29.7.** The iris closes on the map marker (f862 to f867), the dot alone crosses the frame and lands as the Field services radio (f887 to f891) as the caption finishes. The idea, felt.
2. **64.7 to 67.0.** The plate irises shut on the docked dot and the whole index pours out of it (f1964 to f2000), then takes its four colours. It answers the opening shot.

(Third: the button outline collapsing onto the dot, f313 to f323.)

## MUST FIX

**M1. Background fades out and snaps back, 67.87 to 68.70 s (f2036 to f2061).**
Evidence: mean luma 21.4 at f2035, falling about 0.65 per frame to 7.0 at f2060, then 21.7 at f2061. One-frame flash, 6 frames after the 68.5 kick.
Fix: this is an `interpolate` on the stage dim (or the dot-cloud canvas background) that runs out of range and falls back to its start value. Either remove the dim for the explorer entry so the pillar stays up, or give it both ends: `interpolate(frame, [2036, 2048, 2058, 2070], [0, 0.6, 0.6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})` so the release finishes on f2070 (69.0). Check the mirror at f2310: if the cut to black on 77.0 is intended, keep it; if it is the same layer, ramp it over 4 frames ending on f2310.

**M2. The dot covers the film's three hero numbers.**
Evidence:
- Drop: f330 to f336 (11.00 to 11.20), a 30 px dot sits on the decimal of the rolling score ("41.2", still f333) for 7 frames before it clears to 12 o'clock at f339.
- Result: f1476 to f1478 (49.2), same thing over "8.7" and "12.9".
- Kick return: f1770 to f1782 (59.03 to 59.40), a 36 px dot crosses the "Loaded cost per employee" label, sits on "Illustrative estimate" at f1777 to f1778 and is directly on the "5" of "$565K" at f1780 to f1782 (still f1781).
- Lesser: over "Year-one EBITDA uplift" f1660 to f1663; through "yours" in the plate title f996 to f998.
Fix:
- Drop and result: do not keep a separate dot under the digits. On f330 scale the dot itself up into the ring (radius 15 to ring radius, fill alpha 1 to 0, stroke 0 to ring width, 6 frames) so the dot is the ring; let the small dot bud off the arc head at 12 o'clock on f339, where it already ends up. Same at f1469 to f1479.
- Kick return: the dot is already left of the dollar sign at f1768. Shrink it 36 to 21 px in the first 4 frames and send it up, not across: quadratic path through a control point above the plate, about (1250, 40), to the dock at (1824, 54), 12 frames. It then never enters the right-hand card.
- f1660: land the dot from the left edge of the card instead of over its label. f996: start the flight to the dock one frame later so it clears the title's cap height, or route it under the subtitle line.

**M3. On the footage plates the dot is a parked badge and the plates are frozen (13.4 to 24.4 worst; also 33.5 to 40.7, 59.6 to 64.7, 71.0 to 75.5).**
Evidence: dot fixed at (1824, 54) for about 28 s in total; frame difference 0.08 to 0.10 on the three Planet DDS plates for 3.5 s each.
Fix, without captions and without touching the footage:
- Give the dot a job on each plate. It is an overlay, so keyframe it. 17.5 to 20.9: step it down the left gutter of the five durability rows, one row per kick (x about 110; y 142, 232, 322, 412, 500 at plate scale), 6-frame springs, back to the dock on f620. 21.5 to 24.4: same on the four opportunity rows. 37.0 to 40.5: one comparable row per second, in step with the hover that is already there. 59.6 to 64.7: rest it beside "$565K" where it grew up, not on the corner (once M2 clears the digits).
- On the first plate, do not have two "yous". Either leave the dot on the arc head of the 83.1 ring until the whip at 17.0 and dock it as the ring scrolls off, or dim the ring's stroke to white once the dot leaves it.
- Put a slow push on every plate hold: `scale` 1.00 to 1.025 over the hold with `transformOrigin` at the plate's focal number, reset on the whip. The holds stop being stills.
- Explorer 71 to 75.5: instead of the screen corner, seat the dot on the active tab (it is 15 px from the cursor's click point) and move it tab to tab on each kick; it is then the thing choosing the view.

**M4. The two loudest hits are not the two biggest pictures (11.0 and 78.5).**
Evidence: frame difference 5.0 at the drop and 0.64 at the final hit, against 8 to 16 at ten other cuts; audio peak at 78.5 is nearly twice any other.
Fix, final hit (f2355): on the hit frame, scale the whole logo 1.00 to 1.06 to 1.00 over 10 frames; add a 3-frame bloom on the top star (blurred blue copy, opacity 0.8 to 0); make the ripple 3 px and let it run out to 400 px over 16 frames; lift the pillar's brightness 25 percent for 8 frames and let it settle. Move "Talk to Ciridae." from f2350 to f2355 so the words arrive on the hit, not 5 frames before it. Fix, drop (f330): keep the ring where it is, and on f330 fire a 2-frame white flash on the ring stroke plus a pillar brightness kick (same component as above); bring the plate's left column (name and three facts) in on 12.0 rather than 13.0 so the frame is not 60 percent empty for 2 s.

## POLISH

P1. **0.7 to 3.0, static site hero.** 2.3 s of the real landing page with 11 to 16 px copy before the film starts. Start the shed on 2.0, or hold a 1.02 push on it.

P2. **5.2 to 6.0, dot crosses the blue quadrant in the same blue.** Keep the locator ring on it for the whole move (it drops at about f152), or hold the Star quadrant at 50 percent saturation until f180.

P3. **f1769 to f1772, calculator arrives cropped** with cut text at the top and left. Start the push-in from a crop that holds only the right card, or mask the intro paragraph for the first 6 frames.

P4. **f1472 to f1482, stray cursor on the result plate.** Hide the cursor on f1469 with the quiz panel.

P5. **49.2, ring un-fills while the number counts up.** Count down from 100 to 61.9 with the ring, or snap the ring to 0 on f1469 and fill both upward.

P6. **f1468 to f1469, quiz panel vanishes in one frame** while the ring changes state. Give it the same 5-frame iris the other plates get, closing on the ring centre.

P7. **41.5 to 43.0, caption and an empty ring for 1.5 s.** Open the quiz panel on 42.0, or tick the nine segments on in sequence during the wait. The hollow dot here is 12 px in a 400 px ring; 22 px would hold the eye.

P8. **Copy conflict:** "answer five questions" on the comparables plate (33.2 to 35.3) against "nine questions" at 41.0. Fix the site copy or crop above that paragraph.

P9. **Explorer padding:** Sectors labels end at y 1045, map axis title at y 1055. Scale the explorer to 0.96 about its centre for 20 px more air.

P10. **f2170, cursor parked on the "AI score" tab label** for half a second before the click. Rest it 30 px below the tab.

P11. **End card:** the pillar is at its dimmest of the film (mean luma 19.6, mostly grey haze). Bring back some of the blue filament from the opening shot so the first and last frames rhyme.

P12. **Dot identity:** it returns to the Planet DDS position at 68 s after being "Your company" (61.9). If cheap, place it at 65 / 59 on the explorer map.

P13. **77.0, background cut to black** for one frame. See M1; soften or make deliberate.

## After reading CRITIQUE5.md (round 4, 8.0)

Round 5 is better: **8.2 against 8.0**, and the gain is in the right place. CRITIQUE5's central finding ("the dot idea does not land: never introduced, absent about 30 s, landing not marked") no longer holds. The story order complaints are gone too: the Rollins detour is cut and the quiz now follows "companies like yours", so "Or" attaches.

| CRITIQUE5 item | Status now | Evidence |
|---|---|---|
| **M1. Introduce the dot so nobody can miss it** | **Fixed.** | Was 14 px, off centre, unringed. Now 32 px, dead centre, locator ring, sole colour on screen f97 to f152 (still f150); second ring ping on the typed name f285 to f310. Residual: same blue as the Star quadrant during its move (my P2). |
| **M2. Keep the dot on screen during footage plates** | **Fixed as asked; the fix exposes the next problem.** | Was absent for four spans totalling about 30 s. Now on screen from 3.1 s to the end, docked at (1824, 54) exactly as CRITIQUE5 prescribed. But the dock is passive for about 28 s (my M3). |
| **M3. Kick return: completed ring must not reset** | **Fixed.** | The quiz moved to 41 to 49. At f1468 to f1475 the nine segments merge into one full stroke, the centre dot fills, and the stroke winds back to 61.9 percent while the count runs (f1476 to f1489). No empty grey ring, no ghost digits. Residual: opposite directions of ring and count (P5), dot over digits (M2). 59.0 is now a clean hard cut to the calculator. |
| **M4. Drop and final hit need a picture event on the hit frame** | **Partly fixed.** | Timing is fixed: ring, arc and count start on f330 (was dim ring, arc at f333); star turns blue on f2355 exactly with a ripple, and the blue star stays on the end card (was all white). Scale is not: both are still among the smallest picture changes at any cut (my M4), and the text still leads the hit by 5 frames. |
| **M5. Long footage passages play as screen recording** | **Partly fixed.** | Planet DDS: the 4.9 s continuous scroll is replaced by three rests joined by blurred 15-frame whips, so it is readable now; but each rest is a frozen 3.5 s still (my M3). Explorer: pillar stays alive behind it, labels are 15 px (were 8 to 10), cursor shows only before clicks, frozen pre-finale hold is gone; still four views, and the entry now has the background flash (my M1). |

CRITIQUE5 polish items, briefly: P2 (dot behind the digits) **still present and now in three places**; P3 (search does not find the dot) **fixed**; P4 (dot from nothing at the profit card) **fixed**, it arrives from the map iris; P5 (calculator arrives cropped) **still present**, shorter (4 frames); P9 (unblurred whips) **fixed**; P10 (parked cursor) **mostly fixed**, one stray at 49.1; P11 ("five" against "nine") **still present**; P12 ("Or" with no alternative) **fixed**; P1 (static site hero) **still present**; P13 (holds on a landed number) **still present** as the frozen plates.

## Summary

The rebuild did what the last round asked. The dot is introduced by 3.2 s, confirmed by 10 s, never leaves, drives every section change, and ends as the blue star; a first-time viewer can now say what the film is about. What is left is one render glitch (68.7), one known collision that turns out to happen three times, a hero that spends a third of the film parked on a corner of frozen plates, and two big hits that land small. All four are Remotion-level changes on the kick grid with no new footage. **ITERATE.**
