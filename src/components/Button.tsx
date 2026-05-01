import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'action';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
}

/**
 * Reusable Button Component
 * Encapsulates all button styling and behavior patterns
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  loading = false,
  fullWidth = false,
  children,
  disabled,
  className = '',
  style = {},
  ...props
}) => {
  const baseStyle: React.CSSProperties = {
    border: 'none',
    borderRadius: '8px',
    fontWeight: 900,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.6 : 1,
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    ...style,
  };

  const sizeStyles: Record<string, React.CSSProperties> = {
    sm: { padding: '6px 16px', fontSize: '11px' },
    md: { padding: '12px 24px', fontSize: '12px' },
    lg: { padding: '16px 32px', fontSize: '14px' },
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    primary: {
      background: 'var(--sidebar-bg)',
      color: '#fff',
    },
    secondary: {
      background: '#fff',
      border: '1.5px solid var(--border)',
      color: 'var(--text)',
    },
    accent: {
      background: 'var(--accent)',
      color: '#fff',
    },
    danger: {
      background: 'var(--rust)',
      color: '#fff',
    },
    action: {
      background: 'transparent',
      color: 'var(--accent)',
      padding: '6px 12px',
    },
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      style={{
        ...baseStyle,
        ...sizeStyles[size],
        ...variantStyles[variant],
      }}
      className={`button button-${variant} button-${size} ${fullWidth ? 'button-full' : ''} ${className}`}
    >
      {icon && !loading && icon}
      {loading && <span className="spinner-mini" style={{ width: '12px', height: '12px' }} />}
      {children}
    </button>
  );
};

export default Button;
