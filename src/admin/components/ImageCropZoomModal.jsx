import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const ASPECT_OPTIONS = [
  { id: '4:5', label: '4:5 Storefront Card', ratio: 4 / 5, outW: 1000, outH: 1250 },
  { id: '1:1', label: '1:1 Square', ratio: 1, outW: 1000, outH: 1000 },
  { id: 'original', label: 'Original Ratio', ratio: null, outW: 1100, outH: null },
];

const BG_OPTIONS = [
  { id: 'cream', label: 'Cream', color: '#FAF6F0' },
  { id: 'white', label: 'White', color: '#FFFFFF' },
  { id: 'blush', label: 'Blush', color: '#F5ECE8' },
  { id: 'blur', label: 'Soft Blur', color: null },
];

function isVideoSrc(src = '') {
  return /\.(mp4|webm|ogg|mov)(\?|$)/i.test(src);
}

export default function ImageCropZoomModal({
  sources = [],
  startIndex = 0,
  title = 'Zoom & Frame Product Image',
  onSaveImage,
  onClose,
}) {
  const gallery = (Array.isArray(sources) ? sources : [sources]).filter(Boolean);
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startIndex), Math.max(0, gallery.length - 1)));
  const currentSrc = gallery[index] || gallery[0] || '';
  const isVideo = isVideoSrc(currentSrc);

  const [aspectId, setAspectId] = useState('4:5');
  const [bgId, setBgId] = useState('cream');
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [zoom, setZoom] = useState(1); // 1 = contain-fit inside frame; >1 = zoom in; <1 = zoom out
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // in preview frame CSS pixels
  const [naturalSize, setNaturalSize] = useState({ w: 1000, h: 1250 });
  const [loadedImg, setLoadedImg] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ w: 320, h: 400 });
  const dragRef = useRef(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const touchPinchRef = useRef(null);

  // Measure the preview stage cleanly (both on window resize and aspect-ratio switches)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [aspectId, index, rotation]);

  // Load image into memory whenever source changes
  useEffect(() => {
    setLoadError('');
    setLoadedImg(null);
    setRotation(0);
    setZoom(1);
    setOffset({ x: 0, y: 0 });

    if (!currentSrc || isVideo) return undefined;

    let cancelled = false;
    const img = new Image();
    if (!currentSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      setNaturalSize({
        w: img.naturalWidth || img.width || 1000,
        h: img.naturalHeight || img.height || 1250,
      });
      setLoadedImg(img);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadError('Could not load image for editing. Check that the image URL is valid.');
    };
    img.src = currentSrc;

    return () => {
      cancelled = true;
    };
  }, [currentSrc, isVideo]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const rotatedW = rotation % 180 === 0 ? naturalSize.w : naturalSize.h;
  const rotatedH = rotation % 180 === 0 ? naturalSize.h : naturalSize.w;

  const activeAspect = ASPECT_OPTIONS.find((a) => a.id === aspectId) || ASPECT_OPTIONS[0];
  const frameRatio = activeAspect.ratio || rotatedW / Math.max(1, rotatedH);

  // Scale factor that makes the image "Contain" inside the frame at zoom === 1
  const containScale = Math.min(stageSize.w / Math.max(1, rotatedW), stageSize.h / Math.max(1, rotatedH));
  const coverScale = Math.max(stageSize.w / Math.max(1, rotatedW), stageSize.h / Math.max(1, rotatedH));
  const coverZoomRatio = Math.max(1, coverScale / Math.max(0.0001, containScale));

  const renderedW = rotatedW * containScale * zoom;
  const renderedH = rotatedH * containScale * zoom;

  const handleWheel = (e) => {
    if (isVideo) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    setZoom((z) => Math.min(4.5, Math.max(0.35, Number((z + delta).toFixed(2)))));
  };

  const getPinchMetrics = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return null;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return {
      dist: Math.max(10, Math.hypot(dx, dy)),
      midX: (pts[0].x + pts[1].x) / 2,
      midY: (pts[0].y + pts[1].y) / 2,
    };
  };

  const handlePointerDown = (e) => {
    if (isVideo) return;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Synthetic or cancelled pointers may not support capture
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2) {
      const metrics = getPinchMetrics();
      if (metrics) {
        dragRef.current = null;
        pinchRef.current = {
          startDist: metrics.dist,
          startZoom: zoom,
          startMidX: metrics.midX,
          startMidY: metrics.midY,
          originX: offset.x,
          originY: offset.y,
        };
      }
      return;
    }

    pinchRef.current = null;
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (touchPinchRef.current) return;
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const metrics = getPinchMetrics();
      if (!metrics) return;
      const ratio = metrics.dist / Math.max(10, pinchRef.current.startDist);
      const nextZoom = Math.min(4.5, Math.max(0.35, Number((pinchRef.current.startZoom * ratio).toFixed(2))));
      setZoom(nextZoom);
      setOffset({
        x: pinchRef.current.originX + (metrics.midX - pinchRef.current.startMidX),
        y: pinchRef.current.originY + (metrics.midY - pinchRef.current.startMidY),
      });
      return;
    }

    if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
    setOffset({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size >= 2) return;

    pinchRef.current = null;
    if (pointersRef.current.size === 1) {
      const [remainingId, remainingPt] = pointersRef.current.entries().next().value;
      dragRef.current = {
        id: remainingId,
        startX: remainingPt.x,
        startY: remainingPt.y,
        originX: offset.x,
        originY: offset.y,
      };
      return;
    }
    dragRef.current = null;
  };

  const handleTouchStartStage = (e) => {
    if (isVideo || e.touches.length < 2) return;
    const [t1, t2] = [e.touches[0], e.touches[1]];
    const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
    dragRef.current = null;
    pinchRef.current = null;
    touchPinchRef.current = {
      startDist: dist,
      startZoom: zoom,
      startMidX: (t1.clientX + t2.clientX) / 2,
      startMidY: (t1.clientY + t2.clientY) / 2,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handleTouchMoveStage = (e) => {
    if (isVideo || !touchPinchRef.current || e.touches.length < 2) return;
    const [t1, t2] = [e.touches[0], e.touches[1]];
    const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
    const midX = (t1.clientX + t2.clientX) / 2;
    const midY = (t1.clientY + t2.clientY) / 2;
    const ratio = dist / Math.max(10, touchPinchRef.current.startDist);
    const nextZoom = Math.min(4.5, Math.max(0.35, Number((touchPinchRef.current.startZoom * ratio).toFixed(2))));
    setZoom(nextZoom);
    setOffset({
      x: touchPinchRef.current.originX + (midX - touchPinchRef.current.startMidX),
      y: touchPinchRef.current.originY + (midY - touchPinchRef.current.startMidY),
    });
  };

  const handleTouchEndStage = (e) => {
    if (e.touches.length < 2) {
      touchPinchRef.current = null;
    }
  };

  const handleSave = async () => {
    if (!loadedImg || isVideo || isSaving) return;
    setIsSaving(true);
    try {
      let outW = activeAspect.outW;
      let outH = activeAspect.outH;
      if (!outH) {
        const aspect = rotatedW / Math.max(1, rotatedH);
        if (aspect >= 1) {
          outW = 1100;
          outH = Math.round(1100 / aspect);
        } else {
          outH = 1100;
          outW = Math.round(1100 * aspect);
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      // 1. Background fill (visible when zoomed out)
      const bgOpt = BG_OPTIONS.find((b) => b.id === bgId) || BG_OPTIONS[0];
      if (bgOpt.id === 'blur') {
        ctx.save();
        ctx.fillStyle = '#FAF6F0';
        ctx.fillRect(0, 0, outW, outH);
        ctx.filter = 'blur(36px) brightness(0.95)';
        ctx.translate(outW / 2, outH / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        const bgScale = Math.max(outW / Math.max(1, rotatedW), outH / Math.max(1, rotatedH)) * 1.15;
        ctx.drawImage(
          loadedImg,
          (-naturalSize.w * bgScale) / 2,
          (-naturalSize.h * bgScale) / 2,
          naturalSize.w * bgScale,
          naturalSize.h * bgScale
        );
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(0, 0, outW, outH);
      } else {
        ctx.fillStyle = bgOpt.color || '#FAF6F0';
        ctx.fillRect(0, 0, outW, outH);
      }

      // 2. Map preview stage coordinates 1:1 to output canvas dimensions
      const stageContainScale = Math.min(stageSize.w / Math.max(1, rotatedW), stageSize.h / Math.max(1, rotatedH));
      const outContainScale = Math.min(outW / Math.max(1, rotatedW), outH / Math.max(1, rotatedH));
      const ratioToOut = outW / Math.max(1, stageSize.w);

      // Note: outContainScale and stageContainScale * ratioToOut are identical when frame matches aspect
      const drawScale = outContainScale * zoom;
      const dx = offset.x * ratioToOut;
      const dy = offset.y * (outH / Math.max(1, stageSize.h));
      void stageContainScale;

      ctx.save();
      ctx.translate(outW / 2 + dx, outH / 2 + dy);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        loadedImg,
        (-naturalSize.w * drawScale) / 2,
        (-naturalSize.h * drawScale) / 2,
        naturalSize.w * drawScale,
        naturalSize.h * drawScale
      );
      ctx.restore();

      const dataUrl = canvas.toDataURL('image/jpeg', 0.80);
      await onSaveImage(index, dataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to save zoomed image:', err);
      alert('Could not save this image. If it comes from an external server, download and re-upload it first.');
    } finally {
      setIsSaving(false);
    }
  };

  const activeBg = BG_OPTIONS.find((b) => b.id === bgId) || BG_OPTIONS[0];

  return createPortal(
    <div
      className="admin-modal-overlay"
      style={{ zIndex: 250, padding: '12px' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="admin-modal"
        style={{
          maxWidth: '640px',
          width: '100%',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className="admin-modal-header" style={{ padding: '14px 18px', flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {title}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--admin-muted)' }}>
              Zoom in to crop details, zoom out to fit the full card, and drag to reposition before saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--admin-ink)', padding: '4px 8px' }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="admin-modal-body" style={{ padding: '14px 18px', overflowY: 'auto', flex: 1 }}>
          {/* Multi-photo tabs if product has multiple images */}
          {gallery.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', marginBottom: '12px', paddingBottom: '4px' }}>
              <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--admin-muted)', flexShrink: 0 }}>
                Photo:
              </span>
              {gallery.map((src, i) => (
                <button
                  key={`${i}-${src.slice(0, 24)}`}
                  type="button"
                  onClick={() => setIndex(i)}
                  style={{
                    flexShrink: 0,
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    fontSize: '11px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    border: i === index ? '1px solid var(--admin-brand)' : '1px solid var(--admin-border)',
                    background: i === index ? 'var(--admin-brand)' : 'var(--admin-surface, #fff)',
                    color: i === index ? '#fff' : 'var(--admin-ink)',
                  }}
                >
                  #{i + 1} {i === 0 ? '(Cover)' : ''}
                </button>
              ))}
            </div>
          )}

          {isVideo ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', background: '#14080C', borderRadius: '12px', color: '#fff' }}>
              <video src={currentSrc} controls autoPlay loop muted playsInline style={{ maxHeight: '340px', margin: '0 auto', borderRadius: '8px' }} />
              <p style={{ margin: '12px 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>
                This item is a video file. Zoom-and-save framing applies to photo files only.
              </p>
            </div>
          ) : (
            <>
              {/* Crop / Zoom Stage */}
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                <div
                  ref={stageRef}
                  onWheel={handleWheel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onTouchStart={handleTouchStartStage}
                  onTouchMove={handleTouchMoveStage}
                  onTouchEnd={handleTouchEndStage}
                  onTouchCancel={handleTouchEndStage}
                  style={{
                    position: 'relative',
                    width: frameRatio >= 1 ? 'min(100%, 340px)' : 'min(100%, 290px)',
                    aspectRatio: `${frameRatio}`,
                    backgroundColor: activeBg.color || '#FAF6F0',
                    borderRadius: '12px',
                    border: '2px dashed rgba(166, 35, 65, 0.45)',
                    overflow: 'hidden',
                    cursor: 'grab',
                    touchAction: 'none',
                    userSelect: 'none',
                    boxShadow: '0 6px 24px rgba(0,0,0,0.08)',
                  }}
                >
                  {/* Blurred background layer when Soft Blur is chosen */}
                  {activeBg.id === 'blur' && currentSrc && (
                    <img
                      src={currentSrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        inset: '-10%',
                        width: '120%',
                        height: '120%',
                        objectFit: 'cover',
                        filter: 'blur(20px) brightness(0.95)',
                        transform: `rotate(${rotation}deg)`,
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {/* Active Positioned / Zoomed Image */}
                  {loadedImg && (
                    <img
                      src={currentSrc}
                      alt="Zoom preview"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: `${naturalSize.w * containScale * zoom}px`,
                        height: `${naturalSize.h * containScale * zoom}px`,
                        maxWidth: 'none',
                        maxHeight: 'none',
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) rotate(${rotation}deg)`,
                        transformOrigin: 'center center',
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {!loadedImg && !loadError && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: 'var(--admin-muted)' }}>
                      Loading image...
                    </div>
                  )}

                  {loadError && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', textAlign: 'center', fontSize: '12px', color: '#B91C1C' }}>
                      {loadError}
                    </div>
                  )}

                  <span
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      background: 'rgba(20, 8, 12, 0.72)',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: '600',
                      padding: '2px 7px',
                      borderRadius: '9999px',
                      pointerEvents: 'none',
                    }}
                  >
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
              </div>

              {/* Zoom Slider + Quick Buttons */}
              <div style={{ background: 'rgba(107,29,47,0.04)', border: '1px solid var(--admin-border)', borderRadius: '10px', padding: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '14px', fontWeight: '700' }}
                    title="Zoom Out"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min="0.35"
                    max="4.5"
                    step="0.02"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    style={{ flex: 1, accentColor: 'var(--admin-brand)', cursor: 'pointer' }}
                    aria-label="Zoom level"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4.5, Number((z + 0.1).toFixed(2))))}
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '14px', fontWeight: '700' }}
                    title="Zoom In"
                  >
                    +
                  </button>
                </div>

                {/* Preset Framing & Rotate Controls */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                  {[1.5, 2, 2.5, 3].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setZoom(preset)}
                      className="admin-btn admin-btn-secondary"
                      style={{
                        fontSize: '11px',
                        padding: '4px 8px',
                        fontWeight: '700',
                        borderColor: Math.abs(zoom - preset) < 0.08 ? 'var(--admin-brand)' : undefined,
                        color: Math.abs(zoom - preset) < 0.08 ? 'var(--admin-brand)' : undefined,
                      }}
                      title={`Zoom ${preset}×`}
                    >
                      {preset}×
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: '11px', padding: '4px 9px' }}
                    title="Fit full image inside card frame"
                  >
                    Fit Whole Image
                  </button>
                  <button
                    type="button"
                    onClick={() => { setZoom(Number(coverZoomRatio.toFixed(2))); setOffset({ x: 0, y: 0 }); }}
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: '11px', padding: '4px 9px' }}
                    title="Fill frame edge to edge"
                  >
                    Fill Card
                  </button>
                  <button
                    type="button"
                    onClick={() => { setZoom(0.82); setOffset({ x: 0, y: 0 }); }}
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: '11px', padding: '4px 9px' }}
                    title="Zoom out with extra breathing border"
                  >
                    Zoom Out Padding
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: '11px', padding: '4px 9px' }}
                    title="Rotate 90° clockwise"
                  >
                    ⟳ Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRotation(0); setZoom(1); setOffset({ x: 0, y: 0 }); }}
                    className="admin-btn admin-btn-secondary"
                    style={{ fontSize: '11px', padding: '4px 9px' }}
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Aspect Ratio & Padding Color Selectors */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--admin-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>
                    Frame Ratio
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {ASPECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => { setAspectId(opt.id); setOffset({ x: 0, y: 0 }); }}
                        style={{
                          padding: '4px 9px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          border: aspectId === opt.id ? '1px solid var(--admin-brand)' : '1px solid var(--admin-border)',
                          background: aspectId === opt.id ? 'rgba(166,35,65,0.12)' : 'transparent',
                          color: aspectId === opt.id ? 'var(--admin-brand)' : 'var(--admin-ink)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--admin-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>
                    Zoom-Out Background
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {BG_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBgId(opt.id)}
                        style={{
                          padding: '4px 9px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          border: bgId === opt.id ? '1px solid var(--admin-brand)' : '1px solid var(--admin-border)',
                          background: bgId === opt.id ? 'rgba(166,35,65,0.12)' : 'transparent',
                          color: bgId === opt.id ? 'var(--admin-brand)' : 'var(--admin-ink)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        {opt.color && (
                          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: opt.color, border: '1px solid rgba(0,0,0,0.2)' }} />
                        )}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="admin-modal-footer" style={{ padding: '12px 18px', flexShrink: 0 }}>
          <button type="button" onClick={onClose} className="admin-btn admin-btn-secondary">
            Cancel
          </button>
          {!isVideo && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!loadedImg || isSaving}
              className="admin-btn admin-btn-primary"
              style={{ opacity: !loadedImg || isSaving ? 0.6 : 1 }}
            >
              {isSaving ? 'Saving Photo...' : '✓ Save Zoomed Photo'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
