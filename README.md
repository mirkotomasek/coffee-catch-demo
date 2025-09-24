# Coffee Catch Demo for AI Summit Sarajevo

This repo is a coding agent AI demo demonstrated at AI Summit Sarajevo. The used prompts for the CLI tools are below.

----------


## Prompt 0 — Fresh scaffold

```
Goal: Create a minimal React + TypeScript app using Vite. No external libraries.
Tasks:
- Initialize a Vite React + TS project named coffee-catch.
- Add a single <App> rendering a centered <Game/> component.
- Include a tiny global CSS reset so the canvas area fills the viewport height and has a neutral background.
- Configure npm scripts: dev, build, preview.

Acceptance:
- `npm run dev` launches and shows “Game goes here” centered on screen.
- No warnings or TypeScript errors.

```

----------

## Prompt 1 — Game shell & phases

```
Goal: Implement a minimal Coffee Catch game container and phase machine.

Tech constraints:
- React + TypeScript only. No external libs.
- Single component file `src/Game.tsx` is OK.
- Use function components and hooks.

Implement:
- A fixed playfield (e.g., width 400px, height 640px) centered in the page with a subtle border.
- Enum gamePhase: "READY" | "PLAYING" | "GAME_OVER".
- HUD showing score (integer).
- Overlays:
  - READY: “Press SPACE to play”
  - GAME_OVER: “Score: {score} — Press SPACE to replay”
- Wire keyboard: Space transitions READY→PLAYING and GAME_OVER→READY then immediately to PLAYING.

Acceptance:
- I can press SPACE to enter PLAYING and SPACE from GAME_OVER to restart.
- No drops or movement yet.

```

----------

## Prompt 2 — Mug entity + A/D movement

```
Goal: Add a controllable Mug just above the bottom laptops row.

Implement:
- A "floor line" near the bottom (reserve ~64px for laptops row).
- Mug rectangle (e.g., width ~64px, height ~36px) positioned just above the laptops, centered initially.
- Keyboard controls:
  - Hold 'A' to move left, 'D' to move right.
  - Movement is continuous while keys are held.
- Clamp mug within playfield bounds.
- Implement with requestAnimationFrame and a velocity computed from held keys (e.g., 240 px/sec).
- Clean up listeners on unmount.

Acceptance:
- In PLAYING phase, holding A/D moves the mug smoothly; releasing stops.
- Mug can’t leave the playfield.

```

----------

## Prompt 3 — Laptops row (visual only)

```
Goal: Draw a laptops row along the bottom.

Implement:
- Render a row of 💻 emojis or simple div “laptop” blocks that span the bottom width.
- Place this row visually below the mug (the mug floats just above it).
- This row is purely visual; no interaction yet.

Acceptance:
- I see a neat laptops strip along the bottom.
- Mug sits just above it.

```

----------

## Prompt 4 — Falling drops (spawn + motion)

```
Goal: Add falling coffee drops.

Implement:
- A Drop type with id, x, y.
- Spawn drops at a fixed initial interval (~1200ms) at random x ∈ [margin, width - margin]. Start spawning only during PLAYING.
- Move drops down at constant speed (e.g., 220 px/sec) using the same requestAnimationFrame loop.
- Remove drops that are caught (later) or after game over; otherwise keep them in state while playing.

Acceptance:
- In PLAYING, I see drops spawn at the top and fall straight down at a steady pace.
- No scoring or game over yet.

```

----------

## Prompt 5 — Catch detection + scoring

```
Goal: Catch drops with the mug and increment score.

Implement:
- Simple rectangle-rectangle overlap (OK to represent the drop as a small square).
- If a falling drop intersects the mug rectangle, increment score by 1 and remove that drop.
- Keep everything else unchanged.

Acceptance:
- When the mug overlaps a drop, the drop disappears and score increases by 1 immediately.

```

----------

## Prompt 6 — Fail condition: any uncaught drop reaching bottom

```
Goal: End the game when a drop hits the laptops line.

Implement:
- Define a floorY (top edge of the laptops row).
- If any drop's y exceeds floorY without being caught, set phase=GAME_OVER and stop spawning/motion.
- On GAME_OVER, ensure all timers/raf loops are inactive.

Acceptance:
- If I miss a drop and it reaches the bottom, the game freezes and shows GAME_OVER overlay with my score.
- Pressing SPACE restarts to READY→PLAYING and score resets to 0.

```

----------

## Prompt 7 — Difficulty ramp (more drops over time)

```
Goal: Increase challenge over time by reducing the spawn interval.

Implement:
- Start spawn interval at ~1200ms.
- Every 10 seconds of PLAYING time, reduce interval by ~100ms until a minimum of ~450ms.
- Apply changes on the next scheduled spawn; don't reschedule already scheduled timeouts.
- Keep drop fall speed constant.

Acceptance:
- The longer I survive, the more frequently drops spawn (noticeable but not chaotic).
- Interval never drops below ~450ms.

```

----------

## Prompt 8 — Minimal HUD + overlays polish

```
Goal: Finalize minimal UI text and layout.

Implement:
- During PLAYING: show "Score: {score}" top-left (small, readable).
- READY overlay: center text “Coffee Catch — Press SPACE to play”.
- GAME_OVER overlay: center text “Score: {score} — Press SPACE to replay”.
- Keep visuals simple and legible; no extra effects.

Acceptance:
- Text is readable and doesn't interfere with gameplay.
- Overlays appear only in their respective phases.

```

----------

## Prompt 9 — Cleanup & guardrails

```
Goal: Ensure code is tidy and predictable for a live demo.

Implement:
- Put all per-frame work behind a single requestAnimationFrame loop; pause it outside PLAYING.
- Ensure all event listeners and timers are registered in PLAYING and disposed when leaving PLAYING or unmounting.
- Keep everything in TS with proper types; no ESLint/TS errors.
- Avoid external libraries, sounds, or assets.
- Create a proper .gitignore to git track only vital parts.

Acceptance:
- Starting, playing, game over, and replaying do not create multiple loops or listeners (no runaway CPU).
- Code compiles cleanly with TypeScript and runs without console errors.

```

----------
