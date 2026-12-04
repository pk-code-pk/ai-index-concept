# CRITIQUE 5: ciridae-launch.mp4 (round 4, "You are one dot.")

Independent cold read. Source `demo/ciridae-launch.mp4`, copied to `video/out/critic5/round4.mp4` and only the copy was touched. 83.2 s, 2496 frames, 1920x1080, 30 fps, H.264 6.0 Mbps, AAC 48 kHz stereo.
Working files in `video/out/critic5/`: `sheets/` (11 contact sheets, every 0.5 s, all read), `strips/` (24 frame strips), `full/` (stills), `scan.py`, `scroll.py`, `scan.npy`.

Frame numbers are zero based; time = frame / 30. Scores below were written before CRITIQUE4.md and TREATMENT.md were opened.

## Method

- 166 frames at 0.5 s as contact sheets.
- 12 consecutive frames across every cut and transition at 640x360 per frame; 24 frames across each of the nine dot handoffs.
- Every-frame scan at 960x540: frame difference (duplicates, static holds, cuts), mean and max luma (blank plates), and a blue-pixel tracker (count, centroid, spread) used to log exactly when the dot or its stand-in is on screen.
- Per-frame vertical shift in all scroll passages at full resolution.
- Audio: mono 48 kHz, 5 ms RMS envelope, onset = sample of steepest rise, time = sample_index / 48000.
- Banding: judged from full-resolution stills only; my shadow-stretch test clipped and proved nothing. No bands visible at normal levels. Not measured further.

## Scores

| Area | Score |
|---|---|
| Hook | 7.5 |
| Story clarity | 7.5 |
| Transitions | 8.0 |
| Motion smoothness | 8.5 |
| Typography | 8.0 |
| Footage presentation | 7.0 |
| Music fit | 8.0 |
| Ending | 7.5 |
| Originality | 8.0 |
| **Overall** | **8.0** |

**Verdict: ITERATE.** Five must-fix items.

## Does the dot idea land?

**No, not for a first-time viewer.** It is a real idea and the transitions built on it are the best new thing in the cut, but the thread is something the builder knows about, not something the film teaches. Three reasons, in order of weight.

1. **It is never introduced.** The dot first shows at f97 (3.23 s) as a 13 to 14 px disc (about 33 px of area at half resolution, 0.7 percent of frame width) at (1517, 517). At that moment the eye is on the headline building top left ("5,947 investor-backed companies. One is yours.") and on 5,946 moving particles. Nothing points at the dot: no locator ring, no scale pulse, no camera move toward it, and the word "One" is not tied to it. Worse, from 5.0 s the cloud takes four colours and the dot sits 30 to 40 px off the edge of the blue quadrant, so it reads as a stray blue-quadrant company, not as "you". From 4.5 to 10.5 s it does not move at all (centroid fixed at 1517, 517 for 180 frames).
2. **It is off screen, or replaced by something that is not obviously it, for about 36 percent of the film.** Tracker log:

| Span | Dot state |
|---|---|
| 0.0 to 3.2 | absent (logo, site hero) |
| 3.2 to 10.5 | 14 px dot, static, right of centre |
| 10.5 to 11.1 | button outline slides over it and becomes a ring |
| 11.1 to 18.0 | score ring (dot itself vanishes under the digits at f334 to f336) |
| **18.0 to 24.3** | **absent, 6.3 s** (ratings scroll) |
| 24.3 to 26.8 | the site's own map dot, with a ping ring at 24.5 |
| 26.8 to 31.0 | flies to the Field services radio and becomes the radio fill |
| **31.1 to 41.0** | **absent, 9.9 s.** The only blue on screen is the Rollins score ring (37.0 to 38.4), which is a different company |
| 41.0 to 44.9 | dot beside the $ count, growing 8 to 30 px |
| **44.9 to 51.0** | **absent, 6.1 s** (dot fades out f1346 to f1348, calculator footage) |
| 51.0 to 59.0 | 14 px hollow dot in the centre of the nine-segment ring |
| 59.0 to 60.8 | the site's score ring |
| **60.8 to 61.3** | absent |
| 61.3 to 66.6 | map dot, then loose in the cloud |
| 66.7 to 69.0 | locator ring on the explorer map |
| **69.0 to 76.4** | **absent, 7.4 s** (Sectors, Firms, AI score views) |
| 76.5 to 78.4 | locator, then flies to the top star |
| 78.4 to end | gone. The end card has no blue in it at all |

   Four gaps total about 30 s. Each time the dot returns it comes back as a different thing in a different place (ring, map marker, radio button, bullet beside a dollar figure, hollow centre), with nothing carried across the gap. A viewer who did not catch it at 3.2 s has no chance to pick it up at 41.0 s.
3. **Its transformations are quiet.** The good handoffs (map dot to radio at f812 to f830; iris closing on the map dot at f804 to f807) are 14 px objects moving for half a second under a headline that is building at the same time.

What it does achieve: every section change is now an iris through a point instead of a dip to an empty stage, the quiz ring is far better than pills, and the last shot has an agent. So the idea currently works as a transition system and as decoration. It does not yet work as a story, and it is not yet the thing someone would describe after one viewing. They would describe "a dark dashboard film with coloured dots", which is what the previous cut was.

## Audio and sync

- Kicks on the 0.5 s grid from 11.0: 136 of 136 grid points carry a transient. Kick thins out 55.0 to 58.5 (low band falls about 4 dB), returns at 59.0, final hit 78.5 is the loudest event (RMS minus 13 dB against minus 19 dB typical). Tail to silence by 83.0. No clipping (peak 0.66).
- Drop: steepest rise at sample 527377 / 48000 = 10.987 s (0.4 frames early).
- Kick return: sample 2832573 / 48000 = 59.012 s (0.4 frames late).
- Final hit: sample 3767031 / 48000 = 78.480 s (0.6 frames early).

Picture offsets against the grid (negative = picture early):

| Grid | Picture event | Frame | Offset |
|---|---|---|---|
| 3.0 (no kick yet) | logo starts shedding | f92 | +2 |
| 7.0 | search bar and "Find yours." | f210 | 0 |
| 11.0 drop | ring closed, dim; blue arc and count start | f330; arc f333 | 0; +3 |
| 13.0 | iris opens the Planet DDS plate | f390 | 0 |
| 16.0 | scroll starts | f482 | +2 |
| 24.5 | map locator ping | f735 | 0 |
| 27.0 | iris closes f804 to f807; form appears | f810 | 0 |
| 31.0 | iris into field services page | f929 to f934 | -1 to +4 |
| 37.0 | hard cut to Rollins | f1109 | -1 |
| 41.0 | $ card | f1230 | 0 |
| 45.0 | $565K match cut | f1349 | -1 |
| 51.0 | nine-segment ring | f1527 to f1530 | -3 to 0 |
| 53.0 | question panel | f1594 | +4 |
| 55.0 to 58.5 | ring segments | f1650 + 15k | 0 |
| 55.0 to 58.5 | question crossfades | f1657 + 15k | +7 |
| 59.0 kick return | panel drops, result plate irises in | f1769 to f1772 | -1 to +2 |
| 63.0 | map loosens to cloud | f1894 | +4 |
| 69, 71, 73, 75 | explorer views | f2070, f2130, f2190, f2250 | 0 |
| 77.0 | explorer folds to logo | f2310 to f2313 | 0 to +3 |
| 78.5 final hit | dot reaches the star f2351 to f2352; text fades f2352 to f2356 | | -3; -3 to +1 |

Do the three key hits carry picture?

- **Drop (11.0): weakly.** f330 is a dark grey ring with a 14 px dot in it, the dimmest frame of the passage. The white outline was at full brightness at f323 to f324 and has faded. The arc starts 3 frames after the hit. The loudest change in the track lands on almost nothing.
- **Kick return (59.0): yes, but the picture contradicts itself.** See M3.
- **Final hit (78.5): softly.** The dot disappears into the star 3 frames early and nothing happens on f2355 itself except a text fade reaching full. No flash, no scale, no colour event. The whole film is supposedly building to this landing.

## Frame scans

- **Duplicates:** none inside motion. Only f2494 to f2495 (black tail).
- **Blank plates:** none mid-film. The iris transitions leave no empty frames (the four near-blank dip frames of the previous cut are gone).
- **Static holds (explorer, cursor parked):** 67.77 to 68.23, 68.67 to 68.93, 70.17 to 70.93, 72.60 to 72.93, 74.77 to 74.93, 76.17 to 76.97 (25 frames, fully frozen, immediately before the finale).
- **Other holds with nothing moving:** 13.2 to 16.1 (score landed, 2.9 s), 43.0 to 44.8 ($565K landed, 1.8 s), 31.2 to 33.0, 35.9 to 36.9.
- **Scroll evenness:** all scrolls are eased with no stutter. Steps alternate by 1 to 2 px at speed (18, 20, 18, 20) from source-pixel scaling; not visible. Peak speeds: 20 px/frame (16.1 to 21.0), 36 (21.6 to 23.0), 63 (23.6 to 24.8), 20 (33.0 to 34.8), 54 (38.0 to 39.5), 73 (60.5 to 61.5). No motion blur on any of them.
- **Sliced text at rest:** "How this is calculated" cut by the plate bottom, 45.5 to 50.8 (still f1420); footnote "times your revenue. Read them as..." cut by the plate bottom, 34.8 to 36.9 (still f1050); fifth quiz option cut by the panel bottom on several questions (f1658 onward). All three have a soft fade so they read as intended overflow, but the first is on screen for 5 s directly under the three rows the viewer is reading.
- **Legibility:** plates at rest are comfortably readable (body copy 24 to 30 px). The explorer is the exception: tab labels about 16 px, sector and firm labels under the bubbles about 8 to 10 px on screen, unreadable.

## Transitions and handoffs, one by one

1. **Logo sheds into dots (f92 to f110).** Good. The dot appears at f97 already separate and already blue, so it does not visibly "leave the logo"; it is just there.
2. **Cloud to grid to colour (4.3 to 5.3).** Still the best visual in the film.
3. **Search bar over the grid (f209 to f215).** Bar fades in over the lit colour grid for 4 frames before the grid dims. Slightly busy, acceptable.
4. **Button outline to ring (f314 to f330).** Good idea, well eased. But the search does not "find" the dot: typing happens on the left for 3.5 s while the dot sits untouched 100 px right of the button, then the button's outline slides over to it. Cause and effect are not shown.
5. **Dot under the count (f333 to f336).** The dot grows to about 20 px and sits behind the rolling digits ("14.8" with a blue blob in the decimal) for 3 frames before it vanishes. Small collision.
6. **Ring to Planet DDS plate (f390 to f395).** Iris from the ring, 6 frames. Clean, ring stays registered.
7. **Map dot to form radio (f804 to f830).** The best handoff in the cut. Iris closes on the map dot, plate drops, the dot crosses the frame, hollows, and lands as the Field services radio at f829.
8. **Form to field services page (f929 to f934).** Iris opens from the radio. Clean.
9. **Rollins page to $ card (f1220 to f1230).** Iris closes on an arbitrary point in body text, and a new dot fades up beside the dollar sign. The dot comes from nowhere.
10. **$565K match cut (f1346 to f1362).** Still clean, but the dot is faded out over f1346 to f1348 to make it work. The film deletes its hero on its best cut. The footage then arrives cropped and pans for 12 frames with half-lines of text at the left and top edges.
11. **Calculator to nine-segment ring (f1522 to f1530).** Iris closes into the ring centre. Good.
12. **Quiz to result (f1769 to f1784).** See M3.
13. **Map to cloud to grid (f1894 to f1960).** Good, dot visibly drops back toward its place.
14. **Grid to explorer (f1992 to f2003).** Registration is good. Plate goes from the pillar to pure black.
15. **Explorer to logo (f2313 to f2352).** Good. Coloured dots fold into the four stars and drain to white; the blue dot holds, then travels about 500 px to the top star over f2338 to f2352.

## Story for a first-time viewer

Lands: 5,947 companies are scored; type yours and get a score with ratings behind it; if you are not listed, see public companies like you; a dollar figure for what AI could add; nine questions as another route; the whole index is browsable; talk to Ciridae.

Does not land:

- That the blue dot is the viewer, and that it is the same object from start to finish.
- "Or answer nine questions." at 51.0 follows the profit beat, so "Or" has no alternative to attach to.
- The Rollins page (37.0 to 40.8): after "companies like yours" the film opens one public company. A new viewer cannot say why.
- The field services page says "It becomes about you once you answer five questions" (31.1 to 33.0); the headline 18 s later says nine.
- The four colours are not named until 66.7 s.

Dead time: 0.5 to 3.0 (static site hero), 13.2 to 16.1, 43.0 to 44.8, 67.0 to 69.0 and 76.2 to 77.0 (explorer with a parked cursor).

First 5 s: fade up, logo assembles in 0.3 s, then the real site hero sits full frame for 2.5 s with body copy at about 10 px and a footer line at about 8 px. The film starts at 3.07 s. From there to 7.0 is strong.

End card: logo, "Talk to Ciridae.", `ai-index-concept.vercel.app`. Text full at f2356, URL by about f2366, held to 82.7, picture and audio end together. Clean, well spaced, URL legible. It is also identical to the end card of a film with no dot in it: all white, nothing left of the hero.

## Taste

Launch-film grade for about 35 s (3 to 13, 24.3 to 31, 41 to 45, 51 to 59, 61.5 to 66.5, 77 to 83). Tidy screen recording for the rest, most clearly 16 to 24.3 and 66.7 to 77. The transitions are now at the level of the references. The holds are not: every footage rest is a locked-off page.

Three moments that most undercut it:

1. **59.0 to 59.5.** After eight seconds of filling a ring to a complete blue circle, the kick returns and the ring is replaced by an empty grey one that starts filling again, with ghosted rolling digits inside (f1770 to f1776). The payoff frame of the breakdown looks like a reset.
2. **66.7 to 77.0.** Ten seconds of unframed, dim, full-page explorer with a large arrow cursor parked at about (1760, 270), 8 px labels, six frozen holds, and no dot for 7.4 of those seconds. This sits directly before the finale that depends on the viewer still caring about the dot.
3. **16.1 to 24.3.** Eight seconds of scroll with two half-second rests. Nothing is readable and the dot is gone.

(Fourth: the drop at 11.0 on a dim ring.)

Best moments:

1. **3.07 to 7.0.** Logo to cloud to coloured grid.
2. **26.8 to 27.7.** The map dot crossing the frame to become the radio button. This is the one place the "one dot" idea is actually felt, and it shows what the whole film could be.

## MUST FIX

**M1. Introduce the dot so that nobody can miss it (3.2 to 7.0).**
Evidence: 14 px, static at (1517, 517) for 180 frames, no pointer to it, adjacent to the blue quadrant.
Fix (Remotion): in `HeroDot`, start radius at 5 px at f97, spring to 16 px by f120, settle at 11 px. Add a thin white locator ring (SVG circle, r 60 to 22, opacity 0 to 1 to 0.6) that closes on it on the same frames the words "One is yours." rise (f108 to f125); the film already uses this ring at 24.5 and 67.0, so it becomes the dot's signature. Put a 4 percent `scale` push on the dot canvas with `transformOrigin` at the dot, 4.5 to 7.0. Move the dot's rest position clear of the blue quadrant (at least 120 px of empty space around it) or keep the blue quadrant dots at 60 percent until 7.0. No caption needed.

**M2. Keep the dot (or its locator) on screen during footage plates.**
Evidence: absent 18.0 to 24.3, 31.1 to 41.0, 44.9 to 51.0, 69.0 to 76.4; about 30 s.
Fix: give `HeroDot` a "docked" keyframe for every plate instead of opacity 0. Simplest consistent rule: when a plate is up, the dot rides the plate's top-right corner on the 1 px border (plate corner is about (1824, 54)), 10 px, with the border drawn as a hairline that passes through it; when the plate leaves, the dot leaves from that position. Specific spots:
- 18.0 to 24.3: as the score ring scrolls off the top (f530 to f540), shrink the ring into the docked dot instead of letting it leave; at f725 fly it from the dock onto the site's map dot before the ping at f735.
- 31.1 to 41.0: iris already opens from the radio; keep the dot and dock it. Do not let the Rollins ring be the only blue: either desaturate that ring to white for this plate with a `mix-blend` mask, or cut Rollins (see M5).
- 44.9 to 51.0: do not fade the dot at f1346. Let it slide from beside the graphic "$" to the dock over f1349 to f1360 while the footage pulls back, then drop from the dock into the ring centre at f1526.
- 69.0 to 76.4: either supply the hero index a position in each explorer view and move the locator with the regroup (treatment section 4 asks for this), or dock the dot beside the view switcher and return it to the map at f2291. Do not leave it out.

**M3. Kick return (59.0): the completed ring must not reset.**
Evidence: f1768 full blue nine-segment ring; f1770 to f1772 the nine-segment ring dims over the site's own ring, which restarts at about 5 percent with ghosted digits; fills to 62 percent by about f1790.
Fix: keep the graphic ring on top through f1769 to f1790. On f1770 (the kick) pulse it (stroke width 1.0 to 1.35 to 1.0 over 6 frames, or a 3 frame white flash on the stroke), merge the nine segments into one stroke, then animate `strokeDashoffset` from 100 percent back to 61.9 percent over 15 frames while a clean graphic count runs to 61.9 inside it. Fill the hollow centre dot solid blue on f1770. Crossfade to the site's ring only once both read 61.9 (about f1795). The ghosted site digits are then never seen.

**M4. Drop (11.0) and final hit (78.5) need a picture event on the hit frame.**
Evidence: f330 is a dim grey ring, arc starts f333; at 78.5 the dot is already absorbed at f2352 and only a text fade completes.
Fix, drop: shift the outline-to-ring morph 6 frames later so the ring is closed and white at f330; on f330 flash the dot (radius 7 to 14 to 9 over 5 frames) and start the blue arc and count on f330, not f333. Fix, final hit: time the dot's flight to arrive at the top star on f2355 exactly; on f2355 turn the top star blue for 2 frames and scale the whole logo 1.00 to 1.04 to 1.00 over 8 frames, text at opacity 1 on the same frame. Then leave a trace of the hero on the end card: a 6 px blue point at the centre of the top star (or the full stop of "Talk to Ciridae." in blue) held to the fade. The card still carries `ai-index-concept.vercel.app`.

**M5. The two long footage passages still play as screen recording (16.1 to 24.3 and 66.7 to 77.0).**
Evidence: scroll runs f482 to f628 without a rest (4.9 s), rests of 17 and 15 frames, then a 63 px/frame move; explorer is unframed on pure black, 8 px labels, parked cursor, six frozen holds.
Fix, Planet DDS: same duration, three stops of at least 1.2 s (durability rows, map heading, map) with 12 to 14 frame moves between them; drop the opportunity stop. Fix, explorer: put it in the same plate as every other page so the pillar stays alive, crop to the chart at about 1.3 times so bubble labels reach 12 px or more, hide the cursor except for the 10 frames before each tab click, and cut one of the four views so the passage is 8 s; give the saved 2 s to the finale so the dot's flight (now 14 frames) can run about 30.

## POLISH

P1. **0.5 to 3.0, static site hero with 8 to 10 px copy.** Crop to the headline, logo and pillar, or shorten to 1.5 s and start shedding on 2.0. The bottom-left footer line is a small caption on footage in all but name.

P2. **f333 to f336, dot behind rolling digits.** Fade the dot's fill into the arc start point (top of ring) instead of growing it under the number.

P3. **7.0 to 10.5, search does not find the dot.** As "Planet DDS" completes (f300), pulse the dot once, or draw the locator ring on it, before the button outline travels. Then the outline has a reason to go there.

P4. **40.8, dot appears from nothing beside the dollar sign.** Solved by M2 (it arrives from the dock). Also centre the iris-close on the docked dot, not on body text.

P5. **f1349 to f1362, calculator arrives cropped with half-lines at the edges for 12 frames.** Mask the plate's left column until the pull-back completes, or start the pull-back from a crop that contains only the right card.

P6. **Sliced lines at plate bottoms:** "How this is calculated" (45.5 to 50.8) and the comparables footnote (34.8 to 36.9). Nudge each rest 40 px so the plate ends on a divider.

P7. **Quiz panel:** fifth option cut by the panel bottom on several questions. Scale the panel content to 0.94 or extend the panel 40 px.

P8. **51.0 to 59.0, hollow dot in the ring is 14 px in a 300 px ring.** Raise to 22 to 24 px and fill it one ninth per answer (a pie, or opacity 0.11 steps) so the dot, not only the ring, is what the answers build.

P9. **Unblurred whip scrolls:** 63 px/frame at 24.2, 54 at 38.7, 73 at 61.0. Add directional blur above 35 px/frame or cap the speed.

P10. **Cursor:** large arrow at 36.2 to 37.0, 46.0 to 50.0, 54.0 to 59.5, 66.7 to 76.9. Hide when it is not about to act. It jumps position across the 36.97 cut.

P11. **Copy conflict:** "answer five questions" on the field services page against "nine questions" in the headline. Crop it out or fix the site.

P12. **"Or answer nine questions."** Reword so it does not open with "Or" while it follows the profit beat (for example "No match? Answer nine questions."), or move the quiz ahead of profit.

P13. **13.2 to 16.1 and 43.0 to 44.8, holds on a landed number.** Add a 1.00 to 1.03 push on the plate or card, or trim each by 0.5 s (kept on the grid).

P14. **76.17 to 76.97, 25 frozen frames before the finale.** Start the fold on 76.5 or keep the locator ring breathing.

P15. **Explorer handoff (f1992 to f2003):** plate falls to pure black. Covered by M5 if the explorer goes in a plate.

## After reading CRITIQUE4.md and TREATMENT.md

### (a) Better or worse than 7.9?

**Slightly better: 8.0.** What improved: the four dip-through-plate dissolves that CRITIQUE4 flagged (its P4) are now motivated irises through a point, with no blank frames; the map dot to radio handoff is new and excellent; the nine-segment ring replaces the pills and the mismatched two-segment progress bar (its P10); the ending has an agent in it. What did not improve: all four of CRITIQUE4's must-fix items are still in the cut (see b). What got worse: the kick return, which CRITIQUE4 scored as a clean hard cut, now shows a full ring being replaced by an empty one; the $565K match cut now costs the hero its only large appearance; the hook lost its explanatory line ("Ciridae scored 5,947 investor-backed companies on AI." is now "5,947 investor-backed companies. One is yours.", which is better copy but depends on a dot nobody is shown). The cut traded an idea that read instantly (every company is a dot) for a stricter one (you are one of them) and has not yet paid for it on screen. Net gain is one tenth, and it is all in the transitions.

### (b) CRITIQUE4's four must-fix items

| # | Item | Status |
|---|---|---|
| M1 | Explorer plays as raw screen recording (66.5 to 77.0) | **Still applies.** Still unframed on pure black, cursor still parked at about (1760, 270), frozen holds still there. Only change: a locator ring on the Map view at 67.0 to 69.0 and 76.5 to 77.0. My M5. |
| M2 | Drop lands on the dimmest frame (f330) | **Still applies.** f330 is a dim ring with a small dot; arc now starts 3 frames late as well. My M4. |
| M3 | Planet DDS page never rests (16.5 to 24.7) | **Still applies, unchanged.** Rests are still 17 and 15 frames; first move is 4.9 s continuous. My M5. |
| M4 | Story order: money splits the three ways in; CTA follows browsing | **Still applies.** Headline order is identical and Rollins is still there. The dot's flight softens the CTA problem a little because the last beat is now about "you". My P12, and the Rollins cut suggested in M2. |

All four remain.

### (c) Where execution falls short of the treatment

| Treatment | In the cut |
|---|---|
| "The film never loses it." | Lost four times, about 30 s. |
| 3.0 to 5.0: "Blue dot holds centre while the rest scatter" | Dot is at (1517, 517), 560 px right of centre, 14 px, and the cloud does not scatter around it. |
| 5.0 to 7.0: "Constant 4 percent push toward the blue dot" | No push. Frame is locked; dot centroid does not move by one pixel for 6 s. |
| 0.0 to 3.0: "No text" | Full site hero with body copy and footer. |
| 10.5 to 11.0: "Pill collapses onto the dot" | Done (button outline). Search field just fades. |
| 11.0: "dot opens into 83.1", count on the kick | Dot hides behind the digits; arc starts f333. |
| 31.0 to 35.0: three dots leave the cloud and dock beside the hollow dot, one per kick | Not built. Replaced by 10 s of footage with no dot. This is the largest missing piece. |
| 35.0 to 39.0: each dot unfolds into its row | Not built. |
| 39.0 to 45.0: dot radius grows with the count | Done (8 to 30 px), then the dot is faded out for the match cut. |
| 49.0 to 59.0: quiz at 0.8 scale left, ring right, a segment per hit | Done. |
| 59.0: "Ring closes, dot fills blue, 61.9" | Ring closes, then resets. |
| 67.0 to 77.0: "Locator ring tracks our dot through each regroup" | Map view only (the treatment's own fallback). |
| 78.5: "Dot lands, turns white, logo solid", arriving at frame 2355 | Lands f2352, no event on the hit, no trace afterwards. |
| Change 4: `Camera` wrapper, 1.0 to 1.04 on every hold, crops of 1.5 to 2.5 times | Not present. Every footage hold is locked off. |
| Remove: constant scroll 20.0 to 24.5; nav on plates | Scroll still there. Nav appears to be cropped. |

The three most valuable things to do so the thread truly lands:

1. **Teach it in the first four seconds (my M1).** Bigger, ringed, the camera moving toward it, and tied to the word "One". If the viewer has not been told by 5.0 s that this dot is them, nothing later can repair it. One second of work on screen, and it changes how every later beat reads.
2. **Never let it leave: dock it on the plate during footage and track or dock it in the explorer (my M2).** A persistent 10 px blue point on the plate border, which every iris opens from and closes to, turns four disappearances into one continuous object. Build the treatment's "three dots dock beside yours" beat at 31 to 35 if there is time; it would replace the weakest footage (field services stats and the Rollins detour) with the idea itself.
3. **Pay it off on the three hits (my M3 and M4).** Drop: the dot flashes and the ring starts on f330. Kick return: the ring the viewer built stays built and the dot fills. Final hit: the dot lands on f2355 with a visible event, and a point of blue survives on the end card. Right now the thread's three strongest musical moments are its three weakest pictures.

## Summary

Smoother and more of a piece than the previous cut, with no duplicate frames, no blank plates, clean eased scrolls and cuts within a few frames of the grid. But the single idea the cut was rebuilt around is not perceivable on a first viewing: the dot is 14 px, never introduced, missing for about 30 s, and its landing is not marked. Until M1 and M2 are done the dot is a transition device, not the story. **ITERATE.**
