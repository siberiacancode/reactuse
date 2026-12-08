import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useMediaRecorder } from './useMediaRecorder';

const mockMediaRecorderStart = vi.fn();
const mockMediaRecorderStop = vi.fn();
const mockMediaRecorderPause = vi.fn();
const mockMediaRecorderResume = vi.fn();

class MockMediaRecorder {
  static instances: MockMediaRecorder[] = [];

  stream: MediaStream;
  options: MediaRecorderOptions;
  mimeType = 'audio/webm';
  state: RecordingState = 'inactive';
  onstart: (() => void) | null = null;
  onstop: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onresume: (() => void) | null = null;
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(stream: MediaStream, options: MediaRecorderOptions) {
    this.stream = stream;
    this.options = options;
    MockMediaRecorder.instances.push(this);
  }

  start = (timeslice?: number) => {
    mockMediaRecorderStart(timeslice);
    this.state = 'recording';
    this.onstart?.();
  };

  stop = () => {
    mockMediaRecorderStop();
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['last'], { type: 'audio/webm' }) } as BlobEvent);
    this.onstop?.();
  };

  pause = () => {
    mockMediaRecorderPause();
    this.state = 'paused';
    this.onpause?.();
  };

  resume = () => {
    mockMediaRecorderResume();
    this.state = 'recording';
    this.onresume?.();
  };
}

const getLastMediaRecorder = () => MockMediaRecorder.instances.at(-1)!;

const mockTrackStop = vi.fn();
const stream = { getTracks: () => [{ stop: mockTrackStop }] } as unknown as MediaStream;

beforeEach(() => {
  MockMediaRecorder.instances = [];
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('Should use media recorder', () => {
  const { result } = renderHook(useMediaRecorder);

  expect(result.current.supported).toBeTruthy();
  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeNull();
  expect(result.current.error).toBeNull();
  expect(result.current.start).toBeTypeOf('function');
  expect(result.current.stop).toBeTypeOf('function');
  expect(result.current.pause).toBeTypeOf('function');
  expect(result.current.resume).toBeTypeOf('function');
  expect(result.current.cancel).toBeTypeOf('function');
  expect(result.current.reset).toBeTypeOf('function');
});

it('Should use media recorder on server side', () => {
  const { result } = renderHookServer(useMediaRecorder);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeNull();
  expect(result.current.error).toBeNull();
  expect(result.current.start).toBeTypeOf('function');
  expect(result.current.stop).toBeTypeOf('function');
  expect(result.current.pause).toBeTypeOf('function');
  expect(result.current.resume).toBeTypeOf('function');
  expect(result.current.cancel).toBeTypeOf('function');
  expect(result.current.reset).toBeTypeOf('function');
});

it('Should use media recorder for unsupported', () => {
  vi.stubGlobal('MediaRecorder', undefined);

  const { result } = renderHook(useMediaRecorder);

  expect(result.current.supported).toBeFalsy();

  act(() => expect(result.current.start(stream)).toBeFalsy());

  expect(result.current.state).toBe('inactive');
  expect(MockMediaRecorder.instances).toHaveLength(0);
});

it('Should handle recorder options', () => {
  const { result } = renderHook(() =>
    useMediaRecorder({
      mimeType: 'audio/webm',
      audioBitsPerSecond: 128_000,
      videoBitsPerSecond: 256_000,
      bitsPerSecond: 384_000
    })
  );

  act(() => result.current.start(stream));

  expect(getLastMediaRecorder().stream).toBe(stream);
  expect(getLastMediaRecorder().options).toEqual({
    mimeType: 'audio/webm',
    audioBitsPerSecond: 128_000,
    videoBitsPerSecond: 256_000,
    bitsPerSecond: 384_000
  });
});

it('Should handle timeslice option', () => {
  const { result } = renderHook(() => useMediaRecorder({ timeslice: 100 }));

  act(() => result.current.start(stream));

  expect(mockMediaRecorderStart).toHaveBeenCalledOnce();
  expect(mockMediaRecorderStart).toHaveBeenCalledWith(100);
});

it('Should handle start', () => {
  const onStart = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onStart }));

  act(() => expect(result.current.start(stream)).toBeTruthy());

  expect(result.current.state).toBe('recording');
  expect(mockMediaRecorderStart).toHaveBeenCalledOnce();
  expect(mockMediaRecorderStart).toHaveBeenCalledWith(undefined);
  expect(onStart).toHaveBeenCalledOnce();
});

it('Should not start while recording', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));

  act(() => expect(result.current.start(stream)).toBeFalsy());

  expect(MockMediaRecorder.instances).toHaveLength(1);
  expect(mockMediaRecorderStart).toHaveBeenCalledOnce();
});

it('Should handle stop', async () => {
  const onStop = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onStop }));

  act(() => result.current.start(stream));

  act(() => result.current.stop());

  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeInstanceOf(Blob);
  expect(result.current.value!.type).toBe('audio/webm');
  expect(await result.current.value!.text()).toBe('last');
  expect(mockMediaRecorderStop).toHaveBeenCalledOnce();
  expect(onStop).toHaveBeenCalledOnce();
  expect(onStop).toHaveBeenCalledWith(result.current.value);
});

it('Should start new recording after stop', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  act(() => result.current.stop());

  act(() => expect(result.current.start(stream)).toBeTruthy());

  expect(MockMediaRecorder.instances).toHaveLength(2);
  expect(result.current.state).toBe('recording');
  expect(result.current.value).toBeNull();
});

it('Should handle pause', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));

  act(() => result.current.pause());

  expect(result.current.state).toBe('paused');
  expect(mockMediaRecorderPause).toHaveBeenCalledOnce();
});

it('Should handle resume', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  act(() => result.current.pause());

  act(() => result.current.resume());

  expect(result.current.state).toBe('recording');
  expect(mockMediaRecorderResume).toHaveBeenCalledOnce();
});

it('Should not handle controls without recording', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => {
    result.current.stop();
    result.current.pause();
    result.current.resume();
  });

  expect(result.current.state).toBe('inactive');
  expect(mockMediaRecorderStop).not.toHaveBeenCalled();
  expect(mockMediaRecorderPause).not.toHaveBeenCalled();
  expect(mockMediaRecorderResume).not.toHaveBeenCalled();
});

it('Should handle cancel', () => {
  const onStop = vi.fn();
  const onDataAvailable = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onStop, onDataAvailable }));

  act(() => result.current.start(stream));

  act(() => result.current.cancel());

  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeNull();
  expect(mockMediaRecorderStop).toHaveBeenCalledOnce();
  expect(onStop).not.toHaveBeenCalled();
  expect(onDataAvailable).not.toHaveBeenCalled();
});

it('Should handle cancel after stop', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  act(() => result.current.stop());

  act(() => result.current.cancel());

  expect(result.current.value).toBeNull();
});

it('Should handle reset', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  act(() => result.current.stop());

  expect(result.current.value).toBeInstanceOf(Blob);

  act(() => result.current.reset());

  expect(result.current.value).toBeNull();
});

it('Should clear error on reset', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  act(() => getLastMediaRecorder().onerror!({ error: new Error('Device lost') } as never));

  expect(result.current.error).toBeInstanceOf(Error);

  act(() => result.current.reset());

  expect(result.current.error).toBeNull();
});

it('Should handle ondataavailable event', async () => {
  const onDataAvailable = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onDataAvailable }));
  const chunk = new Blob(['first'], { type: 'audio/webm' });

  act(() => result.current.start(stream));

  act(() => getLastMediaRecorder().ondataavailable!({ data: chunk } as BlobEvent));

  expect(onDataAvailable).toHaveBeenCalledOnce();
  expect(onDataAvailable).toHaveBeenCalledWith(chunk);

  act(() => result.current.stop());

  expect(await result.current.value!.text()).toBe('firstlast');
});

it('Should not handle empty ondataavailable event', () => {
  const onDataAvailable = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onDataAvailable }));

  act(() => result.current.start(stream));

  act(() => getLastMediaRecorder().ondataavailable!({ data: new Blob([]) } as BlobEvent));

  expect(onDataAvailable).not.toHaveBeenCalled();
});

it('Should use chunk type when recorder mime type is empty', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  getLastMediaRecorder().mimeType = '';

  act(() => result.current.stop());

  expect(result.current.value!.type).toBe('audio/webm');
});

it('Should handle stop without recorded data', () => {
  const { result } = renderHook(useMediaRecorder);

  act(() => result.current.start(stream));
  getLastMediaRecorder().mimeType = '';

  act(() => getLastMediaRecorder().onstop!());

  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeInstanceOf(Blob);
  expect(result.current.value!.size).toBe(0);
  expect(result.current.value!.type).toBe('');
});

it('Should handle onerror event', () => {
  const onError = vi.fn();
  const onStop = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onError, onStop }));
  const error = new Error('Device lost');

  act(() => result.current.start(stream));

  act(() => getLastMediaRecorder().onerror!({ error } as never));

  expect(result.current.state).toBe('inactive');
  expect(result.current.value).toBeNull();
  expect(result.current.error).toBe(error);
  expect(mockMediaRecorderStop).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledWith(error);
  expect(onStop).not.toHaveBeenCalled();
});

it('Should handle onerror event without error', () => {
  const onError = vi.fn();
  const { result } = renderHook(() => useMediaRecorder({ onError }));

  act(() => result.current.start(stream));

  act(() => getLastMediaRecorder().onerror!(new Event('error')));

  expect(result.current.error).toBeInstanceOf(Error);
  expect(result.current.error!.message).toBe('MediaRecorder failed');
  expect(onError).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledWith(result.current.error);
});

it('Should handle recorder creation error', () => {
  const error = new Error('Unsupported mime type');
  const onError = vi.fn();
  vi.stubGlobal(
    'MediaRecorder',
    class {
      constructor() {
        throw error;
      }
    }
  );

  const { result } = renderHook(() => useMediaRecorder({ onError }));

  act(() => expect(result.current.start(stream)).toBeFalsy());

  expect(result.current.state).toBe('inactive');
  expect(result.current.error).toBe(error);
  expect(onError).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledWith(error);
});

it('Should handle recorder start error', () => {
  const error = new Error('Invalid state');
  const onError = vi.fn();
  mockMediaRecorderStart.mockImplementationOnce(() => {
    throw error;
  });

  const { result } = renderHook(() => useMediaRecorder({ onError }));

  act(() => expect(result.current.start(stream)).toBeFalsy());

  expect(result.current.state).toBe('inactive');
  expect(result.current.error).toBe(error);
  expect(mockMediaRecorderStop).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledWith(error);

  act(() => expect(result.current.start(stream)).toBeTruthy());

  expect(result.current.state).toBe('recording');
  expect(result.current.error).toBeNull();
});

it('Should use latest onStop callback', () => {
  const firstOnStop = vi.fn();
  const secondOnStop = vi.fn();
  const { result, rerender } = renderHook((onStop) => useMediaRecorder({ onStop }), {
    initialProps: firstOnStop
  });

  act(() => result.current.start(stream));

  rerender(secondOnStop);

  act(() => result.current.stop());

  expect(firstOnStop).not.toHaveBeenCalled();
  expect(secondOnStop).toHaveBeenCalledOnce();
});

it('Should cleanup on unmount', () => {
  const { result, unmount } = renderHook(() => useMediaRecorder());

  act(() => result.current.start(stream));

  unmount();

  expect(mockMediaRecorderStop).toHaveBeenCalledOnce();
  expect(mockTrackStop).not.toHaveBeenCalled();
});
