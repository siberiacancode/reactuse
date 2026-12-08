---
title: useObjectUrl
description: Hook that creates and revokes an object URL for a Blob or MediaSource
category: browser
usage: low
type: hook
isTest: true
isDemo: true
lastModifiedTime: 1775226876000
---

# useObjectUrl

Hook that creates and revokes an object URL for a Blob or MediaSource

## Demo

```tsx
import { useObjectUrl } from '@siberiacancode/reactuse';
import { DownloadIcon, RefreshCwIcon, SparklesIcon } from 'lucide-react';
import { useRef, useState } from 'react';

const PALETTES = [
  ['#0f172a', '#1e293b', '#475569', '#94a3b8', '#cbd5e1'],
  ['#7c2d12', '#c2410c', '#f97316', '#fdba74', '#fff7ed'],
  ['#064e3b', '#047857', '#10b981', '#6ee7b7', '#ecfdf5'],
  ['#1e1b4b', '#4338ca', '#818cf8', '#c7d2fe', '#eef2ff'],
  ['#831843', '#be185d', '#ec4899', '#f9a8d4', '#fdf2f8']
] as const;

const COLS = 32;
const ROWS = 20;
const CELL = 16;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;

const random = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

const Demo = () => {
  const objectUrl = useObjectUrl();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [palette, setPalette] = useState<(typeof PALETTES)[number]>(PALETTES[0]);

  const generate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const nextPalette = random(PALETTES);

    setPalette(nextPalette);
    context.clearRect(0, 0, WIDTH, HEIGHT);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        context.fillStyle = random(nextPalette);
        context.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }

    canvas.toBlob((blob) => {
      if (blob) objectUrl.set(blob);
    }, 'image/png');
  };

  return (
    <section className='flex w-full max-w-md flex-col items-center gap-4 p-4'>
      <canvas ref={canvasRef} className='hidden' height={HEIGHT} width={WIDTH} />

      {!objectUrl.value && (
        <div className='bg-card flex aspect-[8/5] w-full flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center'>
          <div className='bg-muted flex size-14 items-center justify-center rounded-full'>
            <SparklesIcon className='text-foreground size-7' />
          </div>

          <div className='flex flex-col gap-1'>
            <h2 className='text-foreground text-lg font-semibold'>Pixel art generator</h2>
            <p className='text-muted-foreground max-w-xs text-xs'>
              Generate a unique pixel pattern and download it as an image.
            </p>
          </div>

          <button type='button' onClick={generate}>
            <SparklesIcon className='size-4' />
            Generate
          </button>
        </div>
      )}

      {objectUrl.value && (
        <div className='relative aspect-[8/5] w-full overflow-hidden rounded-2xl'>
          <img
            alt='Generated pixel art'
            className='size-full object-cover'
            src={objectUrl.value}
            style={{ imageRendering: 'pixelated' }}
          />

          <div className='absolute top-3 right-3 flex gap-2'>
            <a
              className='inline-flex h-8 items-center gap-1.5 rounded-full bg-black/60 px-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/80'
              download='pixel-art.png'
              href={objectUrl.value}
            >
              <DownloadIcon className='size-4' />
              Download
            </a>

            <button
              aria-label='Regenerate'
              className='rounded-full! bg-black/60 text-white backdrop-blur-sm hover:bg-black/80!'
              data-size='icon'
              data-variant='unstyled'
              type='button'
              onClick={generate}
            >
              <RefreshCwIcon className='size-4' />
            </button>
          </div>

          <div className='absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/45 px-3 py-2 backdrop-blur-sm'>
            {palette.map((color) => (
              <span
                key={color}
                className='size-3 rounded-full border border-white/30'
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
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
npx useverse@latest add useObjectUrl
```

### Manual

Copy and paste the following code into your project.

```tsx
import { useState } from 'react';

/** The use object url return type */
export interface UseObjectUrlReturn {
  /** Current object URL */
  value?: string;
  /** Revokes the object URL */
  revoke: () => void;
  /** Creates the object URL */
  set: (object: Blob | MediaSource) => void;
}

/**
 * @name useObjectUrl
 * @description - Hook that creates and revokes an object URL for a Blob or MediaSource
 * @category Browser
 * @usage low
 *
 * @browserapi URL.createObjectURL https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL
 *
 * @param {Blob | MediaSource} object The object to represent as a URL
 * @returns {UseObjectUrlReturn} An object with the current object URL
 *
 * @example
 * const { value } = useObjectUrl(blob);
 */
export const useObjectUrl = <Value extends Blob | MediaSource | undefined>(
  object?: Value
): UseObjectUrlReturn => {
  const [value, setValue] = useState(() => {
    if (!object) return undefined;
    return URL.createObjectURL(object);
  });

  const revoke = () => {
    if (!value) return;
    URL.revokeObjectURL(value);
    setValue(undefined);
  };

  const set = (object: Blob | MediaSource) => {
    if (value) URL.revokeObjectURL(value);
    setValue(URL.createObjectURL(object));
  };

  return { value, revoke, set };
};
```

Update the import paths to match your project setup.

## Usage

```tsx
const { value } = useObjectUrl(blob);
```

## Type Declarations

```tsx
export interface UseObjectUrlReturn {
  /** Current object URL */
  value?: string;
  /** Revokes the object URL */
  revoke: () => void;
  /** Creates the object URL */
  set: (object: Blob | MediaSource) => void;
}
```

## API

### Parameters

| Name   | Type                  | Default | Note                             |
| ------ | --------------------- | ------- | -------------------------------- |
| object | `Blob \| MediaSource` | -       | The object to represent as a URL |

### Returns

`UseObjectUrlReturn` - An object with the current object URL
