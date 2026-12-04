# CRITIQUE 3: ciridae-launch.mp4 (independent pass)

File: `demo/ciridae-launch.mp4`, 84.000 s, 2520 frames, 1920x1080, 30 fps, h264 3.77 Mbps, AAC 48 kHz stereo.
Working files: `video/out/critic3/` (contact sheets `sheet_*.jpg`, strips `s_*.jpg`, stills `full_*.jpg`, scripts in `py/`).
Frame numbers are zero-based (time = frame / 30). Written before reading any earlier critique; the comparison with CRITIQUE2 is the last section.

## Scores

| Area | Score |
|---|---|
| Hook (first 5 s) | 8.0 |
| Story clarity | 8.0 |
| Transitions | 7.5 |
| Motion smoothness | 7.0 |
| Typography | 7.5 |
| Footage presentation | 7.0 |
| Music fit | 8.0 |
| Ending | 7.5 |
| **Overall** | **7.6** |

**Verdict: ITERATE.** Structure, sync to bar lines and three of the object transformations are at launch-film level. Four one-frame pops and two dead passages are not, and they sit in the footage half, which is where the film still reads as a recording.

## What I measured

### Audio (all times = sample_index / 48000)
- Kick grid: low-band (30 to 90 Hz) onsets sit on an exact 0.500 s grid, 10.997, 11.497, 12.004 ... 54.497, residual under 8 ms. The builder's 11.004 s agrees within 7 ms (0.2 frame). High-band click of each kick leads by about 25 ms (10.973). In frames the kicks are on multiples of 15, bar lines (2.0 s) on odd seconds from 11.0.
- Kick drops out after 54.497 and returns at 58.998 (confirmed; builder says 58.99). During the gap the hats fall on x.227 / x.727.
- Final hit: onset 78.485 to 78.498, loud for 0.5 s (about -8 to -10 dBFS RMS), then a 10 dB step down at 79.0 and a steady decay (about 6.5 dB/s) to digital silence at 82.970. Picture holds to 83.5 and fades to black by 84.0.
- Intro (0 to 11 s) has no kick; its accents are syncopated stabs at x.353 and x.73.

### Every cut and transition against the grid

| Frame | Time | Event | Offset to nearest kick |
|---|---|---|---|
| 316 to 320 | 10.53 to 10.67 | pill button morphs to ring | pre-drop, sets up the drop |
| 330 | 11.000 | score starts counting, headline rises | 0 (the drop) |
| 449 to 453 | 14.97 to 15.10 | ring opens (iris) into result page | -1 / 0, bar line |
| 742 | 24.733 | nav removed, fast scroll to chart | +7 (on the off-beat hat) |
| 804 to 810 | 26.80 to 27.00 | plate out, form in, headline at 810 | 0, bar line, phrase start |
| 930 to 931 | 31.000 | form to "companies like yours" plate | 0, bar line |
| 1054 | 35.133 | punch-in on the list | **+4, late** |
| 1222 to 1228 | 40.73 to 40.93 | plate out, uplift card in; headline 41.0 | -2 / 0 |
| 1349 | 44.967 | $565K match cut | -1, bar line |
| 1464 to 1470 | 48.80 to 49.00 | plate out, nine pills in | 0, bar line |
| 1590 to 1591 | 53.000 | pills to quiz plate | 0, bar line |
| 1657 ... 1762 | 55.233 + 0.5k | eight quiz steps | 0 from the hats (kick absent) |
| 1769 | 58.967 | quiz to "Your company" result | -1 (kick return) |
| 1820 | 60.667 | nav removed, scroll speed jump | **+5, off grid** |
| 1890 | 63.000 | chart dots loosen into the cloud | 0, bar line |
| 1988 to 2000 | 66.27 to 66.67 | explore plate fades in under the dots | soft, lands by 67.0 |
| view toggles | 69, 71, 73, 75 | Sectors, Firms, AI score, Map | 0, bar lines |
| 2310 | 77.000 | plate dims, dots leave for the logo | 0, bar line |
| 2351 to 2360 | 78.37 to 78.67 | logo whole, then solid | hit at 2355 falls inside this |
| 2363 to 2372 | 78.77 to 79.07 | "Talk to Ciridae." fades in | **+8 to +17 after the final hit** |

- Drop (11.0): yes, a real picture event (count starts, headline in).
- Kick return (59.0): yes, hard cut to the self-assessed result, one frame early, reads as on.
- Ending (78.49): only partly. The logo is already assembled 4 frames before the hit and merely solidifies through it; the call to action arrives after the loud half second has ended.
- Music ending: it does resolve (hit plus tail, no cut-off loop), and the tail outlasts nothing. Two reservations: the 10 dB step at 79.0 should be listened to on headphones for an audible splice, and 82.97 to 84.0 is a full second of silence, half of it under a still-lit card.

### Motion scans
- Scroll steps (px per frame at 1080p): 15.8 to 18.6 s eases 5 to 20 to 2, even; 20.0 to 24.5 s eases 2 to 20 to 2, even (the 19/21 alternation is one pixel of rounding); 32.8 to 34.8 s eases to 16, even. No dropped or repeated frames inside any scroll.
- Two scrolls are not even: frame 742 goes 0, 0, 0, 89, 82, 73 ... (from rest to full speed in one frame) and frame 1820 goes 17, 19, 22, **85**, 84, 80 ... (a 4x speed jump mid-move).
- Zoom at 1054 also starts at full speed from a 9-frame freeze.
- Duplicate frames: only where expected (between keystrokes, held results). Long fully static holds: 35.97 to 37.33 (42 frames), 40.00 to 40.67, 45.63 to 46.30, 53.40 to 54.27, 62.20 to 62.93, 67.37 to 68.17, 76.17 to 76.93.
- No blank plates. Bare-stage frames: 807 and 1467 (one frame each, inside dips, harmless); 320 to 329 an empty dim ring before the drop (reads as intended).

## The designed transformations

1. **Hero logo into dots (3.0 to 3.6, frames 90 to 108): works.** Page blurs back, logo sheds particles down-right, headline rises. Continuous, no pop.
2. **Dots into the search pill (frames 196 to 204): continuous but thrown away.** The grid sits dead still from 5.3 to 6.5 s, then becomes the pill outline in 8 frames with no ease-in (196 to 197 is one huge step). Correct idea, too fast to enjoy.
3. **Pill into ring (316 to 320): acceptable.** At 316 the white button jumps about 90 px right and grows in a single frame while the field fades; it then rounds into the ring. Reads as a snap, not a morph.
4. **Ring into result page (449 to 453): breaks for one frame.** At frame 449 the graphic ring is swapped for the footage ring: the number changes tracking and weight (tight "83.1" to wide "83.1") and the "AI score, out of 100" label drops about 35 px. The viewer is looking exactly there. The iris itself is good.
5. **Graphic $565K onto footage $565K (1348 to 1354): the best cut in the film.** Card and caption fall away, the bare figure holds one frame, the plate arrives at 2.5x with its figure in the same place, size and weight, then pulls back. One frame early of the bar line. No complaint.
6. **Result chart dots into the index cloud (1890 to 1910): works, slightly dirty.** Plate fades, dots stay and drift into the cloud. But the axis and quadrant labels are sampled into particles too, so for about 15 frames (1896 to 1910) there are crumbs of dotted text at the corners and a dotted median line.
7. **Dots into the real chart (1988 to 2000): works.** The live chart fades in under registered dots. For about 10 frames both sets are visible and the graphic dots are far brighter than the real ones, so the chart visibly dims as the handoff completes.
8. **Chart into logo (2310 to 2351): excellent.** Chrome and labels fade under the dots, dots lift, fold into the mark and bleed to white. This and the $565K cut are the two moments that feel authored.

## Defects

### MUST FIX (visibly sloppy)

1. **14.97 s, frame 449: ring content pops at the match.** Fix: in `RingScene`, set the number and label from measured footage values exactly as `T.upliftText` does for the uplift figure (font size, weight, letter spacing, label offset), so the last graphic frame and the first plate frame are pixel-registered. If exact registration is not reachable, cross-fade the ring interior over 4 frames under the iris instead of swapping on one.
2. **24.73 s, frame 742: nav bar vanishes in one frame and the page leaves rest at 89 px/frame.** Fix: do not swap clips on a single frame. Either keep the nav and ease the camera (`ez` over 8 to 10 frames in, same out), or cover the swap with a 4-frame cross-fade of the two plate states while the scroll is already moving. Start it on 24.5 or 25.0.
3. **60.67 s, frame 1820: same construction, worse.** The scroll is already easing in (22 px/frame) when the nav disappears and speed jumps to 85 px/frame. Fix as above: one continuous eased move from 60.5 to about 61.8 with a single velocity curve; fade the nav across the first 6 frames.
4. **35.13 s, frame 1054: punch-in starts at full speed out of a freeze and is 4 frames late.** Fix: start at frame 1050 (35.0), ease in over 4 frames, and widen the end framing so the score column ("37.5 opportunity") is not sliced by the right edge on the way and cropped away at rest.
5. **35.5 to 40.7 s: five seconds on a static three-row list with a wandering cursor.** After the punch-in nothing changes except a hover tint, and the one number that would make the rows mean something (their scores) is out of frame. This is the weakest passage. Fix: cut it to about 2.5 s (35.5 to 38.0) and give the freed time to the worth section, or keep the length but frame the full row so the scores show and click the first row on a bar line so something happens.
6. **18.7 to 19.9 s: the "nine ratings" heading rests jammed under the nav rule.** Heading cap line sits 3 px below the sticky nav underline for 1.2 s (see `full_570.jpg`). Fix: end that scroll about 70 px earlier, or mask the sticky nav out for this plate as is already done elsewhere.

### POLISH

7. **78.5 s: call to action misses the final hit.** Move "Talk to Ciridae." so it is fully on at frame 2355 (start the fade at 2349, 6 frames), and let the URL follow at 2363 on the second low thump (78.755). Time the particle-to-solid cross-fade of the logo to finish at 2355 as well.
8. **31.00 s (frames 930 to 931) and 53.00 s (frames 1590 to 1591): the two admitted overprint frames.** Found them. Form text over page text, and nine blue pills over the first question's answers, two frames each. In motion they read as a very short dissolve and I do not think a viewer sees garbage, so not must-fix; paused they look careless. The pill one is the more visible because saturated blue sits on white text. Fix: finish the outgoing layer by D-1 (opacity 0 at the cut frame) and bring the plate in over 3 frames from 0, or better, make it motivated: collapse the nine pills into the quiz progress bar at the top of the plate.
9. **31.03 to 31.17 s, frames 932 to 936: the "Show companies like mine" button is still visible below the plate's bottom edge** while the plate is already opaque. Clamp its opacity to the same 2-frame out as the form.
10. **20.0 to 24.5 s: a 4.5 s constant-speed scroll through nine rating rows.** Smooth, but this is the stretch that most looks like a screen recording. Fix: two eased steps with a 12-frame rest on Durability and on Opportunity, landing on 21.0 and 23.0, or a single faster move with motion blur and a hold on the section the headline promised.
11. **5.3 to 6.5 s: the coloured grid is dim and frozen.** The signature dots first appear at low contrast over the beam and then do nothing for 36 frames. Raise dot opacity about 30 percent, add a slow 1 to 2 px drift, and start the pill morph 4 frames earlier with an ease-in.
12. **63.2 to 63.7 s: text crumbs in the particle cloud.** Mask the dot source to the plot area minus label boxes, or fade label particles in 4 frames.
13. **66.3 to 66.7 s: brightness mismatch in the dots-to-chart handoff.** Ramp the graphic dots down to the footage dot brightness over the 10 overlap frames (or lift the plate by the same amount for its first second).
14. **45.2 to 49.0 s: worth page is framed wide.** Body copy lands at roughly 13 to 16 px; only the figure reads. After the pull-back, settle on the right-hand card (figure plus the P&L / Cash and value rows) at about 1.5x so the tab click at 46.7 visibly changes rows.
15. **10.53 s, frame 316: one-frame jump of the button before it becomes the ring.** Interpolate position and size over the same 4 frames as the corner radius.
16. **Banding / bitrate.** Backdrop gradients span about 30 luma levels across the frame; at 3.8 Mbps contour steps and block edges are measurable (`band.png`, 8x stretch). Add 1.5 to 2 percent monochrome grain to the backdrop layer and export at CRF 16 or about 10 Mbps.
17. **End tail.** Trim the last 0.5 s or extend the audio tail so silence and black arrive together; check the 79.0 level step by ear.

## Legibility, type, padding

- Headlines: one position (top left), one size (about 76 px), one reveal, never on footage. Clean and consistent. They are a neutral grotesk while the site's own headings are a tighter display cut, so graphic and plate never quite feel like one typeface; the $565K figure proves the builder can match it when it matters.
- Plates: sharp at 1080p everywhere I looked (`full_570`, `full_1110`, `full_2040`). The rounded card with hairline border is a good, honest frame. The explore plate goes full bleed, which is justified by the dot handoff.
- Small text: hero sub-copy, the first-read stat rows at 31 to 33 s and the worth panel at 45 to 49 s are too small to read; none is essential, but two of the three could be avoided by framing.
- No em or en dashes, no numbered route wording, no fake browser bar, no captions on footage. End card carries the address.

## Story, pacing, taste

- A first-time viewer gets it: 5,947 companies scored, find yours, see the score and what is behind it, not listed then see companies like yours, see what AI could add to profit, or answer nine questions, the whole index, talk to Ciridae. Each headline is a plain sentence and each is followed by the real thing. Good.
- First 5 s: strong. The logo assembling on the light pillar is the most premium image in the film and it is on screen by frame 12.
- Dead time: 35.5 to 40.7 (list), 20.0 to 24.5 (scroll), 49.0 to 53.0 (four seconds of pills filling for one sentence), 5.3 to 6.5 (frozen dots).
- End card: correct content, calm, 5.5 s. The mark is flat white; fine. It lacks a landing because the text misses the hit.
- Linear / Vercel / Raycast grade? The graphic half is close. The footage half is a tidy, well-framed screen recording with good cuts at each end.

**Three moments that most undercut the premium feel**
1. 35.5 to 40.7 s: cursor idling over a cropped list.
2. The one-frame pops at 24.73, 35.13 and 60.67 s (nav vanishing, motion starting at full speed) and the ring swap at 14.97 s.
3. 20.0 to 24.5 s: the long even scroll.

**Best moments**
1. 44.97 s: $565K graphic to footage match cut.
2. 77.0 to 78.4 s: chart dots folding into the logo (with 3.0 s logo into dots as its mirror).

## The three changes that would raise the score most

1. Remove the four pops (frames 449, 742, 1054, 1820) with registered values and single eased velocity curves. Transitions and motion each gain about a point.
2. Re-cut 31 to 41 s: halve the list hold, show the row scores, and spend the time on a closer worth panel. Removes the largest dead passage.
3. Land the ending: call to action fully on at the 78.49 hit, URL on the following thump, tail and fade ending together.

With those done and the polish list at least half cleared this is an 8.5.

## Status of CRITIQUE2's defects (previous round, 6.5/10)

Read only after the scores above were written.

| ID | CRITIQUE2 defect | Status | Evidence in this cut |
|---|---|---|---|
| E1 | Blank plates with a cursor (35.33 to 35.60, 58.13 to 58.47) | **Fixed** | No frame below mean luma 3 outside the first 4 and last 4 frames. 35.3 to 35.6 is the painted list mid punch-in; 58.1 to 58.5 is quiz questions 8 and 9. |
| E2 | Form filled twice; $565K shown twice with a scale jump | **Fixed** | One form (graphic, 27 to 31 s) pressing straight into the result plate at frame 930. $565K is now the registered match cut at frame 1349 (same place, size, weight) with a pull-back. Worth hold is 4 s with one tab click; 45.63 to 46.30 and 47.03 to 47.57 are still static, and it is framed too wide (my item 14). |
| E3 | Cuts 6 to 9 frames after the kick; grid drift; no picture on drop or kick return | **Fixed, three leftovers** | Kicks measured on an exact 0.5000 s grid from 10.997 (sample-exact timestamps), so the "119.74 bpm drift" in CRITIQUE2 was the hop-length error, not the music. Section cuts now sit 0 or -1 frame from bar lines (table above). Drop: count starts at frame 330. Kick return: cut at frame 1769. Quiz steps on the hats. Leftovers: punch-in at 35.13 (+4), scroll jump at 60.67 (+5), call to action 8 to 17 frames after the final hit. |
| E4 | Label smear in the closing transformation (77.4 to 77.9) | **Fixed there, reappears elsewhere** | Frames 2310 to 2327: labels and stat row fade with the plate, only plot dots travel, no text particles. The same artefact now shows in the new chart-to-cloud handoff at 63.2 to 63.7 (frames 1896 to 1910: dotted "Fortress", "Hail Mary", axis ticks and a dotted median line). |
| E5 | Five hard cuts from footage to an empty stage (7.30, 27.30, 43.30, 53.30, 63.30) | **Mostly fixed** | Dots now converge into the pill (196 to 204). Result chart dots now spread into the index cloud (1890 on). The other three are 4 to 6 frame fades. One bare-stage frame survives inside two of the dips (807, 1467); not visible in motion. |
| E6 | Pill to ring passes through a grey disc | **Partly fixed** | Ring is now stroke-only by frame 318 and is formed before the drop, with the count on the kick. Frames 316 and 317 still show a grey filled blob carrying the fading label, and 316 jumps about 90 px in one frame (my item 15). |
| E7 | Dead holds: 778 of 2519 frames with zero change | **Partly fixed** | 588 frames now have frame-to-frame mean difference under 0.02 (8-bit, 320x180 proxy). Longest runs: 35.97 to 37.33, 53.40 to 54.27, 67.37 to 68.17, 76.17 to 76.93, 62.20 to 62.93. Plate holds still have no push; the list hold at 35.5 to 40.7 is the worst (must-fix 5). |
| E8 | Text sliced by the plate edge during holds | **Partly fixed** | 15.2 to 15.8 rest is clean (page ends on a full paragraph). Worth plate now has a fade to black at its bottom edge, but "EBITDA margin 22.9%" still has its second line cut at 45.6 to 46.7 (`s_worthbottom.jpg`). New: heading jammed under the nav rule at 18.7 to 19.9 (must-fix 6); score column sliced during and after the 35.13 punch-in (must-fix 4). |
| E9 | First frame is a nav bar on black | **Fixed** | Frames 1 to 6 show the pillar and the first arm of the mark; no nav anywhere in the hero (`s_open.jpg`). Headline readable from about 0.8 s. |
| E10 | Layout and consistency niggles | **Mostly fixed** | Cards: form and uplift card are now centred under a left headline; ring stays right, justified by the match to the page ring. "$0" hold: gone, first visible value is $52K at frame 1228. Quiz cuts: now every 0.5 s on the hats. Music ending: now a final hit at 78.49 with a tail to 82.97 instead of a fade under a running groove (reservations in the audio section). Explorer full bleed: unchanged, acceptable. URL under "Talk to Ciridae.": unchanged by brief. Encode: still 3.77 Mbps with measurable contouring in the backdrop (my item 16). |

Net: of E1 to E10, four are fixed (E1, E2, E3, E9), two mostly fixed (E5, E10), four partly fixed (E4, E6, E7, E8). The fixes introduced three new one-frame pops (nav removal at 742 and 1820, ring content swap at 449) that CRITIQUE2 did not list.
