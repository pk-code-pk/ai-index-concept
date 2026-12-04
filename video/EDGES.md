# EDGES: finishing audit, ciridae-launch-CHECKPOINT-round5.mp4

These are edge and finish problems only, ordered from most to least visible. Frame numbers are 0-based at 30 fps, and x/y are in 1920x1080 frame px. The evidence stills are in `video/out/edges/`. The full-res frames are `out/edges/f/NNNN.jpg` (every 5th frame) and `out/edges/a/` (every frame around each suspect moment).

1. **Profit card caption runs past the card's right edge.** Frames 1710 to 1767 (57.0 to 58.9 s). "Illustrative estimate, on $40M revenue and 220 people" ends at about x=1397. The card's right edge is at x=1353, so "people" sits across the border and outside the card for 1.9 s.
   Evidence: `profit_caption_overflow_f1740.jpg`.
   Fix (Launch.jsx:297 and 300): widen the card from 806 to 900 (left stays at PN.x-150), or drop the caption from fontSize 28 to 24. Either way, keep at least 48 px of right padding.

2. **Footnote lines are sliced by the footage plate's bottom edge**, in five places. The plate bottom is at about y=1024.
   - a) Frames 1100 to 1222 (36.7 to 40.7 s), about 4 s. "Public companies are much larger than most private ones: even the smallest of these has 94" sits at y 1002 to 1018, right on the border, with its descenders touching it. During 1100 to 1120 the tops of a second line also peek through. Evidence: `cut_footnote_f1130.jpg`.
   - b) Frames 525 to 630 (17.5 to 21.0 s). "Durability of 92.0 is the average of these five ratings, times ten." is cut in half. Evidence: `cut_durability_note_f560.jpg`.
   - c) Frames 645 to 730 (21.5 to 24.3 s). The third line of "Healthcare median of each rating, across 1,082 scored companies..." is cut in half. Evidence: `cut_median_note_f690.jpg`.
   - d) Frames 1475 to 1532 (49.2 to 51.1 s). "Want to change an answer? Review your answers" is cut in half. Evidence: `cut_review_answers_f1510.jpg`.
   - e) Frames 1785 to 1940 (59.5 to 64.7 s). The "How this is calculated" row is cut in half under the profit tabs. Evidence: `cut_how_calculated_f1830.jpg`.

   Fix: change the scroll offset in each hold so the last whole line ends at least 32 px above the plate bottom. Shift the footage up 40 to 60 px, or down so the line is fully hidden. Also add a 48 px bottom fade inside the plate (plate background from 0 to 1 opacity) so partial lines dissolve instead of slicing.

3. **The cursor parks on the data it should be pointing at.**
   - Company rows, frames 1145 to 1222 (38.2 to 40.7 s). The arrow covers "94", "282" and "219" in "N times your revenue", which are the key numbers in each row. Evidence: `cursor_on_data_f1160_1185_1205.jpg`.
   - Quiz, frames 1330 to 1466 (44.3 to 48.9 s). The arrow sits on the middle of each answer's text ("regulated", "hands-on", "elsewhere", "coordination", "data,", "work", "three", "complex"). At frame 1450 it sits in the gap below option 3 while option 3 is the one selected. Evidence: `cursor_on_answers_f1340_1360_1390.jpg`.

   Fix: land the hotspot on empty row space. For company rows use x of about 1700 (left of the score) at row centre y. For quiz answers use about 110 px left of the radio, at the row's vertical centre, inside the card.

4. **The quiz plate clips its own content.** For Q4 to Q7 and Q9, frames 1390 to 1466 (46.3 to 48.9 s), the three-line questions push option 5 down. Its card's bottom border and padding are cut by the plate bottom at y=962, and the text sits about 12 px from the edge. For Q1 to Q3, frames 1295 to 1385, the top of a dark "Next" pill peeks through the plate bottom (about x 280 to 440, y 948 to 962).
   Evidence: `quiz_opt5_cut_f1395.jpg`, `quiz_next_peek_f1315.jpg`.
   Fix: extend the quiz plate bottom by 72 px (to about y=1034), or scale the quiz footage to 0.93 about its top edge. Then either show the whole Next button or mask it out completely.

5. **The blue dot travels across text.**
   - Frames 330 to 337 (11.0 to 11.2 s): it rises through the counting ring numbers "25.6 / 36.4 / 45.6". Evidence: `dot_over_ring_number_f328_338.jpg`.
   - Frames 993 to 998 (33.1 to 33.3 s): it sits on "Change these", between "n" and "g". Evidence: `dot_on_change_these_f995.jpg`.
   - Frames 1660 to 1671 (55.3 to 55.7 s): it crosses "uplift" and then the "$" of the counter. Evidence: `dot_over_profit_label_f1658_1672.jpg`.
   - Frames 1772 to 1783 (59.1 to 59.4 s): it crosses "employee", then "Illustrative", then sits between the "6" and "5" of "$565K". Evidence: `profit_handoff_f1762_1781.jpg`.

   Fix: route the dot on an arc that clears text by at least 16 px, or drop its opacity to 0 for the frames listed and fade back in at its rest point.

6. **The profit card's caption wording changes at the handoff.** Frames 1765 and 1769 (58.8 to 59.0 s). The native card reads "Illustrative estimate, on $40M revenue and 220 people". The site card it hands off to reads "Illustrative estimate. 6% on current EBITDA of $9.0M." The number matches ($565K); the caption does not.
   Evidence: `profit_handoff_f1762_1781.jpg`.
   Fix: use the site's caption text verbatim in Launch.jsx:300, and widen the card as in item 1.

7. **The handoff zoom starts on a crop that cuts text.** Frames 1769 to 1776 (59.0 to 59.2 s). The site footage enters zoomed in. The left "Your business" card is clipped by the plate's left edge ("our business", "nnual revenue", "ive placeholders"), and a cut-off paragraph line shows at the plate top ("...a rough first-year EBITDA gain from an...").
   Evidence: `profit_handoff_f1762_1781.jpg`.
   Fix: start the zoom at 1.15x or less, or keep the left card at opacity 0 until frame 1777.

8. **The scatter charts sit too high in the plate.** Frames 750 to 860 (25.0 to 28.7 s) and 1560 to 1645 (52.0 to 54.8 s). The "100" y-tick and the top row of dots are 16 to 30 px below the plate top. Below the legend there are about 110 px of empty plate.
   Evidence: `chart_framing_f800.jpg`.
   Fix: shift the chart footage down 40 px inside the plate, so top and bottom margins are both about 60 px.

9. **The form's button nearly touches the frame bottom.** Frames 875 to 990 (29.2 to 33.0 s). The bottom of the "Show companies like mine" pill is at about y=1056, which leaves 24 px to the frame edge. The headline above has about 100 px of top margin, and the gap from headline to form is about 180 px.
   Evidence: `form_button_bottom_f960.jpg`.
   Fix: move the whole form block up 64 px (FORM.top minus 64), so the bottom margin is about 88 px.

10. **The iris collapse leaves orphan fragments.**
    - Frames 1221 to 1226 (40.7 to 40.9 s): the shrinking disc still shows a lone "37.5 opportunity" row with its arrow, plus the plate's grey top band as a flat strip across the disc's top.
    - Frames 1470 to 1473 (49.0 to 49.1 s): partial words ("ompany", "onal", "ores are set by", "5,947 com") are visible in the opening disc, and the cursor pops in mid-reveal at frame 1473.

    Evidence: `iris_orphans_f1218_1227.jpg`, `iris_orphans_f1467_1473.jpg`.
    Fix: fade the plate content (not the plate background) to 0 over the first 4 frames of a collapse. On reveals, hold content at 0 until the disc radius passes 60% of the plate, and hide the cursor until the reveal finishes.

11. **The blue dot is parked on the plate's corner border.** In every footage hold (for example frames 420 to 500, 1010 to 1220, 1490 to 1640, and 1800 to 1940) it rests at (1816, 54), centred on the plate's 1 px rounded corner, so the border runs through it. In the index scene (frames 2055 to 2310) there is no plate, but the dot still parks at the same spot, floating. At frame 2270 the cursor sits on top of it.
    Fix: park it 24 px inside the corner at about (1792, 78), and keep that spot in the plate-less index scene.

12. **The score ring changes colour at the handoff.** Frames 330 to 348 (11.0 to 11.6 s). The native ring's unfilled track is white, fading to light grey, while the site ring it becomes uses a dark track (about rgba(255,255,255,0.1)). The track visibly darkens around frame 350. The number also starts grey (frame 330) where the site number is white.
    Evidence: `dot_over_ring_number_f328_338.jpg`.
    Fix: draw the native track at the site's track colour from the first frame, and set the number to #fff at full opacity once the ring scales in.

13. **Two dot grids show at once at the index handoff.** Frames 2058 to 2068 (68.6 to 68.9 s). During the cross-fade the native jittered dots and the site's column-aligned dots are both visible, offset from each other, so every cluster looks double for 0.35 s.
    Fix: shorten the cross-fade to 4 frames, or snap the native dots onto the site's column x positions before the fade starts.
