import { useEffect, useRef } from "react"
import * as THREE from "three"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"
import LOGO from "@/data/logo.json"

// 3D chrome logo: the real Ciridae paths extruded, lit by a blue-white "pillar" in the reflection.
// Ported from the approved hero. Timings and constants are unchanged.
const P = LOGO as Record<string, string>
const IDS = Object.keys(P)
const SPAN = 1.5, BOX = 0.6 // canvas = 150% of stage, logo = 60% of stage

// Entrance: 1) pieces slide in flat and centered, like the 2D logo  2) the logo gains depth  3) it turns to its resting pose.
const PLAN: Record<string, [number, number, number]> = { center: [100, 0, -150], "top-left": [260, -210, 90], "top-right": [340, 210, 90], top: [500, 0, 190] }
const SLIDE = 1050, LOCK = 1550, DEPTH = 650, TURN = 1500
const ease = (k: number) => 1 - Math.pow(1 - k, 4), smooth = (k: number) => k * k * (3 - 2 * k), clamp01 = (k: number) => Math.min(1, Math.max(0, k))

// Resting pose: facing the viewer, tipped back just enough to show depth. The cursor tilts it gently either
// way; a drag can turn it further and it eases back to face front.
const BASE_Y = 0, BASE_X = -0.3, TILT = 0.32, DRAG_MAX = 0.75

export function ChromeLogo({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      return // no WebGL: the hero still reads without the mark
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 100, 20000)
    camera.position.z = 1000 / (BOX / SPAN) / (2 * Math.tan(Math.PI / 12))

    // What the chrome reflects: a dark room with a tall blue-white light on the right (the pillar),
    // a soft white light above and a faint blue fill on the left.
    const env = new THREE.Scene()
    const disposables: { dispose: () => void }[] = []
    const glowBox = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, k: number) => {
      const geo = new THREE.BoxGeometry(w, h, d)
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      env.add(m)
      disposables.push(geo, mat)
    }
    const roomGeo = new THREE.SphereGeometry(60, 32, 16)
    const roomMat = new THREE.MeshBasicMaterial({ color: 0x020308, side: THREE.BackSide })
    env.add(new THREE.Mesh(roomGeo, roomMat))
    disposables.push(roomGeo, roomMat)
    glowBox(6, 60, 6, 26, 0, 8, 0x9cc4ff, 9) // pillar
    glowBox(3, 40, 3, 20, 0, -14, 0x3b82f6, 6)
    glowBox(30, 2, 30, 0, 26, 0, 0xffffff, 3.5) // top softbox
    glowBox(4, 30, 20, -28, -4, 4, 0x1d4ed8, 3) // left fill
    glowBox(40, 2, 10, 0, -24, 16, 0x93c5fd, 1.2) // floor bounce
    glowBox(34, 22, 2, -4, 6, 44, 0xffffff, 1.5) // big soft panel behind the camera, so the front face reads silver
    glowBox(8, 30, 2, 22, 0, 40, 0xbfd7ff, 2.2) // cooler strip, front right
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTarget = pmrem.fromScene(env, 0.03)
    scene.environment = envTarget.texture

    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.2, envMapIntensity: 1.35, side: THREE.DoubleSide })
    disposables.push(material, envTarget, pmrem)
    const logo = new THREE.Group()
    scene.add(logo)

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 770">${IDS.map((id) => `<path d="${P[id]}"/>`).join("")}</svg>`
    const parts: Record<string, THREE.Group> = {}
    new SVGLoader().parse(svg).paths.forEach((path, i) => {
      const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(path), { depth: 46, bevelEnabled: true, bevelThickness: 7, bevelSize: 3.2, bevelSegments: 5, curveSegments: 14 })
      geo.translate(-500, -385, -23)
      disposables.push(geo)
      const mesh = new THREE.Mesh(geo, material)
      const g = new THREE.Group()
      g.scale.set(1, -1, 1) // SVG y points down
      g.add(mesh)
      const holder = new THREE.Group()
      holder.add(g)
      logo.add(holder)
      parts[IDS[i]] = holder
    })

    let t0 = performance.now()
    const ptr = { x: 0, y: 0 }
    let drag: { x: number } | null = null, dragYaw = 0, rotY = 0, rotX = 0
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      ptr.x = THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1)
      ptr.y = THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1)
      if (drag) {
        dragYaw = THREE.MathUtils.clamp(dragYaw + (e.clientX - drag.x) * 0.01, -DRAG_MAX, DRAG_MAX)
        drag.x = e.clientX
      }
    }
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX }
      canvas.setPointerCapture(e.pointerId)
    }
    const release = () => { drag = null }
    const replay = () => { t0 = performance.now(); rotY = rotX = dragYaw = 0 }
    addEventListener("pointermove", onMove)
    canvas.addEventListener("pointerdown", onDown)
    canvas.addEventListener("pointerup", release)
    canvas.addEventListener("pointercancel", release)
    canvas.addEventListener("dblclick", replay)

    const resize = () => {
      const s = canvas.clientWidth
      if (!s) return
      renderer.setSize(s, s, false)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    let prev = performance.now()
    let raf = 0
    // Like LightPillar: no frames while the canvas is off screen or the tab is hidden. The entrance and
    // sway run on wall-clock time, so they pick up where they would have been.
    let visible = true
    const frame = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const t = now / 1000
      const el = reduce ? 1e9 : now - t0
      for (const id of IDS) {
        const [at, x, y] = PLAN[id]
        const k = clamp01((el - at) / SLIDE), e = ease(k)
        parts[id].position.set(x * (1 - e), y * (1 - e), 0)
        parts[id].visible = k > 0
      }
      logo.scale.z = 0.02 + 0.98 * smooth(clamp01((el - LOCK) / DEPTH)) // flat, then real depth
      const q = smooth(clamp01((el - LOCK - 300) / TURN)) // then the turn
      if (!drag) dragYaw += (0 - dragYaw) * (1 - Math.exp(-dt * 2.5))
      const sway = reduce ? 0 : Math.sin(t * 0.5) * 0.06
      const yaw = BASE_Y + ptr.x * TILT + dragYaw + sway
      const pitch = BASE_X + ptr.y * 0.15 + (reduce ? 0 : Math.sin(t * 0.37) * 0.03)
      const rate = q < 1 ? 1 : 1 - Math.exp(-dt * 5)
      rotY += (yaw * q - rotY) * rate
      rotX += (pitch * q - rotX) * rate
      logo.rotation.set(rotX, rotY, 0)
      logo.position.y = reduce ? 0 : Math.sin(t * 0.8) * 10 * q
      canvas.dataset.entrance = el > LOCK + 300 + TURN ? "done" : "running"
      canvas.dataset.yaw = rotY.toFixed(3)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (raf || !visible || document.hidden) return
      prev = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      wake()
    })
    intersection.observe(canvas)
    document.addEventListener("visibilitychange", wake)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      intersection.disconnect()
      document.removeEventListener("visibilitychange", wake)
      removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerdown", onDown)
      canvas.removeEventListener("pointerup", release)
      canvas.removeEventListener("pointercancel", release)
      canvas.removeEventListener("dblclick", replay)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
    }
  }, [])

  return <canvas ref={ref} className={className} role="img" aria-label="Ciridae logo" />
}
