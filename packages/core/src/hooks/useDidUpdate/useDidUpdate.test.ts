import { renderHook } from '@testing-library/react';
import React from 'react';

import { renderHookServer } from '@/tests';

import { useDidUpdate } from './useDidUpdate';

it('Should use did update', () => {
  const effect = vi.fn();
  renderHook(() => useDidUpdate(effect, []));

  expect(effect).not.toHaveBeenCalled();
});

it('Should use did update on server side', () => {
  const effect = vi.fn();
  renderHookServer(() => useDidUpdate(effect, []));

  expect(effect).not.toHaveBeenCalled();
});

it('Should use did update in strict mode', () => {
  const effect = vi.fn();
  const { rerender } = renderHook(({ value }) => useDidUpdate(effect, [value]), {
    initialProps: { value: false },
    wrapper: React.StrictMode
  });

  expect(effect).not.toHaveBeenCalled();

  rerender({ value: true });

  expect(effect).toHaveBeenCalledOnce();
});

it('Should call effect on each rerender without dependencies', () => {
  const effect = vi.fn();
  const { rerender } = renderHook(() => useDidUpdate(effect));

  expect(effect).not.toHaveBeenCalled();

  rerender();
  expect(effect).toHaveBeenCalledOnce();

  rerender();
  expect(effect).toHaveBeenCalledTimes(2);
});

it('Should call effect when dependencies change', () => {
  const effect = vi.fn();
  const { rerender } = renderHook(({ deps }) => useDidUpdate(effect, deps), {
    initialProps: { deps: [false] }
  });
  expect(effect).not.toHaveBeenCalled();

  rerender({ deps: [false] });
  expect(effect).not.toHaveBeenCalled();

  rerender({ deps: [true] });
  expect(effect).toHaveBeenCalledOnce();
});
