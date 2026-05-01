import { useState } from 'react';

/**
 * Hook untuk manage modal state
 */
export const useModal = (initialOpen = false) => {
  const [isOpen, setIsOpen] = useState(initialOpen);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen(!isOpen),
  };
};

/**
 * Hook untuk manage form state dengan reset capability
 */
export const useForm = <T extends Record<string, any>>(initialValues: T) => {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<T>>({});
  const [isDirty, setIsDirty] = useState(false);

  const handleChange = (field: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setIsDirty(false);
  };

  const setFieldError = (field: keyof T, error: string) => {
    setErrors(prev => ({ ...prev, [field]: error as any }));
  };

  return {
    values,
    setValues,
    errors,
    isDirty,
    handleChange,
    reset,
    setFieldError,
  };
};

/**
 * Hook untuk manage pagination/filtering state
 */
export const useFilter = <T extends Record<string, any>>(items: T[]) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const filtered = items.filter(item => {
    const matchesSearch = !searchQuery || 
      Object.values(item).some(val => 
        String(val).toLowerCase().includes(searchQuery.toLowerCase())
      );
    const matchesFilter = !activeFilter || item.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  return {
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    filtered,
  };
};

/**
 * Hook untuk manage async operation dengan loading state
 */
export const useAsync = <T>(asyncFunction: () => Promise<T>, immediate = true) => {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [value, setValue] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const execute = async () => {
    setStatus('pending');
    setValue(null);
    setError(null);
    try {
      const response = await asyncFunction();
      setValue(response);
      setStatus('success');
      return response;
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setStatus('error');
    }
  };

  return {
    execute,
    status,
    value,
    error,
    isLoading: status === 'pending',
  };
};
