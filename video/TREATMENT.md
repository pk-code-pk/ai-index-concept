# TREATMENT: "You are one dot."

## 1. What the references do (watched frame by frame)

480p files in `video/refs/`, contact sheets and 16-frame strips in `video/refs_work/`. Cuts = ffmpeg scene > 0.25. Events = scene > 0.08 merged within 0.4 s (catches soft changes). First six read in full; last four for 30 s plus statistics.

| Film, channel, youtu.be id | Length | Cuts | Events, median gap |
|---|---|---|---|
| Introducing Linear Agent, Linear, mRql2VJ99gM | 54.9 s | 0 | 7, 5.6 s |
| Introducing v0, Vercel, By9wCB9IZp0 | 47.5 s | 0 | 3, 16.9 s |
| New Raycast, Raycast, Mi173xGb0ZA | 38.6 s | 7 | 10, 2.7 s |
| Arc 1.0, The Browser Company, n5Vwrj1gEWs | 34.3 s | 20 | 21, 1.2 s |
| That's Framer, Framer, 8AHPXm9Y6mI | 37.5 s | 3 | 12, 1.7 s |
| Notion 3.0: Agents, Notion, R1cF4T4lgI4 | 90.0 s | 9 | 28, 2.0 s |
| Cursor 2.0 (channel listed as "Grok Build"), An8IM-kPyms | 64.4 s | 3 | 14, 3.7 s |
| Perplexity Computer, Perplexity, qOsEYyQuxbU | 94.4 s | 1 | 8, 6.4 s |
| Stripe Sessions 2024, Stripe, KH0_HM6e66w | 108.9 s | 85 | 86, 0.94 s |
| MacBook Pro, Apple, JlS6RmAJKnE | 59.9 s | 15 | 16, 2.1 s |
| Ours | 84.0 s | about 12 | about 29, about 2 s |

- **One object persists.** v0: the headline "What will you ship?" gets a pill drawn around it and becomes the prompt box, on screen for 28.9 s without a cut. Raycast: the launcher bar grows results, shrinks to an emoji tile, becomes a voice pill. Linear: one tilted plane with shallow focus. Notion: the agent's face. Framer: the blue selection box draws the page.
- **Almost no title cards.** Linear has no words until its end line at 45 s. Raycast has none. Notion shows one headline for 2 s, then product. Cursor alternates card and screen and is the dullest.
- **UI is fragments.** One input or four rows fill the frame at 3 to 6 times size. The full window is a brief pull-back.
- **The camera never rests.** Every hold pushes or drifts.
- **Few cuts, long moves.** Energy comes from transformation. Fast cutting belongs to live footage (Arc, Stripe).
- **Never:** a headline parked in a corner beside a floating card, an idle cursor, a constant-speed page scroll.

Ours does all three. That is why it reads as card, footage, repeat.

## 2. The single idea

**You are one dot.** 5,947 dots, one is blue, and the film never loses it. Every section is something that happens to that dot: it is found, measured, compared, grown, and at the end it joins the constellation.

Verdict on the seed: keep it, make it stricter. It is our persistent object (v0's pill, Raycast's bar), and the real site already draws the company as one blue dot on its map (24 to 26 s, 62 s). The improvement: the dot is also the cut anchor, so every transition passes through it and the film becomes one move. Only Ciridae has a real population where the viewer is literally a point, and a logo of joined stars for that point to become.

## 3. Beat sheet (120 bpm, kicks every 0.5 s from 11.0)

| Time | On screen | What moves | Source |
|---|---|---|---|
| 0.0 to 3.0 | Chrome logo beside the light pillar. No text. | Slow push in | `hero.mp4` |
| 3.0 to 5.0 | Logo sheds into 5,947 dots. One is blue. "5,947 companies. One is yours." | Blue dot holds centre while the rest scatter | existing logo-to-dots canvas |
| 5.0 to 7.0 | Dots settle into the grid | Constant 4 percent push toward the blue dot; dots drift 1 to 2 px | canvas |
| 7.0 to 10.5 | "Find yours." Search pill types "Planet DDS" | Cloud dims to 15 percent behind the pill; blue dot stays lit | existing pill graphic over canvas |
| 10.5 to 11.0 | Pill collapses onto the dot | 15-frame eased morph | native |
| 11.0 (drop) to 15.0 | Ring draws around the dot, dot opens into 83.1 | Count on the kick | `RingScene` |
| 15.0 to 24.5 | Result page | Iris out of the ring; two eased scroll steps landing 21.0 and 23.0 | `v8_scroll.mp4` |
| 24.5 to 27.0 | Real map at 2.5 times, the site's own blue dot centred | Thin white locator ring closes on it | `v8_scroll.mp4` crop plus SVG ring |
| 27.0 to 31.0 | Plate fades, dot stays, turns hollow. "Not listed? See companies like yours." Form fills. | Dot empties to an outline | native form |
| 31.0 to 35.0 | Three dots leave the cloud and dock beside the hollow dot | Each docks on a kick (33.0, 33.5, 34.0) | canvas |
| 35.0 to 39.0 | The three rows with scores, large | Each dot unfolds into its row; first row clicked on 37.0 | `v8_match.mp4` crop |
| 39.0 to 45.0 | "See what AI could add to profit." | Dot radius grows with the count, $52K to $565K | native card, radius tied to counter |
| 45.0 to 49.0 | $565K match cut to the real page, settle on the right card at 1.5 times | Keep the existing cut | `v8_profit.mp4` |
| 49.0 to 54.5 | "Or answer nine questions." Hollow dot, empty ring in nine segments | First question as a large fragment | `v8_quiz.mp4`, SVG ring |
| 54.5 to 59.0 (breakdown) | Quiz left at 0.8 scale, ring right on black | One segment fills per hat hit | `v8_quiz.mp4` plus ring |
| 59.0 (kick returns) | Ring closes, dot fills blue, 61.9 | Hard cut to the result | `v8_qres.mp4` |
| 63.0 to 67.0 | Dot drops back into the cloud. "The whole index, open to explore." | Result dots loosen into cloud | existing chart-to-cloud |
| 67.0 to 77.0 | Explorer, full bleed; views change at 69, 71, 73, 75 | Locator ring tracks our dot through each regroup | `v6_chart.mp4` plus ring |
| 77.0 to 78.5 | Dots fold into the logo. The blue dot goes last. | It flies to the top star | existing dots-to-logo |
| 78.5 (hit) | Dot lands, turns white, logo solid. "Talk to Ciridae." | Text fully on at the hit | native |
| 79.0 to 84.0 | ai-index-concept.vercel.app | Hold; picture and audio fade together | end card |

## 4. Five highest-impact changes, ranked

1. **Thread the dot.** Add a `HeroDot` layer above everything in `Launch.jsx`: one `{x, y, r, fill}` track with `interpolate` between keyframes at each beat above, flat #4d8dff (the film's existing blue), no glow. Exclude one index from every particle system (`dots.json`, `qpts.json`, `logopts.json`) and let `HeroDot` draw it.
2. **Cut through the dot.** Replace each fade to an empty stage with a circular `clip-path` on the incoming plate, centred on `HeroDot`, expanding over 8 frames. Kick-grid frames unchanged.
3. **Land the ending.** Give the excluded particle a delayed path to the top star in `endpts.json`, arriving at frame 2355. Blue to white over 6 frames. Text opacity 1 at 2355.
4. **Fragments and a moving camera.** Wrap every `OffthreadVideo` in a `Camera` component: scale 1.0 to 1.04 over each hold, default crop 1.5 to 2.5 times on the element the headline names.
5. **Quiz builds the ring.** Replace the nine pills with a nine-segment SVG ring (`strokeDasharray`), one segment per hat hit at 55.23 + 0.5k, closing at 59.0.

If per-view coordinates for the hero company are not in `dots.json`, show the locator only on the two Map views.

## 5. Remove

- The nine numbered pills and the four seconds they take.
- The 35.5 to 40.7 cursor idle over a cropped list.
- The 20.0 to 24.5 constant scroll.
- Every bare-stage dip between sections.
- The nav bar on every plate (crop it out, which also removes the two nav pops).
