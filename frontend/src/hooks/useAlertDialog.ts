import { useState, useCallback } from 'react';

type AlertType = 'info' | 'success' | 'warning' | 'error';

interface AlertDialogConfig {
  type: AlertType;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface UseAlertDialogReturn {
  isOpen: boolean;
  dialogConfig: AlertDialogConfig;
  confirm: (config: Omit<AlertDialogConfig, 'onConfirm' | 'onCancel'>) => Promise<boolean>;
  hideDialog: () => void;
  showDialog: (config: AlertDialogConfig) => void;
}

export const useAlertDialog = (): UseAlertDialogReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [dialogConfig, setDialogConfig] = useState<AlertDialogConfig>({
    type: 'info',
    title: '',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    showCancel: true,
  });
  const [resolvePromise, setResolvePromise] = useState<((value: boolean) => void) | null>(null);

  const confirm = useCallback((config: Omit<AlertDialogConfig, 'onConfirm' | 'onCancel'>): Promise<boolean> => {
    return new Promise((resolve) => {
      setDialogConfig({
        ...config,
        confirmText: config.confirmText || 'Confirmar',
        cancelText: config.cancelText || 'Cancelar',
        showCancel: config.showCancel ?? true,
      });
      setResolvePromise(() => resolve);
      setIsOpen(true);
    });
  }, []);

  const handleConfirm = useCallback(() => {
    if (resolvePromise) {
      resolvePromise(true);
      setResolvePromise(null);
    }
    setIsOpen(false);
  }, [resolvePromise]);

  const handleCancel = useCallback(() => {
    if (resolvePromise) {
      resolvePromise(false);
      setResolvePromise(null);
    }
    setIsOpen(false);
  }, [resolvePromise]);

  const hideDialog = useCallback(() => {
    if (resolvePromise) {
      resolvePromise(false);
      setResolvePromise(null);
    }
    setIsOpen(false);
  }, [resolvePromise]);

  const showDialog = useCallback((config: AlertDialogConfig) => {
    setDialogConfig(config);
    setIsOpen(true);
  }, []);

  return {
    isOpen,
    dialogConfig: {
      ...dialogConfig,
      onConfirm: handleConfirm,
      onCancel: handleCancel,
    },
    confirm,
    hideDialog,
    showDialog,
  };
};