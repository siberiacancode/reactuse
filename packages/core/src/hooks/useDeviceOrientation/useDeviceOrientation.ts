import { useEffect, useRef, useState } from 'react';

/* The use device orientation value type */
export interface UseDeviceOrientationValue {
  /** The current absolute value */
  absolute: boolean;
  /** A number representing the motion of the device around the z axis, express in degrees with values ranging from 0 to 360 */
  alpha: number | null;
  /** A number representing the motion of the device around the x axis, express in degrees with values ranging from -180 to 180 */
  beta: number | null;
  /** A number representing the motion of the device around the y axis, express in degrees with values ranging from -90 to 90 */
  gamma: number | null;
}

/** The use device orientation callback type */
export type UseDeviceOrientationCallback = (value: UseDeviceOrientationValue) => void;

/* The use device orientation return type */
export interface UseDeviceOrientationReturn {
  /** Whether the device orientation is supported */
  supported: boolean;
  /** The current device orientation value */
  value: UseDeviceOrientationValue;
}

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
export const useDeviceOrientation = (
  callback?: UseDeviceOrientationCallback
): UseDeviceOrientationReturn => {
  const supported =
    typeof window !== 'undefined' &&
    'DeviceOrientationEvent' in window &&
    !!window.DeviceOrientationEvent;

  const [value, setValue] = useState<UseDeviceOrientationValue>({
    alpha: null,
    beta: null,
    gamma: null,
    absolute: false
  });
  const internalCallbackRef = useRef(callback);
  internalCallbackRef.current = callback;

  useEffect(() => {
    if (!supported) return;

    const onDeviceOrientation = (event: DeviceOrientationEvent) => {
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
