'use client';
import {
  useInterval,
  useMediaControls,
  useMediaRecorder,
  useMediaStream,
  useObjectUrl,
  useUnmount
} from '@siberiacancode/reactuse';
import { MicIcon, PauseIcon, PlayIcon, RotateCcwIcon, SquareIcon } from 'lucide-react';
import { useRef, useState } from 'react';

import { cn } from '@/utils/lib';

const MAX_DURATION = 60;
const BARS_COUNT = 48;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const getWaveform = (samples: number[]) =>
  Array.from({ length: BARS_COUNT }, (_, index) => {
    const start = Math.floor((index / BARS_COUNT) * samples.length);
    const end = Math.ceil(((index + 1) / BARS_COUNT) * samples.length);

    return Math.max(0.08, ...samples.slice(start, end));
  });

const Demo = () => {
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const startedAtRef = useRef(0);
  const samplesRef = useRef<number[]>([]);
  const contextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const media = useMediaStream({
    constraints: { audio: true, video: false },
    onError: setError
  });

  const recorder = useMediaRecorder();
  const objectUrl = useObjectUrl();
  const audio = useMediaControls<HTMLAudioElement>(objectUrl.value ?? '');

  const recording = recorder.state === 'recording';

  const duration =
    (Number.isFinite(audio.duration) && audio.duration > 0 && audio.duration) || elapsed;

  const progress = (duration && audio.currentTime / duration) || 0;

  const cleanup = () => {
    analyserRef.current = null;

    if (contextRef.current) {
      void contextRef.current.close();
      contextRef.current = null;
    }

    media.stop();

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const stop = async () => {
    // The timer callback runs after this function has been initialized.
    // eslint-disable-next-line ts/no-use-before-define
    timer.pause();

    setStopping(true);
    setLevel(0);

    setElapsed(Math.min(MAX_DURATION, (performance.now() - startedAtRef.current) / 1000));

    try {
      const blob = await recorder.stop();

      if (blob?.size) {
        setWaveform(getWaveform(samplesRef.current));
        objectUrl.set(blob);
      }
    } finally {
      cleanup();
      setStopping(false);
    }
  };

  const timer = useInterval(
    () => {
      if (!startedAtRef.current) return;

      const seconds = (performance.now() - startedAtRef.current) / 1000;

      if (seconds >= MAX_DURATION) {
        void stop();
        return;
      }

      setElapsed(seconds);

      const analyser = analyserRef.current;
      if (!analyser) return;

      const samples = new Uint8Array(analyser.fftSize);

      analyser.getByteTimeDomainData(samples);

      const rms = Math.sqrt(
        samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length
      );

      const level = Math.min(1, rms * 5);

      samplesRef.current.push(level);
      setLevel(level);
    },
    50,
    { immediately: false }
  );

  const start = async () => {
    setError(null);

    const stream = await media.start();
    if (!stream) return;

    streamRef.current = stream;

    if (!recorder.start(stream)) {
      cleanup();
      return;
    }

    samplesRef.current = [];
    startedAtRef.current = performance.now();

    setElapsed(0);
    setLevel(0);
    setWaveform([]);

    if (typeof AudioContext !== 'undefined') {
      try {
        const context = new AudioContext();
        const analyser = context.createAnalyser();

        contextRef.current = context;

        analyser.fftSize = 256;
        context.createMediaStreamSource(stream).connect(analyser);

        analyserRef.current = analyser;

        void context.resume().catch(() => {});
      } catch {
        // Recording remains available without visualization.
      }
    }

    timer.resume();
  };

  const reset = () => {
    timer.pause();
    audio.pause();

    objectUrl.revoke();
    recorder.reset();

    startedAtRef.current = 0;
    samplesRef.current = [];

    setElapsed(0);
    setLevel(0);
    setWaveform([]);
    setError(null);
  };

  useUnmount(() => {
    timer.pause();
    cleanup();
  });

  if (!media.supported || !recorder.supported) {
    return (
      <p className='text-muted-foreground text-sm'>
        Audio recording is not supported in this browser.
      </p>
    );
  }

  return (
    <section className='flex w-full max-w-sm flex-col items-center gap-4 p-4'>
      {(recording || stopping || !objectUrl.value) && (
        <div className='flex flex-col items-center gap-2'>
          <div className='relative flex size-20 items-center justify-center'>
            {recording && !stopping && (
              <div
                aria-hidden='true'
                className='bg-foreground/10 pointer-events-none absolute size-12 rounded-full transition-transform duration-100'
                style={{ transform: `scale(${1 + level * 0.6})` }}
              />
            )}

            {recording && (
              <button
                aria-label='Stop recording'
                className='relative size-12! rounded-full! p-0!'
                data-size='icon'
                data-variant='outline'
                disabled={stopping}
                type='button'
                onClick={stop}
              >
                <SquareIcon className='size-5!' />
              </button>
            )}
            {!recording && (
              <button
                aria-label='Start recording'
                className='relative size-12! rounded-full! p-0!'
                data-size='icon'
                data-variant='outline'
                disabled={media.loading || stopping}
                type='button'
                onClick={start}
              >
                <MicIcon className='size-5!' />
              </button>
            )}
          </div>

          <span className='text-muted-foreground text-xs tabular-nums'>
            {stopping && 'Processing...'}
            {!stopping && recording && `${formatTime(elapsed)} / ${formatTime(MAX_DURATION)}`}
            {!stopping && !recording && 'Tap to record'}
          </span>
        </div>
      )}
      {!recording && !stopping && objectUrl.value && (
        <div className='bg-card border-border flex w-full items-center gap-3 rounded-xl border p-3'>
          {audio.playing && (
            <button
              aria-label='Pause'
              className='size-8! shrink-0 rounded-full! p-0!'
              data-size='icon'
              data-variant='outline'
              type='button'
              onClick={() => void audio.toggle().catch(setError)}
            >
              <PauseIcon className='size-4' fill='currentColor' />
            </button>
          )}
          {!audio.playing && (
            <button
              aria-label='Play'
              className='size-8! shrink-0 rounded-full! p-0!'
              data-size='icon'
              data-variant='outline'
              type='button'
              onClick={() => void audio.toggle().catch(setError)}
            >
              <PlayIcon className='size-4 translate-x-0.5' fill='currentColor' />
            </button>
          )}

          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <div className='relative flex h-7 w-full items-center gap-0.5'>
              {waveform.map((level, index) => (
                <span
                  key={index}
                  className={cn(
                    'min-w-0 flex-1 rounded-full transition-colors',
                    index / BARS_COUNT < progress && 'bg-foreground',
                    index / BARS_COUNT >= progress && 'bg-muted-foreground/30'
                  )}
                  style={{ height: `${level * 100}%` }}
                />
              ))}

              <input
                aria-label='Recording position'
                className='absolute inset-0 size-full cursor-pointer opacity-0'
                max={duration}
                min={0}
                step={0.01}
                type='range'
                value={audio.currentTime}
                onChange={(event) => audio.seek(Number(event.target.value))}
              />
            </div>

            <div className='text-muted-foreground flex justify-between text-xs tabular-nums'>
              <span>{formatTime(audio.currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <button
            aria-label='Reset recording'
            className='shrink-0 rounded-full!'
            data-size='icon-sm'
            data-variant='ghost'
            type='button'
            onClick={reset}
          >
            <RotateCcwIcon className='size-4' />
          </button>
        </div>
      )}

      <audio ref={audio.ref} />

      {(error || recorder.error) && (
        <p className='text-destructive text-center text-xs' role='alert'>
          {error?.message ?? recorder.error?.message}
        </p>
      )}
    </section>
  );
};

export default Demo;
