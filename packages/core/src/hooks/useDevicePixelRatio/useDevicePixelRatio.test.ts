import { act, renderHook } from '@testing-library/react';

import { createTrigger, renderHookServer } from '@/tests';

import { useDevicePixelRatio } from './useDevicePixelRatio';

const trigger = createTrigger<string, () => void>();
const mockMediaQueryListAddEventListener = vi.fn();
const mockMediaQueryListRemoveEventListener = vi.fn();
const MockMediaQueryList = class MediaQueryList {
  query: string;

  constructor(query: string) {
    this.query = query;
  }

  addEventListener = (type: keyof MediaQueryListEventMap, listener: any) => {
    if (type === 'change') trigger.add(this.query, listener);
    mockMediaQueryListAddEventListener();
  };
  removeEventListener = (type: keyof MediaQueryListEventMap) => {
    if (type === 'change') trigger.delete(this.query);
    mockMediaQueryListRemoveEventListener();
  };

  matches = false;
  onchange = vi.fn();
  addListener = vi.fn();
  removeListener = vi.fn();
  dispatchEvent = vi.fn();
};

beforeEach(() => {
  Object.assign(globalThis.window, {
    devicePixelRatio: 1,
    matchMedia: vi.fn().mockImplementation((query) => {
      const mockMediaQueryList = new MockMediaQueryList(query);
      return { ...mockMediaQueryList, media: query };
    })
  });

  trigger.clear();
});

it('Should use device pixel ratio', () => {
  const { result } = renderHook(useDevicePixelRatio);

  expect(result.current.value).toEqual(window.devicePixelRatio);
  expect(result.current.supported).toBeTruthy();
});

it('Should use device pixel ratio on server side', () => {
  const { result } = renderHookServer(useDevicePixelRatio);

  expect(result.current.value).toEqual(1);
  expect(result.current.supported).toBeFalsy();
});

it('Should use device pixel ratio for unsupported', () => {
  Object.assign(globalThis.window, {
    matchMedia: undefined
  });
  const { result } = renderHook(useDevicePixelRatio);

  expect(result.current.value).toEqual(1);
  expect(result.current.supported).toBeFalsy();
});

it('Should use device pixel ratio for unsupported devicePixelRatio', () => {
  Object.assign(globalThis.window, {
    devicePixelRatio: undefined
  });
  const { result } = renderHook(useDevicePixelRatio);

  expect(result.current.value).toEqual(1);
  expect(result.current.supported).toBeFalsy();
});

it('Should update value when device pixel ratio changes', () => {
  const { result } = renderHook(useDevicePixelRatio);
  expect(result.current.value).toEqual(1);

  Object.assign(globalThis.window, {
    devicePixelRatio: 3
  });

  expect(mockMediaQueryListAddEventListener).toHaveBeenCalledOnce();
  expect(mockMediaQueryListRemoveEventListener).not.toHaveBeenCalled();

  act(() => trigger.callback('(resolution: 1dppx)'));

  expect(mockMediaQueryListAddEventListener).toHaveBeenCalledTimes(2);
  expect(mockMediaQueryListRemoveEventListener).toHaveBeenCalledOnce();
  expect(result.current.value).toEqual(3);
});

it('Should call callback on device pixel ratio change', () => {
  const callback = vi.fn();
  renderHook(() => useDevicePixelRatio(callback));

  Object.assign(globalThis.window, {
    devicePixelRatio: 2
  });

  act(() => trigger.callback('(resolution: 1dppx)'));

  expect(callback).toHaveBeenCalledOnce();
  expect(callback).toHaveBeenCalledWith(2);
});

it('Should cleanup on unmount', () => {
  const callback = vi.fn();
  const { unmount } = renderHook(() => useDevicePixelRatio(callback));

  unmount();

  Object.assign(globalThis.window, { devicePixelRatio: 2 });

  act(() => trigger.callback('(resolution: 1dppx)'));

  expect(callback).not.toHaveBeenCalled();
  expect(mockMediaQueryListRemoveEventListener).toHaveBeenCalledOnce();
});
