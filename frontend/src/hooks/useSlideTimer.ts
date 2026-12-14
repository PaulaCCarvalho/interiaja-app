import { useEffect, useRef, useState, useCallback } from "react";

interface UseSlideTimerProps {
  slideId: string;
  isCurrentSlide: boolean;
  onTimeRecorded?: (responseTimeMs: number) => void;
}

export const useSlideTimer = ({ slideId, isCurrentSlide, onTimeRecorded }: UseSlideTimerProps) => {
  const startTimeRef = useRef<number | null>(null);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (isCurrentSlide && !startTimeRef.current) {
      startTimeRef.current = Date.now();
      setHasStarted(true);
    }
  }, [isCurrentSlide, slideId]);

  useEffect(() => {
    if (!isCurrentSlide) {
      startTimeRef.current = null;
      setResponseTime(null);
      setHasStarted(false);
    }
  }, [isCurrentSlide, slideId]);

  const recordResponseTime = useCallback((): number => {
    if (startTimeRef.current) {
      const endTime = Date.now();
      const timeMs = endTime - startTimeRef.current;
      setResponseTime(timeMs);
      
      if (onTimeRecorded) {
        onTimeRecorded(timeMs);
      }
      
      return timeMs;
    }
    return 0;
  }, [onTimeRecorded]);

  const resetTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    setResponseTime(null);
  }, []);

  const getCurrentElapsedTime = useCallback((): number => {
    if (startTimeRef.current) {
      return Date.now() - startTimeRef.current;
    }
    return 0;
  }, []);

  return {
    responseTime,
    recordResponseTime,
    getCurrentElapsedTime,
    hasStarted,
    resetTimer,
  };
};