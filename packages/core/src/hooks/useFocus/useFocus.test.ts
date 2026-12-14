import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { isBrowserTarget, isTarget, target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseFocusReturn } from './useFocus';

import { useFocus } from './useFocus';

const element = document.getElementById('target') as HTMLDivElement;

const targets = [
  undefined,
  target('#target'),
  target(element),
  target(() => element),
  { current: document.getElementById('target') },
  Object.assign(() => {}, { state: element, current: element }),
  target(window)
];

beforeEach(() => {
  vi.spyOn(element, 'matches').mockReturnValue(true);
});

targets.forEach((target) => {
  const eventTarget = target ? isTarget.getElement(target)! : element;

  describe(`${target}`, () => {
    it('Should use focus', () => {
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();

      expect(result.current.focused).toBeFalsy();
      expect(result.current.focus).toBeTypeOf('function');
      expect(result.current.blur).toBeTypeOf('function');
    });

    it('Should use focus on server side', () => {
      const { result } = renderHookServer(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();

      expect(result.current.focused).toBeFalsy();
      expect(result.current.focus).toBeTypeOf('function');
      expect(result.current.blur).toBeTypeOf('function');
    });

    if (target && eventTarget === window) {
      it('Should handle focus when target does not support matches', () => {
        const onFocus = vi.fn();
        const { result } = renderHook(() => useFocus(target, { onFocus }));

        const event = new FocusEvent('focus');
        const onError = vi.fn((error: ErrorEvent) => error.preventDefault());
        window.addEventListener('error', onError);
        try {
          act(() => eventTarget.dispatchEvent(event));
        } finally {
          window.removeEventListener('error', onError);
        }

        expect(onError).not.toHaveBeenCalled();
        expect(onFocus).toHaveBeenCalledExactlyOnceWith(event);
        expect(result.current.focused).toBeFalsy();
      });

      return;
    }

    it('Should not subscribe when element is not resolved', () => {
      if (target) return;

      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const onFocus = vi.fn();
      const { result } = renderHook(() => useFocus(onFocus));

      expect(addEventListenerSpy).not.toHaveBeenCalledWith('focus', expect.any(Function));
      expect(addEventListenerSpy).not.toHaveBeenCalledWith('blur', expect.any(Function));

      act(() => element.dispatchEvent(new FocusEvent('focus')));

      expect(result.current.focused).toBeFalsy();
      expect(onFocus).not.toHaveBeenCalled();
    });

    it('Should handle enabled option', () => {
      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, { enabled: false, onFocus, onBlur }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ enabled: false, onFocus, onBlur });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      expect(result.current.focused).toBeFalsy();

      act(() => element.dispatchEvent(new FocusEvent('blur')));

      expect(addEventListenerSpy).not.toHaveBeenCalled();
      expect(result.current.focused).toBeFalsy();
      expect(onFocus).not.toHaveBeenCalled();
      expect(onBlur).not.toHaveBeenCalled();
    });

    it('Should handle initial value option', () => {
      const mockFocus = vi.spyOn(element, 'focus').mockImplementation(() => {});
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, { initialValue: true }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ initialValue: true });
      });

      if (!target) {
        expect(mockFocus).not.toHaveBeenCalled();

        act(() => result.current.ref(element));
      }

      expect(result.current.focused).toBeTruthy();
      expect(mockFocus).toHaveBeenCalledOnce();
    });

    it('Should subscribe once on mount', () => {
      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      expect(addEventListenerSpy).toHaveBeenCalledTimes(2);
      expect(addEventListenerSpy).toHaveBeenCalledWith('focus', expect.any(Function));
      expect(addEventListenerSpy).toHaveBeenCalledWith('blur', expect.any(Function));
    });

    it('Should change focused on focus events', () => {
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.focused).toBeFalsy();

      act(() => element.dispatchEvent(new FocusEvent('focus')));

      expect(element.matches).toHaveBeenCalledWith(':focus-visible');
      expect(result.current.focused).toBeTruthy();

      act(() => element.dispatchEvent(new FocusEvent('blur')));

      expect(result.current.focused).toBeFalsy();
    });

    it('Should not set focused when element is not focus-visible', () => {
      const mockMatches = vi.mocked(element.matches);
      mockMatches.mockReturnValue(false);
      const onFocus = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, { onFocus }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ onFocus });
      });

      if (!target) act(() => result.current.ref(element));

      const event = new FocusEvent('focus');
      act(() => element.dispatchEvent(event));

      expect(onFocus).toHaveBeenCalledExactlyOnceWith(event);
      expect(result.current.focused).toBeFalsy();
    });

    it('Should call callback on focus', () => {
      const callback = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, callback) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>(callback);
      });

      if (!target) act(() => result.current.ref(element));

      const event = new FocusEvent('focus');
      act(() => element.dispatchEvent(event));

      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
      expect(result.current.focused).toBeTruthy();
    });

    it('Should call onFocus callback', () => {
      const onFocus = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, { onFocus }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ onFocus });
      });

      if (!target) act(() => result.current.ref(element));

      const event = new FocusEvent('focus');
      act(() => element.dispatchEvent(event));

      expect(onFocus).toHaveBeenCalledExactlyOnceWith(event);
      expect(result.current.focused).toBeTruthy();
    });

    it('Should call onBlur callback', () => {
      const onBlur = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target, { onBlur }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ onBlur });
      });

      if (!target) act(() => result.current.ref(element));
      act(() => element.dispatchEvent(new FocusEvent('focus')));

      const event = new FocusEvent('blur');
      act(() => element.dispatchEvent(event));

      expect(onBlur).toHaveBeenCalledExactlyOnceWith(event);
      expect(result.current.focused).toBeFalsy();
    });

    it('Should programmatically focus element', () => {
      const mockFocus = vi.spyOn(element, 'focus').mockImplementation(() => {});
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.focused).toBeFalsy();

      act(result.current.focus);

      expect(mockFocus).toHaveBeenCalledOnce();
      expect(result.current.focused).toBeTruthy();
    });

    it('Should programmatically blur element', () => {
      const mockBlur = vi.spyOn(element, 'blur').mockImplementation(() => {});
      const { result } = renderHook(() => {
        if (target)
          return useFocus(target) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));
      act(() => element.dispatchEvent(new FocusEvent('focus')));

      expect(result.current.focused).toBeTruthy();

      act(result.current.blur);

      expect(mockBlur).toHaveBeenCalledOnce();
      expect(result.current.focused).toBeFalsy();
    });

    it('Should not focus when element is not resolved', () => {
      if (target) return;

      const { result } = renderHook(() => useFocus());

      act(result.current.focus);

      expect(result.current.focused).toBeFalsy();
    });

    it('Should not blur when element is not resolved', () => {
      if (target) return;

      const { result } = renderHook(() => useFocus({ initialValue: true }));

      act(result.current.blur);

      expect(result.current.focused).toBeTruthy();
    });

    it('Should use latest callback', () => {
      const initialCallback = vi.fn();
      const callback = vi.fn();

      const { result, rerender } = renderHook(
        (callback) => {
          if (target)
            return useFocus(target, callback) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>(callback);
        },
        { initialProps: initialCallback }
      );

      if (!target) act(() => result.current.ref(element));

      rerender(callback);

      const event = new FocusEvent('focus');
      act(() => element.dispatchEvent(event));

      expect(initialCallback).not.toHaveBeenCalled();
      expect(callback).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should use latest onFocus callback', () => {
      const initialOnFocus = vi.fn();
      const onFocus = vi.fn();

      const { result, rerender } = renderHook(
        (onFocus) => {
          if (target)
            return useFocus(target, { onFocus }) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>({ onFocus });
        },
        { initialProps: initialOnFocus }
      );

      if (!target) act(() => result.current.ref(element));

      rerender(onFocus);

      const event = new FocusEvent('focus');
      act(() => element.dispatchEvent(event));

      expect(initialOnFocus).not.toHaveBeenCalled();
      expect(onFocus).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should use latest onBlur callback', () => {
      const initialOnBlur = vi.fn();
      const onBlur = vi.fn();

      const { result, rerender } = renderHook(
        (onBlur) => {
          if (target)
            return useFocus(target, { onBlur }) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>({ onBlur });
        },
        { initialProps: initialOnBlur }
      );

      if (!target) act(() => result.current.ref(element));

      rerender(onBlur);

      const event = new FocusEvent('blur');
      act(() => element.dispatchEvent(event));

      expect(initialOnBlur).not.toHaveBeenCalled();
      expect(onBlur).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('Should handle enabled changes', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const { result, rerender } = renderHook(
        (enabled) => {
          if (target)
            return useFocus(target, { enabled, onFocus, onBlur }) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>({ enabled, onFocus, onBlur });
        },
        { initialProps: false }
      );

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      expect(result.current.focused).toBeFalsy();
      expect(onFocus).not.toHaveBeenCalled();

      rerender(true);

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      expect(result.current.focused).toBeTruthy();
      expect(onFocus).toHaveBeenCalledOnce();

      act(() => element.dispatchEvent(new FocusEvent('blur')));
      expect(result.current.focused).toBeFalsy();
      expect(onBlur).toHaveBeenCalledOnce();

      rerender(false);

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      expect(result.current.focused).toBeFalsy();
      act(() => element.dispatchEvent(new FocusEvent('blur')));
      expect(onFocus).toHaveBeenCalledOnce();
      expect(onBlur).toHaveBeenCalledOnce();
    });

    it('Should keep subscription when target resolves to same element', () => {
      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(element, 'removeEventListener');
      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useFocus(target) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>();
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current.ref(element));

      addEventListenerSpy.mockClear();
      removeEventListenerSpy.mockClear();

      rerender(target && isBrowserTarget(target) ? { ...target } : target);

      expect(addEventListenerSpy).not.toHaveBeenCalled();
      expect(removeEventListenerSpy).not.toHaveBeenCalled();
    });

    it('Should handle target changes', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const nextElement = document.createElement('div');
      vi.spyOn(nextElement, 'matches').mockReturnValue(true);

      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useFocus(target, { onFocus, onBlur }) as UseFocusReturn & {
              ref: StateRef<HTMLDivElement>;
            };
          return useFocus<HTMLDivElement>({ onFocus, onBlur });
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current.ref(element));

      if (!target) act(() => result.current.ref(nextElement));
      else rerender({ current: nextElement });

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      act(() => element.dispatchEvent(new FocusEvent('blur')));

      expect(onFocus).not.toHaveBeenCalled();
      expect(onBlur).not.toHaveBeenCalled();

      act(() => nextElement.dispatchEvent(new FocusEvent('focus')));
      expect(result.current.focused).toBeTruthy();
      expect(onFocus).toHaveBeenCalledOnce();

      act(() => nextElement.dispatchEvent(new FocusEvent('blur')));
      expect(result.current.focused).toBeFalsy();
      expect(onBlur).toHaveBeenCalledOnce();

      if (target) {
        rerender({ current: null });

        act(() => nextElement.dispatchEvent(new FocusEvent('focus')));
        act(() => nextElement.dispatchEvent(new FocusEvent('blur')));

        expect(onFocus).toHaveBeenCalledOnce();
        expect(onBlur).toHaveBeenCalledOnce();
      }
    });

    it('Should cleanup on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(element, 'removeEventListener');
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const { result, unmount } = renderHook(() => {
        if (target)
          return useFocus(target, { onFocus, onBlur }) as UseFocusReturn & {
            ref: StateRef<HTMLDivElement>;
          };
        return useFocus<HTMLDivElement>({ onFocus, onBlur });
      });

      if (!target) act(() => result.current.ref(element));

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledTimes(2);
      expect(removeEventListenerSpy).toHaveBeenCalledWith('focus', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('blur', expect.any(Function));

      act(() => element.dispatchEvent(new FocusEvent('focus')));
      act(() => element.dispatchEvent(new FocusEvent('blur')));

      expect(onFocus).not.toHaveBeenCalled();
      expect(onBlur).not.toHaveBeenCalled();
    });
  });
});
