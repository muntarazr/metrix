// mobile/src/hooks/useFocusTimer.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { Vibration } from 'react-native';

interface UseFocusTimerProps {
  initialMinutes?: number;
  onTimerFinish?: () => void;
}

export function useFocusTimer({
  initialMinutes = 25,
  onTimerFinish,
}: UseFocusTimerProps = {}) {
  const [totalDurationSeconds, setTotalDurationSeconds] = useState<number>(initialMinutes * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(initialMinutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isTimerFinished, setIsTimerFinished] = useState<boolean>(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Zero-second completion handler
  const handleComplete = useCallback(() => {
    setIsRunning(false);
    setIsTimerFinished(true);
    setSecondsLeft(0);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Trigger haptic vibration on completion
    try {
      Vibration.vibrate([0, 500, 250, 500]);
    } catch {
      // ignore on unsupported web platforms
    }

    onTimerFinish?.();
  }, [onTimerFinish]);

  // Countdown cadence
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isRunning, handleComplete]);

  const startTimer = useCallback(() => {
    if (secondsLeft <= 0) {
      setSecondsLeft(totalDurationSeconds);
    }
    setIsTimerFinished(false);
    setIsRunning(true);
  }, [secondsLeft, totalDurationSeconds]);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
  }, []);

  const resumeTimer = useCallback(() => {
    if (secondsLeft > 0) {
      setIsRunning(true);
    }
  }, [secondsLeft]);

  const toggleTimer = useCallback(() => {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }, [isRunning, pauseTimer, startTimer]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setIsTimerFinished(false);
    setSecondsLeft(totalDurationSeconds);
  }, [totalDurationSeconds]);

  const setDurationMinutes = useCallback((minutes: number) => {
    const totalSec = Math.max(1, minutes) * 60;
    setTotalDurationSeconds(totalSec);
    setSecondsLeft(totalSec);
    setIsRunning(false);
    setIsTimerFinished(false);
  }, []);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => !prev);
  }, []);

  // Time components
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  const formattedTime = hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progressPercent = totalDurationSeconds > 0
    ? Math.min(100, Math.round(((totalDurationSeconds - secondsLeft) / totalDurationSeconds) * 100))
    : 0;

  return {
    secondsLeft,
    totalDurationSeconds,
    isRunning,
    isTimerFinished,
    isSoundEnabled,
    hours,
    minutes,
    seconds,
    formattedTime,
    progressPercent,
    startTimer,
    pauseTimer,
    resumeTimer,
    toggleTimer,
    resetTimer,
    setDurationMinutes,
    toggleSound,
  };
}

export default useFocusTimer;
