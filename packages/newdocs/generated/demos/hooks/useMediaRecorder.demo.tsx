'use client';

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
