import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useDeviceOrientation } from './useDeviceOrientation';

beforeEach(() => {
  Object.assign(globalThis.window, {
    DeviceOrientationEvent: {}
  });
});

it('Should use device orientation', () => {
  const { result } = renderHook(useDeviceOrientation);

  expect(result.current.supported).toBeTruthy();
  expect(result.current.value.alpha).toBeNull();
  expect(result.current.value.beta).toBeNull();
  expect(result.current.value.gamma).toBeNull();
  expect(result.current.value.absolute).toBeFalsy();
});

it('Should use device orientation on server side', () => {
  const { result } = renderHookServer(useDeviceOrientation);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.value.alpha).toBeNull();
  expect(result.current.value.beta).toBeNull();
  expect(result.current.value.gamma).toBeNull();
  expect(result.current.value.absolute).toBeFalsy();
});

it('Should use on device orientation for unsupported', () => {
  Object.assign(globalThis.window, {
    DeviceOrientationEvent: undefined
  });
  const callback = vi.fn();
  const { result } = renderHook(() => useDeviceOrientation(callback));

  act(() => window.dispatchEvent(new Event('deviceorientation')));

  expect(result.current.supported).toBeFalsy();
  expect(callback).not.toHaveBeenCalled();
});

it('Should update value when device orientation changes', () => {
  const { result } = renderHook(useDeviceOrientation);

  act(() => {
    const event = new Event('deviceorientation');
    Object.assign(event, {
      alpha: 30,
      beta: 60,
      gamma: 90,
      absolute: true
    });

    window.dispatchEvent(event);
  });

  expect(result.current.value.alpha).toBe(30);
  expect(result.current.value.beta).toBe(60);
  expect(result.current.value.gamma).toBe(90);
  expect(result.current.value.absolute).toBeTruthy();
});

it('Should call callback on device orientation change', () => {
  const callback = vi.fn();
  renderHook(() => useDeviceOrientation(callback));

  expect(callback).not.toHaveBeenCalled();

  act(() => {
    const event = new Event('deviceorientation');
    Object.assign(event, { alpha: 30, beta: 60, gamma: 90, absolute: true });
    window.dispatchEvent(event);
  });

  expect(callback).toHaveBeenCalledExactlyOnceWith({
    alpha: 30,
    beta: 60,
    gamma: 90,
    absolute: true
  });
});

it('Should use latest callback after rerender', () => {
  const firstCallback = vi.fn();
  const nextCallback = vi.fn();
  const { rerender } = renderHook(({ callback }) => useDeviceOrientation(callback), {
    initialProps: { callback: firstCallback }
  });

  rerender({ callback: nextCallback });

  act(() => {
    const event = new Event('deviceorientation');
    Object.assign(event, { alpha: 1, beta: 2, gamma: 3, absolute: false });
    window.dispatchEvent(event);
  });

  expect(firstCallback).not.toHaveBeenCalled();
  expect(nextCallback).toHaveBeenCalledExactlyOnceWith({
    alpha: 1,
    beta: 2,
    gamma: 3,
    absolute: false
  });
});

it('Should cleanup on unmount', () => {
  const removeEventListenerSpy = vi.spyOn(globalThis.window, 'removeEventListener');
  const { unmount } = renderHook(useDeviceOrientation);

  unmount();

  expect(removeEventListenerSpy).toBeCalledWith('deviceorientation', expect.any(Function));
});
