import React from 'react';
import clsx from 'clsx';

import styles from './Select.module.scss';

interface SelectOption<T extends string> {
  label: string;
  value: T;
}

interface SelectProps<T extends string>
  extends Omit<
    React.SelectHTMLAttributes<HTMLSelectElement>,
    'onChange' | 'value'
  > {
  label: string;
  onChange: (value: T) => void;
  options: ReadonlyArray<SelectOption<T>>;
  selectClassName?: string;
  value: T;
}

export const Select = <T extends string>({
  className,
  label,
  onChange,
  options,
  selectClassName,
  value,
  ...props
}: SelectProps<T>) => {
  return (
    <label className={clsx(styles.field, className)}>
      <span className={styles.label}>{label}</span>
      <select
        className={clsx(styles.select, selectClassName)}
        onChange={event => {
          onChange(event.target.value as T);
        }}
        value={value}
        {...props}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
};
