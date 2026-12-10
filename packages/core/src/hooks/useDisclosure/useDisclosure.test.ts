import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useDisclosure } from './useDisclosure';

it('Should use disclosure', () => {
  const { result } = renderHook(useDisclosure);

  expect(result.current.opened).toBeFalsy();
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.close).toBeTypeOf('function');
  expect(result.current.toggle).toBeTypeOf('function');
});

it('Should use disclosure on server side', () => {
  const { result } = renderHookServer(useDisclosure);

  expect(result.current.opened).toBeFalsy();
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.close).toBeTypeOf('function');
  expect(result.current.toggle).toBeTypeOf('function');
});

it('Should initialize disclosure with initial value', () => {
  const { result } = renderHook(() => useDisclosure(true));

  expect(result.current.opened).toBeTruthy();
});

it('Should open and close disclosure with empty options', () => {
  const { result } = renderHook(() => useDisclosure(false, {}));

  act(result.current.open);
  expect(result.current.opened).toBe(true);

  act(result.current.close);
  expect(result.current.opened).toBe(false);
});

it('Should open disclosure', () => {
  const { result } = renderHook(useDisclosure);

  act(result.current.open);
  expect(result.current.opened).toBeTruthy();
});

it('Should close disclosure', () => {
  const { result } = renderHook(() => useDisclosure(true));

  act(result.current.close);
  expect(result.current.opened).toBe(false);
});

it('Should toggle disclosure', () => {
  const { result } = renderHook(useDisclosure);

  act(result.current.toggle);
  expect(result.current.opened).toBeTruthy();

  act(result.current.toggle);
  expect(result.current.opened).toBeFalsy();
});

it('Should set disclosure to explicit toggle value', () => {
  const { result } = renderHook(useDisclosure);

  act(() => result.current.toggle(true));
  expect(result.current.opened).toBeTruthy();

  act(() => result.current.toggle(false));
  expect(result.current.opened).toBeFalsy();
});

it('Should call onOpen callback', () => {
  const onOpen = vi.fn();
  const { result } = renderHook(() => useDisclosure(false, { onOpen }));

  act(result.current.open);
  act(result.current.open);

  expect(result.current.opened).toBe(true);
  expect(onOpen).toHaveBeenCalledOnce();
});

it('Should call onClose callback', () => {
  const onClose = vi.fn();
  const { result } = renderHook(() => useDisclosure(true, { onClose }));

  act(result.current.close);
  act(result.current.close);

  expect(result.current.opened).toBe(false);
  expect(onClose).toHaveBeenCalledOnce();
});
