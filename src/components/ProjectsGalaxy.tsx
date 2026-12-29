import { Suspense, useEffect, useRef, useState, type ComponentRef } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Billboard, Float, OrbitControls, Stars, Text } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import SectionHeader from './SectionHeader'
import { projects } from '../data/projects'
import { publications } from '../data/publications'

type GalaxyTrack = 'ai' | 'software' | 'games' | 'research'
type Vec3 = [number, number, number]

type GalaxyItem = {
  id: string
  title: string
  year: string
  track: GalaxyTrack
  scrollTargetId: string
  blurb: string
  meta: string
  tags: string[]
  primaryLink?: { label: string; href: string }
  projectRefId?: string
}

const items: GalaxyItem[] = [
  ...projects.map<GalaxyItem>((p) => ({
    id: `project-${p.id}`,
    title: p.title,
    year: p.year,
    track: p.kind === 'game' ? 'games' : p.track,
    scrollTargetId: `project-${p.id}`,
    blurb: p.blurb,
    meta:
      p.kind === 'game' ? 'Game' : p.track === 'ai' ? 'AI · Research' : 'Software · Engineering',
    tags: p.tags,
    primaryLink: p.links[0],
    projectRefId: p.id,
  })),
  ...publications.map<GalaxyItem>((pub, i) => ({
    id: `publication-${i}`,
    title: pub.title,
    year: pub.date.split(' ').pop() ?? pub.date,
    track: 'research',
    scrollTargetId: `publication-${i}`,
    blurb: pub.summary,
    meta: `Paper · ${pub.venue}`,
    tags: [pub.venue],
    primaryLink: pub.links[0],
  })),
]

const TRACK_COLORS: Record<GalaxyTrack, string> = {
  ai: '#22d3ee',
  software: '#34d399',
  games: '#fbbf24',
  research: '#a78bfa',
}
const trackColor = (t: GalaxyTrack) => TRACK_COLORS[t]

/* ------------------------------------------------------------------ */
/* Cluster layout                                                      */
/* ------------------------------------------------------------------ */

/** Radius members huddle at while their cluster is seen from afar. */
const COMPACT_RADIUS = 0.7
/** Size of the dust cloud and of the area that selects a cluster. */
const CLUSTER_RADIUS = 1.35

/**
 * Spread `count` points over a slightly flattened sphere. Offsetting by half
 * a step keeps points off the poles, where labels would run out of view.
 */
function shell(count: number, radius: number): Vec3[] {
  if (count === 1) return [[0, 0, 0]]
  const golden = Math.PI * (Math.sqrt(5) - 1)
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2
    const r = Math.sqrt(1 - y * y)
    const theta = golden * i
    return [Math.cos(theta) * r * radius, y * radius * 0.8, Math.sin(theta) * r * radius]
  })
}

/** Deterministic PRNG, so the dust looks the same on every render. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A disc-like cloud of particles, denser toward the middle. */
function dustCloud(seed: number, count: number, radius: number): Float32Array {
  const rand = mulberry32(seed)
  const out = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1
    const theta = rand() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const r = radius * (0.12 + 0.88 * Math.pow(rand(), 0.7))
    out[i * 3] = Math.cos(theta) * s * r
    out[i * 3 + 1] = u * r * 0.55
    out[i * 3 + 2] = Math.sin(theta) * s * r
  }
  return out
}

/** Soft radial falloff, tinted per cluster, for the nebula glow behind the dust. */
function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  return new THREE.CanvasTexture(canvas)
}

const glowTexture = makeGlowTexture()

type Cluster = {
  id: GalaxyTrack
  label: string
  noun: string
  color: string
  center: THREE.Vector3
  items: GalaxyItem[]
  compact: Vec3[]
  expanded: Vec3[]
  dust: Float32Array
}

const clusterDefs: { id: GalaxyTrack; label: string; noun: string; center: Vec3 }[] = [
  { id: 'ai', label: 'AI · Research', noun: 'project', center: [-2.4, 0.45, 2.4] },
  { id: 'games', label: 'Games', noun: 'game', center: [2.4, -0.35, 2.4] },
  { id: 'software', label: 'Software · Engineering', noun: 'project', center: [2.4, 0.3, -2.4] },
  { id: 'research', label: 'Publications', noun: 'paper', center: [-2.4, -0.2, -2.4] },
]

const clusters: Cluster[] = clusterDefs
  .map((def, i) => {
    const members = items.filter((item) => item.track === def.id)
    return {
      id: def.id,
      label: def.label,
      noun: def.noun,
      color: trackColor(def.id),
      center: new THREE.Vector3(...def.center),
      items: members,
      compact: shell(members.length, COMPACT_RADIUS),
      expanded: shell(members.length, 1.5 + 0.12 * members.length),
      dust: dustCloud(101 + i * 37, 260, CLUSTER_RADIUS),
    }
  })
  .filter((cluster) => cluster.items.length > 0)

const countLabel = (cluster: Cluster) =>
  `${cluster.items.length} ${cluster.noun}${cluster.items.length === 1 ? '' : 's'}`

function focusTarget(targetId: string) {
  const attempt = (n: number) => {
    const el = document.getElementById(targetId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.classList.remove('galaxy-flash')
      void el.offsetWidth
      el.classList.add('galaxy-flash')
      window.setTimeout(() => el.classList.remove('galaxy-flash'), 1900)
    } else if (n < 6) {
      window.setTimeout(() => attempt(n + 1), 90)
    }
  }
  attempt(0)
}

/** Frame-rate independent easing factor. */
const ease = (delta: number, speed: number) => 1 - Math.exp(-delta * speed)
const lerp = THREE.MathUtils.lerp

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

type NodeProps = {
  item: GalaxyItem
  compact: Vec3
  expanded: Vec3
  /** True while this node's cluster is the one zoomed into. */
  open: boolean
  isActive: boolean
  onSelect: (item: GalaxyItem) => void
}

function ItemNode({ item, compact, expanded, open, isActive, onSelect }: NodeProps) {
  const rootRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const color = trackColor(item.track)
  const isResearch = item.track === 'research'
  const highlighted = open && (hovered || isActive)

  useFrame((_, delta) => {
    const root = rootRef.current
    if (root) {
      const k = ease(delta, 4.5)
      const [x, y, z] = open ? expanded : compact
      root.position.set(
        lerp(root.position.x, x, k),
        lerp(root.position.y, y, k),
        lerp(root.position.z, z, k),
      )
      root.scale.setScalar(lerp(root.scale.x, open ? 1 : 0.5, k))
    }
    if (meshRef.current) {
      const mesh = meshRef.current
      mesh.scale.setScalar(lerp(mesh.scale.x, highlighted ? 1.55 : 1, ease(delta, 6)))
      mesh.rotation.x += delta * 0.35
      mesh.rotation.y += delta * 0.5
    }
    if (haloRef.current) {
      const halo = haloRef.current
      const k = ease(delta, 5)
      halo.scale.setScalar(lerp(halo.scale.x, highlighted ? 1.9 : 1.35, k))
      const mat = halo.material as THREE.MeshBasicMaterial
      mat.opacity = lerp(mat.opacity, highlighted ? 0.4 : 0.12, k)
    }
  })

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!open) return
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!open) return
    e.stopPropagation()
    onSelect(item)
  }

  return (
    <group ref={rootRef} position={compact} scale={0.5}>
      <Float speed={1.2} rotationIntensity={0.25} floatIntensity={open ? 0.5 : 0.2}>
        <group onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
          <mesh ref={haloRef}>
            <sphereGeometry args={[0.36, 24, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.12} depthWrite={false} />
          </mesh>
          <mesh ref={meshRef}>
            {isResearch ? (
              <octahedronGeometry args={[0.36, 0]} />
            ) : (
              <icosahedronGeometry args={[0.32, 1]} />
            )}
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={highlighted ? 2.6 : 1.2}
              metalness={0.35}
              roughness={0.18}
            />
          </mesh>

          {/* Labels stay mounted (hidden) so opening a cluster never re-suspends on the font. */}
          {/* Anchored at the bottom so a title that wraps grows upward, away from the node. */}
          <Billboard position={[0, 0.74, 0]} visible={open}>
            <Text
              fontSize={highlighted ? 0.22 : 0.16}
              color="#ffffff"
              renderOrder={10}
              material-depthTest={false}
              anchorX="center"
              anchorY="bottom"
              maxWidth={2.6}
              textAlign="center"
              outlineWidth={0.012}
              outlineColor="#000000"
              outlineOpacity={0.7}
            >
              {item.title}
            </Text>
          </Billboard>
          <Billboard position={[0, -0.62, 0]} visible={open}>
            <Text
              fontSize={0.1}
              color={color}
              renderOrder={10}
              material-depthTest={false}
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.006}
              outlineColor="#000000"
              outlineOpacity={0.5}
            >
              {isResearch ? `Paper · ${item.year}` : item.year}
            </Text>
          </Billboard>
        </group>
      </Float>
    </group>
  )
}

type ClusterProps = {
  cluster: Cluster
  /** This cluster is the one zoomed into. */
  open: boolean
  /** Centre of the other cluster that is zoomed into, if there is one. */
  rival: THREE.Vector3 | null
  activeId: string | null
  onOpen: (cluster: Cluster) => void
  onSelect: (item: GalaxyItem) => void
}

function ClusterGroup({ cluster, open, rival, activeId, onOpen, onSelect }: ClusterProps) {
  const dimmed = rival !== null
  const groupRef = useRef<THREE.Group>(null)
  const dustRef = useRef<THREE.Points>(null)
  const glowRef = useRef<THREE.Sprite>(null)
  const membersRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)

  useFrame((_, delta) => {
    const k = ease(delta, 4)
    if (groupRef.current) {
      // Clusters you are not visiting drift outward, clear of the camera's orbit.
      pushed.copy(cluster.center)
      if (rival) pushed.sub(rival).multiplyScalar(2.3).add(rival)
      groupRef.current.position.lerp(pushed, ease(delta, 3.2))
    }
    if (dustRef.current) {
      const dust = dustRef.current
      dust.rotation.y += delta * 0.08
      dust.scale.setScalar(lerp(dust.scale.x, open ? 1.8 : hovered ? 1.12 : 1, k))
      const mat = dust.material as THREE.PointsMaterial
      mat.opacity = lerp(mat.opacity, open ? 0.4 : dimmed ? 0.3 : 0.85, k)
    }
    if (glowRef.current) {
      const mat = glowRef.current.material
      mat.opacity = lerp(mat.opacity, open ? 0.08 : hovered ? 0.42 : dimmed ? 0.1 : 0.22, k)
    }
    // Members orbit their cluster from afar; once you fly in they settle back to
    // an unrotated layout, so the camera knows where each one sits.
    if (membersRef.current) {
      const members = membersRef.current
      if (open) {
        const rest = Math.round(members.rotation.y / TAU) * TAU
        members.rotation.y = lerp(members.rotation.y, rest, k)
      } else {
        members.rotation.y += delta * 0.25
      }
    }
  })

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    // The hit area unmounts once open, so it never gets its own pointer-out.
    onOut()
    onOpen(cluster)
  }

  return (
    <group ref={groupRef} position={cluster.center}>
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[cluster.dust, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTexture}
          color={cluster.color}
          size={0.09}
          sizeAttenuation
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <sprite ref={glowRef} scale={CLUSTER_RADIUS * 3.2}>
        <spriteMaterial
          map={glowTexture}
          color={cluster.color}
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Whole-cluster hit area. Removed while open so the members take the clicks. */}
      {!open && (
        <mesh onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
          <sphereGeometry args={[CLUSTER_RADIUS, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <group ref={membersRef}>
        {cluster.items.map((item, i) => (
          <ItemNode
            key={item.id}
            item={item}
            compact={cluster.compact[i]}
            expanded={cluster.expanded[i]}
            open={open}
            isActive={activeId === item.id}
            onSelect={onSelect}
          />
        ))}
      </group>

      {/* While another cluster is open, this label only shows on hover to keep the view clear. */}
      <Billboard position={[0, CLUSTER_RADIUS + 0.45, 0]} visible={!open && (!dimmed || hovered)}>
        <Text
          fontSize={hovered ? 0.34 : 0.3}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.014}
          outlineColor="#000000"
          outlineOpacity={0.7}
        >
          {cluster.label}
        </Text>
        <Text
          position={[0, -0.34, 0]}
          fontSize={0.15}
          color={cluster.color}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.008}
          outlineColor="#000000"
          outlineOpacity={0.5}
        >
          {hovered ? `${countLabel(cluster)} · click to explore` : countLabel(cluster)}
        </Text>
      </Billboard>
    </group>
  )
}

/**
 * GPU time grows with the number of pixels drawn, so the stage gets a fixed
 * pixel budget: narrow screens render at up to 1.5x density, very wide ones
 * drop toward 1x. Rounded down to 0.05 steps so resizing doesn't thrash.
 */
const PIXEL_BUDGET = 1_500_000
const STAGE_HEIGHT = 640

function budgetDpr(width: number, height: number): number {
  const fit = Math.sqrt(PIXEL_BUDGET / Math.max(1, width * height))
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5, fit)
  return Math.max(0.75, Math.floor(dpr * 20) / 20)
}

const CAMERA_FOV = 55
const HALF_FOV_TAN = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))
const TAU = Math.PI * 2
const ORIGIN = new THREE.Vector3()
const scratch = new THREE.Vector3()
const faceDir = new THREE.Vector3()
const pushed = new THREE.Vector3()

type RigProps = {
  /** Centre of the open cluster, or null for the overview. */
  focus: THREE.Vector3 | null
  /** Where the chosen world sits relative to that centre. */
  face: Vec3 | null
  autoRotate: boolean
}

/**
 * Orbit controls plus a glide: the orbit pivot eases to the open cluster (or
 * back to the middle) and the camera eases to a distance that keeps it framed,
 * pulling further back on narrow screens. Choosing a world swings the camera
 * round once to bring it to the front; dragging takes over at any point.
 */
function CameraRig({ focus, face, autoRotate }: RigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const swinging = useRef(false)
  useEffect(() => {
    swinging.current = face !== null
  }, [face])
  const aspect = useThree((s) => s.size.width / s.size.height)
  const fit = (halfWidth: number, min: number, max: number) =>
    THREE.MathUtils.clamp(halfWidth / (HALF_FOV_TAN * aspect), min, max)
  const distance = focus ? fit(3.4, 6.4, 12) : fit(4.9, 8.5, 15)
  const goal = focus ?? ORIGIN

  useFrame(({ camera }, delta) => {
    const controls = controlsRef.current
    if (!controls) return
    const k = ease(delta, 3.2)
    scratch.copy(camera.position).sub(controls.target)
    const length = lerp(scratch.length(), distance, k)
    if (swinging.current && face) {
      // Halve the height so the view stays inside the orbit's tilt limits.
      faceDir.set(face[0], face[1] * 0.5, face[2])
      if (faceDir.lengthSq() < 1e-6) {
        swinging.current = false
      } else {
        faceDir.normalize()
        scratch.normalize()
        if (scratch.angleTo(faceDir) < 0.03) swinging.current = false
        else scratch.lerp(faceDir, k).normalize()
      }
    }
    scratch.setLength(length)
    controls.target.lerp(goal, k)
    camera.position.copy(controls.target).add(scratch)
    camera.lookAt(controls.target)
  })

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={false}
      autoRotate={autoRotate}
      autoRotateSpeed={focus ? 0.3 : 0.45}
      onStart={() => {
        swinging.current = false
      }}
      minPolarAngle={Math.PI / 3.2}
      maxPolarAngle={Math.PI * 0.66}
      rotateSpeed={0.55}
    />
  )
}

/**
 * The glow pass is by far the most expensive part of a frame, so it runs lean:
 * no multisampling (the library defaults to 8x) and 8-bit buffers instead of
 * half-float. Together that cuts GPU time per frame to about a third.
 */
function Effects() {
  const composerRef = useRef<ComponentRef<typeof EffectComposer>>(null)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  // The composer only resizes itself when the canvas size changes, not when
  // the pixel density does, so keep its buffers in step with both.
  useEffect(() => {
    composerRef.current?.setSize(size.width, size.height)
  }, [size, dpr])

  return (
    <EffectComposer ref={composerRef} multisampling={0} frameBufferType={THREE.UnsignedByteType}>
      <Bloom luminanceThreshold={0.35} intensity={0.9} radius={0.6} />
    </EffectComposer>
  )
}

function GalaxyScene({
  openId,
  activeId,
  onOpen,
  onSelect,
}: {
  openId: GalaxyTrack | null
  activeId: string | null
  onOpen: (cluster: Cluster) => void
  onSelect: (item: GalaxyItem) => void
}) {
  const openCenter = clusters.find((c) => c.id === openId)?.center ?? null
  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[8, 8, 8]} intensity={1.5} />
      <pointLight position={[-8, -4, -6]} intensity={0.55} color="#a78bfa" />
      <Stars radius={60} depth={50} count={1200} factor={4} saturation={0} fade speed={0.5} />
      {clusters.map((cluster) => (
        <ClusterGroup
          key={cluster.id}
          cluster={cluster}
          open={openId === cluster.id}
          rival={openCenter && openId !== cluster.id ? openCenter : null}
          activeId={activeId}
          onOpen={onOpen}
          onSelect={onSelect}
        />
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

function ProjectsGalaxy() {
  const [openId, setOpenId] = useState<GalaxyTrack | null>(null)
  const [active, setActive] = useState<GalaxyItem | null>(null)
  const [visible, setVisible] = useState(false)
  const [dpr, setDpr] = useState(() => budgetDpr(window.innerWidth, STAGE_HEIGHT))
  const stageRef = useRef<HTMLDivElement>(null)
  const openCluster = clusters.find((c) => c.id === openId) ?? null
  const activeIndex = openCluster && active ? openCluster.items.indexOf(active) : -1

  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '120px 0px', threshold: 0.01 },
    )
    io.observe(node)
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setDpr(budgetDpr(width, height))
    })
    ro.observe(node)
    return () => {
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  // Escape steps back one level: close the card, then leave the cluster.
  useEffect(() => {
    if (!visible || !openId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (active) setActive(null)
      else setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, openId, active])

  const openClusterView = (cluster: Cluster) => {
    setOpenId(cluster.id)
    // Nothing to choose between in a cluster of one — show it straight away.
    setActive(cluster.items.length === 1 ? cluster.items[0] : null)
  }
  const showAll = () => {
    setOpenId(null)
    setActive(null)
  }
  const stepBack = () => {
    if (active) setActive(null)
    else setOpenId(null)
  }

  const viewFullDetails = () => {
    if (!active) return
    if (active.projectRefId) {
      window.dispatchEvent(
        new CustomEvent('galaxy-reveal-project', { detail: { id: active.projectRefId } }),
      )
    }
    focusTarget(active.scrollTargetId)
  }

  return (
    <section
      id="galaxy"
      className="relative overflow-hidden border-y border-neutral-800/60 bg-neutral-950"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.10),transparent_55%)]" />
      <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-[var(--color-software-soft)] opacity-60 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-6 pt-20 md:pt-28">
        <SectionHeader
          eyebrow="Explore in 3D"
          title="Project Galaxy"
          subtitle="My work, gathered into clusters — AI research, software, games, and papers. Pick a cluster to fly in, then choose one of its worlds to peek at — and jump to its full details below."
        />
      </div>

      <div ref={stageRef} className="relative h-[640px] w-full select-none">
        <Canvas
          dpr={dpr}
          camera={{ position: [0, 1.2, 11], fov: CAMERA_FOV }}
          gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
          frameloop={visible ? 'always' : 'never'}
          onPointerMissed={stepBack}
        >
          <color attach="background" args={['#050505']} />
          <fog attach="fog" args={['#050505', 12, 32]} />
          <Suspense fallback={null}>
            <GalaxyScene
              openId={openId}
              activeId={active?.id ?? null}
              onOpen={openClusterView}
              onSelect={setActive}
            />
            <Effects />
            <CameraRig
              focus={openCluster?.center ?? null}
              face={activeIndex >= 0 && openCluster ? openCluster.expanded[activeIndex] : null}
              autoRotate={!active}
            />
          </Suspense>
        </Canvas>

        {/* Cluster switcher, plus the open cluster's members to choose from. */}
        <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-col items-start gap-3 md:inset-x-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {openCluster && (
              <button
                type="button"
                onClick={showAll}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-950/90 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-500 hover:text-white"
              >
                <span aria-hidden>←</span> All clusters
              </button>
            )}
            {clusters.map((cluster) => {
              const selected = cluster.id === openId
              return (
                <button
                  key={cluster.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => openClusterView(cluster)}
                  className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-neutral-500 bg-neutral-800/90 text-white'
                      : 'border-neutral-800 bg-neutral-950/85 text-neutral-400 hover:border-neutral-600 hover:text-neutral-100'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: cluster.color }}
                  />
                  {cluster.label}
                  <span className="text-neutral-500">{cluster.items.length}</span>
                </button>
              )
            })}
          </div>

          {openCluster && (
            <div
              key={openCluster.id}
              className="animate-fade-up pointer-events-auto w-72 max-w-full rounded-2xl border border-neutral-800 bg-neutral-950/92 p-2"
            >
              <p className="px-2 pt-1.5 pb-2 text-[11px] font-medium tracking-wide text-neutral-500 uppercase">
                {countLabel(openCluster)} in this cluster
              </p>
              <ul className="space-y-0.5">
                {openCluster.items.map((item) => {
                  const selected = active?.id === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActive(item)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-neutral-800 text-white'
                            : 'text-neutral-300 hover:bg-neutral-800/60 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: openCluster.color,
                            opacity: selected ? 1 : 0.5,
                          }}
                        />
                        <span className="min-w-0 flex-1 truncate">{item.title}</span>
                        <span className="shrink-0 text-[11px] text-neutral-500">{item.year}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>

        {!active && (
          <div className="pointer-events-none absolute bottom-4 left-6 text-[11px] tracking-wide text-neutral-500">
            {openCluster
              ? 'drag to orbit · click a world or pick from the list · esc to go back'
              : 'drag to orbit · click a cluster'}
          </div>
        )}

        {active && (
          <div className="absolute inset-x-4 bottom-4 max-w-md rounded-2xl border border-neutral-800 bg-neutral-950/92 p-5 md:inset-x-auto md:right-8 md:bottom-8 md:w-[22rem]">
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: trackColor(active.track) }}
              />
              <span className="text-[11px] font-medium tracking-wide text-neutral-400 uppercase">
                {active.meta}
              </span>
              <span className="ml-auto text-[11px] text-neutral-500">{active.year}</span>
            </div>
            <h3 className="text-lg leading-tight font-semibold text-neutral-50">{active.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">{active.blurb}</p>
            {active.track !== 'research' && active.tags.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {active.tags.slice(0, 4).map((tag) => (
                  <li
                    key={tag}
                    className="rounded-md bg-neutral-800/70 px-2 py-0.5 text-[11px] text-neutral-300"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={viewFullDetails}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-200"
              >
                View full details
                <span aria-hidden>↓</span>
              </button>
              {active.primaryLink && (
                <a
                  href={active.primaryLink.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-100"
                >
                  {active.primaryLink.label}
                  <span aria-hidden>↗</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setActive(null)}
                className="ml-auto text-xs text-neutral-400 transition-colors hover:text-neutral-200"
              >
                close
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default ProjectsGalaxy
