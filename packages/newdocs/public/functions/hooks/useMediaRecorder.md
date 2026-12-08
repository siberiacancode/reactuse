---
title: useMediaRecorder
description: Hook that records a media stream using the MediaRecorder api
category: browser
usage: low
type: hook
isTest: true
isDemo: true
lastModifiedTime: 1796750300000
---

# useMediaRecorder

Hook that records a media stream using the MediaRecorder api

## Demo

```tsx
import {
  useMediaControls,
  useMediaRecorder,
  useMediaStream,
  useObjectUrl,
  useStopwatch
} from '@siberiacancode/reactuse';
import { MicIcon, PauseIcon, PlayIcon, RotateCcwIcon, SquareIcon } from 'lucide-react';

const MAX_DURATION = 60;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const Demo = () => {
  const objectUrl = useObjectUrl();
  const mediaStream = useMediaStream({ constraints: { audio: true, video: false } });
  const mediaRecorder = useMediaRecorder({
    onStop: (blob) => {
      mediaStream.stop();
      objectUrl.set(blob);
    },
    onError: mediaStream.stop
  });
  const stopwatch = useStopwatch(0, (count) => {
    if (count < MAX_DURATION) return;
    stopwatch.pause();
    mediaRecorder.stop();
  });
  const audio = useMediaControls<HTMLAudioElement>(objectUrl.value ?? '');

  const recording = mediaRecorder.state === 'recording';
  const error = mediaStream.error ?? mediaRecorder.error;
  const duration = Number.isFinite(audio.duration) ? audio.duration : stopwatch.count;

  const onStart = async () => {
    const stream = await mediaStream.start();
    if (!stream) return;
    if (!mediaRecorder.start(stream)) return mediaStream.stop();

    objectUrl.revoke();
    stopwatch.reset();
    stopwatch.start();
  };

  const onStop = () => {
    stopwatch.pause();
    mediaRecorder.stop();
  };

  if (!mediaStream.supported || !mediaRecorder.supported) {
    return (
      <p>
        API not supported, make sure to check for compatibility with different browsers when using
        this{' '}
        <a
          href='https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder'
          rel='noreferrer'
          target='_blank'
        >
          API
        </a>
      </p>
    );
  }

  return (
    <section className='flex w-full max-w-sm flex-col items-center gap-5 p-4'>
      {recording && (
        <div className='flex flex-col items-center gap-5'>
          <div className='relative flex size-28 items-center justify-center'>
            <span className='bg-primary/15 absolute size-24 animate-ping rounded-full' />
            <div className='bg-primary text-primary-foreground relative flex size-20 items-center justify-center rounded-full'>
              <MicIcon className='size-8' />
            </div>
          </div>

          <div className='text-center'>
            <p className='text-foreground text-sm font-medium'>Recording voice</p>
            <p className='text-muted-foreground text-xs tabular-nums'>
              {formatTime(stopwatch.count)} / {formatTime(MAX_DURATION)}
            </p>
          </div>

          <button data-variant='secondary' type='button' onClick={onStop}>
            <SquareIcon className='size-4' />
            Stop recording
          </button>
        </div>
      )}

      {!recording && objectUrl.value && (
        <div className='flex w-full flex-col gap-3'>
          <audio ref={audio.ref} />

          <div className='bg-card border-border flex items-center gap-3 rounded-xl border p-3'>
            <button
              aria-label={audio.playing ? 'Pause recording' : 'Play recording'}
              className='rounded-full!'
              data-size='icon'
              type='button'
              onClick={() => audio.toggle()}
            >
              {audio.playing ? <PauseIcon className='size-4' /> : <PlayIcon className='size-4' />}
            </button>

            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='text-foreground text-xs font-medium'>Voice recording</span>
              <input
                aria-label='Recording position'
                className='accent-primary w-full'
                max={duration}
                min={0}
                step={0.1}
                type='range'
                value={audio.currentTime}
                onChange={(event) => audio.seek(Number(event.target.value))}
              />
            </div>

            <span className='text-muted-foreground text-xs tabular-nums'>
              {formatTime(audio.currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <button className='self-center' data-variant='ghost' type='button' onClick={onStart}>
            <RotateCcwIcon className='size-4' />
            Record again
          </button>
        </div>
      )}

      {!recording && !objectUrl.value && (
        <div className='flex flex-col items-center gap-3'>
          <button
            aria-label='Start recording'
            className='size-20 rounded-full!'
            disabled={mediaStream.loading}
            type='button'
            onClick={onStart}
          >
            <MicIcon className='size-7' />
          </button>
          <span className='text-muted-foreground text-xs'>
            Record a voice message · up to 1 minute
          </span>
        </div>
      )}

      {error && (
        <p className='text-destructive text-center text-xs' role='alert'>
          {error.message}
        </p>
      )}
    </section>
  );
};

export default Demo;
```

## Installation

### Library

```bash
npm install @siberiacancode/reactuse
```

### CLI

```bash
npx useverse@latest add useMediaRecorder
```

### Manual

Copy and paste the following code into your project.

```tsx
import { useEffect, useRef, useState } from 'react';

/** The use media recorder options type */
export interface UseMediaRecorderOptions extends MediaRecorderOptions {
  /** The number of milliseconds to record into each chunk */
  timeslice?: number;
  /** The callback fired for each recorded chunk */
  onDataAvailable?: (chunk: Blob) => void;
  /** The callback fired when recording fails */
  onError?: (error: Error) => void;
  /** The callback fired when recording starts */
  onStart?: () => void;
  /** The callback fired with the recorded blob once recording stops */
  onStop?: (blob: Blob) => void;
}

/** The use media recorder return type */
export interface UseMediaRecorderReturn {
  /** The last recording error */
  error: Error | null;
  /** The current recorder state */
  state: RecordingState;
  /** Whether the MediaRecorder api is supported */
  supported: boolean;
  /** The last recorded blob */
  value: Blob | null;
  /** Stop recording and discard the result */
  cancel: () => void;
  /** Pause recording */
  pause: () => void;
  /** Clear the recorded blob and error */
  reset: () => void;
  /** Resume recording */
  resume: () => void;
  /** Start recording the given stream */
  start: (stream: MediaStream) => boolean;
  /** Stop recording */
  stop: () => void;
}

/**
 * @name useMediaRecorder
 * @description - Hook that records a media stream using the MediaRecorder api
 * @category Browser
 * @usage low
 *
 * @browserapi MediaRecorder https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
 *
 * @param {string} [options.mimeType] The mime type of the recording
 * @param {number} [options.audioBitsPerSecond] The audio bit rate
 * @param {number} [options.videoBitsPerSecond] The video bit rate
 * @param {number} [options.bitsPerSecond] The overall bit rate
 * @param {number} [options.timeslice] The number of milliseconds to record into each chunk
 * @param {(chunk: Blob) => void} [options.onDataAvailable] The callback fired for each recorded chunk
 * @param {(error: Error) => void} [options.onError] The callback fired when recording fails
 * @param {() => void} [options.onStart] The callback fired when recording starts
 * @param {(blob: Blob) => void} [options.onStop] The callback fired with the recorded blob once recording stops
 * @returns {UseMediaRecorderReturn} An object containing the recorder state, value and controls
 *
 * @example
 * const { state, value, error, start, stop, pause, resume, cancel, reset } = useMediaRecorder();
 */
export const useMediaRecorder = (options: UseMediaRecorderOptions = {}): UseMediaRecorderReturn => {
  const supported =
    typeof window !== 'undefined' && 'MediaRecorder' in window && !!window.MediaRecorder;

  const [state, setState] = useState<RecordingState>('inactive');
  const [value, setValue] = useState<Blob | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const cleanup = () => {
    const recorder = recorderRef.current;
    if (!recorder) return;

    recorder.onstart = null;
    recorder.onpause = null;
    recorder.onresume = null;
    recorder.ondataavailable = null;
    recorder.onstop = null;
    recorder.onerror = null;

    if (recorder.state !== 'inactive') recorder.stop();
    recorderRef.current = null;
  };

  const onError = (error: Error) => {
    cleanup();
    setState('inactive');
    setError(error);
    optionsRef.current.onError?.(error);
  };

  const start = (stream: MediaStream) => {
    if (!supported || recorderRef.current) return false;

    const { mimeType, audioBitsPerSecond, videoBitsPerSecond, bitsPerSecond, timeslice } =
      optionsRef.current;
    const chunks: Blob[] = [];

    try {
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond,
        videoBitsPerSecond,
        bitsPerSecond
      });

      recorder.onstart = () => optionsRef.current.onStart?.();
      recorder.onpause = () => setState('paused');
      recorder.onresume = () => setState('recording');

      recorder.ondataavailable = (event) => {
        if (!event.data.size) return;
        chunks.push(event.data);
        optionsRef.current.onDataAvailable?.(event.data);
      };

      recorder.onerror = (event) => {
        const { error } = event as Event & { error?: DOMException };
        onError(error ?? new Error('MediaRecorder failed'));
      };

      recorder.onstop = () => {
        recorderRef.current = null;
        setState('inactive');

        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type });
        setValue(blob);
        optionsRef.current.onStop?.(blob);
      };

      recorderRef.current = recorder;
      recorder.start(timeslice);

      setValue(null);
      setError(null);
      setState('recording');

      return true;
    } catch (error) {
      onError(error as Error);
      return false;
    }
  };

  const stop = () => recorderRef.current?.stop();

  const pause = () => recorderRef.current?.pause();

  const resume = () => recorderRef.current?.resume();

  const cancel = () => {
    cleanup();
    setValue(null);
    setState('inactive');
  };

  const reset = () => {
    setValue(null);
    setError(null);
  };

  useEffect(() => cleanup, []);

  return {
    supported,
    state,
    value,
    error,
    start,
    stop,
    pause,
    resume,
    cancel,
    reset
  };
};
```

Update the import paths to match your project setup.

## Usage

```tsx
const { state, value, error, start, stop, pause, resume, cancel, reset } = useMediaRecorder();
```

## Type Declarations

```tsx
export interface UseMediaRecorderOptions extends MediaRecorderOptions {
  /** The number of milliseconds to record into each chunk */
  timeslice?: number;
  /** The callback fired for each recorded chunk */
  onDataAvailable?: (chunk: Blob) => void;
  /** The callback fired when recording fails */
  onError?: (error: Error) => void;
  /** The callback fired when recording starts */
  onStart?: () => void;
  /** The callback fired with the recorded blob once recording stops */
  onStop?: (blob: Blob) => void;
}

export interface UseMediaRecorderReturn {
  /** The last recording error */
  error: Error | null;
  /** The current recorder state */
  state: RecordingState;
  /** Whether the MediaRecorder api is supported */
  supported: boolean;
  /** The last recorded blob */
  value: Blob | null;
  /** Stop recording and discard the result */
  cancel: () => void;
  /** Pause recording */
  pause: () => void;
  /** Clear the recorded blob and error */
  reset: () => void;
  /** Resume recording */
  resume: () => void;
  /** Start recording the given stream */
  start: (stream: MediaStream) => boolean;
  /** Stop recording */
  stop: () => void;
}
```

## API

### Parameters

| Name                       | Type                     | Default | Note                                                           |
| -------------------------- | ------------------------ | ------- | -------------------------------------------------------------- |
| options.mimeType           | `string`                 | -       | The mime type of the recording                                 |
| options.audioBitsPerSecond | `number`                 | -       | The audio bit rate                                             |
| options.videoBitsPerSecond | `number`                 | -       | The video bit rate                                             |
| options.bitsPerSecond      | `number`                 | -       | The overall bit rate                                           |
| options.timeslice          | `number`                 | -       | The number of milliseconds to record into each chunk           |
| options.onDataAvailable    | `(chunk: Blob) => void`  | -       | The callback fired for each recorded chunk                     |
| options.onError            | `(error: Error) => void` | -       | The callback fired when recording fails                        |
| options.onStart            | `() => void`             | -       | The callback fired when recording starts                       |
| options.onStop             | `(blob: Blob) => void`   | -       | The callback fired with the recorded blob once recording stops |

### Returns

`UseMediaRecorderReturn` - An object containing the recorder state, value and controls
