import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useDocumentEvent } from './useDocumentEvent';

it('Should use document event', () => {
  const listener = vi.fn();
  renderHook(() => useDocumentEvent('click', listener));

  act(() => document.dispatchEvent(new Event('click')));

  expect(listener).toHaveBeenCalledOnce();
});

it('Should use document event on server side', () => {
  const listener = vi.fn();
  renderHookServer(() => useDocumentEvent('click', listener));

  act(() => document.dispatchEvent(new Event('click')));

  expect(listener).not.toHaveBeenCalled();
});

it('Should handle enabled option', () => {
  const listener = vi.fn();
  const { rerender } = renderHook(
    ({ enabled }) => useDocumentEvent('click', listener, { enabled }),
    { initialProps: { enabled: false } }
  );

  act(() => document.dispatchEvent(new Event('click')));
  expect(listener).not.toHaveBeenCalled();

  rerender({ enabled: true });

  act(() => document.dispatchEvent(new Event('click')));
  expect(listener).toHaveBeenCalledOnce();
});

it('Should handle event changes', () => {
  const listener = vi.fn();
  const { rerender } = renderHook(({ event }) => useDocumentEvent(event, listener), {
    initialProps: { event: 'click' as keyof DocumentEventMap }
  });

  rerender({ event: 'keydown' });

  act(() => document.dispatchEvent(new Event('click')));
  expect(listener).not.toHaveBeenCalled();

  const event = new KeyboardEvent('keydown');
  act(() => document.dispatchEvent(event));
  expect(listener).toHaveBeenCalledExactlyOnceWith(event);
});

it('Should use latest listener', () => {
  const listener = vi.fn();
  const nextListener = vi.fn();
  const { rerender } = renderHook(({ listener }) => useDocumentEvent('click', listener), {
    initialProps: { listener }
  });

  rerender({ listener: nextListener });

  const event = new Event('click');
  act(() => document.dispatchEvent(event));

  expect(listener).not.toHaveBeenCalled();
  expect(nextListener).toHaveBeenCalledExactlyOnceWith(event);
});

it('Should cleanup on unmount', () => {
  const listener = vi.fn();
  const { unmount } = renderHook(() => useDocumentEvent('click', listener));

  unmount();

  act(() => document.dispatchEvent(new Event('click')));

  expect(listener).not.toHaveBeenCalled();
});
