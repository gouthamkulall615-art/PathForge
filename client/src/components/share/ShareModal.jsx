import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { toPng } from 'html-to-image'
import { X, Download, Copy, Check, Share2, AlertCircle, Loader2 } from 'lucide-react'
import { gsap } from '../../lib/gsapSetup'
import { SHARE_FORMATS } from '../../lib/shareStats'
import ShareCard from './ShareCard'

function resolveSiteUrls() {
  if (typeof window === 'undefined') {
    return {
      fullUrl: 'https://path-forge-amber.vercel.app',
      hostLabel: 'path-forge-amber.vercel.app',
    }
  }
  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'

  if (isLocal) {
    return {
      fullUrl: 'https://path-forge-amber.vercel.app',
      hostLabel: 'path-forge-amber.vercel.app',
    }
  }
  return {
    fullUrl: window.location.origin,
    hostLabel: window.location.host,
  }
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/png'
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export default function ShareModal({ isOpen, onClose, field, stats, streak = null }) {
  const [format, setFormat] = useState('landscape')
  const [isExporting, setIsExporting] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [previewScale, setPreviewScale] = useState(0.45)

  const modalRef = useRef(null)
  const previewContainerRef = useRef(null)
  const exportNodeRef = useRef(null)
  const previewHeatBarRef = useRef(null)
  const previousFocusRef = useRef(null)

  const dims = SHARE_FORMATS[format] || SHARE_FORMATS.landscape
  const { fullUrl, hostLabel } = useMemo(() => resolveSiteUrls(), [])

  const caption = useMemo(() => {
    if (!field || !stats) return ''
    return `I've forged ${stats.percent}% of the ${field.name} roadmap on PathForge 🔥\n${stats.topicsDone} topics done, ${stats.phasesForged}/${stats.phasesTotal} phases forged.\nBuild your own path: ${fullUrl}`
  }, [field, stats, fullUrl])

  // Check Web Share API file support safely
  const canShareFiles = useMemo(() => {
    if (typeof navigator === 'undefined') return false
    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
      return false
    }
    try {
      const testFile = new File([''], 'pathforge-progress.png', { type: 'image/png' })
      return navigator.canShare({ files: [testFile] })
    } catch {
      return false
    }
  }, [])

  // Compute responsive CSS transform scale for the live preview container
  const updatePreviewScale = useCallback(() => {
    const container = previewContainerRef.current
    if (!container) return
    const availWidth = Math.max(220, container.clientWidth - 32)
    const maxPreviewHeight = typeof window !== 'undefined' && window.innerWidth < 640 ? 280 : 380
    const scaleX = availWidth / dims.width
    const scaleY = maxPreviewHeight / dims.height
    const nextScale = Math.min(scaleX, scaleY, 1)
    if (nextScale > 0) {
      setPreviewScale(nextScale)
    }
  }, [dims.width, dims.height])

  useEffect(() => {
    if (!isOpen) return
    const raf = requestAnimationFrame(updatePreviewScale)

    const container = previewContainerRef.current
    if (!container || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updatePreviewScale)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('resize', updatePreviewScale)
      }
    }

    const observer = new ResizeObserver(() => {
      updatePreviewScale()
    })
    observer.observe(container)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [isOpen, updatePreviewScale])

  // Animate the preview heat progress bar on modal open & format switch (GSAP + reduced-motion)
  useEffect(() => {
    if (!isOpen) return
    const barEl = previewHeatBarRef.current
    if (!barEl) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        barEl,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.75, ease: 'power3.out', delay: 0.08 }
      )
    })
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(barEl, { scaleX: 1 })
    })

    return () => mm.revert()
  }, [isOpen, format])

  // Focus trap, body scroll lock, Escape listener, and focus restore
  useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Focus first focusable button inside modal
    const timer = requestAnimationFrame(() => {
      const focusable = modalRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusable && focusable.length > 0) {
        focusable[0].focus()
      }
    })

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }

      if (e.key === 'Tab') {
        const focusableElements = modalRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (!focusableElements || focusableElements.length === 0) return

        const firstEl = focusableElements[0]
        const lastEl = focusableElements[focusableElements.length - 1]

        if (e.shiftKey) {
          if (document.activeElement === firstEl || !modalRef.current?.contains(document.activeElement)) {
            e.preventDefault()
            lastEl.focus()
          }
        } else {
          if (document.activeElement === lastEl || !modalRef.current?.contains(document.activeElement)) {
            e.preventDefault()
            firstEl.focus()
          }
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      cancelAnimationFrame(timer)
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus()
      }
    }
  }, [isOpen, onClose])

  const generateCardPng = useCallback(async () => {
    const node = exportNodeRef.current
    if (!node) {
      throw new Error('Export card element is not ready yet.')
    }
    if (document.fonts?.ready) {
      await document.fonts.ready
    }
    const dataUrl = await toPng(node, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: '#0b0d14',
      width: dims.width,
      height: dims.height,
    })
    return dataUrl
  }, [dims.width, dims.height])

  const handleDownloadPng = async () => {
    setErrorMsg(null)
    setIsExporting(true)
    try {
      const dataUrl = await generateCardPng()
      const link = document.createElement('a')
      link.download = `pathforge-${field.id}-${dims.id}.png`
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      console.error('[ShareModal] PNG export failed:', err)
      setErrorMsg(err?.message || 'Failed to generate PNG image. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleCopyCaption = async () => {
    setErrorMsg(null)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(caption)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = caption
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(textarea)
        if (!ok) throw new Error('Clipboard copy failed.')
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch (err) {
      console.error('[ShareModal] Copy caption failed:', err)
      setErrorMsg(err?.message || 'Could not copy caption to clipboard.')
    }
  }

  const handleNativeShare = async () => {
    setErrorMsg(null)
    setIsSharing(true)
    try {
      const dataUrl = await generateCardPng()
      const blob = dataUrlToBlob(dataUrl)
      const file = new File([blob], `pathforge-${field.id}-progress.png`, {
        type: 'image/png',
      })
      await navigator.share({
        title: `${field.name} Progress on PathForge`,
        text: caption,
        files: [file],
      })
    } catch (err) {
      // Ignore user cancellation
      if (err?.name !== 'AbortError') {
        console.error('[ShareModal] Native share failed:', err)
        setErrorMsg(err?.message || 'Unable to open native share sheet.')
      }
    } finally {
      setIsSharing(false)
    }
  }

  if (!isOpen || !field || !stats) return null

  const scaledWidth = Math.round(dims.width * previewScale)
  const scaledHeight = Math.round(dims.height * previewScale)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        aria-describedby="share-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-xl bg-white dark:bg-[#11141c] border border-black/[0.08] dark:border-white/[0.08] shadow-xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div>
            <h2
              id="share-modal-title"
              className="font-display text-sm sm:text-base font-semibold text-[#111827] dark:text-[#eef0f5] tracking-tight"
            >
              Share progress card
            </h2>
            <p
              id="share-modal-desc"
              className="text-xs text-[#6b7487] dark:text-[#7a8296] mt-0.5"
            >
              Export a high-resolution PNG snapshot of your {field.name} progress.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share progress modal"
            className="p-1.5 rounded-lg text-[#6b7487] dark:text-[#7a8296] hover:text-[#111827] dark:hover:text-[#eef0f5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Format Toggle */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="font-medium tabular-nums text-[11px] uppercase tracking-[0.04em] text-[#6b7487] dark:text-[#7a8296]">
              Card dimensions
            </span>

            <div
              role="group"
              aria-label="Card size format"
              className="inline-flex rounded-lg border border-black/[0.08] dark:border-white/[0.08] p-0.5 bg-black/[0.02] dark:bg-[#1a1e28] text-xs font-medium tabular-nums tracking-[0.04em]"
            >
              {Object.values(SHARE_FORMATS).map((item) => {
                const active = format === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFormat(item.id)}
                    aria-pressed={active}
                    aria-label={`${item.label} ${item.dimensionsLabel}`}
                    className={`px-3 py-1.5 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] ${active
                      ? 'bg-white dark:bg-[#11141c] text-[#0A66C2] shadow-xs font-medium'
                      : 'text-[#6b7487] dark:text-[#7a8296] hover:text-[#111827] dark:hover:text-[#eef0f5]'
                      }`}
                  >
                    {item.label} <span className="opacity-70">{item.dimensionsLabel}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Scaled Live Preview Frame */}
          <div
            ref={previewContainerRef}
            className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#07090e] p-3 sm:p-4 flex items-center justify-center overflow-hidden"
          >
            <div
              style={{
                width: `${scaledWidth}px`,
                height: `${scaledHeight}px`,
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '10px',
                boxShadow: '0 12px 36px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div
                style={{
                  width: `${dims.width}px`,
                  height: `${dims.height}px`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ShareCard
                  field={field}
                  stats={stats}
                  format={format}
                  streak={streak}
                  siteHost={hostLabel}
                  heatBarRef={previewHeatBarRef}
                />
              </div>
            </div>
          </div>

          {/* Caption Preview */}
          <div className="rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-[#f5f7fa] dark:bg-[#0b0d14] px-3.5 py-2.5">
            <div className="font-medium tabular-nums text-[10px] uppercase tracking-[0.04em] text-[#6b7487] dark:text-[#7a8296] mb-1">
              Ready-to-post caption
            </div>
            <p className="text-xs text-[#374151] dark:text-[#cbd5e1] whitespace-pre-line leading-relaxed select-all">
              {caption}
            </p>
          </div>

          {/* Visible Error Alert */}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={handleCopyCaption}
              aria-label="Copy LinkedIn caption to clipboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#1a1e28] hover:bg-black/[0.03] dark:hover:bg-[#202532] text-xs font-medium text-[#111827] dark:text-[#eef0f5] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2} />
                  <span>Caption copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Copy caption</span>
                </>
              )}
            </button>

            {canShareFiles && (
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={isSharing || isExporting}
                aria-label="Share progress PNG via device share sheet"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#1a1e28] hover:bg-black/[0.03] dark:hover:bg-[#202532] text-xs font-medium text-[#111827] dark:text-[#eef0f5] transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]"
              >
                {isSharing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                ) : (
                  <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
                <span>{isSharing ? 'Preparing...' : 'Share'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting || isSharing}
              aria-label="Download progress card as PNG"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-medium transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#11141c]"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span>{isExporting ? 'Rendering PNG...' : 'Download PNG'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Off-screen full-resolution export node (painted, unscaled, static heat bar) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          pointerEvents: 'none',
          opacity: 1,
          zIndex: -1,
        }}
      >
        <ShareCard
          ref={exportNodeRef}
          field={field}
          stats={stats}
          format={format}
          streak={streak}
          siteHost={hostLabel}
        />
      </div>
    </div>
  )
}
