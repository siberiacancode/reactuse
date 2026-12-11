import { act, renderHook, waitFor } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useDocumentTitle } from './useDocumentTitle';

beforeEach(() => {
  document.title = 'default title';
});

it('Should use document title', () => {
  const { result } = renderHook(useDocumentTitle);

  expect(result.current.value).toBe('default title');
  expect(result.current.set).toBeTypeOf('function');
});

it('Should use document title on server side', () => {
  const { result } = renderHookServer(useDocumentTitle);

  expect(result.current.value).toBe('');
  expect(result.current.set).toBeTypeOf('function');
});

it('Should set initial title', () => {
  const { result } = renderHook(() => useDocumentTitle('title'));

  expect(document.title).toBe('title');
  expect(result.current.value).toBe('title');
});

it('Should set new title', async () => {
  const { result } = renderHook(useDocumentTitle);

  act(() => result.current.set('new title'));

  expect(document.title).toBe('new title');
  await waitFor(() => expect(result.current.value).toBe('new title'));
});

it('Should trim document title', async () => {
  const { result } = renderHook(useDocumentTitle);

  act(() => result.current.set('  new title  '));

  expect(document.title).toBe('new title');
  await waitFor(() => expect(result.current.value).toBe('new title'));
});

['', '   '].forEach((value) => {
  it(`Should ignore empty document title "${value}"`, () => {
    const { result } = renderHook(useDocumentTitle);

    act(() => result.current.set(value));

    expect(document.title).toBe('default title');
    expect(result.current.value).toBe('default title');
  });
});

it('Should observe title changes', async () => {
  const { result } = renderHook(useDocumentTitle);

  act(() => {
    document.title = 'changed externally';
  });

  await waitFor(() => expect(result.current.value).toBe('changed externally'));
});

it('Should trim document title changed externally', async () => {
  const { result } = renderHook(useDocumentTitle);

  act(() => {
    document.title = '\u00A0external title\u00A0';
  });

  await waitFor(() => {
    expect(document.title).toBe('external title');
    expect(result.current.value).toBe('external title');
  });
});

it('Should restore previous title on unmount', async () => {
  const { result, unmount } = renderHook(() => useDocumentTitle('title', { restore: true }));

  act(() => result.current.set('new title'));
  await waitFor(() => expect(result.current.value).toBe('new title'));

  unmount();

  expect(document.title).toBe('default title');
});

[undefined, { restore: false }].forEach((options) => {
  it(`Should preserve document title on unmount with ${JSON.stringify(options)} options`, async () => {
    const { result, unmount } = renderHook(() => useDocumentTitle('title', options));

    act(() => result.current.set('new title'));
    await waitFor(() => expect(result.current.value).toBe('new title'));

    unmount();

    expect(document.title).toBe('new title');
  });
});

it('Should disconnect on unmount', () => {
  const disconnectSpy = vi.spyOn(MutationObserver.prototype, 'disconnect');
  const { unmount } = renderHook(() => useDocumentTitle('title'));

  unmount();

  expect(disconnectSpy).toHaveBeenCalledOnce();
});
