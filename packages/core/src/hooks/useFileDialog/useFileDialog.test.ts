import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useFileDialog } from './useFileDialog';

const createFileList = (files: File[]): FileList =>
  Object.assign(files, {
    item: (index: number) => files[index] ?? null,
    length: files.length
  }) as unknown as FileList;

const files = createFileList([new File(['content'], 'test.txt', { type: 'text/plain' })]);

it('Should use file dialog', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');
  const { result } = renderHook(useFileDialog);

  expect(documentCreateSpy).toHaveBeenCalledWith('input');
  expect(result.current.value).toBeNull();
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.reset).toBeTypeOf('function');
});

it('Should use file dialog on server side', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');
  const { result } = renderHookServer(useFileDialog);

  expect(documentCreateSpy).not.toHaveBeenCalledWith('input');
  expect(result.current.value).toBeNull();
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.reset).toBeTypeOf('function');

  expect(() => result.current.open()).not.toThrow();
  expect(() => result.current.reset()).not.toThrow();
  expect(result.current.value).toBeNull();
});

it('Should open file dialog', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(useFileDialog);

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;
  const clickSpy = vi.spyOn(input, 'click');

  act(result.current.open);

  expect(clickSpy).toHaveBeenCalledOnce();
  expect(input.type).toBe('file');
  expect(input.accept).toBe('*');
  expect(input.multiple).toBeTruthy();
  expect(input).not.toHaveProperty('capture');
});

it('Should open file dialog with callback', () => {
  const callback = vi.fn();
  const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click');
  const { result } = renderHook(() => useFileDialog(callback));

  act(result.current.open);

  expect(clickSpy).toHaveBeenCalledOnce();
  expect(callback).not.toHaveBeenCalled();
});

it('Should open file dialog with options', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() =>
    useFileDialog({ accept: 'image/*', multiple: false, capture: 'environment' })
  );

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  act(result.current.open);

  expect(input.accept).toBe('image/*');
  expect(input.multiple).toBeFalsy();
  expect(input.capture).toBe('environment');
});

it('Should handle callback with options', () => {
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() => useFileDialog(callback, { accept: '.txt', reset: true }));

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  act(result.current.open);

  expect(input.accept).toBe('.txt');
  expect(callback).toHaveBeenCalledExactlyOnceWith(null);
});

it('Should open with params and override base options', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() =>
    useFileDialog({ accept: 'image/*', multiple: true, capture: 'environment' })
  );

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  act(() => result.current.open({ accept: 'video/*', multiple: false, capture: 'user' }));

  expect(input.accept).toBe('video/*');
  expect(input.multiple).toBeFalsy();
  expect(input.capture).toBe('user');
});

it('Should update value after input change', () => {
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() => useFileDialog(callback));

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));

  expect(result.current.value).toBe(files);
  expect(callback).toHaveBeenCalledExactlyOnceWith(files);
});

it('Should update value without callback', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(useFileDialog);

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));

  expect(result.current.value).toBe(files);
});

it('Should update files on next change', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(useFileDialog);
  const nextFiles = createFileList([new File(['next'], 'next.txt', { type: 'text/plain' })]);

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  expect(result.current.value).toBe(files);

  Object.defineProperty(input, 'files', { value: nextFiles, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  expect(result.current.value).toBe(nextFiles);
});

it('Should reset files before opening', () => {
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() => useFileDialog(callback));

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  expect(result.current.value).toBe(files);

  callback.mockClear();
  const clickSpy = vi.spyOn(input, 'click');
  act(() => result.current.open({ reset: true }));

  expect(result.current.value).toBeNull();
  expect(callback).toHaveBeenCalledExactlyOnceWith(null);
  expect(callback).toHaveBeenCalledBefore(clickSpy);
  expect(clickSpy).toHaveBeenCalledOnce();
});

it('Should preserve files when reset is disabled', () => {
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() => useFileDialog(callback, { reset: true }));

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  act(() => result.current.open({ reset: false }));

  expect(result.current.value).toBe(files);
  expect(callback).toHaveBeenCalledExactlyOnceWith(files);
});

it('Should reset files', () => {
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result } = renderHook(() => useFileDialog(callback));

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;
  const valueSpy = vi.spyOn(input, 'value', 'set');

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  expect(result.current.value).toBe(files);

  act(result.current.reset);

  expect(result.current.value).toBeNull();
  expect(valueSpy).toHaveBeenCalledExactlyOnceWith('');
  expect(callback).toHaveBeenLastCalledWith(null);
});

it('Should use latest callback', () => {
  const initialCallback = vi.fn();
  const callback = vi.fn();
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result, rerender } = renderHook((currentCallback) => useFileDialog(currentCallback), {
    initialProps: initialCallback
  });

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  rerender(callback);

  Object.defineProperty(input, 'files', { value: files, configurable: true });

  act(() => input.dispatchEvent(new Event('change')));
  expect(callback).toHaveBeenCalledExactlyOnceWith(files);

  act(result.current.reset);
  expect(callback).toHaveBeenCalledTimes(2);
  expect(callback).toHaveBeenLastCalledWith(null);
  expect(initialCallback).not.toHaveBeenCalled();
});

it('Should handle options changes', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { result, rerender } = renderHook((options) => useFileDialog(options), {
    initialProps: { accept: 'image/*', multiple: true }
  });

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;

  rerender({ accept: '.txt', multiple: false });
  act(result.current.open);

  expect(input.accept).toBe('.txt');
  expect(input.multiple).toBeFalsy();
});

it('Should cleanup on unmount', () => {
  const documentCreateSpy = vi.spyOn(document, 'createElement');

  const { unmount } = renderHook(useFileDialog);

  const input = documentCreateSpy.mock.results.find(
    (call) => call.value instanceof HTMLInputElement
  )!.value as HTMLInputElement;
  const removeSpy = vi.spyOn(input, 'remove');

  unmount();

  expect(removeSpy).toHaveBeenCalledOnce();
});
