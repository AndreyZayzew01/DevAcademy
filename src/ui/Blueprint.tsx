import { useEffect, useRef } from 'react'

// An isometric projection keeps the traces, pins and etched mark on the same board.
export function Blueprint() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    function paint() {
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const rect = canvas.getBoundingClientRect(),
        dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (!rect.width || !rect.height) return
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.scale(dpr, dpr)
      const scale = Math.min(rect.width / 395, rect.height / 228)
      ctx.translate(rect.width / 2, rect.height / 2)
      ctx.scale(scale, scale)
      type P = [number, number]
      const iso = (x: number, y: number, z: number): P => [(x - y) * 0.86, (x + y) * 0.4 - z + 18]
      const path = (pts: P[], color: string, width = 1, fill?: string) => {
        ctx!.beginPath()
        pts.forEach(([x, y], i) => (i ? ctx!.lineTo(x, y) : ctx!.moveTo(x, y)))
        if (fill) {
          ctx!.closePath()
          ctx!.fillStyle = fill
          ctx!.fill()
        }
        ctx!.strokeStyle = color
        ctx!.lineWidth = width
        ctx!.stroke()
      }
      function trace(coords: P[], z: number, color: string, width = 1) {
        path(
          coords.map(([x, y]) => iso(x, y, z)),
          color,
          width,
        )
      }
      function dot(x: number, y: number, z: number, r: number, color: string) {
        const [sx, sy] = iso(x, y, z)
        ctx!.beginPath()
        ctx!.ellipse(sx, sy, r, r * 0.55, 0, 0, Math.PI * 2)
        ctx!.fillStyle = color
        ctx!.fill()
      }
      const circuits: P[][] = [
        [
          [-68, -28],
          [-106, -28],
          [-121, -43],
          [-149, -43],
        ],
        [
          [-68, 14],
          [-119, 14],
          [-130, 25],
          [-159, 25],
        ],
        [
          [-68, 31],
          [-104, 31],
          [-123, 50],
          [-164, 50],
        ],
        [
          [-28, 68],
          [-28, 100],
          [-46, 118],
          [-46, 147],
        ],
        [
          [-5, 68],
          [-5, 112],
          [8, 125],
          [8, 149],
        ],
        [
          [68, 0],
          [100, 0],
          [119, -19],
          [143, -19],
        ],
        [
          [68, -24],
          [92, -24],
          [113, -45],
          [140, -45],
        ],
        [
          [68, 27],
          [94, 27],
          [104, 37],
          [133, 37],
        ],
        [
          [12, -68],
          [12, -105],
          [31, -124],
          [31, -151],
        ],
        [
          [-16, -68],
          [-16, -114],
          [-33, -131],
          [-33, -148],
        ],
      ]
      for (const c of circuits) {
        trace(c, -14, '#407460', 0.9)
        const p = c[c.length - 1]
        dot(...p, -14, 2.9, '#92b997')
      }
      for (const [x, y] of [
        [-147, -65],
        [147, -68],
        [-150, 62],
        [144, 70],
      ]) {
        path(
          [
            [x - 3, y],
            [x + 3, y],
          ],
          '#789884',
          0.8,
        )
        path(
          [
            [x, y - 3],
            [x, y + 3],
          ],
          '#789884',
          0.8,
        )
      }
      for (const [z, side, edge, face] of [
        [-10, 73, '#6d9c7d', '#1b4738'],
        [6, 65, '#8cb899', '#29583f'],
        [24, 61, '#9ebf8d', '#3d6b47'],
        [43, 58, '#c8e8a6', '#8bae75'],
      ] as const) {
        const corners: P[] = [
          [-side, -side],
          [side, -side],
          [side, side],
          [-side, side],
        ]
        const top = corners.map(([x, y]) => iso(x, y, z)),
          bottom = corners.map(([x, y]) => iso(x, y, z - 6))
        path([top[1], top[2], bottom[2], bottom[1]], edge, 1, '#28523e')
        path([top[2], top[3], bottom[3], bottom[2]], edge, 1, '#365f46')
        path(top, edge, 1.2, face)
        trace(
          [
            [-side + 5, -side + 5],
            [side - 5, -side + 5],
            [side - 5, side - 5],
            [-side + 5, side - 5],
            [-side + 5, -side + 5],
          ],
          z,
          edge,
          0.7,
        )
        for (let t = -side + 11; t < side - 7; t += 8) {
          trace(
            [
              [t, side - 2],
              [t, side + 3],
            ],
            z - 2,
            edge,
            1,
          )
          trace(
            [
              [side - 2, t],
              [side + 3, t],
            ],
            z - 2,
            edge,
            1,
          )
        }
        for (const [x, y] of corners) dot(x * 0.82, y * 0.82, z, 2.2, edge)
      }
      const z = 44
      for (let k = 0; k < 4; k++) {
        trace(
          [
            [-44 + k * 6, -46],
            [-44 + k * 6, -34],
            [-51 + k * 6, -27],
          ],
          z,
          '#c7df9d',
          1,
        )
        trace(
          [
            [43 - k * 6, 45],
            [43 - k * 6, 34],
            [48 - k * 6, 29],
          ],
          z,
          '#c7df9d',
          1,
        )
      }
      trace(
        [
          [-29, -26],
          [28, -26],
          [28, 23],
          [-29, 23],
          [-29, -26],
        ],
        z,
        '#315d40',
        1.6,
      )
      trace(
        [
          [-29, -15],
          [28, -15],
        ],
        z,
        '#315d40',
        1,
      )
      for (let i = 0; i < 3; i++) dot(-23 + i * 5, -20, z, 1.5, '#315d40')
      trace(
        [
          [-15, -6],
          [-5, 2],
          [-15, 10],
        ],
        z,
        '#214e39',
        3.5,
      )
      trace(
        [
          [1, 11],
          [14, 11],
        ],
        z,
        '#214e39',
        3.2,
      )
    }
    paint()
    const observer = new ResizeObserver(paint)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="blueprint" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
