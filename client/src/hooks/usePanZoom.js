/**
 * usePanZoom.js
 *
 * Bounded pan & zoom hook for "The Forge" roadmap viewport.
 * Keeps the roadmap comfortably framed inside the viewport so users can never
 * get lost in infinite blank space. Uses direct CSS transforms through refs for
 * smooth 60fps panning and zooming.
 */

import { useRef, useState, useCallback, useEffect } from 'react'

const MIN_ZOOM = 0.4
const MAX_ZOOM = 1.6
const ZOOM_STEP = 0.15
const EDGE_MARGIN = 100
const DRAG_THRESHOLD_PX = 6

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
  const rafIdRef = useRef(null)
  const touchStateRef = useRef({
    active: false,
    mode: 'none', // 'none' | 'pan' | 'pinch'
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
    moved: false,
    suppressClick: false,
    suppressTimer: null,
    prevDist: null,
    prevMidX: 0,
    prevMidY: 0,
  })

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

  // Native touch handler for reliable mobile pan & two-finger pinch-to-zoom
  // (works even when fingers land directly on topic/phase <button> nodes).
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ts = touchStateRef.current

    const scheduleSync = () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = requestAnimationFrame(syncState)
    }

    const scheduleClearSuppress = () => {
      if (ts.suppressTimer) clearTimeout(ts.suppressTimer)
      ts.suppressTimer = setTimeout(() => {
        ts.suppressClick = false
        ts.suppressTimer = null
      }, 60)
    }

    const getTouchMetrics = (t1, t2) => ({
      dist: Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY),
      midX: (t1.clientX + t2.clientX) / 2,
      midY: (t1.clientY + t2.clientY) / 2,
    })

    const onTouchStart = (e) => {
      if (ts.suppressTimer) {
        clearTimeout(ts.suppressTimer)
        ts.suppressTimer = null
      }

      if (e.touches.length === 1) {
        const t = e.touches[0]
        ts.active = true
        ts.mode = 'pan'
        ts.startX = t.clientX
        ts.startY = t.clientY
        ts.initialX = transformRef.current.x
        ts.initialY = transformRef.current.y
        ts.moved = false
        ts.suppressClick = false
        ts.prevDist = null
      } else if (e.touches.length >= 2) {
        e.preventDefault()
        const { dist, midX, midY } = getTouchMetrics(e.touches[0], e.touches[1])
        ts.active = true
        ts.mode = 'pinch'
        ts.moved = true
        ts.suppressClick = true
        ts.prevDist = dist > 0 ? dist : null
        ts.prevMidX = midX
        ts.prevMidY = midY
      }
    }

    const onTouchMove = (e) => {
      if (!ts.active) return

      if (e.touches.length >= 2) {
        e.preventDefault()
        const { dist, midX, midY } = getTouchMetrics(e.touches[0], e.touches[1])

        if (ts.mode !== 'pinch' || !ts.prevDist) {
          ts.mode = 'pinch'
          ts.moved = true
          ts.suppressClick = true
          ts.prevDist = dist > 0 ? dist : null
          ts.prevMidX = midX
          ts.prevMidY = midY
          return
        }

        const rect = el.getBoundingClientRect()
        const cur = transformRef.current
        const scaleFactor = dist / ts.prevDist
        const newZoom = Math.min(Math.max(cur.zoom * scaleFactor, minZoom), maxZoom)

        const prevCursorX = ts.prevMidX - rect.left
        const prevCursorY = ts.prevMidY - rect.top
        const worldX = (prevCursorX - cur.x) / cur.zoom
        const worldY = (prevCursorY - cur.y) / cur.zoom

        const curCursorX = midX - rect.left
        const curCursorY = midY - rect.top
        const clamped = clampPan(
          curCursorX - worldX * newZoom,
          curCursorY - worldY * newZoom,
          newZoom
        )

        transformRef.current = { x: clamped.x, y: clamped.y, zoom: newZoom }
        if (contentRef.current) {
          contentRef.current.style.transition = ''
        }
        applyTransform(clamped.x, clamped.y, newZoom)
        scheduleSync()

        ts.prevDist = dist > 0 ? dist : ts.prevDist
        ts.prevMidX = midX
        ts.prevMidY = midY
      } else if (e.touches.length === 1 && ts.mode === 'pan') {
        const t = e.touches[0]
        const dx = t.clientX - ts.startX
        const dy = t.clientY - ts.startY

        if (!ts.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
          return
        }

        e.preventDefault()
        ts.moved = true
        ts.suppressClick = true

        const clamped = clampPan(
          ts.initialX + dx,
          ts.initialY + dy,
          transformRef.current.zoom
        )
        transformRef.current.x = clamped.x
        transformRef.current.y = clamped.y
        if (contentRef.current) {
          contentRef.current.style.transition = ''
        }
        applyTransform(clamped.x, clamped.y, transformRef.current.zoom)
        scheduleSync()
      }
    }

    const onTouchEnd = (e) => {
      if (e.touches.length === 1) {
        // Re-anchor smoothly to the remaining finger after lifting from a pinch
        const t = e.touches[0]
        ts.mode = 'pan'
        ts.startX = t.clientX
        ts.startY = t.clientY
        ts.initialX = transformRef.current.x
        ts.initialY = transformRef.current.y
        ts.prevDist = null
        syncState()
        return
      }

      if (e.touches.length === 0) {
        const shouldSuppress = ts.moved
        ts.active = false
        ts.mode = 'none'
        ts.prevDist = null
        ts.moved = false
        syncState()
        if (shouldSuppress) {
          ts.suppressClick = true
          scheduleClearSuppress()
        }
      }
    }

    const onClickCapture = (e) => {
      if (ts.suppressClick) {
        e.preventDefault()
        e.stopPropagation()
        ts.suppressClick = false
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: false })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd, { passive: false })
    el.addEventListener('touchcancel', onTouchEnd, { passive: false })
    el.addEventListener('click', onClickCapture, true)

    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchEnd)
      el.removeEventListener('click', onClickCapture, true)
      if (ts.suppressTimer) {
        clearTimeout(ts.suppressTimer)
        ts.suppressTimer = null
      }
    }
  }, [applyTransform, clampPan, syncState, minZoom, maxZoom])

  // Pointer events (mouse/pen only — touch is handled natively above)
  const onPointerDown = useCallback((e) => {
    if (e.pointerType === 'touch') return
    if (e.button !== 0) return
    if (e.target.closest('button, a, input, [role="button"], .no-pan')) {
      return
    }

    const container = containerRef.current
    if (container) {
      container.setPointerCapture(e.pointerId)
    }

    isDraggingRef.current = true
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: transformRef.current.x,
      initialY: transformRef.current.y,
    }
  }, [])

  const onPointerMove = useCallback(
    (e) => {
      if (e.pointerType === 'touch') return
      if (!isDraggingRef.current) return

      const dx = e.clientX - dragStartRef.current.startX
      const dy = e.clientY - dragStartRef.current.startY
      const rawX = dragStartRef.current.initialX + dx
      const rawY = dragStartRef.current.initialY + dy
      const clamped = clampPan(rawX, rawY, transformRef.current.zoom)

      transformRef.current.x = clamped.x
      transformRef.current.y = clamped.y
      applyTransform(clamped.x, clamped.y, transformRef.current.zoom)
    },
    [applyTransform, clampPan]
  )

  const onPointerUp = useCallback(
    (e) => {
      if (e.pointerType === 'touch') return
      if (!isDraggingRef.current) return
      isDraggingRef.current = false
      syncState()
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
