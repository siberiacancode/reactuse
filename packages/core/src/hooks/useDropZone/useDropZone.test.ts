import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseDropZoneReturn } from './useDropZone';

import { useDropZone } from './useDropZone';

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

const createDragEvent = (
  type: 'dragenter' | 'dragleave' | 'dragover' | 'drop',
  files: File[] = [],
  types: string[] = []
): DragEvent => {
  const event = new Event(type, { cancelable: true }) as DragEvent;

  const fileList = Object.assign(files, {
    item: (index: number) => files[index] ?? null,
    length: files.length
  });

  const items = types.map((type) => ({
    kind: 'file' as const,
    type,
    getAsFile: () => null,
    getAsString: () => {}
  }));

  const itemList = Object.assign(items, {
    length: types.length,
    item: (index: number) => items[index] || null,
    add: vi.fn(),
    clear: vi.fn(),
    remove: vi.fn()
  }) as unknown as DataTransferItemList;

  const dataTransfer = {
    files: fileList,
    items: itemList,
    dropEffect: 'none' as DataTransfer['dropEffect'],
    effectAllowed: 'all' as DataTransfer['effectAllowed']
  };

  Object.defineProperty(event, 'dataTransfer', {
    value: dataTransfer,
    enumerable: true,
    configurable: true
  });

  return event;
};

targets.forEach((target) => {
  describe(`${target}`, () => {
    it('Should use drop zone', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>();
      });

      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();

      expect(result.current.files).toBeNull();
      expect(result.current.overed).toBeFalsy();
    });

    it('Should use drop zone on server side', () => {
      const { result } = renderHookServer(() => {
        if (target)
          return useDropZone(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>();
      });

      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();

      expect(result.current.files).toBeNull();
      expect(result.current.overed).toBeFalsy();
    });

    it('Should not subscribe when element is not resolved', () => {
      if (target) return;

      const addEventListenerSpy = vi.spyOn(element, 'addEventListener');
      const callback = vi.fn();

      renderHook(() => useDropZone(callback));

      expect(addEventListenerSpy).not.toHaveBeenCalledWith('drop', expect.any(Function));

      act(() => element.dispatchEvent(createDragEvent('drop')));

      expect(callback).not.toHaveBeenCalled();
    });

    it('Should handle multiple option', () => {
      const onDrop = vi.fn();
      const file = new File(['content'], 'file.txt', {
        type: 'text/plain'
      });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop, multiple: true }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop, multiple: true });
      });

      if (!target) act(() => result.current.ref(element));

      const nextFile = new File(['image'], 'photo.png', { type: 'image/png' });
      const dropEvent = createDragEvent('drop', [file, nextFile], [file.type, nextFile.type]);
      act(() => element.dispatchEvent(dropEvent));

      expect(result.current.files).toEqual([file, nextFile]);
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([file, nextFile], dropEvent);
    });

    it('Should handle dataTypes array', () => {
      const onEnter = vi.fn();

      const textFile = new File(['content'], 'file.txt', {
        type: 'text/plain'
      });
      const jpgFile = new File(['content'], 'file.jpg', {
        type: 'image/jpeg'
      });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onEnter, dataTypes: ['image'] }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onEnter, dataTypes: ['image'] });
      });

      if (!target) act(() => result.current.ref(element));

      const invalidEvent = createDragEvent('dragenter', [textFile], [textFile.type]);
      act(() => element.dispatchEvent(invalidEvent));

      expect(result.current.overed).toBeFalsy();
      expect(onEnter).not.toHaveBeenCalled();
      expect(invalidEvent.dataTransfer!.dropEffect).toBe('none');

      const validEvent = createDragEvent('dragenter', [jpgFile], [jpgFile.type]);
      act(() => element.dispatchEvent(validEvent));

      expect(result.current.overed).toBeTruthy();
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(validEvent.dataTransfer!.dropEffect).toBe('copy');
    });

    it('Should handle dataTypes function', () => {
      const onEnter = vi.fn();

      const textFile = new File(['content'], 'file.txt', {
        type: 'text/plain'
      });
      const jpgFile = new File(['content'], 'file.jpg', {
        type: 'image/jpeg'
      });

      const dataTypes = vi.fn((types: string[]) => types.includes('text/plain'));
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onEnter, dataTypes }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onEnter, dataTypes });
      });

      if (!target) act(() => result.current.ref(element));

      const invalidEvent = createDragEvent('dragenter', [jpgFile], [jpgFile.type]);
      act(() => element.dispatchEvent(invalidEvent));

      expect(result.current.overed).toBeFalsy();
      expect(onEnter).not.toHaveBeenCalled();
      expect(invalidEvent.dataTransfer!.dropEffect).toBe('none');
      expect(dataTypes).toHaveBeenNthCalledWith(1, [jpgFile.type]);

      const validEvent = createDragEvent('dragenter', [textFile], [textFile.type]);
      act(() => element.dispatchEvent(validEvent));

      expect(result.current.overed).toBeTruthy();
      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(validEvent.dataTransfer!.dropEffect).toBe('copy');
      expect(dataTypes).toHaveBeenNthCalledWith(2, [textFile.type]);
    });

    it('Should handle empty dataTypes', () => {
      const onDrop = vi.fn();
      const options = { onDrop, dataTypes: [] };
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop');
      act(() => element.dispatchEvent(event));

      expect(onDrop).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBe(true);
    });

    it('Should handle drop event', () => {
      const onDrop = vi.fn();
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop });
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.files).toBeNull();

      const dropEvent = createDragEvent('drop', [file, file], [file.type]);
      act(() => element.dispatchEvent(dropEvent));

      expect(result.current.files).toHaveLength(1);
      expect(result.current.files![0].name).toBe('test.txt');
      expect(result.current.overed).toBeFalsy();

      expect(onDrop).toHaveBeenCalledTimes(1);
      expect(onDrop).toHaveBeenCalledWith([file], dropEvent);
    });

    it('Should handle drop event with callback', () => {
      const callback = vi.fn();
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, callback) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>(callback);
      });

      if (!target) act(() => result.current.ref(element));

      const dropEvent = createDragEvent('drop', [file], [file.type]);
      act(() => element.dispatchEvent(dropEvent));

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith([file], dropEvent);
    });

    it('Should handle empty drop', () => {
      const onDrop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop });
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop');
      act(() => element.dispatchEvent(event));

      expect(result.current.files).toEqual(null);
      expect(onDrop).toHaveBeenCalledExactlyOnceWith(null, event);
      expect(event.defaultPrevented).toBe(true);
      expect(event.dataTransfer!.dropEffect).toBe('copy');
    });

    it('Should handle empty drop with multiple option', () => {
      const onDrop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { multiple: true, onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ multiple: true, onDrop });
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop');
      act(() => element.dispatchEvent(event));

      expect(result.current.files).toEqual([]);
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([], event);
      expect(event.defaultPrevented).toBe(true);
      expect(event.dataTransfer!.dropEffect).toBe('copy');
    });

    it('Should call onEnter callback', () => {
      const onEnter = vi.fn();
      const file = new File(['content'], 'file.txt', { type: 'text/plain' });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onEnter }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onEnter });
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.overed).toBeFalsy();

      const dragEvent = createDragEvent('dragenter', [file], [file.type]);
      act(() => element.dispatchEvent(dragEvent));

      expect(result.current.overed).toBeTruthy();

      expect(onEnter).toHaveBeenCalledTimes(1);
      expect(onEnter).toHaveBeenCalledWith(dragEvent);
    });

    it('Should call onOver callback', () => {
      const onOver = vi.fn();
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onOver }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onOver });
      });

      if (!target) act(() => result.current.ref(element));

      const overEvent = createDragEvent('dragover', [file], [file.type]);
      act(() => element.dispatchEvent(overEvent));

      expect(onOver).toHaveBeenCalledTimes(1);
      expect(onOver).toHaveBeenCalledWith(overEvent);
    });

    it('Should call onLeave callback', () => {
      const onLeave = vi.fn();
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });

      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onLeave }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onLeave });
      });

      if (!target) act(() => result.current.ref(element));

      const enterEvent = createDragEvent('dragenter', [file], [file.type]);
      act(() => element.dispatchEvent(enterEvent));

      expect(result.current.overed).toBeTruthy();

      const leaveEvent = createDragEvent('dragleave', [file], [file.type]);
      act(() => element.dispatchEvent(leaveEvent));

      expect(result.current.overed).toBeFalsy();

      expect(onLeave).toHaveBeenCalledTimes(1);
      expect(onLeave).toHaveBeenCalledWith(leaveEvent);
    });

    it('Should handle drag over without callback', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));
      const event = createDragEvent('dragover');
      act(() => element.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(true);
      expect(event.dataTransfer!.dropEffect).toBe('copy');
    });

    it('Should keep overed while dragging nested elements', () => {
      const onLeave = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onLeave }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onLeave });
      });

      if (!target) act(() => result.current.ref(element));

      act(() => {
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('dragleave'));
      });
      expect(result.current.overed).toBe(true);
      expect(onLeave).not.toHaveBeenCalled();

      act(() => element.dispatchEvent(createDragEvent('dragleave')));
      expect(result.current.overed).toBe(false);
      expect(onLeave).toHaveBeenCalledOnce();
    });

    it('Should reset overed after drop', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>();
      });

      if (!target) act(() => result.current.ref(element));
      act(() => {
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('drop'));
      });
      expect(result.current.overed).toBe(false);
      act(() => {
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('dragleave'));
      });
      expect(result.current.overed).toBe(false);
    });

    it('Should update files on next drop', () => {
      const onDrop = vi.fn();
      const file = new File(['first'], 'first.txt', { type: 'text/plain' });
      const nextFile = new File(['second'], 'second.txt', { type: 'text/plain' });
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop });
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop', [file], [file.type]);
      act(() => element.dispatchEvent(event));
      expect(result.current.files).toEqual([file]);
      expect(onDrop).toHaveBeenNthCalledWith(1, [file], event);

      const nextEvent = createDragEvent('drop', [nextFile], [nextFile.type]);
      act(() => element.dispatchEvent(nextEvent));
      expect(result.current.files).toEqual([nextFile]);
      expect(onDrop).toHaveBeenCalledTimes(2);
      expect(onDrop).toHaveBeenNthCalledWith(2, [nextFile], nextEvent);
    });

    it('Should not update files on invalid drop', () => {
      const onDrop = vi.fn();
      const file = new File(['text'], 'file.txt', { type: 'text/plain' });
      const invalidFile = new File(['image'], 'photo.png', { type: 'image/png' });
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop, dataTypes: ['text'] }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop, dataTypes: ['text'] });
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop', [file], [file.type]);
      act(() => element.dispatchEvent(event));
      expect(result.current.files).toEqual([file]);
      expect(onDrop).toHaveBeenCalledExactlyOnceWith([file], event);

      const invalidEvent = createDragEvent('drop', [invalidFile], [invalidFile.type]);
      act(() => element.dispatchEvent(invalidEvent));
      expect(result.current.files).toEqual([file]);
      expect(onDrop).toHaveBeenCalledOnce();
      expect(invalidEvent.defaultPrevented).toBe(false);
      expect(invalidEvent.dataTransfer!.dropEffect).toBe('none');
    });

    it('Should ignore events without dataTransfer', () => {
      const onDrop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop });
      });

      if (!target) act(() => result.current.ref(element));
      const event = new Event('drop', { cancelable: true });
      act(() => element.dispatchEvent(event));
      expect(onDrop).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });

    it('Should reject multiple files by default', () => {
      const onDrop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, { onDrop }) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({ onDrop });
      });

      if (!target) act(() => result.current.ref(element));
      const event = createDragEvent('drop', [], ['text/plain', 'text/plain']);
      act(() => element.dispatchEvent(event));
      expect(onDrop).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
      expect(event.dataTransfer!.dropEffect).toBe('none');
    });

    it('Should reject missing data types', () => {
      const onDrop = vi.fn();
      const options = { onDrop, dataTypes: ['image'] };
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      const event = createDragEvent('drop');
      act(() => element.dispatchEvent(event));

      expect(onDrop).toHaveBeenCalledTimes(0);
      expect(event.defaultPrevented).toBe(false);
    });

    it('Should reject files with invalid data types', () => {
      const onDrop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDropZone(target, {
            onDrop,
            multiple: true,
            dataTypes: ['image', 'text']
          }) as unknown as { ref: StateRef<HTMLDivElement> } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>({
          onDrop,
          multiple: true,
          dataTypes: ['image', 'text']
        });
      });

      if (!target) act(() => result.current.ref(element));
      const valid = createDragEvent('drop', [], ['image/png', 'text/plain']);
      act(() => element.dispatchEvent(valid));
      expect(onDrop).toHaveBeenCalledOnce();
      onDrop.mockClear();
      const invalid = createDragEvent('drop', [], ['image/png', 'application/pdf']);
      act(() => element.dispatchEvent(invalid));
      expect(onDrop).not.toHaveBeenCalled();
      expect(invalid.defaultPrevented).toBe(false);
    });

    it('Should handle target changes', () => {
      const onDrop = vi.fn();

      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useDropZone(target, { onDrop }) as unknown as {
              ref: StateRef<HTMLDivElement>;
            } & UseDropZoneReturn;
          return useDropZone<HTMLDivElement>({ onDrop });
        },
        {
          initialProps: target
        }
      );

      if (!target) act(() => result.current.ref(element));

      const nextElement = document.createElement('div');
      if (!target) act(() => result.current.ref(nextElement));
      else rerender({ current: nextElement });

      act(() => element.dispatchEvent(createDragEvent('drop')));
      expect(onDrop).not.toHaveBeenCalled();

      const event = createDragEvent('drop');
      act(() => nextElement.dispatchEvent(event));
      expect(onDrop).toHaveBeenCalledExactlyOnceWith(null, event);
    });

    it('Should cleanup on unmount', () => {
      const callback = vi.fn();
      const options = { onDrop: callback, onEnter: callback, onLeave: callback, onOver: callback };

      const { result, unmount } = renderHook(() => {
        if (target)
          return useDropZone(target, options) as unknown as {
            ref: StateRef<HTMLDivElement>;
          } & UseDropZoneReturn;
        return useDropZone<HTMLDivElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      act(() => element.dispatchEvent(createDragEvent('dragenter')));
      expect(callback).toHaveBeenCalledOnce();

      unmount();
      callback.mockClear();

      act(() => {
        element.dispatchEvent(createDragEvent('dragenter'));
        element.dispatchEvent(createDragEvent('dragover'));
        element.dispatchEvent(createDragEvent('dragleave'));
        element.dispatchEvent(createDragEvent('drop'));
      });
      expect(callback).not.toHaveBeenCalled();
    });
  });
});
