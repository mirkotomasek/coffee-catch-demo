import { useEffect, useRef, useState } from 'react'

const Phase = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER',
} as const
type GamePhase = typeof Phase[keyof typeof Phase]

export default function Game() {
  // Dimensions
  const PF_WIDTH = 400
  const PF_HEIGHT = 640
  const FLOOR_H = 64
  const MUG_W = 64
  const MUG_H = 36
  const SPEED = 240 // px/sec (mug)
  const DROP_SPEED = 220 // px/sec (coffee)
  const SPAWN_MS = 1200
  const DROP_MARGIN = 16
  const DROP_W = 8
  const DROP_H = 12
  const floorY = PF_HEIGHT - FLOOR_H // top edge of laptops row

  type Drop = { id: number; x: number; y: number }

  // State
  const [phase, setPhase] = useState<GamePhase>(Phase.READY)
  const [score, setScore] = useState(0)
  const [mugX, setMugX] = useState(() => (PF_WIDTH - MUG_W) / 2)
  const [drops, setDrops] = useState<Drop[]>([])

  // Refs for stable reads in RAF + handlers
  const phaseRef = useRef(phase)
  const heldRef = useRef({ left: false, right: false })
  const mugXRef = useRef(mugX)
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])
  useEffect(() => {
    mugXRef.current = mugX
  }, [mugX])

  // Keyboard: Space to (re)start, A/D to move
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const c = e.code
      if (c === 'Space' || e.key === ' ') {
        e.preventDefault()
        if (phaseRef.current === Phase.READY) {
          setScore(0)
          setMugX((PF_WIDTH - MUG_W) / 2)
          setDrops([])
          setPhase(Phase.PLAYING)
        } else if (phaseRef.current === Phase.GAME_OVER) {
          setScore(0)
          setMugX((PF_WIDTH - MUG_W) / 2)
          setDrops([])
          setPhase(Phase.READY)
          requestAnimationFrame(() => setPhase(Phase.PLAYING))
        }
      }

      if (c === 'KeyA') heldRef.current.left = true
      if (c === 'KeyD') heldRef.current.right = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      const c = e.code
      if (c === 'KeyA') heldRef.current.left = false
      if (c === 'KeyD') heldRef.current.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  // Expose drops to RAF via ref for collision checks
  const dropsRef = useRef(drops)
  useEffect(() => {
    dropsRef.current = drops
  }, [drops])

  // Animation loop (movement + spawn while playing)
  useEffect(() => {
    if (phase !== Phase.PLAYING) return
    let raf = 0
    let last = performance.now()
    const spawnAcc = { v: 0 } // seconds accumulator in stable object
    const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
    const interval = SPAWN_MS / 1000
    let idSeq = 0
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      // Move mug
      let vx = 0
      if (heldRef.current.left) vx -= SPEED
      if (heldRef.current.right) vx += SPEED
      if (vx !== 0) {
        setMugX((x) => clamp(x + vx * dt, 0, PF_WIDTH - MUG_W))
      }

      // Move drops, check catches against mug, then check for floor collision
      const moved = dropsRef.current.map((d) => ({ ...d, y: d.y + DROP_SPEED * dt }))
      const mugLeft = mugXRef.current
      const mugRight = mugLeft + MUG_W
      const mugTop = PF_HEIGHT - FLOOR_H - MUG_H
      const mugBottom = PF_HEIGHT - FLOOR_H
      let caught = 0
      const afterCatch = moved.filter((d) => {
        const dLeft = d.x
        const dRight = d.x + DROP_W
        const dTop = d.y
        const dBottom = d.y + DROP_H
        const overlapX = dLeft < mugRight && dRight > mugLeft
        const overlapY = dBottom >= mugTop && dTop <= mugBottom
        const isCaught = overlapX && overlapY
        if (isCaught) caught++
        return !isCaught
      })
      if (caught) setScore((s) => s + caught)
      const hitFloor = afterCatch.some((d) => d.y + DROP_H >= floorY)
      if (hitFloor) {
        setPhase(Phase.GAME_OVER)
        setDrops([]) // remove drops after game over
        cancelAnimationFrame(raf)
        return
      }

      // Spawn new drops at fixed interval
      spawnAcc.v += dt
      let toSpawn = 0
      while (spawnAcc.v >= interval) {
        spawnAcc.v -= interval
        toSpawn++
      }
      if (toSpawn > 0 || afterCatch.length !== dropsRef.current.length) {
        const minX = DROP_MARGIN
        const maxX = PF_WIDTH - DROP_MARGIN - DROP_W
        const arr = afterCatch.slice()
        for (let i = 0; i < toSpawn; i++) {
          const x = Math.random() * (maxX - minX) + minX
          arr.push({ id: idSeq++, x, y: -DROP_H })
        }
        setDrops(arr)
      } else if (afterCatch !== dropsRef.current) {
        setDrops(afterCatch)
      }

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  // Styles
  const playfieldStyle: React.CSSProperties = {
    position: 'relative',
    width: PF_WIDTH,
    height: PF_HEIGHT,
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    background: '#ffffff',
    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)',
    overflow: 'hidden',
  }

  const hudStyle: React.CSSProperties = {
    position: 'absolute',
    top: 8,
    left: 12,
    fontSize: 14,
    fontWeight: 600,
    color: '#374151',
    userSelect: 'none',
  }

  const overlayStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'grid',
    placeItems: 'center',
    background: 'rgba(255,255,255,0.7)',
    color: '#111827',
    textAlign: 'center',
    fontWeight: 600,
    padding: 24,
  }

  const floorStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FLOOR_H,
    background: '#f9fafb',
    borderTop: '1px solid #e5e7eb',
  }

  const mugStyle: React.CSSProperties = {
    position: 'absolute',
    left: mugX,
    bottom: FLOOR_H,
    width: MUG_W,
    height: MUG_H,
    background: '#c2410c',
    border: '1px solid #9a3412',
    borderRadius: 6,
    boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }
  const mugEmojiStyle: React.CSSProperties = {
    fontSize: 18,
    lineHeight: 1,
    userSelect: 'none',
    transform: 'translateY(1px)',
  }

  const dropStyleBase: React.CSSProperties = {
    position: 'absolute',
    width: DROP_W,
    height: DROP_H,
    background: '#6b3a1a',
    borderRadius: 999,
    boxShadow: '0 1px 0 rgba(0,0,0,0.15)',
    zIndex: 1,
  }

  // Laptops row (purely visual)
  const LAP_W = 44 // cell width used to estimate count
  const lapCount = Math.max(1, Math.floor(PF_WIDTH / LAP_W))
  const laptopRowStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FLOOR_H,
    display: 'grid',
    gridTemplateColumns: `repeat(${lapCount}, 1fr)`,
    alignItems: 'end',
    justifyItems: 'center',
    padding: '6px 8px',
    gap: 6,
  }
  const laptopEmojiStyle: React.CSSProperties = {
    fontSize: 24,
    lineHeight: 1,
    userSelect: 'none',
  }

  return (
    <div style={{ display: 'grid', placeItems: 'center', width: '100%' }}>
      <div style={playfieldStyle} role="region" aria-label="Coffee Catch playfield">
        {/* HUD */}
        <div style={hudStyle}>Score: {score}</div>

        {/* Mug */}
        <div style={mugStyle} aria-label="mug">
          <span style={mugEmojiStyle} role="img" aria-label="coffee">☕️</span>
        </div>

        {/* Drops */}
        {drops.map((d) => (
          <div
            key={d.id}
            style={{
              ...dropStyleBase,
              left: d.x,
              top: d.y,
            }}
            aria-hidden="true"
          />
        ))}

        {/* Floor */}
        <div style={floorStyle} aria-hidden="true" />
        {/* Laptops row (visual only) */}
        <div style={laptopRowStyle} aria-hidden="true">
          {Array.from({ length: lapCount }, (_, i) => (
            <span key={i} style={laptopEmojiStyle} role="img" aria-label="laptop">💻</span>
          ))}
        </div>

        {/* Overlays */}
        {phase === Phase.READY && <div style={overlayStyle}>Press SPACE to play</div>}
        {phase === Phase.GAME_OVER && (
          <div style={overlayStyle}>Score: {score} — Press SPACE to replay</div>
        )}
      </div>
    </div>
  )
}
