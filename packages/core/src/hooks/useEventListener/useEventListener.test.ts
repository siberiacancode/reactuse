import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { isTarget, target } from '@/utils/helpers';

import type { UseEventListenerReturn } from './useEventListener';

import { useEventListener } from './useEventListener';

const element = document.getElementById('target') as HTMLDivElement;

const targets = [
  undefined,
  target('#target'),
  target(element),
  target(() => element),
  { current: element },
  Object.assign(() => {}, { state: element, current: element }),
  target(window),
  target(document)
];

targets.forEach((target) => {
  const eventTarget = target ? isTarget.getElement(target)! : element;

  describe(`${target}`, () => {
    it('Should use event listener', () => {
      const callback = vi.fn();

      const { result } = renderHook(() => {
        if (target)
          return useEventListener(
            target,
            'click',
            callback
          ) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener('click', callback);
      });

      if (!target) act(() => result.current(element));

      if (!target) expect(result.current).toBeTypeOf('function');
      if (target) expect(result.current).toBeUndefined();
    });

    it('Should use event listener on server side', () => {
      const listener = vi.fn();

      const { result } = renderHookServer(() => {
        if (target)
          return useEventListener(
            target,
            'click',
            listener
          ) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener('click', listener);
      });

      if (!target) expect(result.current).toBeTypeOf('function');
      if (target) expect(result.current).toBeUndefined();

      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).not.toHaveBeenCalled();
    });

    it('Should use window when element is not resolved', () => {
      if (target) return;

      const listener = vi.fn();
      const event = new Event('click');
      const { result, unmount } = renderHook(() => useEventListener('click', listener));

      act(() => window.dispatchEvent(event));
      expect(listener).toHaveBeenCalledExactlyOnceWith(event);

      act(() => result.current(element));
      listener.mockClear();
      act(() => window.dispatchEvent(event));
      expect(listener).not.toHaveBeenCalled();
      act(() => eventTarget.dispatchEvent(event));
      expect(listener).toHaveBeenCalledExactlyOnceWith(event);

      unmount();
      listener.mockClear();
      act(() => eventTarget.dispatchEvent(event));
      expect(listener).not.toHaveBeenCalled();
    });

    it('Should handle enabled option', () => {
      const listener = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useEventListener(target, 'click', listener, {
            enabled: false
          }) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener<HTMLDivElement>('click', listener, { enabled: false });
      });

      if (!target) act(() => result.current(element));

      act(() => eventTarget.dispatchEvent(new Event('click')));

      expect(listener).not.toHaveBeenCalled();
    });

    it('Should handle once option', () => {
      const listener = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useEventListener(target, 'click', listener, {
            once: true
          }) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener<HTMLDivElement>('click', listener, { once: true });
      });

      if (!target) act(() => result.current(element));

      act(() => {
        eventTarget.dispatchEvent(new Event('click'));
        eventTarget.dispatchEvent(new Event('click'));
      });
      expect(listener).toHaveBeenCalledOnce();
    });

    it('Should call listener when event is triggered', () => {
      const listener = vi.fn();
      const event = new Event('click');

      const { result } = renderHook(() => {
        if (target)
          return useEventListener(
            target,
            'click',
            listener
          ) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener<HTMLDivElement>('click', listener);
      });

      if (!target) act(() => result.current(element));

      act(() => eventTarget.dispatchEvent(event));

      expect(listener).toHaveBeenCalledOnce();
      expect(listener).toHaveBeenCalledWith(event);
    });

    it('Should use latest listener', () => {
      const listener = vi.fn();
      const nextListener = vi.fn();
      const { result, rerender } = renderHook(
        (listener) => {
          if (target)
            return useEventListener(
              target,
              'click',
              listener
            ) as unknown as UseEventListenerReturn<HTMLDivElement>;
          return useEventListener<HTMLDivElement>('click', listener);
        },
        { initialProps: listener }
      );

      if (!target) act(() => result.current(element));

      rerender(nextListener);
      const event = new Event('click');
      act(() => eventTarget.dispatchEvent(event));

      expect(listener).not.toHaveBeenCalled();
      expect(nextListener).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should handle event changes', () => {
      const listener = vi.fn();
      const { result, rerender } = renderHook(
        ({ event }) => {
          if (target)
            return useEventListener(
              target,
              event,
              listener
            ) as unknown as UseEventListenerReturn<HTMLDivElement>;
          return useEventListener<HTMLDivElement>(event, listener);
        },
        { initialProps: { event: 'click' as keyof HTMLElementEventMap } }
      );

      if (!target) act(() => result.current(element));

      rerender({ event: 'keydown' });
      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).not.toHaveBeenCalled();

      const event = new KeyboardEvent('keydown');
      act(() => eventTarget.dispatchEvent(event));
      expect(listener).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should handle enabled changes', () => {
      const listener = vi.fn();
      const { result, rerender } = renderHook(
        ({ enabled }) => {
          if (target)
            return useEventListener(target, 'click', listener, {
              enabled
            }) as unknown as UseEventListenerReturn<HTMLDivElement>;
          return useEventListener<HTMLDivElement>('click', listener, { enabled });
        },
        { initialProps: { enabled: false } }
      );

      if (!target) act(() => result.current(element));

      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).not.toHaveBeenCalled();

      rerender({ enabled: true });
      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).toHaveBeenCalledOnce();

      rerender({ enabled: false });
      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).toHaveBeenCalledOnce();
    });

    it('Should handle target changes', () => {
      const listener = vi.fn();

      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useEventListener(
              target,
              'click',
              listener
            ) as unknown as UseEventListenerReturn<HTMLDivElement>;
          return useEventListener<HTMLDivElement>('click', listener);
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current(element));

      const nextElement = document.createElement('div');
      if (!target) act(() => result.current(nextElement));
      else rerender({ current: nextElement });

      act(() => eventTarget.dispatchEvent(new Event('click')));
      expect(listener).not.toHaveBeenCalled();

      const event = new Event('click');
      act(() => nextElement.dispatchEvent(event));
      expect(listener).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should cleanup on unmount', () => {
      const listener = vi.fn();

      const { result, unmount } = renderHook(() => {
        if (target)
          return useEventListener(
            target,
            'click',
            listener
          ) as unknown as UseEventListenerReturn<HTMLDivElement>;
        return useEventListener<HTMLDivElement>('click', listener);
      });

      if (!target) act(() => result.current(element));

      unmount();

      act(() => eventTarget.dispatchEvent(new Event('click')));

      expect(listener).not.toHaveBeenCalled();
    });
  });
});
