/**
 * usePanZoom.js
 *
 * Bounded pan & zoom hook for "The Forge" roadmap viewport.
 * Keeps the roadmap comfortably framed inside the viewport so users can never
 * get lost in infinite blank space. Uses direct CSS transforms through refs for
 * smooth 60fps panning and zooming.
 */

import { useRef, useState, useCallback, useEffect } from 'react'

const MIN_ZOOM = 0.45
const MAX_ZOOM = 1.6
const ZOOM_STEP = 0.15
const EDGE_MARGIN = 100

function clampAxis(tx, viewportSize, minCoord, maxCoord, zoom) {
  const scaledMin = minCoord * zoom
  const scaledMax = maxCoord * zoom
  const scaledSize = scaledMax - scaledMin
  const margin = Math.min(EDGE_MARGIN, viewportSize * 0.2)

  if (scaledSize <= viewportSize - margin * 2) {
    // Entire map fits inside the viewport on this axis: keep it centered with modest wiggle room
    const centered = viewportSize / 2 - (scaledMin + scaledMax) / 2
    const slack = Math.max(40, (viewportSize - scaledSize) * 0.25)
    return Math.min(Math.max(tx, centered - slack), centered + slack)
  }

  // Map is larger than the viewport: prevent dragging past its edges beyond a small margin
  const minTx = viewportSize - margin - scaledMax
  const maxTx = margin - scaledMin
  return Math.min(Math.max(tx, minTx), maxTx)
}

export function usePanZoom({
  bounds = null,
  initialZoom = 1,
  initialX = 0,
  initialY = 0,
  minZoom = MIN_ZOOM,
  maxZoom = MAX_ZOOM,
} = {}) {
  const containerRef = useRef(null)
  const contentRef = useRef(null)
  const boundsRef = useRef(bounds)

  // Mutable values for rapid RAF updates
  const transformRef = useRef({
    x: initialX,
    y: initialY,
    zoom: initialZoom,
  })

  // Synchronized state for components that need read access (MiniMap, toolbar)
  const [transformState, setTransformState] = useState({
    x: initialX,
    y: initialY,
    zoom: initialZoom,
  })

  const isDraggingRef = useRef(false)
  const dragStartRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0 })
  const activePointersRef = useRef(new Map())
  const prevPinchDistRef = useRef(null)
  const rafIdRef = useRef(null)

  const clampPan = useCallback((x, y, zoom) => {
    const el = containerRef.current
    const b = boundsRef.current
    if (!el || !b || !b.width || !b.height) {
      return { x, y }
    }

    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      return { x, y }
    }

    const minX = b.minX ?? 0
    const maxX = b.maxX ?? minX + b.width
    const minY = b.minY ?? 0
    const maxY = b.maxY ?? minY + b.height

    return {
      x: clampAxis(x, rect.width, minX, maxX, zoom),
      y: clampAxis(y, rect.height, minY, maxY, zoom),
    }
  }, [])

  // Direct DOM transform application
  const applyTransform = useCallback((x, y, zoom) => {
    if (!contentRef.current) return
    contentRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${zoom})`
    contentRef.current.style.transformOrigin = '0 0'
  }, [])

  // Commit transform update to React state
  const syncState = useCallback(() => {
    setTransformState({
      x: transformRef.current.x,
      y: transformRef.current.y,
      zoom: transformRef.current.zoom,
    })
  }, [])

  // Programmatic setTransform with clamping and optional smooth CSS animation
  const setTransform = useCallback(
    (newX, newY, newZoom, smooth = false) => {
      const clampedZoom = Math.min(Math.max(newZoom, minZoom), maxZoom)
      const clamped = clampPan(newX, newY, clampedZoom)
      transformRef.current = { x: clamped.x, y: clamped.y, zoom: clampedZoom }

      if (contentRef.current) {
        if (smooth) {
          contentRef.current.style.transition = 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)'
          const onTransitionEnd = () => {
            if (contentRef.current) {
              contentRef.current.style.transition = ''
            }
          }
          contentRef.current.addEventListener('transitionend', onTransitionEnd, { once: true })
        } else {
          contentRef.current.style.transition = ''
        }
        applyTransform(clamped.x, clamped.y, clampedZoom)
      }
      syncState()
    },
    [applyTransform, clampPan, syncState, minZoom, maxZoom]
  )

  // Center viewport on specific world coordinates (x, y)
  const centerOn = useCallback(
    (worldX, worldY, targetZoom = 1, smooth = true) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const newZoom = Math.min(Math.max(targetZoom, minZoom), maxZoom)
      const newX = rect.width / 2 - worldX * newZoom
      const newY = rect.height / 2 - worldY * newZoom
      setTransform(newX, newY, newZoom, smooth)
    },
    [setTransform, minZoom, maxZoom]
  )

  // Fit entire bounding box cleanly into viewport
  const fitToScreen = useCallback(
    (targetBounds = boundsRef.current, smooth = true) => {
      if (!containerRef.current || !targetBounds || !targetBounds.width || !targetBounds.height) return
      const rect = containerRef.current.getBoundingClientRect()
      const availableWidth = rect.width - 48
      const availableHeight = rect.height - 72

      if (availableWidth <= 0 || availableHeight <= 0) return

      const scaleX = availableWidth / targetBounds.width
      const scaleY = availableHeight / targetBounds.height
      let fitZoom = Math.min(scaleX, scaleY)
      fitZoom = Math.min(Math.max(fitZoom, minZoom), 1.05)

      const minX = targetBounds.minX ?? 0
      const minY = targetBounds.minY ?? 0
      const centerX = minX + targetBounds.width / 2
      const centerY = minY + targetBounds.height / 2

      const newX = rect.width / 2 - centerX * fitZoom
      const newY = rect.height / 2 - centerY * fitZoom

      setTransform(newX, newY, fitZoom, smooth)
    },
    [setTransform, minZoom]
  )

  // Keep latest bounds ref synced and re-clamp if layout shrinks/expands
  useEffect(() => {
    boundsRef.current = bounds
    const cur = transformRef.current
    const clamped = clampPan(cur.x, cur.y, cur.zoom)
    if (clamped.x !== cur.x || clamped.y !== cur.y) {
      transformRef.current = { x: clamped.x, y: clamped.y, zoom: cur.zoom }
      applyTransform(clamped.x, clamped.y, cur.zoom)
      const frame = requestAnimationFrame(syncState)
      return () => cancelAnimationFrame(frame)
    }
    return undefined
  }, [bounds, clampPan, applyTransform, syncState])

  // Zoom at an arbitrary screen point (e.g. mouse cursor)
  const zoomAtPoint = useCallback(
    (screenX, screenY, zoomDelta) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const current = transformRef.current

      const newZoom = Math.min(Math.max(current.zoom + zoomDelta, minZoom), maxZoom)
      if (newZoom === current.zoom) return

      // World point under cursor
      const cursorX = screenX - rect.left
      const cursorY = screenY - rect.top
      const worldX = (cursorX - current.x) / current.zoom
      const worldY = (cursorY - current.y) / current.zoom

      // New translate to keep world point under cursor
      const newX = cursorX - worldX * newZoom
      const newY = cursorY - worldY * newZoom

      setTransform(newX, newY, newZoom, false)
    },
    [setTransform, minZoom, maxZoom]
  )

  const zoomIn = useCallback(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    zoomAtPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, ZOOM_STEP)
  }, [zoomAtPoint])

  const zoomOut = useCallback(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    zoomAtPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, -ZOOM_STEP)
  }, [zoomAtPoint])

  // Reset always brings the entire roadmap back neatly into view instead of jumping to (0, 0)
  const reset = useCallback(() => {
    fitToScreen(boundsRef.current, true)
  }, [fitToScreen])

  // Mouse Wheel / Trackpad handler:
  // - Ctrl/Meta + wheel (pinch) zooms smoothly at cursor.
  // - Horizontal trackpad swipe (or Shift + wheel) pans cleanly within bounds.
  // - Plain vertical wheel scrolls the page normally so users don't accidentally lose the map.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handleWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = -e.deltaY * 0.005
        zoomAtPoint(e.clientX, e.clientY, delta)
        return
      }

      const isHorizontalSwipe = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      if (isHorizontalSwipe || e.shiftKey) {
        e.preventDefault()
        const current = transformRef.current
        const dx = isHorizontalSwipe ? e.deltaX : e.deltaY
        const dy = isHorizontalSwipe ? e.deltaY : 0
        const clamped = clampPan(current.x - dx, current.y - dy, current.zoom)
        transformRef.current.x = clamped.x
        transformRef.current.y = clamped.y
        applyTransform(clamped.x, clamped.y, current.zoom)

        if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = requestAnimationFrame(syncState)
      }
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', handleWheel)
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
    }
  }, [zoomAtPoint, applyTransform, clampPan, syncState])

  // Pointer events: Pan & pinch-to-zoom
  const onPointerDown = useCallback((e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (e.target.closest('button, a, input, [role="button"], .no-pan')) {
      return
    }

    const container = containerRef.current
    if (container) {
      container.setPointerCapture(e.pointerId)
    }

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (activePointersRef.current.size === 1) {
      isDraggingRef.current = true
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialX: transformRef.current.x,
        initialY: transformRef.current.y,
      }
    } else if (activePointersRef.current.size === 2) {
      isDraggingRef.current = false
      const pts = Array.from(activePointersRef.current.values())
      prevPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
    }
  }, [])

  const onPointerMove = useCallback(
    (e) => {
      if (!activePointersRef.current.has(e.pointerId)) return
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

      if (activePointersRef.current.size === 1 && isDraggingRef.current) {
        const dx = e.clientX - dragStartRef.current.startX
        const dy = e.clientY - dragStartRef.current.startY
        const rawX = dragStartRef.current.initialX + dx
        const rawY = dragStartRef.current.initialY + dy
        const clamped = clampPan(rawX, rawY, transformRef.current.zoom)

        transformRef.current.x = clamped.x
        transformRef.current.y = clamped.y
        applyTransform(clamped.x, clamped.y, transformRef.current.zoom)
      } else if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values())
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)

        if (prevPinchDistRef.current) {
          const delta = (dist - prevPinchDistRef.current) * 0.005
          const midX = (pts[0].x + pts[1].x) / 2
          const midY = (pts[0].y + pts[1].y) / 2
          zoomAtPoint(midX, midY, delta)
        }
        prevPinchDistRef.current = dist
      }
    },
    [applyTransform, clampPan, zoomAtPoint]
  )

  const onPointerUp = useCallback(
    (e) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.delete(e.pointerId)
      }

      if (activePointersRef.current.size < 2) {
        prevPinchDistRef.current = null
      }

      if (activePointersRef.current.size === 0) {
        isDraggingRef.current = false
        syncState()
      }
    },
    [syncState]
  )

  // Double-click to zoom in
  const onDoubleClick = useCallback(
    (e) => {
      if (e.target.closest('button, a, input, [role="button"], .no-pan')) return
      zoomAtPoint(e.clientX, e.clientY, ZOOM_STEP * 2)
    },
    [zoomAtPoint]
  )

  // Initial transform application
  useEffect(() => {
    applyTransform(initialX, initialY, initialZoom)
  }, [applyTransform, initialX, initialY, initialZoom])

  return {
    containerRef,
    contentRef,
    transform: transformState,
    setTransform,
    zoomIn,
    zoomOut,
    fitToScreen,
    centerOn,
    reset,
    events: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onDoubleClick,
    },
  }
}
