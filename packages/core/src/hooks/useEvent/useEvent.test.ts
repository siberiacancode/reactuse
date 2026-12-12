import { renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useEvent } from './useEvent';

it('Should use event', () => {
  const { result } = renderHook(() => useEvent(vi.fn));

  expect(result.current).toBeTypeOf('function');
});

it('Should use event on server side', () => {
  const { result } = renderHookServer(() => useEvent(vi.fn));

  expect(result.current).toBeTypeOf('function');
});

it('Should forward arguments and return the callback result', () => {
  const callback = vi.fn((name: string, count: number) => name + count);
  const { result } = renderHook(() => useEvent(callback));

  expect(result.current('hello', 2)).toBe('hello2');
  expect(callback).toHaveBeenCalledExactlyOnceWith('hello', 2);
});

it('Should return stable reference', () => {
  const firstCallback = vi.fn();
  const { result, rerender } = renderHook((callback) => useEvent(callback), {
    initialProps: firstCallback
  });

  const callbackReference = result.current;

  expect(result.current).toBe(callbackReference);

  const secondCallback = vi.fn();
  rerender(secondCallback);

  expect(result.current).toBe(callbackReference);
});

it('Should call the most recent callback', () => {
  const firstCallback = vi.fn();
  const { result, rerender } = renderHook((callback) => useEvent(callback), {
    initialProps: firstCallback
  });
  const callback = result.current;
  callback();

  expect(firstCallback).toHaveBeenCalledOnce();

  const secondCallback = vi.fn();
  rerender(secondCallback);

  callback();

  expect(firstCallback).toHaveBeenCalledOnce();
  expect(secondCallback).toHaveBeenCalledOnce();
});
