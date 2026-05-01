import { useState } from 'react';

/**
 * Hook untuk manage payment process
 * Extract payment logic dari AP/AR pages
 */
export const usePaymentProcess = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [isCash, setIsCash] = useState(false);
  const [paymentNotes, setPaymentNotes] = useState('');

  const handleNumChange = (value: string) => {
    const numericValue = value.replace(/\D/g, '');
    setPayAmount(numericValue ? parseInt(numericValue, 10) : 0);
  };

  const processPayment = async (
    selectedItem: any,
    onSuccess?: () => void,
    onError?: (error: Error) => void
  ) => {
    if (!selectedItem || payAmount <= 0) {
      const error = new Error('Invalid payment amount');
      onError?.(error);
      return;
    }

    setIsProcessing(true);
    try {
      // Call API to process payment
      // const result = await paymentApi.process({
      //   id: selectedItem.id,
      //   amount: payAmount,
      //   method: isCash ? 'CASH' : 'TRANSFER',
      //   notes: paymentNotes,
      // });

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      onSuccess?.();
      reset();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Payment failed');
      onError?.(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setPayAmount(0);
    setIsCash(false);
    setPaymentNotes('');
  };

  return {
    payAmount,
    setPayAmount,
    handleNumChange,
    isCash,
    setIsCash,
    paymentNotes,
    setPaymentNotes,
    processPayment,
    isProcessing,
    reset,
  };
};

/**
 * Hook untuk manage confirmation countdown
 * Used untuk deletion safety
 */
export const useConfirmationCountdown = (duration = 5) => {
  const [countdown, setCountdown] = useState<number | null>(null);

  const start = () => {
    setCountdown(duration);
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const cancel = () => {
    setCountdown(null);
  };

  return {
    countdown,
    isActive: countdown !== null,
    start,
    cancel,
  };
};

/**
 * Hook untuk manage tab state
 */
export const useTab = (defaultTab: string) => {
  const [activeTab, setActiveTab] = useState(defaultTab);

  return {
    activeTab,
    setActiveTab,
  };
};

/**
 * Hook untuk manage view mode (list/detail/edit)
 */
export const useViewMode = (defaultMode: 'list' | 'detail' | 'edit' = 'list') => {
  const [viewMode, setViewMode] = useState<'list' | 'detail' | 'edit'>(defaultMode);

  const goToList = () => setViewMode('list');
  const goToDetail = () => setViewMode('detail');
  const goToEdit = () => setViewMode('edit');

  return {
    viewMode,
    setViewMode,
    goToList,
    goToDetail,
    goToEdit,
  };
};
