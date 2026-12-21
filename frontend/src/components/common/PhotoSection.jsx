import React, { useState, useRef } from 'react';
import api from '../../api/axios';
import PhotoViewerModal from './PhotoViewerModal';
import { useConfirm } from '../../context/ConfirmContext';
import {
  HiCamera,
  HiPhoto,
  HiTrash,
  HiStar,
  HiArrowUpTray,
  HiEye,
  HiPencilSquare,
} from 'react-icons/hi2';

/**
 * Reusable Photo Form Uploader (Create Mode)
 * Props:
 * - profileFile, setProfileFile
 * - additionalFiles, setAdditionalFiles
 */
export const PhotoFormUploader = ({
  profileFile,
  setProfileFile,
  additionalFiles,
  setAdditionalFiles,
  labelPrefix = 'Client',
}) => {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerPhotos, setViewerPhotos] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  const profileInputRef = useRef(null);
  const profileCameraRef = useRef(null);
  const multiInputRef = useRef(null);
  const multiCameraRef = useRef(null);

  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const maxPhotoSize = 5 * 1024 * 1024;

  const handleProfileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!validTypes.includes(file.type)) {
      alert('Only JPG, JPEG, PNG, and WEBP images are supported.');
      e.target.value = '';
      return;
    }
    if (file.size > maxPhotoSize) {
      alert('Photo must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setProfileFile(file);
    e.target.value = '';
  };

  const handleMultiSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const supported = files.filter((f) => validTypes.includes(f.type));
    const valid = supported.filter((f) => f.size <= maxPhotoSize);
    if (supported.length < files.length) {
      alert('Some files were skipped. Only JPG, JPEG, PNG, and WEBP images are supported.');
    }
    if (valid.length < supported.length) {
      alert('Some photos were skipped because they exceed 5 MB each.');
    }
    if (valid.length > 0) {
      setAdditionalFiles((prev) => [...prev, ...valid]);
    }
    e.target.value = '';
  };

  const removeAdditional = (idx) => {
    setAdditionalFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const openPreview = (idx, isProfile = false) => {
    const list = [];
    if (profileFile) {
      list.push({
        id: 'profile',
        preview: URL.createObjectURL(profileFile),
        original_name: profileFile.name,
        caption: `${labelPrefix} Profile Photo`,
      });
    }
    additionalFiles.forEach((f, i) => {
      list.push({
        id: `add-${i}`,
        preview: URL.createObjectURL(f),
        original_name: f.name,
      });
    });
    if (list.length === 0) return;
    setViewerPhotos(list);
    setViewerIndex(isProfile ? 0 : (profileFile ? idx + 1 : idx));
    setViewerOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Main Profile Photo */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900">{labelPrefix} Profile Photo</h4>
            <p className="text-[11px] text-slate-500">JPG, JPEG, PNG or WEBP (Max 5MB)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => profileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-indigo-500 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <HiPhoto className="w-4 h-4 text-indigo-600" />
              <span>{profileFile ? 'Change Photo' : 'Choose Photo'}</span>
            </button>
            <button
              type="button"
              onClick={() => profileCameraRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition cursor-pointer"
            >
              <HiCamera className="w-4 h-4" />
              <span>Take Photo</span>
            </button>
          </div>
        </div>

        <input
          ref={profileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleProfileSelect}
          className="hidden"
        />
        <input
          ref={profileCameraRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleProfileSelect}
          className="hidden"
        />

        {profileFile && (
          <div className="flex items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => openPreview(0, true)}
              className="w-20 h-20 rounded-xl overflow-hidden border-2 border-indigo-300 bg-white shrink-0 cursor-pointer hover:opacity-90 transition"
            >
              <img
                src={URL.createObjectURL(profileFile)}
                alt="Profile Preview"
                className="w-full h-full object-cover"
              />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 truncate">{profileFile.name}</p>
              <p className="text-[11px] text-slate-500">{(profileFile.size / 1024).toFixed(1)} KB</p>
              <button
                type="button"
                onClick={() => setProfileFile(null)}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
              >
                <HiTrash className="w-3.5 h-3.5" />
                <span>Remove Photo</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Multiple Additional Photos */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900">Additional Photos (Multiple)</h4>
            <p className="text-[11px] text-slate-500">Upload ID photos, shop/property photos, or supporting images</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => multiInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-indigo-500 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <HiArrowUpTray className="w-4 h-4 text-indigo-600" />
              <span>Add Multiple Photos</span>
            </button>
            <button
              type="button"
              onClick={() => multiCameraRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white transition cursor-pointer"
            >
              <HiCamera className="w-4 h-4" />
              <span>Camera</span>
            </button>
          </div>
        </div>

        <input
          ref={multiInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleMultiSelect}
          className="hidden"
        />
        <input
          ref={multiCameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleMultiSelect}
          className="hidden"
        />

        {additionalFiles.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {additionalFiles.map((file, idx) => (
              <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => openPreview(idx, false)}
                  className="w-full aspect-square block cursor-pointer"
                >
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => removeAdditional(idx)}
                  className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-rose-600/90 text-white hover:bg-rose-700 shadow-xs cursor-pointer"
                  title="Remove"
                >
                  <HiTrash className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <PhotoViewerModal
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        photos={viewerPhotos}
        initialIndex={viewerIndex}
      />
    </div>
  );
};

/**
 * Reusable Photo Gallery Section for Customer Details & Client Details
 */
export const EntityPhotoGallery = ({
  entityType, // 'customer' | 'client'
  entityId,
  photos = [],
  onUpdated,
}) => {
  const confirm = useConfirm();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [uploading, setUploading] = useState(false);

  const uploadInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [replacingId, setReplacingId] = useState(null);

  const handleUploadNew = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((f) => formData.append('photos[]', f));

    try {
      setUploading(true);
      await api.post(`/photos/${entityType}/${entityId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload photos');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSetProfile = async (photoId) => {
    try {
      await api.put(`/photos/${photoId}`, { is_profile: true });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update profile photo');
    }
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !replacingId) return;

    const formData = new FormData();
    formData.append('photo', file);
    formData.append('_method', 'PUT');

    try {
      setUploading(true);
      await api.post(`/photos/${replacingId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to replace photo');
    } finally {
      setUploading(false);
      setReplacingId(null);
      e.target.value = '';
    }
  };

  const handleDelete = async (photoId) => {
    const ok = await confirm({
      title: 'Delete Photo?',
      message: 'Permanently delete this photo? This action cannot be undone.',
      confirmText: 'Delete Photo',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/photos/${photoId}`);
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete photo');
    }
  };

  return (
    <div className="clean-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Photos &amp; Gallery ({photos.length})</h4>
          <p className="text-[11px] text-slate-500">Click any photo to view full-screen with zoom &amp; download</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <HiArrowUpTray className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload New Photo'}</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <HiCamera className="w-4 h-4" />
            <span>Camera</span>
          </button>

          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setViewerIndex(0);
                setViewerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <HiEye className="w-4 h-4" />
              <span>View Gallery</span>
            </button>
          )}
        </div>
      </div>

      <input
        ref={uploadInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleUploadNew}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleUploadNew}
        className="hidden"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleReplaceFile}
        className="hidden"
      />

      {photos.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No photos uploaded yet. Click &ldquo;Upload New Photo&rdquo; or &ldquo;Camera&rdquo; to add photos.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className="rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col shadow-2xs"
            >
              <button
                type="button"
                onClick={() => {
                  setViewerIndex(idx);
                  setViewerOpen(true);
                }}
                className="relative w-full aspect-square bg-slate-100 overflow-hidden cursor-pointer group"
              >
                <img
                  src={photo.url}
                  alt={photo.original_name || `Photo ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                {photo.is_profile && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-indigo-600/95 text-white text-[10px] font-bold shadow-xs">
                    Profile
                  </span>
                )}
              </button>

              <div className="p-2 flex items-center justify-between gap-1 border-t border-slate-100 bg-slate-50/70">
                {!photo.is_profile ? (
                  <button
                    type="button"
                    onClick={() => handleSetProfile(photo.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                    title="Set as Profile Photo"
                  >
                    <HiStar className="w-3.5 h-3.5" />
                    <span>Set Profile</span>
                  </button>
                ) : (
                  <span className="text-[10px] font-semibold text-emerald-700 px-1.5">Main Photo</span>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReplacingId(photo.id);
                      replaceInputRef.current?.click();
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                    title="Replace Photo"
                  >
                    <HiPencilSquare className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(photo.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete Photo"
                  >
                    <HiTrash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <PhotoViewerModal
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        photos={photos}
        initialIndex={viewerIndex}
      />
    </div>
  );
};
