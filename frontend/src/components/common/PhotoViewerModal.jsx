import React, { useState, useEffect, useRef } from 'react';
import {
  HiXMark,
  HiChevronLeft,
  HiChevronRight,
  HiMagnifyingGlassPlus,
  HiMagnifyingGlassMinus,
  HiArrowDownTray,
  HiArrowPath,
} from 'react-icons/hi2';

const PhotoViewerModal = ({ isOpen, onClose, photos = [], initialIndex = 0 }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const touchStartX = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.min(Math.max(0, initialIndex), Math.max(0, photos.length - 1)));
      setZoom(1);
    }
  }, [isOpen, initialIndex, photos.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
      else if (e.key === '-') setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentIndex, photos.length]);

  if (!isOpen || !photos || photos.length === 0) return null;

  const currentPhoto = photos[currentIndex] || photos[0];
  const imgUrl = currentPhoto?.url || currentPhoto?.preview || '';
  const imgName = currentPhoto?.original_name || currentPhoto?.caption || `photo-${currentIndex + 1}.jpg`;

  const handleNext = () => {
    setZoom(1);
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrev = () => {
    setZoom(1);
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(imgUrl);
      const blob = await response.blob();
      if (typeof window !== 'undefined' && window.ReactNativeWebView) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          window.ReactNativeWebView.postMessage(
            JSON.stringify({
              type: 'DOWNLOAD_FILE',
              filename: imgName || 'photo.jpg',
              mimeType: blob.type || 'image/jpeg',
              base64,
            })
          );
        };
        reader.readAsDataURL(blob);
        return;
      }
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = imgName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(imgUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || photos.length <= 1) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 50) {
      if (diff < 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-3 sm:px-6 py-3 bg-black/60 border-b border-white/10 text-white z-10">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold truncate">{imgName}</p>
          <p className="text-[11px] text-slate-400">
            {currentIndex + 1} of {photos.length} • Zoom: {Math.round(zoom * 100)}%
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
            className="p-2.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Zoom Out"
          >
            <HiMagnifyingGlassMinus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-2.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Reset Zoom"
          >
            <HiArrowPath className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
            className="p-2.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Zoom In"
          >
            <HiMagnifyingGlassPlus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="p-2.5 sm:p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
            title="Download Photo"
          >
            <HiArrowDownTray className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 sm:p-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer ml-1"
            title="Close Viewer"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex-1 flex items-center justify-center overflow-auto p-2 sm:p-6">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            className="fixed left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 transition cursor-pointer"
            aria-label="Previous Photo"
          >
            <HiChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={imgUrl}
          alt={imgName}
          onClick={() => setZoom((z) => (z === 1 ? 1.75 : 1))}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className="max-h-[80vh] max-w-full w-auto h-auto object-contain rounded-lg transition-transform duration-200 cursor-zoom-in"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            className="fixed right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 transition cursor-pointer"
            aria-label="Next Photo"
          >
            <HiChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {photos.length > 1 && (
        <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black/70 border-t border-white/10 overflow-x-auto">
          {photos.map((p, idx) => (
            <button
              key={p.id || idx}
              type="button"
              onClick={() => {
                setZoom(1);
                setCurrentIndex(idx);
              }}
              className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                idx === currentIndex ? 'border-emerald-400 scale-105' : 'border-white/20 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={p.url || p.preview}
                alt={`Thumb ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PhotoViewerModal;
