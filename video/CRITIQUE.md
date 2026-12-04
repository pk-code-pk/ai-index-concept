# Critique: ciridae-launch.mp4 (83.3 s, 1920x1080, 30 fps)

Method: contact sheets at 2 fps for the full run, 12-frame strips at every cut, per-frame luma difference on a 320x180 proxy for stutter and duplicates, onset and loudness analysis of the audio at 22050 Hz. Working files are in `video/out/critic/`. Times are seconds from the start; frame numbers are 30 fps.

## Scores

| Area | Score |
|---|---|
| Hook (first 5 s) | 4 |
| Story clarity | 6 |
| Transitions | 4 |
| Motion smoothness | 6 |
| Typography | 6.5 |
| Footage presentation | 5 |
| Music fit | 6 |
| Ending | 4.5 |
| **Overall** | **5** |

The owner is right. The plan is sound and the type is clean, but almost every scene change is a one-frame pop to an empty stage, the footage has capture faults, and the ending breaks its own idea.

## What is good (keep)

- 17.2 to 17.5: the score ring opens as an iris into the real score page with the ring landing in the same place. This is the best transition in the film and the model for all the others.
- 63.3 to 67.6: the motion-graphic dots settle into the same grid as the real quadrant chart, then the real chart fades in underneath. Same idea, correctly done (one flaw, see D9).
- Scroll moves on plated footage (18.0 to 23.3, 40.0 to 41.3, 47.4 to 49.6) have even per-frame steps, no duplicated frames.
- Title style: one size, one position, one masked rise. Consistent and legible.
- Cut grid: 5.3, 9.3, 13.3, 17.3, 27.3, 43.3, 53.3, 63.3, 69.3, 77.3 all sit 1 to 2 frames ahead of a bar line (bars are 2.0 s at 120 bpm, bar lines at x.35 on odd seconds). The breakdown in the music (54.5 to 58.9) sits under the nine questions and the full groove returns on the result reveal at 58.9. That is real sync, keep it.

## Defects, in priority order

### D1. Ending: the chart does not become the logo (77.27 to 79.5). Owner's complaint, confirmed.
What happens frame by frame: the histogram footage is on screen until frame 2318. Frame 2319 is a hard cut to near black. Frames 2320 to 2330 fade in a different object: a small scatter-grid dot cloud, in the upper right, on the blurred pillar background. That cloud then drifts to centre, turns white and forms the logo. So the viewer sees histogram, black, an unrelated cloud somewhere else, logo. Three discontinuities: shape (histogram vs scatter grid), position and scale (full width vs a 500 px cloud at top right), background (pure black page vs pillar).

Fix:
1. Export the last histogram frame of the clip as a PNG. Offline, sample it on a grid (every 4 to 5 px), keep pixels above a luma threshold, store x, y and colour. Thin to about 3,000 to 4,000 points. Ship as JSON.
2. In the outro composition, hold the footage frame as a still. On frame 0 draw the particles at exactly those sampled positions and colours over the still, so nothing visibly changes.
3. Frames 0 to 10: fade the still out (this removes the stat row, axis labels and median label) and fade the pillar background in underneath. The bars are now particles on the hero background, pixel-identical in position.
4. Frames 6 to 54: each particle springs to its logo target with a per-particle delay (stagger by x position, 0 to 12 frames), colour lerps to white over the last half of its travel. No drift to the upper right, no intermediate scatter shape.
5. Frames 54 to 62: crossfade particle logo to the chrome logo at identical size and position.
6. No black frame anywhere. Start the release at 77.35 (bar line); logo resolved by 79.35 (phrase start, the fill at 78.5 covers the gather); words on 79.85.
If the histogram is hard to sample, end the explorer on the quadrant view and use that as the source instead. The rule is only that particle start positions equal the pixels already on screen.

### D2. White flash in the first third of a second (frames 8 and 9, 0.27 to 0.30)
Two full-screen light grey frames between black frames. It is the page-load flash of the hero recording. First thing the viewer sees. Then the nav bar pops on alone at frame 12 and sits over black for about 10 frames.
Fix: start the hero clip later (`startFrom` past the first painted frame, roughly 20 source frames in) or cover frames 0 to 14 with a black solid that fades out. Verify with a luma check that no frame in the first second exceeds mean luma 40.

### D3. Recorded clips are 25 fps inside a 30 fps timeline (stutter)
Exact duplicate frames every 6th frame wherever the footage itself animates: hero logo build 0.3 to 1.9 (dups at 0.37, 0.70, 0.90, 1.10, 1.30, 1.50, 1.70, 1.90), quadrant to sectors morph 69.4, 69.6, 69.8, 70.0, 70.2, sectors to histogram morph 73.8, 74.0, 74.2, 74.4, 74.6, plus 35.8, 45.5, 58.9, 59.5, 59.7. These are the showpiece moments (the logo and the dots) and they judder. Remotion-driven scrolls are clean, which confirms the source clips are the cause.
Fix: re-capture those clips at 30 or 60 fps with a deterministic frame clock (advance the page's time by 1/30 s per screenshot) rather than a real-time screen recording. If re-capture is impossible, set the clip `playbackRate` to 1.2 so 25 source frames map to 30 output frames one to one.

### D4. Every scene exit is a one-frame pop to an empty stage
At 5.3, 9.3, 13.3, 27.3, 43.3, 53.3, 63.3 the outgoing content (hero, dots and counter, search bar, footage) disappears in a single frame, two empty background frames follow, then the next title rises. Nothing exits, nothing hands off. At 27.3, 43.3, 53.3 and 63.3 it is worse: the footage vanishes but its plate stays on screen empty for about 12 frames, and the new title rises on top of the empty plate.
Fix, per cut:
- 5.3 hero to "5,947": the hero logo breaks into the dots (reverse of D1), pillar blurs in place instead of cutting. This also bookends the film.
- 9.3 dots to search: dots converge into the search field outline, counter fades over 8 frames.
- 13.3 search to ring: the white "See your score" pill presses, then morphs into the ring (pill width to ring diameter, same centre travel over 12 frames).
- 27.3, 43.3, 53.3, 63.3 footage out: plate and footage leave together (scale to 0.96 and opacity to 0 over 8 frames, ending on the cut frame), never the footage before the plate.
- Outgoing titles: 6-frame masked fall or fade ending on the cut frame, so the stage is never blank for more than one frame.

### D5. Double-exposed crossfades into footage (31.3 to 31.7, 47.3 to 47.7, 55.3 to 55.6, 67.3 to 67.7)
The graphic (comparables list, $565K card) stays at full opacity while the footage plate fades in on top, so two layers of text overprint for 10 to 12 frames ("Rollins" over the form copy, "$565K" over "The 3 public field services"). The title is also overprinted by the plate's nav bar or stat row.
Fix: sequence, do not overlap. Graphic and title fade out in 6 frames, then plate rises in 10. Better, copy the 17.3 pattern: the $565K card grows into the Worth panel in the footage, and the list rows slide to their footage positions.

### D6. Footage framing faults
- 41.5 to 43.3: heading "The 3 public field services companies we scored" is sliced by the top edge of the plate and body text is flush against the plate's left edge with no padding. Held for 1.8 s. Looks like a crop error. Fix: zoom less (max 1.25x) or pan so the heading has at least 48 px inside the plate; never let a zoom push text past the plate mask.
- 67.5 to 77.3: the explorer is full-bleed with no plate while all other footage is plated, and the stat row (911, 2,255, 2,205, 576) is jammed against the top frame edge. Fix: use the same plate and inset, or commit to full-bleed and add 60 px top padding.
- 67.5 to 77.3: a large cursor sits parked (about x1810 y130 at 68.5, far right edge at 74.5) and the view changes twice with no visible click. Fix: hide the cursor, or move it to the tab and click on the bar line before each morph.
- 20.3 to 21.7: the footage shows the row "Whether customers can route around it". The banned word is on screen in product text. Fix: change the scroll range or the copy in the site.
- 2.0 to 3.5: hero search placeholder shows "Planet DDS" then "MedRisk"; scene 3 then types "Planet DDS". Freeze the placeholder on one name.
- Footage is upscaled about 1.5x and slightly soft at 3.5 Mbps. Body text is readable, but capture at device scale factor 2 and encode at CRF 16 or 8 Mbps for a crisp result.

### D7. About 17 s of the 83 is a frozen frame
Static holds: 2.5 to 5.3 (hero, logo just dims to grey), 15.5 to 17.2 (ring), 28.6 to 31.3 (list), 36.0 to 39.6 (comparables page, nothing moves), 42.0 to 43.3, 45.6 to 47.3 ($565K), 75.0 to 77.3 (histogram). Measured: 496 frames with zero change.
Fix: give every hold a slow push (scale 1.00 to 1.03) at minimum, and cut 36.0 to 39.6 to 1.5 s. Use the recovered time for a slower ratings scroll (18.0 to 23.3 moves at a constant 9 px per frame on the proxy and never rests; nothing can be read) with one 20-frame rest on the first rating rows.

### D8. Same content shown three times; results before inputs
The Rollins, Cintas, ABM list appears as a graphic at 27.8 to 31.3 (before the viewer has entered anything), again in footage at 40.5 to 43.3, and again at 47.4 to 48.5 when the Worth footage starts on the list and scrolls away from it. Fix: in scene "Not listed?" show the three inputs (kind of business, revenue, headcount) as the graphic, not the answer. Start the Worth clip already on "What AI could add to your profit" (begin at the 49.5 position).

### D9. Title collides with footage at 67.3 to 67.7
"The whole index, open to explore." sits on top of the incoming stat row for about 10 frames. Fade the title out over 6 frames before the footage chrome fades in.

### D10. The music drop has no picture
The full groove enters at 11.35 (bass energy jumps about 4x). On screen: mid-typing "Planet". The first 11 s play under a quiet intro, so the hook has no punch.
Fix: trim the dead hero hold by 2.0 s (hero 0 to 3.3, dots 3.3 to 7.3, search 7.3 to 11.3) so the score ring lands on the drop at 11.3. Add the 2.0 s back to the Planet DDS footage (ends 27.3 as now), which fixes the too-fast ratings scroll and keeps every later cut and the 54.5 to 58.9 breakdown sync unchanged.
Off-grid in-footage events: 35.70 (0.35 after the bar line), 56.23 (0.12 early), 73.60 (0.25 after the bar line at 73.35). Shift the clip offsets so these land on 35.35, 56.35, 73.35.

### D11. Weak "nine questions" graphic (53.3 to 55.3)
A thin progress bar and 14 px "Question 4 of 9" label at the far left, the rest of the frame empty. Fix: nine large numerals or nine pills across the full width filling in blue on eighth notes (0.25 s), centred.

### D12. End card
Heading "Talk to Ciridae." directly above a button that says "Talk to Ciridae". Redundant, and a video button cannot be clicked, so there is no actual next step. Hold is 2.8 s before the fade. Fix: keep the heading, replace the button with the URL set large (same weight as the heading, grey), hold 4 s, fade audio and picture together.

### D13. Who it is for is never stated
"Investor-backed companies" exists only in small hero subcopy. Fix: make title 2 carry it, for example "Ciridae scored 5,947 investor-backed companies on AI." Also drop the duplicate giant "5,947 companies" counter or the number in the title, not both.

### D14. Palette
Orange, green and grey dots dominate scenes 2, the explorer and the outro against a "black, white, one blue" target. In footage that is the real product and fine. In the motion graphics (5.3 to 9.3, 63.3 to 67.3, outro) consider white dots with only the "Star" group in blue until the real chart appears.

## Three changes that raise the score most

1. Rebuild the ending as one continuous screen (D1), and mirror it at 5.3 so the logo becomes the dots at the start and the dots become the logo at the end.
2. Give every cut an exit and a handoff, using the 17.3 iris as the template, and remove the empty-plate frames and double exposures (D4, D5, D9).
3. Fix the capture: remove the white flash, re-record animated clips at 30 fps, fix the sliced heading and the unplated explorer (D2, D3, D6).

With those three done I would expect transitions 7.5, hook 7, ending 8, overall about 7.5. D7, D8 and D10 are what would take it from there to 8.5.
