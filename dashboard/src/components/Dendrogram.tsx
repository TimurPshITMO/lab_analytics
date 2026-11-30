// Дендрограмма иерархической кластеризации.
// Раскладка — штатный dendrogram-лейаут D3: d3-hierarchy.cluster() в режиме
// size() гарантирует, что листья занимают ровно ширину графика (в отличие от
// nodeSize, где корень стоит в нуле и дерево уходит в минус). Высоты слияний
// откладываются по вертикали (sqrt-шкала — разводит низкие слияния, особенно
// у single linkage), связи рисуются стандартным d3-shape.linkVertical.
// Ветви раскрашены по кластерам текущего среза; ветки текущего слияния подсвечены.

import { useMemo } from 'react'
import { cluster, hierarchy, type HierarchyPointNode } from 'd3-hierarchy'
import { linkVertical } from 'd3-shape'
import type { DendroNode } from '@/lib/clustering/hierarchical'
import { clusterColor, clusterName } from '@/lib/ui'

interface DendrogramProps {
  nodes: DendroNode[]
  root: DendroNode
  /** Метки точек текущего среза (для раскраски ветвей). */
  labels: number[]
  /** Имена городов (тултипы листьев). */
  names?: string[]
  /** Текущий шаг слияния (0 = до слияний). */
  step: number
  /** Узлы a и b текущего слияния. */
  mergeNodes?: { a: number; b: number } | null
  onSelectPoint?: (pointIndex: number) => void
}

/** Промежуточное дерево для d3-hierarchy. */
interface TreeDatum {
  id: number
  height: number
  pointIndex?: number
  children?: TreeDatum[]
}

const W = 1000
const H = 480
const PAD_X = 34
const PAD_TOP = 36
const PAD_BOTTOM = 24

export default function Dendrogram({ nodes, root, labels, names, step, mergeNodes, onSelectPoint }: DendrogramProps) {
  const { layoutRoot, maxHeight } = useMemo(() => {
    const toDatum = (n: DendroNode): TreeDatum => ({
      id: n.id,
      height: n.height,
      pointIndex: n.pointIndex,
      children: n.left != null && n.right != null ? [toDatum(nodes[n.left]), toDatum(nodes[n.right])] : undefined,
    })
    const h = hierarchy(toDatum(root))
    const laidOut = cluster<TreeDatum>()
      .size([W - 2 * PAD_X, 0])
      .separation(() => 1)(h) as HierarchyPointNode<TreeDatum>
    return {
      layoutRoot: laidOut,
      maxHeight: Math.max(...nodes.map((n) => n.height), 1e-9),
    }
  }, [nodes, root])

  const plotH = H - PAD_TOP - PAD_BOTTOM
  // Степенная шкала высот (sqrt): при линейной шкале масса низких слияний
  // (single linkage особенно) слипается в полосу у основания.
  const yOf = (h: number) => PAD_TOP + (1 - Math.sqrt(h / maxHeight)) * plotH
  const xOf = (n: HierarchyPointNode<TreeDatum>) => PAD_X + n.x
  const yOfNode = (n: HierarchyPointNode<TreeDatum>) => (n.children ? yOf(n.data.height) : H - PAD_BOTTOM)

  /** Цвет ветви: кластер, если все листья узла в одном кластере среза, иначе серый. */
  const clusterOf = (n: HierarchyPointNode<TreeDatum>): number | null => {
    const pts = n.leaves().map((l) => l.data.pointIndex!)
    const first = labels[pts[0]]
    if (first === -1) return null
    return pts.every((p) => labels[p] === first) ? first : null
  }

  /** Поддеревья текущего слияния (для подсветки). */
  const mergeSets = useMemo(() => {
    if (step === 0 || !mergeNodes) return null
    const collect = (id: number): Set<number> => {
      const node = layoutRoot.descendants().find((d) => d.data.id === id)
      return node ? new Set(node.descendants().map((d) => d.data.id)) : new Set()
    }
    return { a: collect(mergeNodes.a), b: collect(mergeNodes.b) }
  }, [layoutRoot, mergeNodes, step])

  const inMerge = (n: HierarchyPointNode<TreeDatum>): boolean => {
    if (!mergeSets) return false
    return n.ancestors().some((d) => mergeSets.a.has(d.data.id) || mergeSets.b.has(d.data.id))
  }

  // Стандартный генератор связей d3 (плавная кубическая кривая).
  const linkGen = linkVertical<any, any>().x((d: any) => d.x).y((d: any) => d.y)

  const links = layoutRoot.links().map((l, i) => {
    const cluster = clusterOf(l.source)
    const highlighted = mergeSets != null && (mergeSets.a.has(l.source.data.id) || mergeSets.b.has(l.source.data.id))
    return {
      key: `l${i}`,
      d: linkGen({
        source: { x: xOf(l.source), y: yOfNode(l.source) },
        target: { x: xOf(l.target), y: yOfNode(l.target) },
      }) ?? '',
      color: cluster != null ? clusterColor(cluster) : '#cbd5e1',
      width: highlighted ? 2.6 : 1.3,
    }
  })

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      {/* Сетка высот (подписи оси Y — высоты слияний) */}
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={PAD_X} x2={W - PAD_X} y1={yOf(maxHeight * f)} y2={yOf(maxHeight * f)} stroke="#eef2f7" />
          <text x={6} y={yOf(maxHeight * f) - 5} fontSize={14} fontWeight={500} fill="#475569">
            {(maxHeight * f).toFixed(1)}
          </text>
        </g>
      ))}

      {/* Ветви */}
      {links.map((l) => (
        <path key={l.key} d={l.d} fill="none" stroke={l.color} strokeWidth={l.width} strokeLinecap="round" />
      ))}

      {/* Листья */}
      {layoutRoot.leaves().map((leaf) => {
        const pt = leaf.data.pointIndex!
        const label = labels[pt]
        const color = label === -1 ? '#9ca3af' : clusterColor(label)
        const active = inMerge(leaf)
        return (
          <circle
            key={pt}
            cx={xOf(leaf)}
            cy={H - PAD_BOTTOM}
            r={active ? 5 : 3.4}
            fill={color}
            stroke="#ffffff"
            strokeWidth={active ? 1.5 : 0}
            onClick={() => onSelectPoint?.(pt)}
            style={{ cursor: 'pointer' }}
          >
            <title>
              {`${names?.[pt] ?? ''} — ${label === -1 ? 'Шум' : clusterName(label)}`}
            </title>
          </circle>
        )
      })}
    </svg>
  )
}
