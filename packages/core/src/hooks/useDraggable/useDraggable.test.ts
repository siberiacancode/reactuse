import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseDraggableOptions, UseDraggableReturn } from './useDraggable';

import { useDraggable } from './useDraggable';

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

const createPointerEvent = (type: string, clientX: number, clientY: number) => {
  const event = new Event(type, { bubbles: true }) as PointerEvent;
  Object.defineProperty(event, 'clientX', { value: clientX });
  Object.defineProperty(event, 'clientY', { value: clientY });
  Object.defineProperty(event, 'button', { value: 0 });
  return event;
};

beforeEach(() => {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
    width: 200,
    height: 100,
    right: 300,
    bottom: 150,
    x: 100,
    y: 50,
    toJSON: () => {}
  });
});

targets.forEach((target) => {
  describe(`${target}`, () => {
    it('Should use draggable', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      if (target) expect(result.current.ref).toBeUndefined();
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      expect(result.current.snapshot.x).toBe(0);
      expect(result.current.snapshot.y).toBe(0);
      expect(result.current.dragging).toBe(false);
      expect(result.current.set).toBeTypeOf('function');
      expect(result.current.watch).toBeTypeOf('function');
    });

    it('Should use draggable on server side', () => {
      const { result } = renderHookServer(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (target) expect(result.current.ref).toBeUndefined();
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      expect(result.current.snapshot.x).toBe(0);
      expect(result.current.snapshot.y).toBe(0);
      expect(result.current.dragging).toBe(false);
      expect(result.current.set).toBeTypeOf('function');
      expect(result.current.watch).toBeTypeOf('function');
    });

    it('Should not subscribe when element is not resolved', () => {
      if (target) return;

      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const documentAddEventListenerSpy = vi.spyOn(document, 'addEventListener');
      const { result } = renderHook(() => useDraggable<HTMLDivElement>());

      expect(addEventListenerSpy).not.toHaveBeenCalledWith('pointerdown', expect.any(Function));
      expect(documentAddEventListenerSpy).not.toHaveBeenCalledWith(
        'pointermove',
        expect.any(Function)
      );
      expect(documentAddEventListenerSpy).not.toHaveBeenCalledWith(
        'pointerup',
        expect.any(Function)
      );

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));

      expect(result.current.dragging).toBe(false);
      expect(result.current.snapshot).toEqual({ x: 0, y: 0 });
    });

    it('Should apply initial value', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { initialValue: { x: 10, y: 20 } }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ initialValue: { x: 10, y: 20 } });
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.snapshot).toEqual({ x: 10, y: 20 });
    });

    it('Should handle x axis option', () => {
      const onMove = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, {
            axis: 'x',
            initialValue: { x: 10, y: 20 },
            onMove
          }) as unknown as { ref: StateRef<HTMLDivElement> } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({
          axis: 'x',
          initialValue: { x: 10, y: 20 },
          onMove
        });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      const event = createPointerEvent('pointermove', 170, 130);
      act(() => document.dispatchEvent(event));

      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        position: { x: 150, y: 20 },
        delta: { x: 50, y: 50 },
        event
      });
    });

    it('Should handle y axis option', () => {
      const onMove = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, {
            axis: 'y',
            initialValue: { x: 10, y: 20 },
            onMove
          }) as unknown as { ref: StateRef<HTMLDivElement> } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({
          axis: 'y',
          initialValue: { x: 10, y: 20 },
          onMove
        });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      const event = createPointerEvent('pointermove', 170, 130);
      act(() => document.dispatchEvent(event));

      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        position: { x: 10, y: 100 },
        delta: { x: 50, y: 50 },
        event
      });
    });

    it('Should handle enabled option', () => {
      const { result, rerender } = renderHook(
        ({ enabled }) => {
          if (target)
            return useDraggable(target, { enabled }) as unknown as {
              ref: StateRef<HTMLDivElement>;
            } & UseDraggableReturn;
          return useDraggable<HTMLDivElement>({ enabled });
        },
        { initialProps: { enabled: false } }
      );

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(false);

      rerender({ enabled: true });
      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(true);

      act(() => document.dispatchEvent(createPointerEvent('pointerup', 120, 80)));
      expect(result.current.dragging).toBe(false);

      rerender({ enabled: false });
      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(false);
    });

    it('Should set dragging', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.dragging).toBe(false);

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(true);

      act(() => document.dispatchEvent(createPointerEvent('pointerup', 120, 80)));
      expect(result.current.dragging).toBe(false);
    });

    it('Should set position', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      act(() => result.current.set({ x: 42, y: 24 }));

      expect(result.current.snapshot.x).toBe(42);
      expect(result.current.snapshot.y).toBe(24);
    });

    it('Should return reactive value on watch', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));
      act(() => result.current.watch());

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));

      expect(result.current.snapshot).toEqual({ x: 150, y: 100 });
    });

    it('Should return latest snapshot from watch', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));

      expect(result.current.snapshot).toEqual({ x: 0, y: 0 });
      expect(result.current.watch()).toEqual({ x: 150, y: 100 });
    });

    it('Should call onStart callback', () => {
      const onStart = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { initialValue: { x: 10, y: 20 }, onStart }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({
          initialValue: { x: 10, y: 20 },
          onStart
        });
      });

      if (!target) act(() => result.current.ref(element));

      const event = createPointerEvent('pointerdown', 120, 80);
      act(() => element.dispatchEvent(event));

      expect(onStart).toHaveBeenCalledExactlyOnceWith({
        position: { x: 10, y: 20 },
        delta: { x: 0, y: 0 },
        event
      });
    });

    it('Should not start dragging when onStart returns false', () => {
      const onMove = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, {
            onStart: () => false,
            onMove
          }) as unknown as { ref: StateRef<HTMLDivElement> } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({
          onStart: () => false,
          onMove
        });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 200, 160)));

      expect(result.current.dragging).toBe(false);
      expect(onMove).not.toHaveBeenCalled();
    });

    it('Should call onMove callback', () => {
      const onMove = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { onMove }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ onMove });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      const event = createPointerEvent('pointermove', 170, 130);
      act(() => document.dispatchEvent(event));

      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        position: { x: 150, y: 100 },
        delta: { x: 50, y: 50 },
        event
      });
    });

    it('Should call onEnd callback', () => {
      const onEnd = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { onEnd }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ onEnd });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));
      const event = createPointerEvent('pointerup', 180, 140);
      act(() => document.dispatchEvent(event));

      expect(onEnd).toHaveBeenCalledExactlyOnceWith({
        position: { x: 150, y: 100 },
        delta: { x: 60, y: 60 },
        event
      });
    });

    it('Should reset delta on second drag', () => {
      const onMove = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { onMove }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ onMove });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 220, 180)));
      act(() => document.dispatchEvent(createPointerEvent('pointerup', 220, 180)));

      onMove.mockClear();

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      const event = createPointerEvent('pointermove', 130, 90);
      act(() => document.dispatchEvent(event));

      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        position: { x: 110, y: 60 },
        delta: { x: 10, y: 10 },
        event
      });
    });

    it('Should ignore pointer events without dragging', () => {
      const onMove = vi.fn();
      const onEnd = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDraggable(target, { onMove, onEnd }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ onMove, onEnd });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));
      act(() => document.dispatchEvent(createPointerEvent('pointerup', 170, 130)));

      expect(result.current.dragging).toBe(false);
      expect(onMove).not.toHaveBeenCalled();
      expect(onEnd).not.toHaveBeenCalled();
    });

    it('Should use latest onStart callback', () => {
      const onStart = vi.fn();
      const { result, rerender } = renderHook((options?: UseDraggableOptions) => {
        if (target)
          return useDraggable(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      rerender({ onStart });

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));

      expect(onStart).toHaveBeenCalledOnce();
    });

    it('Should use latest onMove callback', () => {
      const onMove = vi.fn();
      const { result, rerender } = renderHook((options?: UseDraggableOptions) => {
        if (target)
          return useDraggable(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));

      rerender({ onMove });

      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));

      expect(onMove).toHaveBeenCalledOnce();
    });

    it('Should use latest onEnd callback', () => {
      const onEnd = vi.fn();
      const { result, rerender } = renderHook((options?: UseDraggableOptions) => {
        if (target)
          return useDraggable(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));

      rerender({ onEnd });

      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));
      act(() => document.dispatchEvent(createPointerEvent('pointerup', 170, 130)));

      expect(onEnd).toHaveBeenCalledOnce();
    });

    it('Should use latest axis option', () => {
      const onMove = vi.fn();
      const { result, rerender } = renderHook(
        ({ axis }) => {
          if (target)
            return useDraggable(target, { axis, onMove }) as unknown as {
              ref: StateRef<HTMLDivElement>;
            } & UseDraggableReturn;
          return useDraggable<HTMLDivElement>({ axis, onMove });
        },
        {
          initialProps: { axis: 'x' as 'x' | 'y' }
        }
      );

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 170, 130)));
      expect(onMove).toHaveBeenLastCalledWith(
        expect.objectContaining({ position: { x: 150, y: 0 } })
      );

      rerender({ axis: 'y' });
      act(() => document.dispatchEvent(createPointerEvent('pointermove', 180, 140)));
      expect(onMove).toHaveBeenLastCalledWith(
        expect.objectContaining({ position: { x: 150, y: 110 } })
      );
    });

    it('Should handle target changes', () => {
      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useDraggable(target) as unknown as {
              ref: StateRef<HTMLDivElement>;
            } & UseDraggableReturn;
          return useDraggable<HTMLDivElement>();
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current.ref(element));

      const nextElement = document.createElement('div');
      if (!target) act(() => result.current.ref(nextElement));
      else rerender({ current: nextElement });

      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(false);

      act(() => nextElement.dispatchEvent(createPointerEvent('pointerdown', 20, 30)));
      expect(result.current.dragging).toBe(true);

      act(() => document.dispatchEvent(createPointerEvent('pointerup', 20, 30)));
      expect(result.current.dragging).toBe(false);
    });

    it('Should cleanup on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(element, 'removeEventListener');
      const documentRemoveEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      const onStart = vi.fn();
      const onMove = vi.fn();
      const onEnd = vi.fn();
      const { result, unmount } = renderHook(() => {
        if (target)
          return useDraggable(target, { onStart, onMove, onEnd }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDraggableReturn;
        return useDraggable<HTMLDivElement>({ onStart, onMove, onEnd });
      });

      if (!target) act(() => result.current.ref(element));
      act(() => element.dispatchEvent(createPointerEvent('pointerdown', 120, 80)));
      expect(result.current.dragging).toBe(true);
      onStart.mockClear();

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
      expect(documentRemoveEventListenerSpy).toHaveBeenCalledWith(
        'pointermove',
        expect.any(Function)
      );
      expect(documentRemoveEventListenerSpy).toHaveBeenCalledWith(
        'pointerup',
        expect.any(Function)
      );

      act(() => {
        document.dispatchEvent(createPointerEvent('pointermove', 170, 130));
        document.dispatchEvent(createPointerEvent('pointerup', 170, 130));
        element.dispatchEvent(createPointerEvent('pointerdown', 120, 80));
        document.dispatchEvent(createPointerEvent('pointermove', 200, 160));
        document.dispatchEvent(createPointerEvent('pointerup', 200, 160));
      });

      expect(onStart).not.toHaveBeenCalled();
      expect(onMove).not.toHaveBeenCalled();
      expect(onEnd).not.toHaveBeenCalled();
    });
  });
});
