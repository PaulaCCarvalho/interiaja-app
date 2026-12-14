import { useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";

interface UseAutoSaveOptions {
  delay?: number;
  onError?: (error: Error) => void;
  onSuccess?: () => void;
  retry?: number | boolean;
  retryDelay?: number;
}

export const useAutoSave = (
  saveFunction: () => Promise<void>,
  options: UseAutoSaveOptions = {}
) => {
  const {
    delay = 3000,
    onError,
    onSuccess,
    retry = 1,
    retryDelay = 1000,
  } = options;

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingSaveRef = useRef<boolean>(false);

  const saveMutation = useMutation({
    mutationFn: saveFunction,
    onSuccess: () => {
      onSuccess?.();

      if (pendingSaveRef.current) {
        pendingSaveRef.current = false;
        setTimeout(() => triggerSave(), 0);
      }
    },
    onError: (error: Error) => {
      onError?.(error);
      pendingSaveRef.current = false;
    },
    retry,
    retryDelay,
  });

  const triggerSave = useCallback(() => {
    if (saveMutation.isPending) {
      pendingSaveRef.current = true;
      return;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      saveMutation.mutate();
    }, delay);
  }, [saveMutation, delay]);

  const cancelPendingSave = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pendingSaveRef.current = false;
  }, []);

  const forceSave = useCallback(() => {
    cancelPendingSave();
    saveMutation.mutate();
  }, [saveMutation, cancelPendingSave]);

  return {
    triggerSave,
    cancelPendingSave,
    forceSave,
    isSaving: saveMutation.isPending,
    isError: saveMutation.isError,
    error: saveMutation.error,
    isSuccess: saveMutation.isSuccess,
  };
};
