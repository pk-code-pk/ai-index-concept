# CRITIQUE 4: ciridae-launch-CHECKPOINT-round3.mp4

Independent cold read. File: `demo/checkpoint/ciridae-launch-CHECKPOINT-round3.mp4`, 83.2 s (2496 frames), 1920x1080, 30 fps, H.264 5.0 Mbps, AAC 48 kHz stereo.
Working files: `video/out/critic4/` (contact sheets in `sheets/`, frame strips in `strips/`, stills in `full/`, scripts `scan.py`, `scroll.py`, `audio2.py`).

Frame numbers are zero-based; time = frame / 30.

## Method

- 166 frames at 0.5 s as nine contact sheets, all read. (The fps filter picks frames up to 0.25 s off the label, so all timings below come from the frame strips, not the sheets.)
- 22 frame strips of 12 or 24 frames across every cut, dissolve and designed transformation.
- 19 full-resolution stills for legibility, padding and sliced text.
- Every-frame scan at 320x180 for cuts, exact duplicates, dark plates and static holds.
- Per-frame vertical shift measured in the four scroll passages.
- Audio: low-passed (100 Hz) envelope, onset time = sample_index / sample_rate.

## Scores

| Area | Score |
|---|---|
| Hook | 8.0 |
| Story clarity | 7.5 |
| Transitions | 8.0 |
| Motion smoothness | 8.0 |
| Typography | 8.0 |
| Footage presentation | 7.0 |
| Music fit | 8.0 |
| Ending | 8.0 |
| Originality (one memorable idea) | 8.5 |
| **Overall** | **7.9** |

**Verdict: ITERATE.** Four must-fix items. The graphic passages are launch-film quality; the footage passages (about 50 of 83 s) still read as a tidy screen recording in three places.

## Audio and sync (verified)

- Kick grid confirmed: first kick 10.991 s, then every 0.5 s (120 BPM). Measured onsets sit 3 to 10 ms ahead of the exact grid, which is the rise time of the envelope detector, not drift. So the grid is 11.0, 11.5, 12.0 and so on.
- Kick drops out after 54.5. Only an off-beat element at x.36 s plays through 55.36, 56.36, 57.36, 58.36.
- Kick returns at 58.991 (59.0). Then mostly on whole seconds with some half-second hits.
- Final hit at 78.491 (78.5), by far the largest low-end transient (0.90 of scale against about 0.5 for a normal kick). Tail decays to silence by about 82.5.
- Loudness is flat from 11 to 54 s (per-second RMS 3400 to 3850). One break is the only arrangement change in 67 s of beat.

Picture event offsets against the nearest kick (negative = picture early):

| Kick | Picture event | Frame | Offset |
|---|---|---|---|
| 11.0 (drop) | Score count starts at 0.0 | f330 | 0 |
| 11.0 (drop) | White ring at full brightness | f322 to f324 | -7 |
| 15.0 | Iris from ring opens the result page | f450 to f453 | 0 to +3 |
| 27.0 | "Not listed" form appears | f808 | -2 |
| 31.0 | Field services page appears | f930 to f932 | 0 to +2 |
| 37.0 | Hard cut to Rollins | f1109 | -1 |
| 41.0 | $ card appears | f1228 | -2 |
| 45.0 | $565K match cut onto footage | f1349 | -1 |
| 51.0 | Nine pills appear | f1528 | -2 |
| 53.0 | Question page appears | f1590 to f1592 | 0 to +2 |
| 55.0 to 58.5 | Answer clicks | f1649 and every 15 after | -1 |
| 55.0 to 58.5 | Question flips | f1657, f1687, f1702 ... | +7 |
| 59.0 (kick return) | Hard cut to "Your company" result | f1769 | -1 |
| 63.0 | Chart dissolves to loose dots | f1892 to f1904 | +2 to +14 |
| 66.5 | Dots crossfade to real explorer | f1984 to f2000 | soft, ends +5 |
| 69, 71, 73, 75 | Explorer mode morphs start | f2067, f2127, f2187, f2247 | -3 each |
| 77.0 | Explorer dissolves to dots | f2306 to f2308 | -3 |
| 78.5 (final hit) | "Talk to Ciridae." reaches full opacity | f2354 | -1 |
| 78.5 (final hit) | Logo finished turning white | f2344 | -11 |

Does each key moment carry a picture event?

- **Drop (11.0): weakly.** The count does start on the exact frame, but f330 is the dimmest frame of the whole passage: a dark grey ring with a grey "0.0". The bright white ring peaked 7 frames earlier and has already faded. The loudest change in the track lands on the quietest picture.
- **Kick return (59.0): yes.** Hard cut to the self-assessed result, 1 frame early. Good.
- **Final hit (78.5): yes, softly.** The CTA text finishes its 5-frame fade on the hit. The logo, which is the bigger shape, completed 11 frames before.

## Frame scans

- **Duplicate frames:** none inside any motion. All exact-duplicate runs are static holds: 21.07 to 21.47 (scroll rest), and the explorer holds at 67.0 to 68.07, 70.07 to 70.87, 72.17 to 72.87, 74.07 to 74.87, 76.07 to 76.9.
- **Blank or near-blank plates:** f0 (black, correct fade-in start), f807 (26.90), f928 to f929 (30.93 to 30.97), f1227 (40.90), f1527 (50.90). One or two frames each inside four dip-through-plate dissolves. Not visible as a flash, but they mark the four places where nothing is carried across.
- **Longest static hold:** 66.97 to 68.40 (1.47 s), explorer with cursor parked. Others: 43.27 to 44.77 (1.53 s, $565K landed), 14.03 to 14.77 (83.1 landed), 39.40 to 40.67.
- **Scroll evenness:** all four scrolls are cleanly eased with no stutter. Step sizes alternate by 1 to 2 px (17, 19, 17, 19) because the capture moves in whole source pixels and is scaled about 1.57x; invisible in motion. Peak speeds: 19 px/frame (17.5 to 19.5), 33 (21.6 to 22.9), 58 (23.6 to 24.7), 17 (33.0 to 34.5), 50 (38.0 to 39.3), 67 (60.5 to 61.4). Nothing has motion blur.
- **Banding:** the dark plate has no grain. A 6x shadow stretch of the end card shows single-code-value contour plateaus tens of pixels wide. At 5 Mbps this is at risk of showing as slow crawling bands on a good display during the 4.7 s end card. Not confirmed visible at normal levels.
- **Sliced text at rest:** none in graphics. In footage, the panel bottom uses a soft fade so "How this is calculated" (45.2 to 50.7) and the comparables footnote (35.0 to 36.9) are half faded, which reads as intended.

## The designed transformations

1. **Logo into dots (f84 to f100, 2.80 to 3.33).** Works. The mark sparkles, sheds particles down and right, the hero page blurs away underneath. 16 frames, no pop.
2. **Dots into grid into colours (4.3 to 5.5).** Works and is the best single idea: the cloud snaps to a lattice and takes the four quadrant colours.
3. **Dots into search pill (f176 to f208, 5.87 to 6.93).** Works. Colours drain, the cloud flattens into a capsule outline, the outline sharpens into the real input, placeholder and button fade in at f212 to f216.
4. **Pill into ring into result page (f306 to f330, then f450 to f454).** First half works: field fades, the button outline rounds into a circle over 14 frames. Second half is too fast: the iris that opens the page from the ring runs 4 frames (f450 to f453). It reads as a cut with a circular artefact.
5. **Graphic $565K onto footage $565K (f1347 to f1357, 44.90 to 45.23).** Works and is the cleanest cut in the film. Card and caption drop away leaving the bare number for one frame, the footage arrives zoomed so its number sits exactly on top, then pulls back over 8 frames.
6. **Pills into bars into question page (f1576 to f1592).** Works as motion. The nine dashes land on a progress bar that has two segments, not nine, so the final match is approximate.
7. **Result chart dots into index cloud (f1892 to f1912, 63.07 to 63.73).** Works. Axes and panel fade, the dots stay registered and then loosen.
8. **Dots into the real explorer (f1984 to f2000, 66.13 to 66.67).** Half works. Registration is good, but it is a crossfade, the dots get smaller and dimmer, and the plate drops to pure black (mean luma 22 down to 3).
9. **Chart into logo (f2306 to f2344, 76.87 to 78.13).** Works. Chrome fades, coloured dots fold into the four stars, colour drains to white. A true bookend to the opening.

Six of nine are good, two are compromised, one is a crossfade.

## Story for a first-time viewer

What lands: there is an index of 5,947 companies; you type your company and get a score out of 100 with ratings behind it; if you are not in it you can see public companies like yours; there is a dollar estimate; there is a nine-question self-assessment; the whole index is browsable; talk to Ciridae.

What does not land:

- **"Or answer nine questions." (51.0)** follows the profit beat, so "Or" has nothing to be the alternative to. The three ways in are split by the money.
- **The Rollins detour (37.0 to 40.7).** After "companies like yours" the film clicks into one public company and scrolls its evidence. A new viewer cannot tell why this company matters to them. 3.7 s.
- **The CTA follows a chart tour, not the money.** The last personal moment is at 59 to 63 s. Then 14 s of index browsing. "Talk to Ciridae." arrives after the least personal passage.
- **Dot colours mean nothing until 66.6 s**, when the explorer legend first names Star, Fortress, Hail Mary, Cooked.
- **On-screen copy conflict:** the field services page (31.1 to 33.0) says "It becomes about you once you answer five questions." The headline 18 s later says nine.

Dead time: 13.0 to 15.0 (score landed, nothing moves), 43.0 to 44.9 ($565K landed, nothing moves), 66.97 to 68.40 (explorer, parked cursor), 0.9 to 2.8 (static site hero).

First 5 s: fade from black, logo assembles in 0.67 s, the real site hero sits full frame until 2.8 s, logo bursts into dots, "Ciridae scored 5,947 investor-backed companies on AI." is readable by 3.3 s, dots take colour at 5.0 s. Strong from 2.8 s. The first 2.8 s is a still web page with a 12 px "Concept page, not an official Ciridae property" line bottom left.

End card: logo, "Talk to Ciridae.", `ai-index-concept.vercel.app`. Text complete at 78.47, URL at 78.93, held to 82.70, 12-frame fade to black. 3.8 s of readable URL. Clean and well spaced.

## Taste

A launch film for about 32 s (0 to 15, 26.7 to 31, 40.9 to 45, 50.9 to 53, 63 to 66.5, 77 to 83) and a tidy screen recording for most of the other 50 s. The graphic passages have a real idea: every company is a dot, the logo is made of them, and they keep re-forming into the next thing you need. The footage passages are well framed in a panel but are mostly scrolling, a large arrow cursor, and tab clicks.

Three moments that most undercut it:

1. **66.5 to 68.4.** The best build-up in the film (cloud takes colour under "The whole index, open to explore.") resolves into a dimmer, smaller, pure black page with a cursor parked in empty space for a second and a half.
2. **16.5 to 24.7.** Eight seconds of the Planet DDS page moving almost without pause. Two rests of about half a second. Nothing can be read. It looks scrubbed.
3. **11.0.** The drop lands on a dark grey "0.0".

Best moments:

1. **2.8 to 7.0.** Logo into 5,947 dots into coloured quadrants into the search pill, in one continuous shot.
2. **44.97.** The $565K match cut.

(Close third: 76.9 to 78.5, chart folding back into the logo.)

## MUST FIX

**M1. Explorer passage plays as a raw screen recording (66.5 to 77.0).**
Evidence: mean luma 3 against 8 to 10 for panelled footage and 20+ for graphics; no plate and no panel, unlike every other footage passage; the graphic dots shrink and dim across f1984 to f2000; exact-duplicate frames f2010 to f2042 with the cursor parked at about (1760, 270), outside the content column; 1.47 s fully static.
Fix: keep the pillar plate alive behind the explorer (or put it in the same panel as the other pages). Hold the graphic dots at full brightness through the handoff and let them settle to the real size during the first morph. Remove the cursor from this passage, or bring it in only as it reaches the mode switch. Start the first morph at 67.9 instead of 68.9 and give the saved second to M3 or cut one mode.

**M2. The drop lands on the dimmest frame (11.0, f330).**
Evidence: white ring brightest f322 to f324, faded to a dark track by f328, f330 is a grey "0.0".
Fix: slide the pill-to-ring morph 6 to 7 frames later so the closed white ring is at full brightness on f330, add a 2 to 3 frame glow pulse on that frame, and start the blue sweep and count from there. The count then lands 83.1 near 13.0 as now.

**M3. Planet DDS page never rests (16.5 to 24.7).**
Evidence: continuous scroll f496 to f628 (4.4 s), rest f629 to f645 (0.57 s), scroll f646 to f690, rest f691 to f705 (0.5 s), scroll f706 to about f745 peaking at 58 px/frame.
Fix: same total time, three holds of at least 1.2 s (durability rows, opportunity rows or skip them, chart) joined by quick 0.4 to 0.5 s moves with directional blur. If something must go, drop the opportunity stop and go score, ratings (1.5 s), chart (2.5 s).

**M4. Story order: the three ways in are split by the money, and the CTA follows browsing.**
Evidence: headline sequence is find, not listed, profit, "Or answer nine questions.", whole index, talk.
Fix, preferred: reorder to find (7 to 26.7), not listed (26.7 to 37), nine questions (now 51 to 63), profit (now 41 to 51), a shortened index (map and one other mode, about 6 s), CTA. The $565K then sits about 10 s before "Talk to Ciridae." The Rollins click can go, which pays for most of the reshuffle.
Fix, minimum: reword the 51.0 headline so it does not open with "Or" (for example "No match? Answer nine questions."), and cut the explorer to two modes so the result at 59 to 63 s is closer to the end card.

## POLISH

P1. **0.9 to 2.8, static site hero.** Trim to about 1.5 s or start the dot burst on 2.0. Crop or mask the 12 px concept footnote at bottom left, which is a small caption on footage in all but name.

P2. **13.0 to 15.0 and 43.0 to 44.9, two-second holds on a landed number.** Trim each to about 1 s, or give the second beat something (ring glow on 14.0, caption line arriving on 44.0 instead of 43.0).

P3. **15.0, iris reveal runs 4 frames (f450 to f453).** Lengthen to 8 to 10 frames with an ease-out so the ring is seen opening into the page.

P4. **Four dip-through-plate dissolves (26.7, 30.9, 40.8, 50.8)** with near-blank frames f807, f928 to f929, f1227, f1527. Carry one object across each: the highlighted Planet DDS dot becomes the Field services radio dot; the "Show companies like mine" button becomes the active nav pill; the Rollins score ring shrinks into the $ card; the $565K figure collapses into pill 1.

P5. **27.0 to 30.9, form layout.** Button bottom edge at y = 1057, 23 px from the frame edge; 21 px between the inputs and the button against 60 to 90 px elsewhere. Scale the form to about 88 percent and centre it in the space under the headline.

P6. **Whip scrolls without blur:** 23.6 to 24.7 (58 px/frame), 38.0 to 39.3 (50), 60.5 to 61.4 (67). Add 180 degree shutter blur or cap near 35 px/frame.

P7. **36.97, Rollins cut.** The cursor jumps from the row to a different position on the new page across the cut, with no click feedback. Hide the cursor on the cut frame, or flash the row.

P8. **58.5 to 58.97, question nine.** The option is only hovered (f1765 to f1768) before the cut. Question one shows the radio fill. Add the fill by f1766.

P9. **59.0 to 59.2, result counter.** The site's rolling digits overlap as ghosts on f1770 to f1775, so the kick-return frames show a garbled number in a dark ring. Start the count 3 frames earlier or overlay the clean count used for 83.1.

P10. **53.0, nine dashes land on a two-segment progress bar** (f1589 to f1592). Either land nine dashes on the "Question 1 of 9" label area and fade, or merge them 5 and 4 before landing.

P11. **31.1 to 33.0, field services page.** Smaller zoom than the other pages (stat labels about 16 to 20 px), bottom fifth of the panel empty, and the "five questions" line. Zoom to the heading and stats block; fix or crop the copy.

P12. **Axis flip between the two real charts.** Company page: Opportunity on x, Durability on y, Hail Mary bottom right (24.7 to 26.7, 61.4 to 63.0). Explorer: Durability on x, Opportunity on y, Hail Mary top left (66.6 onward). The 63 to 66.5 transformation quietly rearranges the cloud across that flip. Product issue the film exposes; worth fixing on the site.

P13. **Final hit.** Logo is solid white at f2344, 11 frames before the hit. Hold the last coloured dots until f2352 and snap to white on f2355 together with the text. Land the URL on 79.0 (f2370) instead of f2364 to f2368.

P14. **Plate grain and bitrate.** Add about 1.5 percent luma grain to the plate and export at 8 to 10 Mbps to protect the dark gradients.

P15. **Cursor.** Large white arrow with black outline at 36.2 to 37.5, 46.0 to 50.0, 54.3 to 59.5, 66.6 to 76.9. Shrink to native scale or replace with a soft dot; hide whenever it is not about to act.

P16. **Question flips land 7 frames after the beat** (clicks are on it). Fine while the kick is out; if the break is ever shortened, pull flips to +3.

P17. **Music arrangement.** Flat energy from 11 to 54 s. If the track has stems, a filter lift or added layer at 27.0 or 41.0 would mark a chapter.

## Status of CRITIQUE3's items (previous round, 7.6/10)

Read only after everything above was written. Each item was then re-checked against this cut (strips `ringcrop`, `w_nav742`, `x_punch`, `y_pillring`, `z_crumbs`, still `f698`, and the scroll and scan data).

### MUST FIX 1 to 6

| # | CRITIQUE3 item | Status | Evidence in this cut |
|---|---|---|---|
| 1 | f449, ring content pops at the match (tracking, weight, label drop 35 px) | **Fixed** | Native-size crop of f445 to f454: number size, weight and the "AI score, out of 100" label hold position through the swap. Residual: a 1 to 2 px double edge on the digits for f450 to f452 while the two layers cross. The iris itself is still only 4 frames (my P3). |
| 2 | f742, nav vanishes in one frame, page leaves rest at 89 px/frame | **Fixed** | Nav stays on screen through the whole move and the active pill changes Ratings to In context. Scroll steps from rest: 2, 6, 9, 14, 17, 22 ... peak 58, eased both ends. Peak is unblurred (my P6). |
| 3 | f1820, speed jumps 22 to 85 px/frame as nav disappears | **Fixed** | One curve: 3, 8, 13, 19, 24 ... peak 67 ... 42 and down. Nav stays. Peak is the fastest unblurred move in the film (my P6). |
| 4 | f1054, punch-in starts at full speed, 4 frames late, slices the score column | **Fixed** | Move now runs f1051 to f1078 (35.03 to 35.93) with frame differences ramping 0.3, 0.8, 1.3 ... 4.2 ... 0.5. Score column "37.5 opportunity" is inside the frame with margin at rest (f1101). |
| 5 | 35.5 to 40.7, five seconds on a static list with a wandering cursor | **Fixed, replaced by a new weakness** | List now rests about 1 s, the first row is clicked on the 37.0 bar line (cut f1109) and the film goes into the Rollins page. Scores are in frame. The dead hold is gone; what replaced it is the Rollins detour (my story notes and M4) and a cursor that jumps position across the cut (my P7). |
| 6 | 18.7 to 19.9, heading jammed under the nav rule at rest | **Fixed** | The page no longer rests there. The two rests (f629 to f645, f691 to f705) land with "Durability" and "Opportunity" about 95 px clear of the nav rule. The cost is that the rests are now too short to read (my M3). |

All six cleared. None of the four one-frame pops survives.

### POLISH 7 to 17

| # | CRITIQUE3 item | Status | Evidence in this cut |
|---|---|---|---|
| 7 | Call to action misses the final hit | **Mostly fixed** | "Talk to Ciridae." is at full opacity on f2354, one frame before the hit at f2355. URL arrives f2364 to f2368 as asked. Not done: the logo finishes turning white at f2344, 11 frames early, so the larger shape does not land with the hit (my P13). |
| 8 | Overprint frames at f930 to f931 and f1590 to f1591 | **Fixed** | f928 to f929 are clean plate, the page fades in from f930 with no form text over it. At 53.0 the pills now collapse into dashes that rise onto the question page's progress bar, the motivated version CRITIQUE3 asked for. Small mismatch: nine dashes onto a two-segment bar (my P10). |
| 9 | Button visible below the plate at f932 to f936 | **Fixed** | Not present in f930 to f939. |
| 10 | 20.0 to 24.5, constant-speed scroll through the ratings | **Partly fixed** | Now eased steps with rests landing on 21.0 and 23.0, as prescribed. But the rests are 17 and 15 frames and the first move is 4.4 s of continuous travel, so the passage still looks scrubbed. This is my M3. |
| 11 | 5.3 to 6.5, coloured grid dim and frozen | **Mostly fixed** | Grid colour reads clearly by f150. The frozen stretch is down from 36 frames to about 16 (f160 to f176), and the pill morph now runs 32 frames with an ease (f176 to f208) instead of 8. No drift was added during the 16 held frames. |
| 12 | 63.2 to 63.7, text crumbs in the particle cloud | **Fixed** | f1894 to f1908 at 960 px: axis labels, quadrant names and legend fade with the panel; only plot dots remain. |
| 13 | 66.3 to 66.7, brightness mismatch in the dots-to-chart handoff | **Still present** | Graphic dots are visibly brighter and larger than the explorer's through f1988 to f1999 and the frame mean drops from 22 to 3 as the plate goes. Part of my M1. |
| 14 | 45.2 to 49.0, worth page framed too wide | **Fixed** | Rest framing now puts body copy at about 24 px and row values at about 30 px (still f1400). Tab clicks visibly change the rows. |
| 15 | f316, one-frame jump of the button before the ring | **Fixed** | f304 to f330 frame by frame: the outline drifts and rounds continuously, no jump. |
| 16 | Banding and bitrate | **Partly fixed** | Bitrate is up from 3.77 to 5.0 Mbps. The plate still shows clean single-code contour plateaus under a 6x stretch and no visible grain (my P14). |
| 17 | End tail: silence under a lit card | **Fixed** | Runtime trimmed to 83.2 s. Audio reaches silence at about 82.5 to 83.0, picture fades f2482 to f2493 (82.73 to 83.13). They end together. |

### Net

CRITIQUE3's must-fix list is fully cleared and seven of eleven polish items are fixed or mostly fixed. Two are partly fixed (10, 16) and one is untouched (13). The score moves from 7.6 to 7.9, not further, because the remaining problems are of a different kind from the ones CRITIQUE3 listed: they are about what the footage passages show and in what order (M1, M3, M4), plus one sync detail the earlier pass accepted (M2, the dim frame on the drop). The pops are gone; the recording feel in the explorer and on the Planet DDS page, and the story order, are what stand between this cut and 8.5.
