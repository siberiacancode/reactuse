---
title: useMediaRecorder
description: a caller-owned MediaStream using the browser MediaRecorder API.
category: browser
usage: low
type: hook
isTest: true
isDemo: true
lastModifiedTime: 1796460998354
---

# useMediaRecorder

a caller-owned MediaStream using the browser MediaRecorder API.

## Demo

```tsx
import { useMediaStream } from '@siberiacancode/reactuse';
import { MicIcon, PauseIcon, PlayIcon, RotateCcwIcon, SquareIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useMediaRecorder } from './useMediaRecorder';

const MAX_DURATION = 60;
const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const Demo = () => {
  const [requestError, setRequestError] = useState<Error | null>(null);
  const media = useMediaStream({
    constraints: { audio: true, video: false },
    onError: setRequestError
  });
  const recorder = useMediaRecorder();
  const [elapsed, setElapsed] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string>();

  const audioRef = useRef<HTMLAudioElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<AudioContext>(null);
  const frameRef = useRef<number>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);
  const startedAtRef = useRef(0);
  const streamRef = useRef<MediaStream>(null);

  const recording = recorder.state === 'recording';

  const stopVisualization = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    if (contextRef.current) void contextRef.current.close();
    contextRef.current = null;
    if (ringRef.current) ringRef.current.style.transform = 'scale(1)';
  };

  const stop = () => {
    if (timerRef.current !== null) clearInterval(timerRef.current);
    timerRef.current = null;
    setElapsed(Math.min(MAX_DURATION, (performance.now() - startedAtRef.current) / 1000));
    stopVisualization();
    recorder.stop();
    media.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startVisualization = (stream: MediaStream) => {
    if (typeof AudioContext === 'undefined') return;
    try {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      contextRef.current = context;
      const samples = new Uint8Array(analyser.frequencyBinCount);

      const update = () => {
        analyser.getByteTimeDomainData(samples);
        let energy = 0;
        for (const sample of samples) energy += ((sample - 128) / 128) ** 2;
        const level = Math.min(1, Math.sqrt(energy / samples.length) * 5);
        if (ringRef.current) ringRef.current.style.transform = `scale(${1 + level * 0.35})`;
        frameRef.current = requestAnimationFrame(update);
      };
      update();
    } catch {
      stopVisualization();
    }
  };

  const start = async () => {
    setRequestError(null);
    const stream = await media.start();
    if (!stream) return;
    if (!recorder.start(stream)) {
      media.stop();
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    streamRef.current = stream;

    setCurrentTime(0);
    setPlaying(false);
    setElapsed(0);
    setAudioUrl(undefined);
    startedAtRef.current = performance.now();
    startVisualization(stream);
    timerRef.current = setInterval(() => {
      const seconds = (performance.now() - startedAtRef.current) / 1000;
      if (seconds >= MAX_DURATION) {
        stop();
        return;
      }
      setElapsed(seconds);
    }, 100);
  };

  useEffect(() => {
    if (!recorder.blob) return;
    const url = URL.createObjectURL(recorder.blob);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recorder.blob]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearInterval(timerRef.current);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      if (contextRef.current) void contextRef.current.close();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) await audio.play();
    else audio.pause();
  };

  if (!media.supported || !recorder.supported) {
    return (
      <p className='text-muted-foreground text-sm'>
        Audio recording is not supported in this browser.
      </p>
    );
  }

  return (
    <section className='flex w-full max-w-sm flex-col items-center gap-5 p-4'>
      {recording ? (
        <div className='flex flex-col items-center gap-5'>
          <div className='relative flex size-28 items-center justify-center'>
            <div
              ref={ringRef}
              className='bg-primary/15 absolute size-24 rounded-full transition-transform duration-100'
            />
            <div className='bg-primary relative flex size-20 items-center justify-center rounded-full text-primary-foreground'>
              <MicIcon className='size-8' />
            </div>
          </div>
          <div className='text-center'>
            <p className='text-foreground text-sm font-medium'>Recording voice</p>
            <p className='text-muted-foreground text-xs tabular-nums'>
              {formatTime(elapsed)} / {formatTime(MAX_DURATION)}
            </p>
          </div>
          <button data-variant='secondary' type='button' onClick={stop}>
            <SquareIcon className='size-4' />
            Stop recording
          </button>
        </div>
      ) : audioUrl ? (
        <div className='flex w-full flex-col gap-3'>
          <div className='bg-card border-border flex items-center gap-3 rounded-xl border p-3'>
            <button
              aria-label={playing ? 'Pause recording' : 'Play recording'}
              className='rounded-full!'
              data-size='icon'
              type='button'
              onClick={togglePlayback}
            >
              {playing ? <PauseIcon className='size-4' /> : <PlayIcon className='size-4' />}
            </button>
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='text-foreground text-xs font-medium'>Voice recording</span>
              <input
                aria-label='Recording position'
                className='accent-primary w-full'
                max={elapsed}
                min={0}
                step={0.1}
                type='range'
                value={currentTime}
                onChange={(event) => {
                  const time = Number(event.target.value);
                  if (audioRef.current) audioRef.current.currentTime = time;
                  setCurrentTime(time);
                }}
              />
            </div>
            <span className='text-muted-foreground text-xs tabular-nums'>
              {formatTime(currentTime)} / {formatTime(elapsed)}
            </span>
          </div>
          <button className='self-center' data-variant='ghost' type='button' onClick={start}>
            <RotateCcwIcon className='size-4' />
            Record again
          </button>
          <audio
            ref={audioRef}
            src={audioUrl}
            onEnded={() => setPlaying(false)}
            onPause={() => setPlaying(false)}
            onPlay={() => setPlaying(true)}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          />
        </div>
      ) : (
        <div className='flex flex-col items-center gap-3'>
          <button
            aria-label='Start recording'
            className='size-20 rounded-full!'
            data-variant='default'
            disabled={media.loading}
            type='button'
            onClick={start}
          >
            <MicIcon className='size-7' />
          </button>
          <span className='text-muted-foreground text-xs'>
            Record a voice message ? up to 1 minute
          </span>
        </div>
      )}

      {(requestError || recorder.error) && (
        <p className='text-destructive text-center text-xs' role='alert'>
          {requestError?.message ?? recorder.error?.message}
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

/** Options for recording an existing MediaStream. */
export interface UseMediaRecorderOptions extends MediaRecorderOptions {
  /** Milliseconds between dataavailable events. Omit to collect at the end. */
  timeslice?: number;
  onStart?: () => void;
  onStop?: (blob: Blob) => void;
  onDataAvailable?: (blob: Blob) => void;
  onError?: (error: Error) => void;
}

export interface UseMediaRecorderReturn {
  /** Whether MediaRecorder exists in this browser. */
  supported: boolean;
  /** Native MediaRecorder state. */
  state: RecordingState;
  /** Last finished recording (null until the first successful stop). */
  blob: Blob | null;
  error: Error | null;
  /** Start recording the caller-owned stream. Returns false when it cannot start. */
  start: (stream: MediaStream) => boolean;
  /** Finalize the recording. The completed blob arrives via onStop and state. */
  stop: () => void;
  /** Stop and discard the current recording. */
  cancel: () => void;
  pause: () => void;
  resume: () => void;
  /** Remove the last finished recording and error. */
  reset: () => void;
}

/**
 * @name useMediaRecorder
 * @description Records a caller-owned MediaStream using the browser MediaRecorder API.
 * @category Browser
 * @usage low
 * @browserapi MediaRecorder https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
 *
 * @example
 * const recorder = useMediaRecorder({ onStop: (blob) => console.log(blob) });
 * const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
 * recorder.start(stream);
 */
export const useMediaRecorder = (options: UseMediaRecorderOptions = {}): UseMediaRecorderReturn => {
  const supported = typeof MediaRecorder !== 'undefined';
  const [state, setState] = useState<RecordingState>('inactive');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const optionsRef = useRef(options);
  const discardRef = useRef(false);
  const mountedRef = useRef(true);
  optionsRef.current = options;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstart = null;
        recorder.onpause = null;
        recorder.onresume = null;
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorderRef.current = null;
      }
      // We do NOT stop stream tracks: the stream belongs to the caller.
    };
  }, []);

  const fail = (cause: unknown) => {
    const nextError = cause instanceof Error ? cause : new Error(String(cause));
    if (mountedRef.current) setError(nextError);
    optionsRef.current.onError?.(nextError);
  };

  const start = (stream: MediaStream): boolean => {
    if (!supported) {
      fail(new Error('MediaRecorder is not supported'));
      return false;
    }
    if (recorderRef.current?.state !== 'inactive' && recorderRef.current) return false;
    if (!stream.active || stream.getTracks().length === 0) {
      fail(new Error('An active MediaStream is required'));
      return false;
    }

    try {
      const { mimeType, audioBitsPerSecond, videoBitsPerSecond, bitsPerSecond } =
        optionsRef.current;
      if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) {
        throw new Error(`Unsupported recording MIME type: ${mimeType}`);
      }
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        ...(audioBitsPerSecond ? { audioBitsPerSecond } : {}),
        ...(videoBitsPerSecond ? { videoBitsPerSecond } : {}),
        ...(bitsPerSecond ? { bitsPerSecond } : {})
      });
      const chunks: Blob[] = [];
      discardRef.current = false;
      recorderRef.current = recorder;
      setBlob(null);
      setError(null);

      recorder.onstart = () => {
        if (mountedRef.current) setState('recording');
        optionsRef.current.onStart?.();
      };
      recorder.onpause = () => {
        if (mountedRef.current) setState('paused');
      };
      recorder.onresume = () => {
        if (mountedRef.current) setState('recording');
      };
      recorder.ondataavailable = (event: BlobEvent) => {
        if (discardRef.current || event.data.size === 0) return;
        chunks.push(event.data);
        optionsRef.current.onDataAvailable?.(event.data);
      };
      recorder.onerror = (event: Event) => {
        const recorderEvent = event as Event & { error?: DOMException };
        fail(recorderEvent.error ?? new Error('MediaRecorder failed'));
      };
      recorder.onstop = () => {
        if (mountedRef.current) setState('inactive');
        if (recorderRef.current === recorder) recorderRef.current = null;
        if (discardRef.current) return;
        const result = new Blob(chunks, {
          type: recorder.mimeType || chunks[0]?.type || 'application/octet-stream'
        });
        if (mountedRef.current) setBlob(result);
        optionsRef.current.onStop?.(result);
      };

      recorder.start(optionsRef.current.timeslice);
      // Native state changes synchronously; onstart may arrive on a later task.
      setState('recording');
      return true;
    } catch (cause) {
      recorderRef.current = null;
      setState('inactive');
      fail(cause);
      return false;
    }
  };

  const stop = () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };
  const cancel = () => {
    discardRef.current = true;
    stop();
    setBlob(null);
    setState('inactive');
  };
  const pause = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.pause();
  };
  const resume = () => {
    if (recorderRef.current?.state === 'paused') recorderRef.current.resume();
  };
  const reset = () => {
    setBlob(null);
    setError(null);
  };

  return { supported, state, blob, error, start, stop, cancel, pause, resume, reset };
};
```

Update the import paths to match your project setup.

## Usage

```tsx
const recorder = useMediaRecorder({ onStop: (blob) => console.log(blob) });
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
recorder.start(stream);
```

## Type Declarations

```tsx
export interface UseMediaRecorderOptions extends MediaRecorderOptions {
  /** Milliseconds between dataavailable events. Omit to collect at the end. */
  timeslice?: number;
  onStart?: () => void;
  onStop?: (blob: Blob) => void;
  onDataAvailable?: (blob: Blob) => void;
  onError?: (error: Error) => void;
}

export interface UseMediaRecorderReturn {
  /** Whether MediaRecorder exists in this browser. */
  supported: boolean;
  /** Native MediaRecorder state. */
  state: RecordingState;
  /** Last finished recording (null until the first successful stop). */
  blob: Blob | null;
  error: Error | null;
  /** Start recording the caller-owned stream. Returns false when it cannot start. */
  start: (stream: MediaStream) => boolean;
  /** Finalize the recording. The completed blob arrives via onStop and state. */
  stop: () => void;
  /** Stop and discard the current recording. */
  cancel: () => void;
  pause: () => void;
  resume: () => void;
  /** Remove the last finished recording and error. */
  reset: () => void;
}
```
