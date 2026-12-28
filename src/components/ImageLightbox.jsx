import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function isVideoSrc(src = '') {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(src)
}

const MIN_SCALE = 1
const MAX_SCALE = 5

export default function ImageLightbox({
  sources,
  startIndex = 0,
  title = 'Preview',
  onClose,
}) {
  const gallery = sources?.length ? sources : []
  const [index, setIndex] = useState(startIndex)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const pointerIdRef = useRef(null)
  const startRef = useRef({ x: 0, y: 0 })
  const originOffsetRef = useRef({ x: 0, y: 0 })
  const didDragRef = useRef(false)
  const pinchRef = useRef(null)
  const stageRef = useRef(null)
  const mediaRef = useRef(null)

  const current = gallery[index] || gallery[0]
  const isVideo = isVideoSrc(current)
  const hasGallery = gallery.length > 1
  const canZoom = !isVideo

  const resetZoom = () => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }

  const goTo = (next) => {
    setIndex((next + gallery.length) % gallery.length)
    resetZoom()
  }

  const clampOffset = (nextScale, nextOffset) => {
    const stage = stageRef.current
    const media = mediaRef.current
    if (!stage || nextScale <= 1) return { x: 0, y: 0 }
    const w = media?.offsetWidth || stage.clientWidth
    const h = media?.offsetHeight || stage.clientHeight
    const maxX = Math.max(0, (w * nextScale - stage.clientWidth) / 2 + 40)
    const maxY = Math.max(0, (h * nextScale - stage.clientHeight) / 2 + 40)
    return {
      x: Math.max(-maxX, Math.min(maxX, nextOffset.x)),
      y: Math.max(-maxY, Math.min(maxY, nextOffset.y)),
    }
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft' && hasGallery) goTo(index - 1)
      if (event.key === 'ArrowRight' && hasGallery) goTo(index + 1)
      if (canZoom && (event.key === '+' || event.key === '=')) {
        setScale((prev) => {
          const next = Math.min(MAX_SCALE, prev + 0.5)
          setOffset((o) => clampOffset(next, o))
          return next
        })
      }
      if (canZoom && event.key === '-') {
        setScale((prev) => {
          const next = Math.max(MIN_SCALE, prev - 0.5)
          setOffset((o) => clampOffset(next, o))
          return next
        })
      }
      if (canZoom && event.key === '0') resetZoom()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, hasGallery, index, canZoom])

  // Preload neighbors so lightbox navigation is instant
  useEffect(() => {
    if (!hasGallery) return
    ;[gallery[(index - 1 + gallery.length) % gallery.length], gallery[(index + 1) % gallery.length]]
      .filter((src) => src && !isVideoSrc(src))
      .forEach((src) => {
        const img = new Image()
        img.decoding = 'async'
        img.src = src
      })
  }, [gallery, hasGallery, index])

  // Non-passive wheel so preventDefault works for zoom
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !canZoom) return undefined

    const onWheel = (event) => {
      event.preventDefault()
      const delta = event.deltaY > 0 ? -0.25 : 0.25
      setScale((prev) => {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev + delta))
        setOffset((currentOffset) => clampOffset(next, currentOffset))
        return next
      })
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [canZoom, index])

  const onDoubleClick = (event) => {
    if (!canZoom || event.target.closest?.('button')) return
    if (scale > 1) {
      resetZoom()
    } else {
      setScale(2.5)
      setOffset({ x: 0, y: 0 })
    }
  }

  const onPointerDown = (event) => {
    if (event.target.closest?.('button')) return
    if (event.pointerType === 'touch' && event.isPrimary === false) return

    pointerIdRef.current = event.pointerId
    startRef.current = { x: event.clientX, y: event.clientY }
    originOffsetRef.current = offset
    didDragRef.current = false
    setIsDragging(true)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event) => {
    if (pointerIdRef.current !== event.pointerId) return

    const dx = event.clientX - startRef.current.x
    const dy = event.clientY - startRef.current.y

    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      didDragRef.current = true
    }

    if (scale > 1) {
      setOffset(
        clampOffset(scale, {
          x: originOffsetRef.current.x + dx,
          y: originOffsetRef.current.y + dy,
        })
      )
      return
    }

    // Swipe between slides when not zoomed
    if (hasGallery && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      pointerIdRef.current = null
      setIsDragging(false)
      goTo(dx < 0 ? index + 1 : index - 1)
    }
  }

  const onPointerUp = (event) => {
    if (pointerIdRef.current !== event.pointerId) return
    pointerIdRef.current = null
    pinchRef.current = null
    setIsDragging(false)
  }

  const onTouchStart = (event) => {
    if (!canZoom || event.touches.length !== 2) return
    const [a, b] = event.touches
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    pinchRef.current = { distance, scale }
  }

  const onTouchMove = (event) => {
    if (!canZoom || !pinchRef.current || event.touches.length !== 2) return
    event.preventDefault()
    const [a, b] = event.touches
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    const next = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, (pinchRef.current.scale * distance) / pinchRef.current.distance)
    )
    setScale(next)
    setOffset((currentOffset) => clampOffset(next, currentOffset))
  }

  if (!current) return null

  return createPortal(
    <div
      className="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget && !didDragRef.current) onClose()
      }}
    >
      <div className="image-lightbox-toolbar">
        <p className="image-lightbox-title">
          {title}
          {hasGallery ? ` · ${index + 1}/${gallery.length}` : ''}
        </p>
        <div className="image-lightbox-actions">
          {canZoom && (
            <>
              <button
                type="button"
                className="image-lightbox-btn"
                onClick={() => {
                  setScale((prev) => {
                    const next = Math.max(MIN_SCALE, prev - 0.5)
                    setOffset((o) => clampOffset(next, o))
                    return next
                  })
                }}
                aria-label="Zoom out"
                title="Zoom Out"
              >
                −
              </button>
              <button
                type="button"
                className="image-lightbox-btn"
                onClick={() => {
                  if (scale > 1) {
                    resetZoom()
                  } else {
                    setScale(2.5)
                    setOffset({ x: 0, y: 0 })
                  }
                }}
                aria-label={scale > 1 ? 'Reset zoom' : 'Zoom 2.5x'}
                title={scale > 1 ? 'Reset Zoom (100%)' : 'Quick Zoom 250%'}
                style={{ fontSize: '0.78rem', fontWeight: 600 }}
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                className="image-lightbox-btn"
                onClick={() => {
                  setScale((prev) => {
                    const next = Math.min(MAX_SCALE, prev + 0.5)
                    setOffset((o) => clampOffset(next, o))
                    return next
                  })
                }}
                aria-label="Zoom in"
                title="Zoom In"
              >
                +
              </button>
            </>
          )}
          <button type="button" className="image-lightbox-btn image-lightbox-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className="image-lightbox-stage"
        style={{
          cursor: canZoom
            ? scale > 1
              ? isDragging
                ? 'grabbing'
                : 'grab'
              : 'zoom-in'
            : 'default',
        }}
        onDoubleClick={onDoubleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
      >
        {hasGallery && (
          <button
            type="button"
            className="image-lightbox-nav image-lightbox-nav--prev"
            onClick={(e) => {
              e.stopPropagation()
              goTo(index - 1)
            }}
            aria-label="Previous"
          >
            ‹
          </button>
        )}

        <div
          ref={mediaRef}
          className="image-lightbox-media"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.12s ease-out',
          }}
        >
          {isVideo ? (
            <video
              key={current}
              src={current}
              className="image-lightbox-video"
              controls
              autoPlay
              playsInline
              muted
              loop
            />
          ) : (
            <img
              key={current}
              src={current}
              alt={title}
              className="image-lightbox-image"
              draggable={false}
              decoding="async"
              fetchPriority="high"
            />
          )}
        </div>

        {hasGallery && (
          <button
            type="button"
            className="image-lightbox-nav image-lightbox-nav--next"
            onClick={(e) => {
              e.stopPropagation()
              goTo(index + 1)
            }}
            aria-label="Next"
          >
            ›
          </button>
        )}
      </div>

      <p className="image-lightbox-hint">
        {canZoom
          ? 'Scroll, pinch, double-click, or use + / − to zoom · Drag image to move around'
          : 'Swipe or use arrows to browse'}
      </p>
    </div>,
    document.body
  )
}
