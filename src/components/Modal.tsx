import React from 'react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void | Promise<void>;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger' | 'success';
  isLoading?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Reusable Modal Component
 * Standardizes modal UI across the application
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  subtitle,
  children,
  confirmText = 'SIMPAN',
  cancelText = 'BATAL',
  variant = 'default',
  isLoading = false,
  size = 'md',
}) => {
  if (!isOpen) return null;

  const sizeStyles: Record<string, string> = {
    sm: 'maxWidth: 400px',
    md: 'maxWidth: 600px',
    lg: 'maxWidth: 800px',
  };

  const variantColors: Record<string, string> = {
    default: 'var(--sidebar-bg)',
    danger: 'var(--rust)',
    success: 'var(--teal)',
  };

  return (
    <div
      className="macos-modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        className="macos-modal-card"
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2)',
          maxWidth: size === 'sm' ? '400px' : size === 'lg' ? '800px' : '600px',
          width: '90vw',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: variantColors[variant],
            color: '#fff',
            padding: '24px',
            borderRadius: '16px 16px 0 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: 900 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ margin: 0, fontSize: '12px', opacity: 0.8 }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              cursor: 'pointer',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div
          style={{
            flex: 1,
            padding: '32px',
            overflowY: 'auto',
          }}
        >
          {children}
        </div>

        {/* Footer */}
        {onConfirm && (
          <div
            style={{
              padding: '24px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end',
            }}
          >
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={isLoading}
            >
              {cancelText}
            </Button>
            <Button
              variant={variant === 'danger' ? 'danger' : 'accent'}
              onClick={onConfirm}
              loading={isLoading}
            >
              {confirmText}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
