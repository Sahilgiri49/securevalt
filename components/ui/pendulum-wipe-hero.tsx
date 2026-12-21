"use client"

import * as React from "react"
import { ArrowRight, Menu, Search, ShoppingBag, X } from "lucide-react"

/**
 * PendulumWipeHero
 *
 * A fashion label's landing hero. A silver hanger charm hangs on a cord from a
 * pivot far above the frame, and the cord's line is a hard wipe edge between
 * two faces of the same page: black (the question) and bone (the answer). Every
 * swing inverts the page under the cord, nav and button included, and each face
 * loads its next headline only while it is fully hidden, so the copy never pops.
 *
 * Physics: a damped double pendulum (cord + charm turning on its ring), fixed
 * 240 Hz steps. Drag and fling the charm, tap it for a tug, brush the cord with
 * the mouse, or focus it and use the arrow keys. When nobody touches it, an
 * energy pump keeps it swinging just wide enough to clear the headline.
 *
 * Everything else is a working storefront header: real links, search and bag
 * buttons (with a live count), one call to action, and a mobile menu sheet.
 */

export type WipeLink = { label: string; href: string }

export type PendulumWipeHeroProps = {
  /** Any CSS length. Keep it definite: the hero lays out against it. */
  height?: number | string
  /** Label wordmark, top left. */
  brand?: string
  links?: WipeLink[]
  /** Black-face headlines (the question). Use \n for the line break. */
  questions?: string[]
  /** Bone-face headlines (the answer). Use \n for the line break. */
  answers?: string[]
  /** Supporting line under the headline. */
  tagline?: string
  ctaLabel?: string
  ctaHref?: string
  /** Items in the bag; shown on the bag button. */
  bagCount?: number
  onBag?: () => void
  onSearch?: () => void
  /** Charm image: transparent, ring at the top centre, 240 x 292 ratio. */
  charm?: string
  /** Keep swinging while idle. */
  autoplay?: boolean
  /** Dark face background / light face foreground color. */
  inkColor?: string
  /** Light face background / dark face foreground color. */
  boneColor?: string
  /** Optional custom action renderer for the top-right nav area. */
  renderTools?: (ctx: { fg: string; bg: string; tabIndex: number | undefined }) => React.ReactNode
  /** Optional custom click handler for the CTA button. */
  onCtaClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void
  className?: string
}

const INK = "#141414"
const BONE = "#ece7dd"
const CHARM =
  "https://cdn.21st.dev/assets/mirror/ba/ba8ebcd0963f7c93bb622357a14b028750429b87f91856132b81b8f7260508ef.webp"

const DEFAULT_LINKS: WipeLink[] = [
  { label: "New in", href: "#new" },
  { label: "Women", href: "#women" },
  { label: "Men", href: "#men" },
  { label: "Lookbook", href: "#lookbook" },
]
const DEFAULT_QUESTIONS = ["NOTHING\nFITS?", "SAME OLD\nOUTFIT?", "BIG NIGHT\nOUT?"]
const DEFAULT_ANSWERS = ["DRESSED.", "READY FOR\nSATURDAY.", "CUT TO\nFIT YOU."]

// #region physics
// Angles are radians from straight down, positive = charm to the right.
// The rope (pivot to ring) and the charm (ring to its centre) form a damped
// double pendulum. Lengths are in rope units, so the feel does not change
// with the hero's size. The main mode's period is about 3 s, as measured in
// the reference; the charm's own wobble is about 0.6 s.
export type Swing = { a1: number; w1: number; a2: number; w2: number }

export const SWING = {
  g: 4.6,
  l1: 1,
  l2: 0.08,
  m1: 1.5,
  m2: 1,
  /** Air drag on the rope: about 0.86 of the amplitude left per half swing. */
  c1: 0.2,
  /** Friction in the ring: the charm's wobble settles in under a second. */
  c2: 3,
  /** Stiffness of the hand while dragging (rad/s^2 per rad). */
  hand: 70,
  /** How far the charm may turn off the rope before the ring stops it. */
  lagMax: 1.05,
  stop: 900,
  dt: 1 / 240,
}

/** Accelerations of a free swing, plus an external torque on the rope. */
export function swingAcc(s: Swing, torque: number): [number, number] {
  const { g, l1, l2, m1, m2, c1, c2 } = SWING
  const d = s.a1 - s.a2
  const den = 2 * m1 + m2 - m2 * Math.cos(2 * d)
  const acc1 =
    (-g * (2 * m1 + m2) * Math.sin(s.a1) -
      m2 * g * Math.sin(s.a1 - 2 * s.a2) -
      2 * Math.sin(d) * m2 * (s.w2 * s.w2 * l2 + s.w1 * s.w1 * l1 * Math.cos(d))) /
    (l1 * den)
  const acc2 =
    (2 *
      Math.sin(d) *
      (s.w1 * s.w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(s.a1) + s.w2 * s.w2 * l2 * m2 * Math.cos(d))) /
    (l2 * den)
  return [acc1 - c1 * s.w1 + torque, acc2 - c2 * (s.w2 - s.w1)]
}

/** The charm alone, hanging from a ring that is being moved (a drag). */
export function charmAcc(s: Swing, acc1: number): number {
  const { g, l1, l2, c2 } = SWING
  // Ring acceleration in y-up coordinates.
  const ax = l1 * (acc1 * Math.cos(s.a1) - s.w1 * s.w1 * Math.sin(s.a1))
  const ay = l1 * (acc1 * Math.sin(s.a1) + s.w1 * s.w1 * Math.cos(s.a1))
  return -((g + ay) * Math.sin(s.a2) + ax * Math.cos(s.a2)) / l2 - c2 * (s.w2 - s.w1)
}

/** One fixed step (semi-implicit Euler). Free unless a drag target is given. */
export function stepSwing(s: Swing, torque: number, dragTo: number | null): void {
  const dt = SWING.dt
  let acc1: number
  let acc2: number
  if (dragTo === null) {
    ;[acc1, acc2] = swingAcc(s, torque)
  } else {
    // The hand holds the rope on a stiff, critically damped spring.
    acc1 = SWING.hand * (dragTo - s.a1) - 2 * Math.sqrt(SWING.hand) * s.w1
    acc2 = charmAcc(s, acc1)
  }
  // The ring's eye stops the charm from turning more than about 60 degrees
  // off the rope: past that it meets a soft, lossy stop instead of spinning.
  const lag = s.a2 - s.a1
  const over = Math.abs(lag) - SWING.lagMax
  if (over > 0) acc2 -= Math.sign(lag) * (SWING.stop * over + 14 * Math.abs(s.w2 - s.w1))
  s.w1 += acc1 * dt
  s.w2 += acc2 * dt
  // Soft stops far past anything the hero needs, so a wild fling stays sane.
  const lim = 1.25
  if (s.a1 > lim && s.w1 > 0) s.w1 *= 0.9
  if (s.a1 < -lim && s.w1 < 0) s.w1 *= 0.9
  s.a1 += s.w1 * dt
  s.a2 += s.w2 * dt
}

/** Swing energy expressed as the amplitude (radians) it would reach. */
export function amplitudeOf(s: Swing): number {
  const w0sq = SWING.g / (SWING.l1 + SWING.l2)
  const e = (s.w1 * s.w1) / (2 * w0sq) + (1 - Math.cos(s.a1))
  return Math.acos(Math.max(-1, 1 - e))
}

/** Pumping torque that steers the swing toward a target amplitude. */
export function pumpTorque(s: Swing, target: number): number {
  const err = target - amplitudeOf(s)
  const k = Math.max(-0.7, Math.min(0.9, 9 * err))
  return (k * s.w1) / (Math.abs(s.w1) + 0.25)
}
// #endregion physics

// #region wipe
// The wipe line runs through the pivot P at angle a. A point X is on the right
// of it when its own angle seen from P (from straight down) is larger than a.
export type Pt = [number, number]

export function angleFrom(p: Pt, x: Pt): number {
  return Math.atan2(x[0] - p[0], x[1] - p[1])
}

/** The part of a w x h box on the right of the line, as a polygon. */
export function rightOfLine(p: Pt, a: number, w: number, h: number): Pt[] {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const f = (q: Pt) => (q[0] - p[0]) * c - (q[1] - p[1]) * s
  const box: Pt[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ]
  const out: Pt[] = []
  for (let i = 0; i < 4; i++) {
    const A = box[i]
    const B = box[(i + 1) % 4]
    const fa = f(A)
    const fb = f(B)
    if (fa >= 0) out.push(A)
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb)
      out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t])
    }
  }
  return out
}

/** Angular span [min, max] of a rectangle as seen from the pivot. */
export function spanOf(p: Pt, x0: number, y0: number, x1: number, y1: number): [number, number] {
  const as = [angleFrom(p, [x0, y0]), angleFrom(p, [x1, y0]), angleFrom(p, [x1, y1]), angleFrom(p, [x0, y1])]
  return [Math.min(...as), Math.max(...as)]
}

/**
 * Face L (answer) lies left of the line and face R (problem) right of it.
 * L is hidden in a region when the line sits left of the whole region, i.e.
 * the rope angle is below the region's smallest angle; R is hidden when it is
 * above the largest.
 */
export function hiddenSide(a: number, span: [number, number]): "L" | "R" | null {
  if (a < span[0]) return "L"
  if (a > span[1]) return "R"
  return null
}
// #endregion wipe

const css =
  "@font-face{font-family:PwhDisplay;font-weight:900;font-style:normal;font-display:block;src:url(data:font/woff2;base64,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) format('woff2')}" +
  "@font-face{font-family:PwhUi;font-weight:600;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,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) format('woff2')}" +
  ".pwh-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;--pwh-g:clamp(16px,3.4cqw,48px);font-family:PwhUi,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}" +
  ".pwh-face{position:absolute;inset:0;overflow:hidden}" +
  ".pwh-wash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 80% at 50% -12%,rgba(255,255,255,.1),rgba(255,255,255,0) 62%),radial-gradient(90% 60% at 50% 115%,rgba(0,0,0,.14),rgba(0,0,0,0) 70%)}" +
  ".pwh-bar{position:absolute;left:var(--pwh-g);right:var(--pwh-g);top:var(--pwh-g);height:44px;display:flex;align-items:center;justify-content:space-between}" +
  ".pwh-logo{font-size:17px;line-height:1;letter-spacing:.24em;font-weight:600;text-transform:uppercase;text-decoration:none;color:inherit;white-space:nowrap}" +
  ".pwh-links{position:absolute;left:50%;top:0;height:44px;transform:translateX(-50%);display:flex;align-items:center;gap:30px;margin:0;padding:0;list-style:none}" +
  ".pwh-links a{color:inherit;text-decoration:none;font-size:14px;font-weight:600;line-height:1;white-space:nowrap;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;padding:3px 0;transition:background-size .3s}" +
  ".pwh-links a:hover,.pwh-links a:focus-visible{background-size:100% 1px}" +
  ".pwh-tools{display:flex;align-items:center;gap:6px}" +
  ".pwh-tool{appearance:none;border:0;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;line-height:1;height:40px;padding:0 10px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;cursor:pointer;white-space:nowrap}" +
  ".pwh-tool:hover{background:color-mix(in srgb,currentColor 10%,transparent)}" +
  ".pwh-tool svg{width:18px;height:18px;flex:none}" +
  ".pwh-count{min-width:20px;height:20px;padding:0 6px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;box-sizing:border-box}" +
  ".pwh-menu{display:none}" +
  ".pwh-head{position:absolute;left:var(--pwh-g);right:var(--pwh-g);top:42%;transform:translateY(-50%);margin:0;text-align:center;white-space:pre-line;font-family:PwhDisplay,'Arial Black',Impact,sans-serif;font-weight:900;line-height:.9;letter-spacing:-.01em;pointer-events:none;user-select:none;-webkit-user-select:none}" +
  ".pwh-line{display:block}" +
  ".pwh-foot{position:absolute;left:var(--pwh-g);right:var(--pwh-g);bottom:var(--pwh-g);display:flex;flex-direction:column;align-items:center;gap:18px}" +
  ".pwh-tagline{margin:0;font-size:15px;line-height:1.4;text-align:center;opacity:.78;max-width:34em}" +
  ".pwh-cta{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 26px;border-radius:999px;font-size:15px;font-weight:600;line-height:1;text-decoration:none;white-space:nowrap;transition:transform .25s cubic-bezier(.2,.9,.25,1)}" +
  ".pwh-cta:hover{transform:translateY(-2px)}" +
  ".pwh-cta svg{width:16px;height:16px;transition:transform .25s}" +
  ".pwh-cta:hover svg{transform:translateX(3px)}" +
  ".pwh-shade{position:absolute;left:0;top:0;width:72px;transform-origin:0 0;pointer-events:none;background:linear-gradient(to left,rgba(0,0,0,.22),rgba(0,0,0,.06) 40%,rgba(0,0,0,0))}" +
  ".pwh-rope{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:visible}" +
  ".pwh-charmbox{position:absolute;left:0;top:0;z-index:5;filter:drop-shadow(9px 14px 9px rgba(0,0,0,.34)) drop-shadow(2px 3px 2px rgba(0,0,0,.24))}" +
  ".pwh-charm{position:relative;display:block;padding:0;margin:0;border:0;background:transparent;cursor:grab;touch-action:none;transform-origin:50% 1%;-webkit-tap-highlight-color:transparent}" +
  ".pwh-charm:active{cursor:grabbing}" +
  ".pwh-charm img{position:absolute;left:0;top:0;display:block;width:100%;height:100%;max-width:none;object-fit:contain;pointer-events:none;-webkit-user-drag:none}" +
  ".pwh-root a:focus-visible,.pwh-root button:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  ".pwh-charm:focus-visible{outline-color:#9a9a9a}" +
  ".pwh-sheet{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;padding:var(--pwh-g);box-sizing:border-box;transform:translateY(-102%);transition:transform .5s cubic-bezier(.2,.9,.25,1),visibility 0s .5s;visibility:hidden}" +
  ".pwh-sheet[data-open=true]{transform:translateY(0);visibility:visible;transition:transform .5s cubic-bezier(.2,.9,.25,1)}" +
  ".pwh-sheet-top{height:44px;display:flex;align-items:center;justify-content:space-between}" +
  ".pwh-sheet ul{list-style:none;margin:auto 0;padding:0;display:flex;flex-direction:column;gap:6px}" +
  ".pwh-sheet ul a{color:inherit;text-decoration:none;font-family:PwhDisplay,'Arial Black',sans-serif;font-weight:900;font-size:clamp(34px,11cqw,64px);line-height:1.05;text-transform:uppercase}" +
  ".pwh-in{animation:pwh-rise .9s cubic-bezier(.2,.9,.25,1) both}" +
  "@keyframes pwh-rise{from{opacity:0;transform:translateY(38%)}to{opacity:1;transform:none}}" +
  ".pwh-fade{animation:pwh-fade .8s ease both}" +
  "@keyframes pwh-fade{from{opacity:0}to{opacity:1}}" +
  "@container (max-width:860px){.pwh-links,.pwh-tool-label{display:none}.pwh-menu{display:inline-flex}}" +
  "@container (max-width:520px){.pwh-logo{font-size:15px;letter-spacing:.2em}.pwh-tool{padding:0 8px}.pwh-tagline{font-size:14px}}" +
  "@media (prefers-reduced-motion:reduce){.pwh-in,.pwh-fade{animation:none}.pwh-sheet,.pwh-sheet[data-open=true],.pwh-cta,.pwh-cta svg,.pwh-links a{transition:none}}"

type Fit = { q: number[]; a: number[]; w: number; h: number }

function lines(s: string) {
  return s.split("\n")
}

export function PendulumWipeHero({
  height = "100svh",
  brand = "Kedhareswer",
  links = DEFAULT_LINKS,
  questions = DEFAULT_QUESTIONS,
  answers = DEFAULT_ANSWERS,
  tagline = "Tailored pieces, cut to last. Season 01 is in.",
  ctaLabel = "Shop the edit",
  ctaHref = "#shop",
  bagCount = 0,
  onBag,
  onSearch,
  charm = CHARM,
  autoplay = true,
  inkColor = INK,
  boneColor = BONE,
  renderTools,
  onCtaClick,
  className,
}: PendulumWipeHeroProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const faceRRef = React.useRef<HTMLDivElement>(null)
  const shadeRef = React.useRef<HTMLDivElement>(null)
  const ropeRef = React.useRef<SVGLineElement>(null)
  const ropeShRef = React.useRef<SVGLineElement>(null)
  const ropeHiRef = React.useRef<SVGLineElement>(null)
  const boxRef = React.useRef<HTMLDivElement>(null)
  const charmRef = React.useRef<HTMLButtonElement>(null)
  const menuBtnRef = React.useRef<HTMLButtonElement>(null)
  const sheetRef = React.useRef<HTMLDivElement>(null)

  // L = bone face (answers), R = black face (questions), each with its line index.
  const [faces, setFaces] = React.useState({ L: 0, R: 0 })
  const [fit, setFit] = React.useState<Fit | null>(null)
  const [size, setSize] = React.useState({ w: 0, h: 0 })
  const [menu, setMenu] = React.useState(false)

  // Everything the animation loop reads lives here, so the loop never restarts.
  const live = React.useRef({
    s: { a1: -0.5, w1: 0, a2: -0.5, w2: 0 } as Swing,
    faces: { L: 0, R: 0 },
    armed: { L: false, R: false },
    w: 0,
    h: 0,
    fit: null as Fit | null,
    drag: null as null | { id: number; to: number; hist: [number, number][]; moved: number; x0: number; y0: number },
    lastUser: -1e9,
    t0: 0,
    reduced: false,
    autoplay,
    nq: questions.length,
    na: answers.length,
    hover: null as null | [number, number, number],
  })
  live.current.autoplay = autoplay
  live.current.nq = questions.length
  live.current.na = answers.length

  // Geometry: the pivot sits above the top centre; the charm rests at 66%.
  const geo = React.useCallback((w: number, h: number, reduced: boolean) => {
    // Cord long enough to feel heavy, and a pivot high enough that the whole
    // frame clears at about 41 degrees even on a narrow phone.
    const base = Math.max(0.72 * h, Math.min(1.9 * h, 1.25 * w))
    const g = Math.max(16, Math.min(48, w * 0.034))
    // With reduced motion the cord rests in the left gutter, clear of every word.
    const px = reduced ? g * 0.5 : w / 2
    const py = Math.min(0.66 * h - base, -(w / 2) / Math.tan(0.72))
    const L = 0.66 * h - py
    const charmSize = Math.max(56, Math.min(104, h * 0.1, w * 0.17))
    return { L, p: [px, py] as Pt, charm: charmSize }
  }, [])

  // Size each headline to its own text, once the fonts are in.
  React.useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    let alive = true
    const measure = () => {
      const r = el.getBoundingClientRect()
      const w = r.width
      const h = r.height
      const g = Math.max(16, Math.min(48, w * 0.034))
      const ctx = document.createElement("canvas").getContext("2d")
      if (!ctx) return
      ctx.font = "900 100px PwhDisplay, 'Arial Black', sans-serif"
      const avail = w - 2 * g - 8
      const sizeOf = (t: string) => {
        const ls = lines(t)
        let widest = 0
        for (const l of ls) widest = Math.max(widest, ctx.measureText(l).width)
        const s = Math.max(28, Math.min((avail / widest) * 100, w * 0.125, (h * 0.3) / (ls.length * 0.9)))
        return { s, w: (widest * s) / 100, h: ls.length * 0.92 * s }
      }
      const q = questions.map(sizeOf)
      const a = answers.map(sizeOf)
      const all = q.concat(a)
      // The swap zone is the largest box any line takes, so a face is only
      // rewritten while every candidate would be hidden.
      const out: Fit = {
        q: q.map((x) => x.s),
        a: a.map((x) => x.s),
        w: Math.max(...all.map((x) => x.w)),
        h: Math.max(...all.map((x) => x.h)),
      }
      if (!alive) return
      live.current.fit = out
      live.current.w = w
      live.current.h = h
      setFit(out)
      setSize({ w, h })
    }
    measure()
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    if (fonts) {
      Promise.all([fonts.load("900 100px PwhDisplay"), fonts.load("600 16px PwhUi")])
        .then(measure)
        .catch(() => {})
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [questions, answers])

  // The loop.
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const st = live.current
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    st.reduced = mq.matches
    const onMq = () => {
      st.reduced = mq.matches
    }
    mq.addEventListener("change", onMq)

    let raf = 0
    let last = performance.now()
    st.t0 = last
    let acc = 0
    let visible = true
    const io = new IntersectionObserver((es) => {
      visible = es[0] ? es[0].isIntersecting : true
    })
    io.observe(el)

    if (st.reduced) {
      st.s.a1 = 0
      st.s.a2 = 0
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dtw = Math.min(0.05, (now - last) / 1000)
      last = now
      const w = st.w
      const h = st.h
      const f = st.fit
      if (!w || !h || !f || !visible) return
      const { L, p, charm: cs } = geo(w, h, st.reduced)
      const s = st.s
      const t = (now - st.t0) / 1000

      // --- control: pump just past the headline zone while idle -----------
      const cx = w / 2
      const cy = h * 0.42
      const zone = spanOf(p, cx - f.w / 2, cy - f.h / 2, cx + f.w / 2, cy + f.h / 2)
      const copyAmp = Math.max(-zone[0], zone[1]) + 0.06
      const idle = now - st.lastUser > 3200 && !st.drag
      let torque = 0
      if (!st.reduced && !st.drag && st.autoplay && idle && t > 1.6) {
        torque = pumpTorque(s, Math.min(1.05, copyAmp + 0.03))
      }

      // --- integrate -------------------------------------------------------
      acc += dtw
      let steps = 0
      while (acc >= SWING.dt && steps < 40) {
        stepSwing(s, torque, st.drag ? st.drag.to : null)
        acc -= SWING.dt
        steps++
      }
      if (steps >= 40) acc = 0

      // --- copy: a face changes only while hidden over the whole zone -------
      const a = s.a1
      const hid = hiddenSide(a, zone)
      let changed = false
      if (hid === "L") {
        if (st.armed.L) {
          st.faces = { L: (st.faces.L + 1) % st.na, R: st.faces.R }
          st.armed.L = false
          changed = true
        }
      } else st.armed.L = true
      if (hid === "R") {
        if (st.armed.R) {
          st.faces = { L: st.faces.L, R: (st.faces.R + 1) % st.nq }
          st.armed.R = false
          changed = true
        }
      } else st.armed.R = true
      if (changed) setFaces({ ...st.faces })

      // --- draw ------------------------------------------------------------
      const drop = st.reduced ? 1 : dropIn(t)
      const rl = L * drop
      const rx = p[0] + rl * Math.sin(a)
      const ry = p[1] + rl * Math.cos(a)
      const poly = rightOfLine(p, a, w, h)
      const fr = faceRRef.current
      if (fr) {
        fr.style.clipPath = poly.length
          ? "polygon(" + poly.map((q) => q[0].toFixed(2) + "px " + q[1].toFixed(2) + "px").join(",") + ")"
          : "polygon(0 0,0 0,0 0)"
      }
      const sh = shadeRef.current
      if (sh) {
        sh.style.height = (L + h * 2).toFixed(0) + "px"
        sh.style.transform =
          "translate(" +
          p[0].toFixed(2) +
          "px," +
          p[1].toFixed(2) +
          "px) rotate(" +
          (-a).toFixed(5) +
          "rad) translateX(-100%)"
      }
      const rope = ropeRef.current
      const ropeSh = ropeShRef.current
      const ropeHi = ropeHiRef.current
      if (rope && ropeSh && ropeHi) {
        // The sheen sits on the lit (upper-left) side of the cord, so it still
        // reads on the black face.
        const hx = -0.7 * Math.cos(a)
        const hy = 0.7 * Math.sin(a)
        for (const [ln, dx, dy] of [
          [rope, 0, 0],
          [ropeSh, 7, 11],
          [ropeHi, hx, hy],
        ] as [SVGLineElement, number, number][]) {
          ln.setAttribute("x1", (p[0] + dx).toFixed(2))
          ln.setAttribute("y1", (p[1] + dy).toFixed(2))
          ln.setAttribute("x2", (rx + dx).toFixed(2))
          ln.setAttribute("y2", (ry + dy).toFixed(2))
        }
      }
      const box = boxRef.current
      const ch = charmRef.current
      if (box && ch) {
        box.style.transform =
          "translate(" + (rx - cs / 2).toFixed(2) + "px," + (ry - cs * 0.012).toFixed(2) + "px)"
        ch.style.transform = "rotate(" + (-s.a2).toFixed(5) + "rad)"
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      mq.removeEventListener("change", onMq)
    }
  }, [geo])

  // Menu sheet: Escape closes, focus moves in and back out.
  React.useEffect(() => {
    if (!menu) return
    const first = sheetRef.current?.querySelector("a")
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false)
        menuBtnRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menu])

  // --- input ---------------------------------------------------------------
  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = rootRef.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  const kick = (dir: number, amount: number) => {
    const st = live.current
    st.s.w1 += dir * amount
    st.lastUser = performance.now()
  }
  const tugDir = () => {
    const s = live.current.s
    return s.w1 !== 0 ? Math.sign(s.w1) : -Math.sign(s.a1 || 1)
  }

  const onCharmDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current
    if (!st.w) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { p } = geo(st.w, st.h, st.reduced)
    const q = local(e)
    const a = angleFrom(p, q)
    st.drag = { id: e.pointerId, to: a, hist: [[performance.now(), a]], moved: 0, x0: q[0], y0: q[1] }
    st.lastUser = performance.now()
  }
  const onCharmMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current
    const d = st.drag
    if (!d || d.id !== e.pointerId) return
    const { p } = geo(st.w, st.h, st.reduced)
    const q = local(e)
    const a = Math.max(-1.2, Math.min(1.2, angleFrom(p, q)))
    d.to = a
    d.moved = Math.max(d.moved, Math.hypot(q[0] - d.x0, q[1] - d.y0))
    const now = performance.now()
    d.hist.push([now, a])
    while (d.hist.length > 2 && now - d.hist[0][0] > 90) d.hist.shift()
    st.lastUser = now
  }
  const onCharmUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current
    const d = st.drag
    if (!d || d.id !== e.pointerId) return
    st.drag = null
    st.lastUser = performance.now()
    if (d.moved < 6) {
      // A tap is a tug: send it the way it is already going.
      kick(tugDir(), 0.75)
      return
    }
    const h0 = d.hist[0]
    const h1 = d.hist[d.hist.length - 1]
    const dt = (h1[0] - h0[0]) / 1000
    if (dt > 0.008) st.s.w1 = Math.max(-3.2, Math.min(3.2, (h1[1] - h0[1]) / dt))
  }

  // Brushing the cord or charm with the mouse nudges it along.
  const onRootMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = live.current
    if (st.drag || e.pointerType !== "mouse" || !st.w) return
    const { L, p } = geo(st.w, st.h, st.reduced)
    const q = local(e)
    const prev = st.hover
    const now = performance.now()
    st.hover = [q[0], q[1], now]
    if (!prev || now - prev[2] > 80) return
    const a = st.s.a1
    const c = Math.cos(a)
    const s = Math.sin(a)
    const along = (q[0] - p[0]) * s + (q[1] - p[1]) * c
    const across = (q[0] - p[0]) * c - (q[1] - p[1]) * s
    if (along < 0 || along > L * 1.08 || Math.abs(across) > 26) return
    const mv = (q[0] - prev[0]) * c - (q[1] - prev[1]) * s
    st.s.w1 += Math.max(-0.12, Math.min(0.12, (mv / L) * 1.6))
    st.lastUser = now
  }

  const onCharmKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault()
      kick(e.key === "ArrowLeft" ? -1 : 1, 0.6)
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      kick(tugDir(), 0.75)
    }
  }

  const { charm: charmSize } = geo(size.w || 1440, size.h || 900, false)

  const renderFace = (side: "L" | "R") => {
    const bone = side === "L"
    const bg = bone ? boneColor : inkColor
    const fg = bone ? inkColor : boneColor
    const list = bone ? answers : questions
    const idx = faces[side] % list.length
    const fs = fit ? (bone ? fit.a : fit.q)[idx] : 0
    // The black face is the one people interact with; the bone face is its
    // mirror image and stays out of the accessibility tree and tab order.
    const tab = bone ? -1 : undefined
    return (
      <div
        ref={bone ? undefined : faceRRef}
        className="pwh-face"
        aria-hidden={bone ? true : undefined}
        style={{ background: bg, color: fg, zIndex: bone ? 0 : 2 }}
      >
        <div className="pwh-wash" />
        <header className="pwh-bar pwh-fade">
          <a className="pwh-logo" href="#top" tabIndex={tab}>
            {brand}
          </a>
          <nav aria-label="Primary">
            <ul className="pwh-links">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} tabIndex={tab}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="pwh-tools">
            {renderTools ? (
              renderTools({ fg, bg, tabIndex: tab })
            ) : (
              <>
                <button type="button" className="pwh-tool" tabIndex={tab} onClick={onSearch} aria-label="Search">
                  <Search aria-hidden="true" />
                  <span className="pwh-tool-label">Search</span>
                </button>
                <button
                  type="button"
                  className="pwh-tool"
                  tabIndex={tab}
                  onClick={onBag}
                  aria-label={"Bag, " + bagCount + (bagCount === 1 ? " item" : " items")}
                >
                  <ShoppingBag aria-hidden="true" />
                  <span className="pwh-count" style={{ background: fg, color: bg }}>
                    {bagCount}
                  </span>
                </button>
              </>
            )}
            <button
              ref={bone ? undefined : menuBtnRef}
              type="button"
              className="pwh-tool pwh-menu"
              tabIndex={tab}
              aria-expanded={menu}
              aria-label="Menu"
              onClick={() => setMenu(true)}
            >
              <Menu aria-hidden="true" />
            </button>
          </div>
        </header>
        <h1
          className="pwh-head"
          style={{ fontSize: fs ? fs.toFixed(2) + "px" : "11cqw", visibility: fit ? "visible" : "hidden" }}
        >
          {lines(list[idx]).map((l, i) => (
            // The entrance runs on the lines, never on the h1, so its end state
            // can't wipe the h1's translateY(-50%) centring.
            <span key={i} className="pwh-line pwh-in" style={{ animationDelay: (0.55 + i * 0.09).toFixed(2) + "s" }}>
              {l}
            </span>
          ))}
        </h1>
        <div className="pwh-foot pwh-fade">
          <p className="pwh-tagline">{tagline}</p>
          <a
            className="pwh-cta"
            href={ctaHref}
            tabIndex={tab}
            onClick={onCtaClick}
            style={{ background: fg, color: bg }}
          >
            {ctaLabel}
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={rootRef}
      className={"pwh-root" + (className ? " " + className : "")}
      onPointerMove={onRootMove}
      style={
        {
          height,
          width: "100%",
          "--color-background": inkColor,
          "--color-foreground": boneColor,
          background: inkColor,
          color: boneColor,
        } as React.CSSProperties
      }
    >
      <style>{css}</style>
      {renderFace("L")}
      <div ref={shadeRef} className="pwh-shade" style={{ zIndex: 1 }} />
      {renderFace("R")}
      <svg className="pwh-rope" aria-hidden="true">
        <line ref={ropeShRef} stroke="rgba(0,0,0,.14)" strokeWidth={3} strokeLinecap="round" />
        <line ref={ropeRef} stroke="#7d7870" strokeWidth={2} strokeLinecap="round" />
        <line ref={ropeHiRef} stroke="rgba(255,255,255,.3)" strokeWidth={0.8} strokeLinecap="round" />
      </svg>
      <div ref={boxRef} className="pwh-charmbox" style={{ width: charmSize, height: charmSize * 1.2167 }}>
        <button
          ref={charmRef}
          type="button"
          className="pwh-charm"
          aria-label="Swing the hanger to flip the page"
          onPointerDown={onCharmDown}
          onPointerMove={onCharmMove}
          onPointerUp={onCharmUp}
          onPointerCancel={onCharmUp}
          onKeyDown={onCharmKey}
          style={{ width: charmSize, height: charmSize * 1.2167 }}
        >
          <img
            src={charm}
            alt=""
            width={Math.round(charmSize)}
            height={Math.round(charmSize * 1.2167)}
            draggable={false}
          />
        </button>
      </div>
      <div
        ref={sheetRef}
        className="pwh-sheet"
        data-open={menu}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        style={{ background: inkColor, color: boneColor }}
      >
        <div className="pwh-sheet-top">
          <span className="pwh-logo">{brand}</span>
          <button
            type="button"
            className="pwh-tool"
            aria-label="Close menu"
            tabIndex={menu ? undefined : -1}
            onClick={() => {
              setMenu(false)
              menuBtnRef.current?.focus()
            }}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} tabIndex={menu ? undefined : -1} onClick={() => setMenu(false)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          className="pwh-cta"
          href={ctaHref}
          tabIndex={menu ? undefined : -1}
          onClick={(e) => {
            setMenu(false)
            onCtaClick?.(e)
          }}
          style={{ background: boneColor, color: inkColor, alignSelf: "flex-start" }}
        >
          {ctaLabel}
          <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <p
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          margin: 0,
        }}
        aria-live="polite"
      >
        {lines(questions[faces.R % questions.length]).join(" ") + " " + lines(answers[faces.L % answers.length]).join(" ")}
      </p>
    </div>
  )
}

// Drop-in: the cord pays out from 55% to full length with a springy landing.
function dropIn(t: number) {
  const u = Math.max(0, t - 0.15)
  if (u <= 0) return 0.55
  const k = 1 - Math.exp(-5.2 * u) * Math.cos(7.5 * u)
  return 0.55 + 0.45 * Math.min(1.04, k)
}

export default PendulumWipeHero
