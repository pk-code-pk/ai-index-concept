# Critique 2: ciridae-launch.mp4 (84.0 s, 1920x1080, 30 fps, 2520 frames)

Independent pass. Scores were set before reading CRITIQUE.md. Evidence (contact sheets, cut strips, frame-difference and audio analysis) is in `out/critic2/`.

## Scores

| Area | Score |
|---|---|
| Hook (first 5 s) | 6.5 |
| Story clarity | 7 |
| Transitions | 6 |
| Motion smoothness | 7 |
| Typography | 7.5 |
| Footage presentation | 6 |
| Music fit | 5.5 |
| Ending | 7 |
| **Overall** | **6.5** |

**Verdict: ITERATE.** Clear step up from a 5. Two of the four transformations are good. But there are still two blank-page passages, five hard cuts to an empty stage, one form filled in twice, a glitch inside the closing transformation, and picture cuts that sit about a quarter second off the kick. Not shippable as "nothing sloppy".

## Best moments (keep)

- 3.33 to 5.5, hero logo into dots: the mark stays pixel-locked while the page blurs and dims behind it, particles shed to the lower right and settle into the coloured grid. Continuous in shape, position and scale. Best thing in the film.
- 15.2 to 15.5, ring into result page: the 83.1 ring does not move while a circular iris opens the real page around it. Four frames, reads instantly.
- 69.3 to 77.3, explorer mode changes (map, sectors, firms, histogram): real product, legible at 1080p, the dots re-flow smoothly, cursor clicks are visible. No duplicate frames.

## Three moments that most undercut the premium feel

1. 35.33 to 35.60 and 58.13 to 58.47: an empty black plate with a lone cursor, 9 and 10 frames. Raw page-load gaps. This is the "screen recording" tell.
2. 27.3 to 35.3: the same three-field form is filled in as a graphic (40, 220), then the film cuts to the real form, empty again and half the size, and fills it in a second time. Eight seconds, one idea, a continuity break in the middle.
3. 77.4 to 77.9: as the chart starts turning into the logo, the axis and quadrant labels turn into white smeared blobs ("Hail Mary", "Fortress", tick numbers) that streak across the frame for about 15 frames. It reads as a render bug inside the signature closing move.

## The four designed transformations

| Transformation | Frames | Judgement |
|---|---|---|
| Hero logo into dots | 99 to 165 | Truly continuous. One flaw: frame 99 to 100 the whole page drops to blurred and dim in a single frame (mean frame difference 7.8 against 0.2 before). Ramp the blur over 5 or 6 frames. |
| Pill into ring into page | 338 to 352, 459 to 462 | Second half excellent. First half is the weakest of the four: at frame 338 to 339 the "Planet DDS" text, search icon and "See your score" label all vanish in one frame; the button swells into a white blob; frames 341 to 346 are a grey filled disc with a thick white outline (looks like a radio button, not a ring); the empty pill outline lingers as a ghost through frame 342. It is only 0.3 s so it hurts moderately, not fatally, but it is the one transformation where you can see the trick. |
| Dots graphic into real chart | 1986 to 2015 | Position, scale and colour layout match, so it works. It is a cross-dissolve, not a transform: the neat lattice fades while a denser, differently shaped cloud fades up, and the pillar background fades to flat black at the same time. Acceptable. Would be beautiful if the lattice dots travelled to real positions. |
| Chart into logo | 2318 to 2360 | Now genuinely continuous: the chart's own dots stay in place, the background crossfades to the pillar, the dots gather and whiten into the mark on the kick at 78.66. Two faults: the label garbage above, and a one-frame brightness pop at 2318 when dots switch from footage to particles. Flat white end mark is fine: the hero mark at 0.5 to 3.3 is also flat white, so the bookend is consistent. Chrome would be a nice-to-have, not a defect. |

## Defects, in priority order

### E1. Blank plates with a cursor (35.33 to 35.60, 58.13 to 58.47)
Nine and ten frames of an empty black plate while the recorded page loads; the frame-difference trace shows the cut out (6.3) and the cut back in (6.8) as separate spikes.
Fix: trim the source ranges so the clip jumps from the click frame straight to the first painted frame (`startFrom`/`endAt` on two `<OffthreadVideo>` sequences, or cut the gap out of the clip). Better: hold the last frame of the form, scale the plate to 0.98 and crossfade 6 frames into the painted result so the click reads as cause and effect.

### E2. Form filled in twice; $565K shown twice (27.3 to 35.3, 43.3 to 53.3)
Graphic form ends filled at 31.3; real footage at 31.3 starts empty and smaller and refills until 35.0. Then $565K counts up as a graphic (43.3 to 47.3) and hard cuts at 47.3 to footage where the same number is about 55% the size in a different place, followed by 6 s (47.4 to 53.3) where the only motion is three tab underlines changing (static runs 47.40 to 49.20, 49.87 to 50.77, 52.50 to 53.27).
Fix: pick one telling of each. Option A: drop the real-form clip, and at 31.3 let the graphic's "Show companies like mine" press and iris or plate-rise straight into the "Field services companies like yours" result, giving the comparables page the freed 4 s. Option B: keep the footage and delete the graphic. For Worth: start the footage zoomed so its $565K sits exactly where the graphic's does (match cut: scale about 1.8, translate so the glyph boxes overlap, then ease out to 1.0 over 20 frames), and cut the Worth hold to 3 s with the three tab clicks on consecutive bars.

### E3. Picture is cut about 0.2 to 0.3 s after the kick, and the grid drifts
Measured: sub-bass plus hi-hat transients at 11.01, 11.51, 27.05, 27.55, 63.12, 63.62 (see `au4.py`). That is 119.74 bpm (beat 0.50109 s), first kick 11.01. The cuts sit on a strict 120.00 grid offset by 0.30: 15.33, 27.30, 31.30, 35.30, 43.30, 47.30, 53.30, 63.30. Nearest bar lines by the kicks: 15.02, 27.05, 31.05, 35.06, 43.08, 47.09, 53.10, 63.12. Every cut is 6 to 9 frames late, and the error changes over the film (0.31 s at 15 s, 0.18 s at 63 s) because the tempo assumption is slightly wrong. The ring at 11.27 to 11.30 lands 8 frames after the drop's first kick; what sits at 11.36 is the bass pickup, not the downbeat. The previous critique treated x.35 as the bar line; the band-split envelope says the kick is at x.0 drifting to x.12. Check by ear with a click, then fix.
Fix: in the timing constants use `BEAT = 0.50109 * fps`, `KICK0 = 11.01 * fps`, and derive every scene boundary as `Math.round(KICK0 + 4 * n * BEAT)`. Cheap alternative if the scene lengths must stay: trim 0.19 s off the head of the music (kick moves to 15.33 at the first cut) and set `playbackRate={1.0022}` on the `<Audio>` to kill the drift.
Also: the breakdown runs 55.10 to 59.11 (kick out, RMS down 4 dB). The kick's return at 59.11 has no picture event; the "Your company" page appears at 58.47 and its ring is mid count. Land the result page reveal (or the 64.0 settling) on 59.11. The quiz cut at 55.80 and 57.30 and 58.13 are on nothing.

### E4. Label smear in the closing transformation (77.4 to 77.9)
See above; `full_77.6.jpg`. Text pixels are being sampled as particles.
Fix: build the particle set only from the plot area (mask out everything left of the y axis, below the x axis and the four corner labels), or threshold by saturation so white and grey label pixels are dropped. Fade the footage's labels and stat row with the still over the first 8 frames instead.

### E5. Five hard cuts from footage to an empty stage (7.30, 27.30, 43.30, 53.30, 63.30)
At each, the outgoing content vanishes in one frame, one frame of bare pillar follows (frames 219, 818, 1298, 1598, 1898), then the next card fades up. Frame difference 18 to 20 against a neighbourhood of 0.1. At 7.30 the dot grid simply pops off and the search pill fades in: the dots are the signature and they just disappear. At 63.30 the result page's own quadrant chart (grey dots, blue marker) is on screen and the film cuts to unrelated scattered dots, missing an obvious handoff.
Fix: 7.30, converge the dots into the pill outline over 10 frames (or shrink the grid into the search icon). 63.30, keep the plate's chart dots, fade the page chrome, and let those dots spread into the full index cloud. 27.30, 43.30, 53.30: plate exits with scale 1 to 0.96 and opacity to 0 over 8 frames ending on the cut, incoming card starts 2 frames before, so the stage is never bare.

### E6. Pill to ring passes through a grey disc (11.27 to 11.53)
Detailed in the table.
Fix: do not fill the shape. Animate one stroked rounded rect: width from pill width to ring diameter, border radius constant, stroke from 1.5 to 8 px, fill from white to transparent within the first 3 frames while the label fades over those same 3 frames (not a one-frame pop). Fade the field outline over 4 frames. Start it 9 frames earlier so the ring is formed on the kick (E3).

### E7. Dead holds remain: 778 of 2519 frames have zero change
Longest: 15.53 to 17.00 (page just revealed, then nothing for 1.5 s), 25.93 to 27.27, 41.53 to 43.27, 47.40 to 49.20, 59.57 to 61.33. Stage scenes drift (pillar moves) but plated footage is dead still.
Fix: 1.00 to 1.025 scale push on every plate hold, and start the 17.0 scroll at 16.0.

### E8. Text sliced by the plate edge during holds
15.5 to 17.0: "Scores higher than 99% of the 5,947 companies in / Ciridae's index." second line is cut in half by the plate bottom for 1.5 s (`full_16.5.jpg`), "Durability 92.0" sits 20 px from the edge. 47.4 to 53.3: the uplift card's third row is cut at the plate bottom for 6 s.
Fix: choose scroll rest positions so a section divider or 48 px of empty space meets the plate bottom; or add a 60 px gradient fade to black at the plate's bottom edge so a crop reads as intentional.

### E9. First frame is a website nav bar on black (0.0 to 0.4)
Frames 1 to 12 show only the nav pill ("Index, Companies, Firms ... Talk to Ciridae") fading up on pure black before the pillar arrives. No flash now, but the first image of the film is navigation chrome, and the hero headline is not readable until about 1.0.
Fix: open on the pillar and the logo assembling (already lovely at 0.5 to 1.0) with the nav masked out or faded in last, after the headline.

### E10. Layout and consistency niggles
- 27.3 to 31.3 and 43.3 to 47.3: graphic cards are left-weighted (form spans x 130 to 1465, right quarter empty; $565K card x 495 to 1425 but left-aligned kicker), while the ring at 11.3 sits far right. Three different compositions for the same card type. Centre the cards under a left kicker, or commit to one offset.
- "$0" sits large on screen for about 12 frames at 43.4 before the count starts. Start the count on the first visible frame.
- Explorer is full bleed, every other clip is plated. Motivated by the dots-to-chart idea, so acceptable, but the plate should then visibly return or not; currently it is just two treatments.
- 55.8 to 58.1 quiz: three questions in 2.3 s with a jump cut at 57.30 (question 2 to question 9). Unreadable, which is fine for a montage, but the cuts should be on beats.
- End card URL is `ai-index-concept.vercel.app` under "Talk to Ciridae.": the line says talk, the link says concept demo. If that is the real destination, fine; if a contact route exists, show that.
- Music ends as a 2.5 s fade (81.0 to 83.5) under a groove that is still running. Picture fades 82.9 to 84.0. It does not resolve, it leaves. Cut the track so a phrase end or final kick lands on the logo lock or the words, and let the tail ring out.
- Encode is 3.85 Mbps. Fine detail is readable but the pillar gradients band slightly. Encode at CRF 16 to 18.

## Story for a first-time viewer

What it is: clear by 7 s ("Ciridae scored 5,947 investor-backed companies on AI. Find yours."). Who it is for: stated. Three ways in (search, companies like yours, nine questions) come across without numbered labels. What next: "Talk to Ciridae." is clear but soft. Weak spots: the comparables section (35.6 to 43.3) is text-heavy and the payoff of "companies like yours" (three names, a 37.5) is not dramatised; the Worth section drags. The first 5 s are decent, not arresting: the best image (logo into dots) arrives at 3.3, eight seconds before the music has any weight.

## Taste

About 60% launch film, 40% tidy screen recording. The stage scenes, kickers (masked word rises, consistent size and position) and the two good transforms are at the level aimed for. What keeps it out of the Linear or Vercel class: blank load frames, cursor-driven footage held static for seconds, hard cuts to bare stage, the same content told twice, and cuts that are not on the kick.

## Three changes that would raise the score most

1. Re-time to the measured kick grid (E3) and land the three big events on kicks: ring at 11.01, quiz result at 59.11, logo lock already at 78.66. Biggest perceived-quality gain for the least work.
2. Remove the double tellings and the blank plates (E1, E2): one form, one $565K with a match cut into the footage, no load gaps. Recovers about 6 s to spend on E7 and on the comparables payoff.
3. Give the five bare-stage cuts real handoffs and clean the two flawed transforms (E4, E5, E6): dots into pill at 7.3, page chart into index cloud at 63.3, stroke-only pill-to-ring, label-free chart-to-logo.

With those done I would expect transitions 8, music fit 8, footage 7.5, overall about 8. E7 to E10 are what remain between that and 8.5.

## Status of the previous critique's defects (CRITIQUE.md, cut scored 5)

| # | Defect | Status | Evidence |
|---|---|---|---|
| D1 | Chart does not become the logo | Mostly fixed | Frames 2318 to 2360: chart dots stay in place, background crossfades, dots gather into the mark. No black frame, no relocation. New artefact: label smear 77.4 to 77.9 (E4). End mark flat white, no chrome crossfade. |
| D2 | White flash at 0.27 | Fixed | Mean luma of frames 0 to 19 rises monotonically 0 to 21, no spike. Nav bar alone on black for 12 frames remains (E9). |
| D3 | 25 fps clips in a 30 fps timeline | Fixed | No periodic duplicate frames in 0.3 to 1.9, 69.3 to 70.2, 73.3 to 74.3, 58.5 to 59.5; frame differences are smooth. |
| D4 | One-frame pops to an empty stage | Partly fixed | Hero and search exits are now transforms; the empty plate no longer lingers. Still present at 7.30, 27.30, 43.30, 53.30, 63.30 (E5). |
| D5 | Double-exposed crossfades | Fixed | 31.3, 47.3, 55.8 are clean cuts with no overprint. Replaced by scale-jump cuts (E2). |
| D6 | Footage framing faults | Partly fixed | Sliced heading at 41.5 fixed (heading has padding). Hero placeholder stable on "Planet DDS". Cursor now travels to tabs and clicks. Explorer stat row has top padding. Still: explorer unplated, new sliced lines at 15.5 to 17.0 and 47.4 to 53.3 (E8), bitrate unchanged. "route around it" still visible at 20 to 22 s, which the current brief allows. |
| D7 | Frozen frames (496) | Still present | 778 zero-change frames now, runs listed in E7. Ratings scroll now rests at 20.3 to 21.1, which is an improvement. |
| D8 | Same content three times, results before inputs | Partly fixed | The graphic now shows inputs, not the answer, and Worth starts on the right section. But the form is now filled twice and $565K is shown twice (E2). |
| D9 | Title collides with footage at 67.3 | Fixed | Title is gone by frame 1991; chrome fades up from 1997. |
| D10 | Music drop has no picture | Partly fixed | Ring now appears at 11.27 to 11.30. By my measurement the drop's kick is 11.01, so it is 8 frames late (E3). In-footage events are still off grid. |
| D11 | Weak nine-questions graphic | Fixed | Nine full-width pills filling blue two per beat, 53.5 to 55.5. |
| D12 | End card | Mostly fixed | Button removed, URL set large in grey. Hold is about 2.9 s (79.8 to 82.7), not 4 s; audio fades before picture. |
| D13 | Who it is for | Fixed | Kicker at 3.8 to 7.1: "Ciridae scored 5,947 investor-backed companies on AI." Duplicate counter removed. |
| D14 | Palette | Still present | Orange, green and grey dots in the graphics at 5 to 7 and 63 to 67. Defensible now, because the colours are what make the dots-to-chart match work. |
