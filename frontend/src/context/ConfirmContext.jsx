import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  HiExclamationTriangle,
  HiTrash,
  HiCheckCircle,
  HiXMark,
} from 'react-icons/hi2';

const ConfirmContext = createContext(null);

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return ctx;
};

const VARIANT_STYLES = {
  danger: {
    iconBg: 'bg-rose-50 border-rose-200 text-rose-600',
    button: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20',
    Icon: HiTrash,
  },
  warning: {
    iconBg: 'bg-amber-50 border-amber-200 text-amber-600',
    button: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20',
    Icon: HiExclamationTriangle,
  },
  primary: {
    iconBg: 'bg-blue-50 border-blue-200 text-blue-600',
    button: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20',
    Icon: HiCheckCircle,
  },
};

export const ConfirmProvider = ({ children }) => {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const confirm = useCallback((options) => {
    const opts = typeof options === 'string' ? { message: options } : options || {};
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        title: opts.title || 'Confirm Action',
        message: opts.message || 'Are you sure you want to continue?',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        variant: opts.variant || 'danger',
      });
    });
  }, []);

  const handleClose = useCallback((result) => {
    setDialog(null);
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, handleClose]);

  const style = dialog ? VARIANT_STYLES[dialog.variant] || VARIANT_STYLES.danger : null;
  const Icon = style?.Icon;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
          onClick={() => handleClose(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div
            className="clean-card bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-[fadeIn_0.15s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${style.iconBg}`}>
                  {Icon && <Icon className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 id="confirm-dialog-title" className="text-base font-bold text-slate-900 leading-snug">
                      {dialog.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleClose(false)}
                      className="p-1 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                      aria-label="Close"
                    >
                      <HiXMark className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {dialog.message}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 sm:px-6 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
              >
                {dialog.cancelText}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => handleClose(true)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer ${style.button}`}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};
