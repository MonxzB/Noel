import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor, Sparkles } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { generateTree, PALETTE, TREE_H } from '../../lib/treePoints'
import { pointer, tickPointer } from '../../lib/pointer'
import { cappedDpr } from '../../lib/device'

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aScale;
  attribute float aTwinkle;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float blink = 0.5 + 0.5 * sin(uTime * (1.4 + aTwinkle * 2.6) + aPhase);
    float lit = mix(0.75, blink, step(0.5, aTwinkle));
    gl_PointSize = uSize * aScale * (1.0 + aTwinkle * blink * 0.9) * uPixelRatio * (10.0 / -mv.z);
    vColor = aColor * (0.6 + 0.9 * lit);
    vAlpha = 0.35 + 0.65 * lit;
  }
`
const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float glow = core * core;
    float hot = smoothstep(0.16, 0.0, d);
    gl_FragColor = vec4(vColor * glow * 0.72 + hot * 0.28, glow * vAlpha * 0.85);
  }
`

function radialTexture(stops: [number, string][]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  stops.forEach(([o, col]) => grd.addColorStop(o, col))
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function raysTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.translate(128, 128)
  for (let i = 0; i < 12; i++) {
    g.rotate((Math.PI * 2) / 12)
    const grd = g.createLinearGradient(0, 0, 128, 0)
    grd.addColorStop(0, 'rgba(255,226,154,0.9)')
    grd.addColorStop(1, 'rgba(255,209,102,0)')
    g.fillStyle = grd
    g.beginPath()
    g.moveTo(0, -3)
    g.lineTo(128, 0)
    g.lineTo(0, 3)
    g.fill()
  }
  return new THREE.CanvasTexture(c)
}

function starShape(outer = 0.28, inner = 0.12) {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

function TreeObject({ count, reduce }: { count: number; reduce: boolean }) {
  const group = useRef<THREE.Group>(null)
  const starRef = useRef<THREE.Group>(null)
  const raysRef = useRef<THREE.Sprite>(null)
  const haloRef = useRef<THREE.Sprite>(null)
  const gl = useThree((s) => s.gl)

  const { geometry, material } = useMemo(() => {
    const t = generateTree(count)
    const geo = new THREE.BufferGeometry()
    const colors = new Float32Array(t.count * 3)
    const pal = PALETTE.map((c) => new THREE.Color(c))
    for (let i = 0; i < t.count; i++) {
      const c = pal[t.colorIdx[i]]
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    geo.setAttribute('position', new THREE.BufferAttribute(t.positions.subarray(0, t.count * 3), 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(t.phase, 1))
    geo.setAttribute('aScale', new THREE.BufferAttribute(t.scale, 1))
    geo.setAttribute('aTwinkle', new THREE.BufferAttribute(t.twinkle, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(2, gl.getPixelRatio()) },
        uSize: { value: 3.1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometry: geo, material: mat }
  }, [count, gl])

  const textures = useMemo(
    () => ({
      halo: radialTexture([
        [0, 'rgba(255,240,200,1)'],
        [0.2, 'rgba(255,209,102,0.7)'],
        [0.5, 'rgba(255,140,120,0.15)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      rays: raysTexture(),
    }),
    [],
  )
  const starGeo = useMemo(
    () => new THREE.ExtrudeGeometry(starShape(), { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }),
    [],
  )

  useFrame((state, dt) => {
    tickPointer(performance.now())
    const t = state.clock.elapsedTime
    material.uniforms.uTime.value = reduce ? 1.0 : t
    material.uniforms.uPixelRatio.value = Math.min(2, state.gl.getPixelRatio())
    const g = group.current
    if (g) {
      if (!reduce) g.rotation.y += dt * 0.22 + pointer.sx * dt * 0.5
      g.rotation.x += (pointer.sy * 0.18 - g.rotation.x) * 0.05
      g.rotation.z += (-pointer.sx * 0.06 - g.rotation.z) * 0.05
    }
    if (starRef.current && !reduce) {
      starRef.current.rotation.y = t * 0.8
      const s = 1 + Math.sin(t * 2.2) * 0.06
      starRef.current.scale.setScalar(s)
    }
    if (raysRef.current) {
      raysRef.current.material.rotation = reduce ? 0 : t * 0.2
      const s = 1.5 + Math.sin(t * 1.3) * 0.15
      raysRef.current.scale.set(s, s, 1)
    }
    if (haloRef.current) {
      const s = 1.5 + Math.sin(t * 2.2) * 0.12
      haloRef.current.scale.set(s, s, 1)
    }
  })

  const topY = TREE_H / 2 + 0.22
  return (
    <group ref={group} position={[0, -0.15, 0]}>
      <points geometry={geometry} material={material} />
      <group position={[0, topY, 0]}>
        <sprite ref={haloRef} scale={[1.5, 1.5, 1]}>
          <spriteMaterial map={textures.halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <sprite ref={raysRef} scale={[1.5, 1.5, 1]}>
          <spriteMaterial map={textures.rays} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <group ref={starRef}>
          <mesh geometry={starGeo} position={[0, 0, -0.03]}>
            <meshBasicMaterial color={new THREE.Color('#ffd166').multiplyScalar(2.2)} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {!reduce && <Sparkles count={50} scale={[4.2, 4.8, 4.2]} size={2.2} speed={0.35} color="#ffe29a" opacity={0.8} />}
    </group>
  )
}

interface Props {
  active: boolean
  bloom: boolean
  count: number
  reduce: boolean
  onFallback: () => void
}

export default function Tree3D({ active, bloom, count, reduce, onFallback }: Props) {
  const [dpr, setDpr] = useState(() => cappedDpr(2))
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={dpr}
      flat
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.2, 9.4], fov: 38 }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          onFallback()
        })
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr((d) => Math.max(1, d - 0.5))}
      />
      <TreeObject count={count} reduce={reduce} />
      {bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.42} luminanceThreshold={0.55} luminanceSmoothing={0.35} radius={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
