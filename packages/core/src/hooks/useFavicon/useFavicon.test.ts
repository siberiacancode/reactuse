import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useFavicon } from './useFavicon';

beforeEach(() => {
  const favicon = document.querySelector("link[rel*='icon']");
  if (favicon) favicon.remove();
});

it('Should use favicon', () => {
  const { result } = renderHook(useFavicon);

  expect(result.current.href).toBe(undefined);
  expect(result.current.set).toBeTypeOf('function');
});

it('Should use favicon on server side', () => {
  const { result } = renderHookServer(useFavicon);

  expect(result.current.href).toBe(undefined);
  expect(result.current.set).toBeTypeOf('function');
});

it('Should set initial favicon', () => {
  const { result } = renderHook(() =>
    useFavicon('https://siberiacancode.github.io/reactuse/favicon.ico')
  );

  const favicon = document.querySelector<HTMLLinkElement>("link[rel*='icon']")!;
  expect(favicon).toBeInstanceOf(HTMLLinkElement);
  expect(favicon.href).toBe('https://siberiacancode.github.io/reactuse/favicon.ico');
  expect(favicon.rel).toBe('icon');
  expect(favicon.type).toBe('image/ico');
  expect(result.current.href).toBe('https://siberiacancode.github.io/reactuse/favicon.ico');
});

it('Should apply existing favicon', () => {
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = 'https://siberiacancode.github.io/reactuse/favicon.ico';
  link.type = 'image/ico';
  document.head.appendChild(link);

  const { result } = renderHook(useFavicon);

  expect(result.current.href).toBe('https://siberiacancode.github.io/reactuse/favicon.ico');
});

it('Should use initial favicon over existing favicon', () => {
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = 'https://siberiacancode.github.io/reactuse/favicon.ico';
  link.type = 'image/ico';
  document.head.appendChild(link);

  const { result } = renderHook(() =>
    useFavicon('https://siberiacancode.github.io/reactuse/favicon.png')
  );

  expect(document.head.querySelectorAll("link[rel*='icon']")).toHaveLength(1);
  expect(link.href).toBe('https://siberiacancode.github.io/reactuse/favicon.png');
  expect(link.type).toBe('image/png');
  expect(result.current.href).toBe('https://siberiacancode.github.io/reactuse/favicon.png');
});

it('Should set the new favicon', () => {
  const { result } = renderHook(useFavicon);

  act(() => result.current.set('https://siberiacancode.github.io/reactuse/favicon.png'));

  const favicon = document.querySelector<HTMLLinkElement>("link[rel*='icon']")!;
  expect(favicon).toBeInstanceOf(HTMLLinkElement);
  expect(favicon.href).toBe('https://siberiacancode.github.io/reactuse/favicon.png');
  expect(favicon.type).toBe('image/png');
  expect(result.current.href).toBe('https://siberiacancode.github.io/reactuse/favicon.png');

  act(() => result.current.set('https://siberiacancode.github.io/reactuse/favicon.ico'));

  expect(document.head.querySelectorAll("link[rel*='icon']")).toHaveLength(1);
  expect(favicon.href).toBe('https://siberiacancode.github.io/reactuse/favicon.ico');
  expect(favicon.type).toBe('image/ico');
  expect(result.current.href).toBe('https://siberiacancode.github.io/reactuse/favicon.ico');
});
