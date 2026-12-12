import { act, renderHook, waitFor } from '@testing-library/react';

import { renderHookServer } from '@/tests';
import { target } from '@/utils/helpers';

import type { StateRef } from '../useRefState/useRefState';
import type { UseDisplayMediaOptions, UseDisplayMediaReturn } from './useDisplayMedia';

import { useDisplayMedia } from './useDisplayMedia';

const mockGetDisplayMedia = vi.fn();
let mockTrack = {
  stop: vi.fn(),
  onended: null as (() => void) | null
};

let mockStream = { getTracks: () => [mockTrack] };

const element = document.createElement('video');
element.id = 'video-target';
document.body.appendChild(element);

beforeEach(() => {
  element.srcObject = null;
  mockTrack = { stop: vi.fn(), onended: null };
  mockStream = { getTracks: () => [mockTrack] };
  Object.assign(navigator, {
    mediaDevices: {
      getDisplayMedia: mockGetDisplayMedia
    }
  });

  mockGetDisplayMedia.mockResolvedValue(mockStream);
});

const targets = [
  undefined,
  target('#video-target'),
  target(document.getElementById('video-target')!),
  target(() => document.getElementById('video-target')!),
  { current: document.getElementById('video-target') },
  Object.assign(() => {}, {
    state: document.getElementById('video-target'),
    current: document.getElementById('video-target')
  })
];

targets.forEach((target) => {
  describe(`${target}`, () => {
    it('Should use display media', () => {
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      expect(result.current.active).toBeFalsy();
      expect(result.current.stream).toBeNull();
      expect(result.current.supported).toBeTruthy();
      expect(result.current.start).toBeTypeOf('function');
      expect(result.current.stop).toBeTypeOf('function');
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();
    });

    it('Should use display media on server side', () => {
      const { result } = renderHookServer(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      expect(result.current.active).toBeFalsy();
      expect(result.current.stream).toBeNull();
      expect(result.current.supported).toBeFalsy();
      expect(result.current.start).toBeTypeOf('function');
      expect(result.current.stop).toBeTypeOf('function');
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();
    });

    it('Should use display media for unsupported', () => {
      Object.assign(navigator, {
        mediaDevices: undefined
      });

      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      expect(result.current.active).toBeFalsy();
      expect(result.current.stream).toBeNull();
      expect(result.current.supported).toBeFalsy();
      expect(result.current.start).toBeTypeOf('function');
      expect(result.current.stop).toBeTypeOf('function');
      if (!target) expect(result.current.ref).toBeTypeOf('function');
      if (target) expect(result.current.ref).toBeUndefined();
    });

    it('Should use display media for unsupported getDisplayMedia', async () => {
      Object.assign(navigator, { mediaDevices: { getDisplayMedia: undefined } });
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.supported).toBe(false);

      let stream: MediaStream | undefined;
      await act(async () => {
        stream = await result.current.start();
      });
      act(result.current.stop);

      expect(stream).toBeUndefined();
      expect(result.current.active).toBe(false);
      expect(result.current.stream).toBeNull();
      expect(mockGetDisplayMedia).not.toHaveBeenCalled();
    });

    it('Should use default constraints', async () => {
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      expect(mockGetDisplayMedia).toHaveBeenCalledExactlyOnceWith({ video: true, audio: false });
    });

    it('Should use constraints from options', async () => {
      const constraints = { video: { width: 1280 }, audio: true };
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { constraints }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ constraints });
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      expect(mockGetDisplayMedia).toHaveBeenCalledExactlyOnceWith(constraints);
    });

    it('Should start immediately', async () => {
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { immediately: true }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ immediately: true });
      });

      if (!target) act(() => result.current.ref(element));

      expect(result.current.active).toBe(false);
      expect(result.current.stream).toBeNull();

      await waitFor(() => expect(result.current.active).toBe(true));

      expect(mockGetDisplayMedia).toHaveBeenCalledOnce();
      expect(element.srcObject).toBe(mockStream);
    });

    it('Should not start display media without target', async () => {
      if (target) return;
      const { result } = renderHook(() => useDisplayMedia<HTMLVideoElement>());

      let stream: MediaStream | undefined;
      await act(async () => {
        stream = await result.current.start();
      });

      expect(stream).toBeUndefined();
      expect(result.current.active).toBe(false);
      expect(mockGetDisplayMedia).not.toHaveBeenCalled();
    });

    it('Should start display media', async () => {
      const constraints = {
        audio: false,
        video: false
      };

      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      let stream: MediaStream | undefined;
      await act(async () => {
        stream = await result.current.start(constraints);
      });

      expect(stream).toBe(mockStream);
      expect(element.srcObject).toBe(mockStream);
      expect(result.current.active).toBeTruthy();
      expect(result.current.stream).toBe(mockStream);
      expect(mockGetDisplayMedia).toHaveBeenCalledWith(constraints);
    });

    it('Should restart display media with new constraints', async () => {
      const nextTrack = { stop: vi.fn(), onended: null };
      const nextStream = { getTracks: () => [nextTrack] } as unknown as MediaStream;
      mockGetDisplayMedia.mockResolvedValueOnce(mockStream).mockResolvedValueOnce(nextStream);
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      const constraints = { video: false, audio: true };
      await act(() => result.current.start(constraints));

      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(mockTrack.onended).toBeNull();
      expect(element.srcObject).toBe(nextStream);
      expect(result.current.stream).toBe(nextStream);
      expect(mockGetDisplayMedia).toHaveBeenLastCalledWith(constraints);
    });

    it('Should stop display media', async () => {
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      act(result.current.stop);

      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(mockTrack.onended).toBeNull();
      expect(element.srcObject).toBeNull();
      expect(result.current.active).toBeFalsy();
      expect(result.current.stream).toBeNull();
    });

    it('Should not stop display media without active stream', async () => {
      const onStop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { onStop }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ onStop });
      });

      if (!target) act(() => result.current.ref(element));

      act(result.current.stop);
      expect(onStop).not.toHaveBeenCalled();

      await act(result.current.start);
      act(result.current.stop);
      act(result.current.stop);

      expect(result.current.active).toBe(false);
      expect(onStop).toHaveBeenCalledExactlyOnceWith(mockStream);
      expect(mockTrack.stop).toHaveBeenCalledOnce();
    });

    it('Should stop display media when track ends', async () => {
      const onStop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { onStop }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ onStop });
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      expect(mockTrack.onended).toBeTypeOf('function');
      act(() => mockTrack.onended?.());

      expect(result.current.active).toBe(false);
      expect(result.current.stream).toBeNull();
      expect(element.srcObject).toBeNull();
      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(onStop).toHaveBeenCalledExactlyOnceWith(mockStream);
    });

    it('Should call onStart callback', async () => {
      const onStart = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { onStart }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ onStart });
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      expect(onStart).toHaveBeenCalledExactlyOnceWith(mockStream);
    });

    it('Should call onStop callback', async () => {
      const onStop = vi.fn();
      const { result } = renderHook(() => {
        if (target)
          return useDisplayMedia(target, { onStop }) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>({ onStop });
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);
      act(result.current.stop);

      expect(onStop).toHaveBeenCalledExactlyOnceWith(mockStream);
    });

    it('Should use latest onStart callback', async () => {
      const onStart = vi.fn();
      const { result, rerender } = renderHook((options?: UseDisplayMediaOptions) => {
        if (target)
          return useDisplayMedia(target, options) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      rerender({ onStart });

      await act(result.current.start);

      expect(onStart).toHaveBeenCalledExactlyOnceWith(mockStream);
    });

    it('Should use latest onStop callback', async () => {
      const onStop = vi.fn();
      const { result, rerender } = renderHook((options?: UseDisplayMediaOptions) => {
        if (target)
          return useDisplayMedia(target, options) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>(options);
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      rerender({ onStop });
      act(result.current.stop);

      expect(onStop).toHaveBeenCalledExactlyOnceWith(mockStream);
    });

    it('Should preserve display media on rerender', async () => {
      const { result, rerender } = renderHook(() => {
        if (target)
          return useDisplayMedia('value' in target ? { ...target } : target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);
      rerender();

      expect(result.current.active).toBe(true);
      expect(result.current.stream).toBe(mockStream);
      expect(element.srcObject).toBe(mockStream);
      expect(mockTrack.stop).not.toHaveBeenCalled();
      expect(mockGetDisplayMedia).toHaveBeenCalledOnce();
    });

    it('Should handle target changes', async () => {
      const { result, rerender } = renderHook(
        (target) => {
          if (target)
            return useDisplayMedia(target) as {
              ref: StateRef<HTMLVideoElement>;
            } & UseDisplayMediaReturn;
          return useDisplayMedia<HTMLVideoElement>();
        },
        { initialProps: target }
      );

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      const nextElement = document.createElement('video');
      const nextTrack = { stop: vi.fn(), onended: null };
      const nextStream = { getTracks: () => [nextTrack] } as unknown as MediaStream;
      mockGetDisplayMedia.mockResolvedValueOnce(nextStream);

      if (!target) act(() => result.current.ref(nextElement));
      else rerender({ current: nextElement });

      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(element.srcObject).toBeNull();

      await act(result.current.start);

      expect(nextElement.srcObject).toBe(nextStream);
    });

    it('Should cleanup on unmount', async () => {
      const { result, unmount } = renderHook(() => {
        if (target)
          return useDisplayMedia(target) as {
            ref: StateRef<HTMLVideoElement>;
          } & UseDisplayMediaReturn;
        return useDisplayMedia<HTMLVideoElement>();
      });

      if (!target) act(() => result.current.ref(element));

      await act(result.current.start);

      expect(result.current.active).toBeTruthy();
      expect(result.current.stream).toBe(mockStream);

      unmount();

      expect(mockTrack.stop).toHaveBeenCalledOnce();
      expect(mockTrack.onended).toBeNull();
      expect(element.srcObject).toBeNull();
    });
  });
});
