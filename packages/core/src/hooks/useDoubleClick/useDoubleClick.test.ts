import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseDoubleClickOptions } from './useDoubleClick';

import { DEFAULT_THRESHOLD_TIME, useDoubleClick } from './useDoubleClick';

const targets = [
  undefined,
  target('#target'),
  target(document.getElementById('target')!),
  target(() => document.getElementById('target')!),
  { current: document.getElementById('target') },
  Object.assign(() => {}, {
    state: document.getElementById('target'),
    current: document.getElementById('target')
  })
];
const element = document.getElementById('target') as HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

targets.forEach((target) => {
  describe(`${target}`, () => {
    it('Should use double click', () => {
      const { result } = renderHook(() => {
        if (target) return useDoubleClick(target, vi.fn()) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(vi.fn());
      });

      if (!target) expect(result.current).toBeTypeOf('function');
      if (target) expect(result.current).toBeUndefined();
    });

    it('Should use double click on server side', () => {
      const { result } = renderHookServer(() => {
        if (target) return useDoubleClick(target, vi.fn()) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(vi.fn());
      });
      if (!target) expect(result.current).toBeTypeOf('function');
      if (target) expect(result.current).toBeUndefined();
    });

    it('Should not subscribe when element is not resolved', () => {
      if (target) return;

      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const callback = vi.fn();
      renderHook(() => useDoubleClick(callback));

      expect(addEventListenerSpy).not.toHaveBeenCalledWith('mousedown', expect.any(Function));
      expect(addEventListenerSpy).not.toHaveBeenCalledWith('touchstart', expect.any(Function));

      act(() => {
        element.dispatchEvent(new MouseEvent('mousedown'));
        element.dispatchEvent(new MouseEvent('mousedown'));
        vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME);
      });

      expect(callback).not.toHaveBeenCalled();
    });

    it('Should handle threshold option', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDoubleClick(target, callback, {
            threshold: 500,
            onSingleClick
          }) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback, {
          threshold: 500,
          onSingleClick
        });
      });

      if (!target) act(() => result.current(element));

      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(event));
      act(() => vi.advanceTimersByTime(499));
      expect(onSingleClick).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1));
      expect(onSingleClick).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should handle double click with mouse', () => {
      const callback = vi.fn();

      const { result } = renderHook(() => {
        if (target) return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback);
      });

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));

      expect(callback).not.toHaveBeenCalled();

      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(event));

      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should handle double click with touch', () => {
      const callback = vi.fn();

      const { result } = renderHook(() => {
        if (target) return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback);
      });

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new TouchEvent('touchstart')));

      expect(callback).not.toHaveBeenCalled();

      const event = new TouchEvent('touchstart');
      act(() => element.dispatchEvent(event));

      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should call onSingleClick callback', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDoubleClick(target, callback, {
            onSingleClick
          }) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback, { onSingleClick });
      });

      if (!target) act(() => result.current(element));

      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(event));
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME - 1));
      expect(onSingleClick).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1));
      expect(onSingleClick).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should cancel single click after double click', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDoubleClick(target, callback, {
            onSingleClick
          }) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback, { onSingleClick });
      });

      if (!target) act(() => result.current(element));

      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      act(() => vi.advanceTimersByTime(100));
      act(() => element.dispatchEvent(event));
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME));

      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
      expect(onSingleClick).not.toHaveBeenCalled();
    });

    it('Should reset clicks after threshold without single click callback', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => {
        if (target) return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback);
      });

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME));
      act(() => element.dispatchEvent(new MouseEvent('mousedown')));

      expect(callback).not.toHaveBeenCalled();

      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(event));
      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should use latest callback', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        (callback) => {
          if (target)
            return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
          return useDoubleClick(callback);
        },
        {
          initialProps: () => {}
        }
      );

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      rerender(callback);
      const event = new MouseEvent('mousedown');
      act(() => element.dispatchEvent(event));

      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should use latest onSingleClick callback', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result, rerender } = renderHook((options?: UseDoubleClickOptions) => {
        if (target)
          return useDoubleClick(target, callback, options) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback, options);
      });

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      rerender({ onSingleClick });
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME));

      expect(onSingleClick).toHaveBeenCalledOnce();
    });

    it('Should handle threshold changes', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result, rerender } = renderHook(
        (options) => {
          if (target)
            return useDoubleClick(target, callback, options) as unknown as StateRef<HTMLDivElement>;
          return useDoubleClick(callback, options);
        },
        {
          initialProps: { threshold: DEFAULT_THRESHOLD_TIME, onSingleClick }
        }
      );

      if (!target) act(() => result.current(element));

      rerender({ threshold: 500, onSingleClick });
      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      act(() => vi.advanceTimersByTime(499));
      expect(onSingleClick).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1));
      expect(onSingleClick).toHaveBeenCalledOnce();
    });

    it('Should handle target changes', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
          return useDoubleClick(callback);
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current(element));

      const nextElement = document.createElement('div');
      if (!target) act(() => result.current(nextElement));
      else rerender({ current: nextElement });

      act(() => {
        element.dispatchEvent(new MouseEvent('mousedown'));
        element.dispatchEvent(new MouseEvent('mousedown'));
      });
      expect(callback).not.toHaveBeenCalled();

      const event = new MouseEvent('mousedown');
      act(() => {
        nextElement.dispatchEvent(new MouseEvent('mousedown'));
        nextElement.dispatchEvent(event);
      });
      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should cancel pending single click on target change', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result, rerender } = renderHook(
        (current) => {
          if (current)
            return useDoubleClick(current, callback, {
              onSingleClick
            }) as unknown as StateRef<HTMLDivElement>;
          return useDoubleClick(callback, { onSingleClick });
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      const nextElement = document.createElement('div');
      if (!target) act(() => result.current(nextElement));
      else rerender({ current: nextElement });
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME));

      expect(onSingleClick).not.toHaveBeenCalled();
    });

    it('Should cancel pending single click on unmount', () => {
      const callback = vi.fn();
      const onSingleClick = vi.fn();
      const { result, unmount } = renderHook(() => {
        if (target)
          return useDoubleClick(target, callback, {
            onSingleClick
          }) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback, { onSingleClick });
      });

      if (!target) act(() => result.current(element));

      act(() => element.dispatchEvent(new MouseEvent('mousedown')));
      unmount();
      act(() => vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME));

      expect(onSingleClick).not.toHaveBeenCalled();
    });

    it('Should cleanup on unmount', () => {
      const callback = vi.fn();
      const removeEventListenerSpy = vi.spyOn(element, 'removeEventListener');

      const { result, unmount } = renderHook(() => {
        if (target) return useDoubleClick(target, callback) as unknown as StateRef<HTMLDivElement>;
        return useDoubleClick(callback);
      });

      if (!target) act(() => result.current(element));

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('touchstart', expect.any(Function));

      act(() => {
        element.dispatchEvent(new MouseEvent('mousedown'));
        element.dispatchEvent(new MouseEvent('mousedown'));
        element.dispatchEvent(new TouchEvent('touchstart'));
        element.dispatchEvent(new TouchEvent('touchstart'));
        vi.advanceTimersByTime(DEFAULT_THRESHOLD_TIME);
      });

      expect(callback).not.toHaveBeenCalled();
    });
  });
});
