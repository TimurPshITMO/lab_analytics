// 3D-сцена с городами в пространстве признаков (Work, Price, Salary).
// Штатные средства react-three-fiber и drei: сферы со стандартной системой
// событий (onPointerOver/onPointerOut), оси через drei Line, тултип и подписи
// городов через drei Html, орбитальная камера через OrbitControls.

import { Canvas, useFrame } from '@react-three/fiber'
import { Grid, Html, Line, OrbitControls } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { clusterColor } from '@/lib/ui'
import type { Vec3 } from '@/lib/clustering/core'

/** Масштаб сцены: z-нормированные значения умножаются на этот коэффициент. */
const SCALE = 2.2

export interface CityPoint {
  pos: Vec3
  name: string
  label: number
  raw: [number, number, number]
}

interface Scene3DProps {
  points: CityPoint[]
  /** Центроиды k-means; для остальных табов — null. */
  centroids?: Vec3[] | null
  /** Выбранные кластеры (пусто = все активны). */
  selectedClusters: number[]
  onSelectCluster: (c: number) => void
}

/** Тултип с исходными признаками города. */
function Tooltip({ point }: { point: CityPoint }) {
  return (
    <div className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="font-semibold text-slate-900">
        {point.name}
        <span className="ml-2 font-normal text-slate-500">
          {point.label === -1 ? 'Шум' : `Кластер ${point.label}`}
        </span>
      </div>
      <div className="text-slate-500">
        Work {point.raw[0].toFixed(0)}, Price {point.raw[1].toFixed(1)}, Salary {point.raw[2].toFixed(1)}
      </div>
    </div>
  )
}

/** Одна точка-город: сфера, подпись имени и тултип при наведении. */
function CitySphere({ point, dim, onPick }: { point: CityPoint; dim: boolean; onPick: (label: number) => void }) {
  const [hovered, setHovered] = useState(false)
  const isNoise = point.label === -1
  return (
    <group position={[point.pos[0] * SCALE, point.pos[1] * SCALE, point.pos[2] * SCALE]}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (!isNoise) onPick(point.label)
        }}
      >
        <sphereGeometry args={[isNoise ? 0.13 : 0.18, 24, 24]} />
        <meshStandardMaterial color={clusterColor(point.label)} transparent opacity={dim ? 0.15 : 0.95} />
      </mesh>
      {/* Подпись города над точкой (не перехватывает курсор). */}
      <Html
        position={[0, 0.34, 0]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none', opacity: dim ? 0.25 : 0.9 }}
      >
        <span
          className="whitespace-nowrap text-[10px] font-medium text-slate-600"
          style={{ textShadow: '0 0 3px #fff, 0 0 3px #fff, 0 1px 2px #fff' }}
        >
          {point.name}
        </span>
      </Html>
      {/* Тултип поднят над точкой и не перехватывает события — не мигает. */}
      {hovered && (
        <Html position={[0, 1.0, 0]} center zIndexRange={[50, 0]} style={{ pointerEvents: 'none' }}>
          <Tooltip point={point} />
        </Html>
      )}
    </group>
  )
}

/** Центроид k-means: крупный ромб с тёмной обводкой, плавно движется к цели кадра. */
function Centroid({ target, label, dim }: { target: Vec3; label: number; dim: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const goal = useMemo(
    () => new THREE.Vector3(target[0] * SCALE, target[1] * SCALE, target[2] * SCALE),
    [target],
  )
  useFrame(() => {
    if (ref.current) ref.current.position.lerp(goal, 0.18)
  })
  const color = clusterColor(label)
  return (
    <group ref={ref} position={goal}>
      <mesh>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          metalness={0.15}
          roughness={0.3}
          transparent
          opacity={dim ? 0.2 : 1}
        />
      </mesh>
      {/* Тёмный каркас поверх — отличает ромбы от обычных точек. */}
      <mesh scale={1.5}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshBasicMaterial color="#1e293b" wireframe transparent opacity={dim ? 0.08 : 0.9} />
      </mesh>
    </group>
  )
}

/** Оси с подписями признаков. */
function Axes({ length }: { length: number }) {
  return (
    <>
      <Line points={[[-length, 0, 0], [length, 0, 0]]} color="#cbd5e1" lineWidth={1} />
      <Line points={[[0, -length, 0], [0, length, 0]]} color="#cbd5e1" lineWidth={1} />
      <Line points={[[0, 0, -length], [0, 0, length]]} color="#cbd5e1" lineWidth={1} />
    </>
  )
}

export default function Scene3D({ points, centroids = null, selectedClusters, onSelectCluster }: Scene3DProps) {
  const L = SCALE * 3
  const dim = (label: number) => selectedClusters.length > 0 && !selectedClusters.includes(label)

  return (
    <div className="relative h-full w-full">
      <Canvas camera={{ position: [8.5, 7.5, 9.5], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[6, 10, 4]} intensity={1.1} />
        <Grid
          position={[0, -SCALE * 3.2, 0]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#e2e8f0"
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#cbd5e1"
          fadeDistance={28}
          infiniteGrid
        />
        <Axes length={L} />
        {points.map((p, i) => (
          <CitySphere key={i} point={p} dim={dim(p.label)} onPick={onSelectCluster} />
        ))}
        {centroids?.map((c, i) => (
          <Centroid key={i} target={c} label={i + 1} dim={dim(i + 1)} />
        ))}
        <OrbitControls makeDefault />
      </Canvas>
    </div>
  )
}
