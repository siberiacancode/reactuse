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
