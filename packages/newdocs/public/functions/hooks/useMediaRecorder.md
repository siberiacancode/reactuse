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
import type { MouseEvent } from 'react';

import {
  useMediaControls,
  useMediaRecorder,
  useMediaStream,
  useObjectUrl,
  useRaf,
  useStopwatch,
  useUnmount
} from '@siberiacancode/reactuse';
import {
  CheckCheckIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  SquareIcon
} from 'lucide-react';
import { useRef, useState } from 'react';

import { cn } from '@/utils/lib';

const MAX_DURATION = 60;
const BARS_COUNT = 48;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const formatSize = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const getBars = async (blob: Blob): Promise<number[]> => {
  const context = new AudioContext();

  try {
    const buffer = await context.decodeAudioData(await blob.arrayBuffer());
    const samples = buffer.getChannelData(0);

    const bars = Array.from({ length: BARS_COUNT }, (_, index) => {
      const start = Math.floor((index * samples.length) / BARS_COUNT);
      const end = Math.floor(((index + 1) * samples.length) / BARS_COUNT);

      let energy = 0;

      for (let i = start; i < end; i++) {
        energy += samples[i] ** 2;
      }

      return Math.sqrt(energy / Math.max(1, end - start));
    });

    const max = Math.max(...bars) || 1;

    return bars.map((bar) => bar / max);
  } finally {
    await context.close();
  }
};

const Demo = () => {
  const ringRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<AudioContext>(null);
  const analyserRef = useRef<AnalyserNode>(null);

  const [bars, setBars] = useState<number[]>([]);
  const [sentAt, setSentAt] = useState('');

  const stopVisualization = () => {
    if (contextRef.current) void contextRef.current.close();
    contextRef.current = null;
    analyserRef.current = null;
  };

  const startVisualization = (stream: MediaStream) => {
    if (typeof AudioContext === 'undefined') return;

    try {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      contextRef.current = context;
      analyserRef.current = analyser;
    } catch {
      stopVisualization();
    }
  };

  const objectUrl = useObjectUrl();
  const mediaStream = useMediaStream({
    constraints: { audio: true, video: false }
  });
  const mediaRecorder = useMediaRecorder({
    onStop: (blob) => {
      stopVisualization();
      mediaStream.stop();

      getBars(blob)
        .then(setBars)
        .catch(() => {
          setBars(Array.from({ length: BARS_COUNT }).fill(0) as number[]);
        });

      setSentAt(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      );

      objectUrl.set(blob);
    },
    onError: () => {
      stopVisualization();
      mediaStream.stop();
    }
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
  const progress = duration ? audio.currentTime / duration : 0;

  useRaf(
    () => {
      const analyser = analyserRef.current;
      if (!analyser) return;

      const samples = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(samples);

      let energy = 0;
      for (const sample of samples) energy += ((sample - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(energy / samples.length) * 5);

      if (ringRef.current) ringRef.current.style.transform = `scale(${1 + level * 0.6})`;
    },
    { enabled: recording }
  );

  useUnmount(stopVisualization);

  const onStart = async () => {
    const stream = await mediaStream.start();
    if (!stream) return;
    if (!mediaRecorder.start(stream)) return mediaStream.stop();

    stopwatch.reset();
    stopwatch.start();
    startVisualization(stream);
  };

  const onStop = () => {
    stopwatch.pause();
    mediaRecorder.stop();
  };

  const onReset = () => {
    audio.pause();
    objectUrl.revoke();
    mediaRecorder.reset();
  };

  const onSeek = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    audio.seek(((event.clientX - rect.left) / rect.width) * duration);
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
    <section className='flex w-full max-w-sm flex-col items-center gap-3 p-8'>
      {!objectUrl.value && (
        <div className='flex flex-col items-center gap-3'>
          <div className='relative flex size-20 items-center justify-center'>
            {recording && (
              <div
                ref={ringRef}
                className='bg-destructive/20 absolute inset-2 rounded-full transition-transform duration-100'
              />
            )}

            {!recording && (
              <button
                aria-label='Start recording'
                className='relative size-14! rounded-full!'
                data-variant='outline'
                disabled={mediaStream.loading}
                type='button'
                onClick={onStart}
              >
                <MicIcon className='text-foreground size-6' />
              </button>
            )}

            {recording && (
              <button
                aria-label='Stop recording'
                className='relative size-14! rounded-full!'
                data-variant='destructive'
                type='button'
                onClick={onStop}
              >
                <SquareIcon className='size-5' fill='currentColor' />
              </button>
            )}
          </div>

          <span className='text-muted-foreground text-xs tabular-nums'>
            {recording
              ? `${formatTime(stopwatch.count)} / ${formatTime(MAX_DURATION)}`
              : 'Record a voice message'}
          </span>
        </div>
      )}

      {objectUrl.value && (
        <div className='border-border flex w-full items-center gap-3 rounded-full border py-2 pr-3 pl-2'>
          <audio ref={audio.ref} />

          <button
            aria-label={audio.playing ? 'Pause recording' : 'Play recording'}
            className='size-11! shrink-0 rounded-full!'
            type='button'
            onClick={() => audio.toggle()}
          >
            {audio.playing ? (
              <PauseIcon className='size-5' fill='currentColor' />
            ) : (
              <PlayIcon className='size-5 translate-x-0.5' fill='currentColor' />
            )}
          </button>

          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <div
              aria-label='Recording position'
              aria-valuemax={duration}
              aria-valuemin={0}
              aria-valuenow={audio.currentTime}
              className='flex h-6 w-full cursor-pointer items-center gap-[2px]'
              role='slider'
              onClick={onSeek}
            >
              {bars.map((bar, index) => (
                <span
                  key={index}
                  className={cn(
                    'bg-foreground min-w-0 flex-1 rounded-full',
                    index / bars.length >= progress && 'opacity-30'
                  )}
                  style={{ height: `${Math.max(bar, 0.12) * 100}%` }}
                />
              ))}
            </div>

            <div className='text-muted-foreground flex items-center justify-between text-[11px] tabular-nums'>
              <span>
                {formatTime(audio.playing ? audio.currentTime : duration)}
                {mediaRecorder.value && `, ${formatSize(mediaRecorder.value.size)}`}
              </span>
              <span className='flex items-center gap-1'>
                {sentAt}
                <CheckCheckIcon className='size-3.5' />
              </span>
            </div>
          </div>

          <button
            aria-label='Record again'
            className='shrink-0 rounded-full!'
            data-size='icon'
            data-variant='ghost'
            type='button'
            onClick={onReset}
          >
            <RotateCcwIcon className='size-4' />
          </button>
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
