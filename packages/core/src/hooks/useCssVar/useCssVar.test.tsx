import { act, renderHook, waitFor } from '@testing-library/react';

import { createTrigger, renderHookServer } from '@/tests';
import { target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseCssVarReturn } from './useCssVar';

import { useCssVar } from './useCssVar';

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

const trigger = createTrigger<Node, MutationCallback>();
const mockMutationObserverObserve = vi.fn();
const mockMutationObserverDisconnect = vi.fn();
class MockMutationObserver {
  constructor(callback: MutationCallback) {
    this.callback = callback;
  }

  callback: MutationCallback;
  element?: Node;

  observe = (target: Node, options?: MutationObserverInit) => {
    this.element = target;
    trigger.add(target, this.callback);
    mockMutationObserverObserve(target, options);
  };
  disconnect = () => {
    if (this.element) trigger.delete(this.element);
    mockMutationObserverDisconnect();
  };
}

globalThis.MutationObserver = MockMutationObserver as any;

beforeEach(() => {
  window.document.documentElement.style.removeProperty('--test-color');
  element.style.removeProperty('--test-color');
  element.className = '';
  trigger.clear();
});

targets.forEach((target) => {
  describe(`${target}`, () => {
    it('Should use css var', () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      expect(result.current.value).toBeTypeOf('string');
      expect(result.current.set).toBeTypeOf('function');

      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();
    });

    it('Should use css var on server side', () => {
      const { result } = renderHookServer(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      expect(result.current.value).toBe('green');
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();

      expect(() => result.current.set('purple')).not.toThrow();
      expect(() => result.current.remove()).not.toThrow();
      expect(result.current.value).toBe('green');
    });

    it('Should work without initial value', () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color') as any;
        }
        return useCssVar('--test-color');
      });

      expect(result.current.value).toBe('');
      expect(result.current.set).toBeTypeOf('function');
    });

    it('Should set initial value', () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      // 🧊 important:
      // Due to the default value and conditional rendering in RTL,
      // the hook first renders with the default window target, and then when ref is added
      if (!target) return;

      expect(element.style.getPropertyValue('--test-color')).toBe('green');
      expect(result.current.value).toBe('green');
    });

    it('Should update value', () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      if (!target) act(() => result.current.ref(element));

      act(() => result.current.set('purple'));

      expect(result.current.value).toBe('purple');

      expect(element.style.getPropertyValue('--test-color')).toBe('purple');
    });

    it('Should remove value', () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'orange') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'orange');
      });

      if (!target) act(() => result.current.ref(element));

      act(() => result.current.remove());

      expect(result.current.value).toBe('');
      expect(element.style.getPropertyValue('--test-color')).toBe('');
    });

    it('Should observe style changes', async () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color');
      });

      if (!target) act(() => result.current.ref(element));

      act(() => {
        element.style.setProperty('--test-color', 'pink');
        trigger.callback(element);
      });

      await waitFor(() => expect(result.current.value).toBe('pink'));
    });

    it('Should observe class changes', async () => {
      const { result } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      expect(result.current.value).toBe('green');

      act(() => result.current.remove());

      if (!target) act(() => result.current.ref(element));

      const style = document.createElement('style');
      style.textContent = '.test-class { --test-color: pink; }';
      document.head.appendChild(style);

      act(() => {
        element.className = 'test-class';
        trigger.callback(element);
      });

      await waitFor(() => expect(result.current.value).toBe('pink'));
    });

    it('Should handle target changes', () => {
      const nextElement = document.createElement('div');
      nextElement.style.setProperty('--test-color', 'blue');
      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useCssVar(target, '--test-color') as unknown as {
              ref: StateRef<HTMLDivElement>;
            } & UseCssVarReturn;
          return useCssVar('--test-color');
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current.ref(element));

      if (!target) act(() => result.current.ref(nextElement));
      else rerender({ current: nextElement });

      act(() => trigger.callback(nextElement));
      expect(result.current.value).toBe('blue');

      act(() => {
        element.style.setProperty('--test-color', 'red');
        trigger.callback(element);
      });
      expect(result.current.value).toBe('blue');

      act(() => result.current.set('purple'));
      expect(nextElement.style.getPropertyValue('--test-color')).toBe('purple');
      expect(element.style.getPropertyValue('--test-color')).toBe('red');
    });

    it('Should cleanup on unmount', () => {
      const { result, unmount } = renderHook(() => {
        if (target) {
          return useCssVar(target, '--test-color', 'green') as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseCssVarReturn;
        }
        return useCssVar('--test-color', 'green');
      });

      if (!target) act(() => result.current.ref(element));

      unmount();

      expect(mockMutationObserverDisconnect).toHaveBeenCalled();

      const getComputedStyleSpy = vi.spyOn(window, 'getComputedStyle');
      act(() => {
        element.style.setProperty('--test-color', 'purple');
        trigger.callback(element);
      });
      expect(getComputedStyleSpy).not.toHaveBeenCalled();
    });
  });
});
