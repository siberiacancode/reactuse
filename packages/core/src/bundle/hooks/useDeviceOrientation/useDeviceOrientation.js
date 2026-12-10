import { useEffect, useRef, useState } from 'react';
/**
 * @name useDeviceOrientation
 * @description - Hook that provides the current device orientation
 * @category Sensors
 * @usage low
 *
 * @browserapi DeviceOrientationEvent https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/DeviceOrientationEvent
 *
 * @param {(value: UseDeviceOrientationValue) => void} [callback] The callback invoked when the device orientation changes
 * @returns {UseDeviceOrientationReturn} The current device orientation
 *
 * @example
 * const { supported, value } = useDeviceOrientation();
 */
export const useDeviceOrientation = (callback) => {
  const supported =
    typeof window !== 'undefined' &&
    'DeviceOrientationEvent' in window &&
    !!window.DeviceOrientationEvent;
  const [value, setValue] = useState({
    alpha: null,
    beta: null,
    gamma: null,
    absolute: false
  });
  const internalCallbackRef = useRef(callback);
  internalCallbackRef.current = callback;
  useEffect(() => {
    if (!supported) return;
    const onDeviceOrientation = (event) => {
      const nextValue = {
        alpha: event.alpha,
        beta: event.beta,
        gamma: event.gamma,
        absolute: event.absolute
      };
      setValue(nextValue);
      internalCallbackRef.current?.(nextValue);
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return () => {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    };
  }, []);
  return {
    supported,
    value
  };
};
