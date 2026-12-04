# Launch video craft brief (80s, Remotion)

Researched 2026-12-03, web only. Labels: **[S]** = stated by a linked source. **[J]** = my craft judgment, a starting value to test, not a sourced norm. I found no published shot-by-shot breakdowns of Linear, Vercel, Stripe, Arc, Framer, Notion or Apple films, so frame counts below are [J]. Verify by frame-stepping two benchmark films before locking the edit.

## 1. Structure and pacing
- [S] 60 to 90s is the standard hero length. Common allocation: problem ~10s, reveal ~15s, three feature beats ~25s, CTA ~10s. Hook must land in 3 to 5s and read with sound off. ([Atlassian](https://www.atlassian.com/blog/marketing/product-launch-video), [Advids](https://advids.co/blog/saas-social-launch-video-blueprint))
- [S] Raycast's 39s teaser is only cropped, dark fragments of real UI, opening on a glowing search bar. Closest benchmark to this product's look. ([moonb](https://www.moonb.io/blog/product-launch-video))
- [S] Build the launch around one clear change, not a feature list. ([open-design](https://open-design.ai/blog/product-launch-video-storytelling/))
- [J] For 80s: 22 to 30 shots, 1.5 to 4s each, one 5 to 6s hold on the dot scatter. Open on the hero image (light pillar or dots in motion) by frame 1, not a logo fade-up. End: logo, one line, URL, 2.5 to 3s still hold, music tail rings out.

## 2. Transition grammar
- [S] Hard cut is the default: use it for topic changes and rhythm. Never use an effect to hide an unresolved cut. ([open-design](https://open-design.ai/blog/motion-graphics-transitions/))
- [S] Match cut: shared shape keeps the same size and position across the cut. Push in and cut at the element's fastest movement. ([School of Motion](https://www.schoolofmotion.com/blog/six-essential-motion-design-transitions-tutorial))
- [S] Shared element: one dependable anchor, smallest set possible, change only 1 to 2 properties (scale, position), move the container first then reveal details. Do not morph unrelated scenes.
- [S] Dissolve is acceptable for emphasis shifts, time passing, and the final fade. Not between UI screens.
- [S] Zoom through a sub-frame (follow the cursor into a panel) to reveal the next shot.
- **Dots to logo in one shot** [J, built on the particle-reform and match-cut sources]: give every dot a stable id. Sample target points on the logo outline with `getLength` + `getPointAtLength`. Per dot, interpolate scatter position to target with a spring staggered by distance from centre, add a slight curved path via noise, and converge colour to white/accent. When the dots resolve, swap to the chrome logo at identical size and position during peak motion, with the camera still pushing in.

## 3. Screen footage
- [S] Screen Studio's recipe: zoom in just before a click, follow the cursor otherwise, smooth and enlarge the cursor, motion blur on cursor moves, zooms and pans, physics-based zoom easing. ([Screen Studio](https://www.screen.studio/guide/animations-motion))
- [S] Speed raw recordings 200 to 400%. ([Highlight](https://dev.to/highlight/how-to-create-animated-product-stories-2bcd))
- [S] Do not animate camera and UI state at the same instant. Do not add motion to a panel that already animates. Check joins for black frames, clipped shadows, mismatched crops.
- [S] Rebuilt UI: cursor targets real elements, moves on arcs, UI state keyframed to clicks. ([remotion-cinematic writeup](https://dev.to/bojan_josifoski_76e9fd65d/how-i-built-a-programmatic-video-engine-for-saas-product-demos-5292))
- [J] Dark app on black: use full-bleed crops or a borderless plate with a 1px hairline and soft accent glow. No browser chrome, no device mockup. Rebuild hero moments natively. Use recordings only for dense real screens, captured at 2x.

## 4. Typography
- [S] Only the stable hold counts as reading time. Shorten entrances and exits before lengthening the scene. WPM = words / stable seconds x 60. Two lines maximum. More words means less motion. ([open-design](https://open-design.ai/blog/on-screen-text-duration/))
- [J] Geist at 6 to 9% of frame height for headlines (65 to 100px at 1080p), 3 to 7 words, tracking -2 to -3%. Line or word reveals with a 2 to 3 frame stagger, 8 to 12 frame entrance, hold at least 1.2s plus 0.3s per word. One type size per shot, same baseline position across shots.

## 5. Sound
- [S] Pick the music first and build edit rhythm around it. ([XO3D](https://xo3d.co.uk/guides/sound-design-product-films/))
- [S] Sync subtle sounds to movement. Avoid chimes that imply the product confirmed something. A hit should point at the result, not the transition. ([open-design](https://open-design.ai/blog/sound-design-product-videos/), [Videomaker](https://www.videomaker.com/how-to-combine-sound-effects-with-motion-graphics/))
- [J] Add a sparse layer: low whoosh on camera pushes, soft tick on clicks, one sub hit on the logo resolve. Mix 12 to 18 dB under music. Put cuts on the beat or 1 to 2 frames early.

## 6. Remotion (official packages, from remotion.dev docs)
- `@remotion/transitions`: `<TransitionSeries>` with `.Sequence`, `.Transition` (`timing`, `presentation`, `motionBlur` from v4.0.545), `.Overlay` (v4.0.415, sits on a cut without shortening it). `linearTiming({durationInFrames})`, `springTiming({config:{damping:200}})`. Total = sum of sequences minus transitions. Custom presentations get `presentationProgress` and `presentationDirection`. [Docs](https://www.remotion.dev/docs/transitions/transitionseries)
- `@remotion/motion-blur`: `<HtmlInCanvasMotionBlur width height samples={8} shutterAngle={180}>` (v4.0.529+). Docs now mark `<Trail>` and `<CameraMotionBlur>` as not recommended. Video children share one frame across samples. [Docs](https://www.remotion.dev/docs/motion-blur/html-in-canvas-motion-blur)
- `@remotion/paths`: `evolvePath(progress, d)` returns `strokeDasharray`/`strokeDashoffset` for line draws. `interpolatePath`, `getPointAtLength`, `getTangentAtLength`, `getLength`. [Docs](https://www.remotion.dev/docs/paths/)
- `@remotion/noise`: `noise3D(seed, x, y, frame * 0.01)` returns -1 to 1, for dot drift. [Docs](https://www.remotion.dev/docs/noise/noise-3d)
- `@remotion/layout-utils`: `fitText({text, withinWidth, fontFamily, fontWeight})` returns `fontSize`. Load Geist first and set `validateFontIsLoaded: true`. Also `measureText`, `fitTextOnNLines`. [Docs](https://www.remotion.dev/docs/layout-utils/fit-text)
- `@remotion/media-utils`: `useWindowedAudioData` (wav only) + `visualizeAudio({audioData, frame, fps, numberOfSamples: 16})`, values 0 to 1, index 0 is bass. Use for a subtle pillar glow pulse. [Docs](https://www.remotion.dev/docs/visualize-audio)
- `spring({frame, fps, config, durationInFrames, delay})`: defaults mass 1, damping 10, stiffness 100 bounce. Use `damping: 200` for UI and camera. [Docs](https://www.remotion.dev/docs/spring)
- `@remotion/shapes`: `makeCircle` etc. return path strings for masks and iris reveals.
- Techniques worth borrowing (not code): [remotion-cinematic](https://github.com/codeverbojan/remotion-cinematic) has one global camera rig, keyframes tied to scene names rather than absolute frames, and DOM-id cursor targets. [trycua/launchpad](https://awesome.ecosyste.ms/projects/github.com%2Ftrycua%2Flaunchpad) is a monorepo of shared scene components. Neither inspected at code level.

## 7. Ten amateur / AI tells and fixes [J, informed by the sources above]
1. Bouncy default springs. Fix: `damping: 200` or one shared ease-out.
2. Crossfade between every scene. Fix: hard cuts on beat, 2 to 3 designed transitions total.
3. Everything fades in and scales up from centre. Fix: vary entrances, motivate direction.
4. Constant floating drift and no stillness. Fix: let shots settle, hold stills.
5. Text gone before it can be read. Fix: measure stable hold.
6. Raw recording with jittery cursor in a browser frame. Fix: crop, smooth, rebuild.
7. Camera and UI change simultaneously. Fix: sequence them.
8. No motion blur on fast moves. Fix: blur on pushes and whips only.
9. Glow, gradient and particle overload, more than one accent. Fix: black, white, one blue.
10. Cuts ignore the music, no sound design, weak ending. Fix: cut to the track, sparse SFX, 3s end hold.
