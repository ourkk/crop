import React from 'react';
import clsx from 'clsx';

import styles from './Button.module.scss';

type ButtonVariant = 'accent' | 'primary' | 'secondary';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  compact?: boolean;
  variant?: ButtonVariant;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  compact = false,
  type = 'button',
  variant = 'primary',
  ...props
}) => {
  return (
    <button
      className={clsx(
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'accent' && styles.accent,
        compact && styles.compact,
        className,
      )}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
};
