import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useEyeDropper } from './useEyeDropper';

const mockEyeDropperOpen = vi.fn();

class MockEyeDropper {
  open = mockEyeDropperOpen;
}

beforeEach(() => {
  Object.assign(globalThis.window, {
    EyeDropper: MockEyeDropper
  });
});

it('Should use eye dropper', () => {
  const { result } = renderHook(useEyeDropper);

  expect(result.current.supported).toBeTruthy();
  expect(result.current.value).toBeUndefined();
  expect(result.current.open).toBeTypeOf('function');
});

it('Should use eye dropper on server side', () => {
  const { result } = renderHookServer(useEyeDropper);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.value).toBeUndefined();
  expect(result.current.open).toBeTypeOf('function');
});

it('Should use eye dropper for unsupported', () => {
  Object.assign(globalThis.window, {
    EyeDropper: undefined
  });

  const { result } = renderHook(useEyeDropper);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.value).toBeUndefined();
  expect(result.current.open).toBeTypeOf('function');
});

it('Should handle initialValue', () => {
  const { result } = renderHook(() => useEyeDropper('#ffffff'));

  expect(result.current.value).toBe('#ffffff');
});

it('Should handle open method', async () => {
  const selection = { sRGBHex: '#ffffff' };
  mockEyeDropperOpen.mockResolvedValueOnce(selection);

  const { result } = renderHook(useEyeDropper);

  expect(result.current.value).toBeUndefined();

  await act(async () => {
    const value = await result.current.open();
    expect(value).toBe(selection);
  });

  expect(result.current.value).toBe('#ffffff');
  expect(mockEyeDropperOpen).toHaveBeenCalledTimes(1);
});

it('Should pass the abort signal to eye dropper', async () => {
  const { signal } = new AbortController();
  mockEyeDropperOpen.mockResolvedValueOnce({ sRGBHex: '#ffffff' });

  const { result } = renderHook(useEyeDropper);

  await act(() => result.current.open({ signal }));

  expect(mockEyeDropperOpen).toHaveBeenCalledExactlyOnceWith({ signal });
});

it('Should reject opening when eye dropper is not supported', async () => {
  Object.assign(globalThis.window, {
    EyeDropper: undefined
  });

  const { result } = renderHook(useEyeDropper);

  await expect(result.current.open()).rejects.toThrow('EyeDropper is not supported');
});

it('Should preserve the color when opening fails', async () => {
  const error = new Error('EyeDropper failed');
  mockEyeDropperOpen.mockRejectedValueOnce(error);

  const { result } = renderHook(() => useEyeDropper('#000000'));

  await act(async () => {
    await expect(result.current.open()).rejects.toBe(error);
  });

  expect(result.current.value).toBe('#000000');
});
