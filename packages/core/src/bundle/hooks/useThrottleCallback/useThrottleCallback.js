import { useMemo, useRef } from 'react';
/**
 * @name useThrottleCallback
 * @description - Hook that creates a throttled callback
 * @category Utilities
 * @usage medium
 *
 * @template Params The type of the params
 * @template Return The type of the return
 * @param {(...args: Params) => Return} callback The callback function
 * @param {number} delay The delay in milliseconds
 * @returns {(...args: Params) => Return} The callback with throttle
 *
 * @example
 * const throttled = useThrottleCallback(() => console.log('callback'), 500);
 */
export const useThrottleCallback = (callback, delay) => {
  const internalCallbackRef = useRef(callback);
  const timeoutRef = useRef(null);
  const delayRef = useRef(delay);
  const lastArgsRef = useRef(null);
  internalCallbackRef.current = callback;
  delayRef.current = delay;
  const throttled = useMemo(() => {
    const timer = () => {
      if (!lastArgsRef.current) {
        timeoutRef.current = null;
        return;
      }
      internalCallbackRef.current.apply(this, lastArgsRef.current);
      lastArgsRef.current = null;
      timeoutRef.current = setTimeout(timer, delayRef.current);
    };
    const cancel = () => {
      if (!timeoutRef.current) return;
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    };
    const throttledCallback = function (...args) {
      lastArgsRef.current = args;
      if (timeoutRef.current) return;
      internalCallbackRef.current.apply(this, args);
      timeoutRef.current = setTimeout(timer, delayRef.current);
    };
    throttledCallback.cancel = cancel;
    cancel();
    return throttledCallback;
  }, [delay]);
  return throttled;
};
