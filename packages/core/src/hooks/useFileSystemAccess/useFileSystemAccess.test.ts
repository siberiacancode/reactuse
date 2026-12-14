import { act, renderHook } from '@testing-library/react';

import { renderHookServer } from '@/tests';

import { useFileSystemAccess } from './useFileSystemAccess';

const mockShowOpenFilePicker = vi.fn();
const mockShowSaveFilePicker = vi.fn();
const mockGetFile = vi.fn();
const mockCreateWritable = vi.fn();
const mockWrite = vi.fn();
const mockClose = vi.fn();
const mockHandle = { getFile: mockGetFile, createWritable: mockCreateWritable };

const file = new File(['content'], 'file.txt', { type: 'text/plain', lastModified: 123 });
const options = {
  types: [{ accept: { 'text/plain': ['.txt'] } }],
  excludeAcceptAllOption: true
};

beforeEach(() => {
  mockGetFile.mockResolvedValue(file);
  mockCreateWritable.mockResolvedValue({ write: mockWrite, close: mockClose });
  mockShowOpenFilePicker.mockResolvedValue([mockHandle]);
  mockShowSaveFilePicker.mockResolvedValue(mockHandle);

  vi.stubGlobal('showOpenFilePicker', mockShowOpenFilePicker);
  vi.stubGlobal('showSaveFilePicker', mockShowSaveFilePicker);
});

afterEach(vi.unstubAllGlobals);

it('Should use file system access', () => {
  const { result } = renderHook(useFileSystemAccess);

  expect(result.current.supported).toBeTruthy();
  expect(result.current.data).toBeUndefined();
  expect(result.current.file).toBeUndefined();
  expect(result.current.name).toBe('');
  expect(result.current.type).toBe('');
  expect(result.current.size).toBe(0);
  expect(result.current.lastModified).toBe(0);
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.set).toBeTypeOf('function');
  expect(result.current.create).toBeTypeOf('function');
  expect(result.current.save).toBeTypeOf('function');
  expect(result.current.saveAs).toBeTypeOf('function');
  expect(result.current.update).toBeTypeOf('function');
});

it('Should use file system access on server side', () => {
  const { result } = renderHookServer(useFileSystemAccess);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.data).toBeUndefined();
  expect(result.current.file).toBeUndefined();
  expect(result.current.name).toBe('');
  expect(result.current.type).toBe('');
  expect(result.current.size).toBe(0);
  expect(result.current.lastModified).toBe(0);
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.set).toBeTypeOf('function');
  expect(result.current.create).toBeTypeOf('function');
  expect(result.current.save).toBeTypeOf('function');
  expect(result.current.saveAs).toBeTypeOf('function');
  expect(result.current.update).toBeTypeOf('function');
});

it('Should use file system access for unsupported', () => {
  Object.assign(globalThis.window, {
    showOpenFilePicker: undefined,
    showSaveFilePicker: undefined
  });

  const { result } = renderHook(useFileSystemAccess);

  expect(result.current.supported).toBeFalsy();
  expect(result.current.data).toBeUndefined();
  expect(result.current.file).toBeUndefined();
  expect(result.current.name).toBe('');
  expect(result.current.type).toBe('');
  expect(result.current.size).toBe(0);
  expect(result.current.lastModified).toBe(0);
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.set).toBeTypeOf('function');
  expect(result.current.create).toBeTypeOf('function');
  expect(result.current.save).toBeTypeOf('function');
  expect(result.current.saveAs).toBeTypeOf('function');
  expect(result.current.update).toBeTypeOf('function');
});

it('Should open file with options', async () => {
  const { result } = renderHook(() => useFileSystemAccess(options));

  await act(() => result.current.open());

  expect(mockShowOpenFilePicker).toHaveBeenCalledExactlyOnceWith(options);
});

it('Should open with params and override base options', async () => {
  const { result } = renderHook(() => useFileSystemAccess(options));

  await act(() => result.current.open({ excludeAcceptAllOption: false }));

  expect(mockShowOpenFilePicker).toHaveBeenCalledExactlyOnceWith({
    types: options.types,
    excludeAcceptAllOption: false
  });
});

it('Should open file and load text data', async () => {
  const { result } = renderHook(useFileSystemAccess);

  await act(async () => {
    const data = await result.current.open();
    expect(data).toBe('content');
  });

  expect(mockShowOpenFilePicker).toHaveBeenCalledExactlyOnceWith({});
  expect(result.current.file).toBe(file);
  expect(result.current.name).toBe('file.txt');
  expect(result.current.type).toBe('text/plain');
  expect(result.current.size).toBe(7);
  expect(result.current.lastModified).toBe(123);
  expect(result.current.data).toBe('content');
});

it('Should open file and load array buffer data', async () => {
  const buffer = new Uint8Array([1, 2, 3]);
  const binaryFile = new File([buffer], 'file.bin', { type: 'application/octet-stream' });
  mockGetFile.mockResolvedValueOnce(binaryFile);

  const { result } = renderHook(() => useFileSystemAccess({ dataType: 'ArrayBuffer' }));

  await act(async () => {
    const data = await result.current.open();
    expect(new Uint8Array(data)).toEqual(buffer);
  });

  expect(result.current.name).toBe('file.bin');
  expect(result.current.type).toBe('application/octet-stream');
  expect(result.current.data).toBeInstanceOf(ArrayBuffer);
  expect(new Uint8Array(result.current.data!)).toEqual(buffer);
});

it('Should open file and load blob data', async () => {
  const { result } = renderHook(() => useFileSystemAccess({ dataType: 'Blob' }));

  await act(async () => {
    const data = await result.current.open();
    expect(data).toBe(file);
  });

  expect(result.current.file).toBe(file);
  expect(result.current.data).toBe(file);
});

it('Should create new file and load data', async () => {
  const emptyFile = new File([], 'empty.txt', { type: 'text/plain' });
  mockGetFile.mockResolvedValueOnce(emptyFile);

  const { result } = renderHook(() => useFileSystemAccess(options));

  await act(async () => {
    const data = await result.current.create({ suggestedName: 'empty.txt' });
    expect(data).toBe('');
  });

  expect(mockShowSaveFilePicker).toHaveBeenCalledExactlyOnceWith({
    ...options,
    suggestedName: 'empty.txt'
  });
  expect(result.current.file).toBe(emptyFile);
  expect(result.current.name).toBe('empty.txt');
  expect(result.current.data).toBe('');
});

it('Should set data', () => {
  const { result } = renderHook(useFileSystemAccess);

  act(() => result.current.set('content'));
  expect(result.current.data).toBe('content');

  act(() => result.current.set('updated'));
  expect(result.current.data).toBe('updated');
});

it('Should save to current handle', async () => {
  const { result } = renderHook(useFileSystemAccess);

  await act(() => result.current.open());
  act(() => result.current.set('updated'));

  const updatedFile = new File(['updated'], 'file.txt');
  mockGetFile.mockResolvedValueOnce(updatedFile);

  await act(async () => {
    const data = await result.current.save();
    expect(data).toBe('updated');
  });

  expect(mockShowSaveFilePicker).not.toHaveBeenCalled();
  expect(mockWrite).toHaveBeenCalledExactlyOnceWith('updated');
  expect(mockClose).toHaveBeenCalledOnce();
  expect(mockWrite).toHaveBeenCalledBefore(mockClose);
  expect(result.current.file).toBe(updatedFile);
  expect(result.current.data).toBe('updated');
});

it('Should save as new file', async () => {
  const { result } = renderHook(() => useFileSystemAccess(options));

  act(() => result.current.set('content'));

  await act(async () => {
    const data = await result.current.saveAs({ suggestedName: 'file.txt' });
    expect(data).toBe('content');
  });

  expect(mockShowSaveFilePicker).toHaveBeenCalledExactlyOnceWith({
    ...options,
    suggestedName: 'file.txt'
  });
  expect(mockWrite).toHaveBeenCalledExactlyOnceWith('content');
  expect(mockClose).toHaveBeenCalledOnce();
  expect(mockWrite).toHaveBeenCalledBefore(mockClose);
  expect(mockClose).toHaveBeenCalledBefore(mockGetFile);
  expect(result.current.file).toBe(file);
  expect(result.current.data).toBe('content');
});

it('Should save as new file without file handle', async () => {
  const { result } = renderHook(useFileSystemAccess);

  act(() => result.current.set('content'));

  await act(async () => {
    const data = await result.current.save({ suggestedName: 'file.txt' });
    expect(data).toBe('content');
  });

  expect(mockShowSaveFilePicker).toHaveBeenCalledExactlyOnceWith({ suggestedName: 'file.txt' });
  expect(mockWrite).toHaveBeenCalledExactlyOnceWith('content');
  expect(result.current.data).toBe('content');
});

it('Should save to new handle after save as', async () => {
  const mockNewWrite = vi.fn();
  const newFile = new File(['content'], 'copy.txt');
  mockShowSaveFilePicker.mockResolvedValueOnce({
    getFile: vi.fn().mockResolvedValue(newFile),
    createWritable: vi.fn().mockResolvedValue({ write: mockNewWrite, close: mockClose })
  });

  const { result } = renderHook(useFileSystemAccess);

  await act(() => result.current.open());
  await act(() => result.current.saveAs());
  act(() => result.current.set('updated'));
  await act(() => result.current.save());

  expect(mockShowSaveFilePicker).toHaveBeenCalledOnce();
  expect(mockCreateWritable).not.toHaveBeenCalled();
  expect(mockNewWrite).toHaveBeenNthCalledWith(1, 'content');
  expect(mockNewWrite).toHaveBeenNthCalledWith(2, 'updated');
  expect(result.current.file).toBe(newFile);
});

it('Should update from current handle', async () => {
  const updatedFile = new File(['updated content'], 'file.txt', { lastModified: 456 });
  mockGetFile.mockResolvedValueOnce(file).mockResolvedValueOnce(updatedFile);

  const { result } = renderHook(useFileSystemAccess);

  await act(() => result.current.open());
  expect(result.current.data).toBe('content');

  await act(async () => {
    const data = await result.current.update();
    expect(data).toBe('updated content');
  });

  expect(result.current.file).toBe(updatedFile);
  expect(result.current.size).toBe(updatedFile.size);
  expect(result.current.lastModified).toBe(456);
  expect(result.current.data).toBe('updated content');
});

it('Should handle options changes', async () => {
  const { result, rerender } = renderHook((props) => useFileSystemAccess(props), {
    initialProps: options
  });

  rerender({ ...options, excludeAcceptAllOption: false });
  await act(() => result.current.open());

  expect(mockShowOpenFilePicker).toHaveBeenCalledExactlyOnceWith({
    ...options,
    excludeAcceptAllOption: false
  });
});

it('Should handle dataType changes', async () => {
  const { result, rerender } = renderHook(
    (dataType: 'Blob' | 'Text') => useFileSystemAccess({ dataType }),
    {
      initialProps: 'Text'
    }
  );

  await act(() => result.current.open());
  expect(result.current.data).toBe('content');

  rerender('Blob');
  await act(() => result.current.update());

  expect(result.current.data).toBe(file);
});

it('Should reject update without file handle', async () => {
  const { result } = renderHook(useFileSystemAccess);

  await expect(result.current.update()).rejects.toThrow('No file handle');
});

it('Should preserve file when opening fails', async () => {
  const error = new DOMException('Cancelled', 'AbortError');
  const { result } = renderHook(useFileSystemAccess);

  await act(() => result.current.open());
  mockShowOpenFilePicker.mockRejectedValueOnce(error);

  await act(async () => {
    await expect(result.current.open()).rejects.toBe(error);
  });

  expect(result.current.file).toBe(file);
  expect(result.current.data).toBe('content');
});

it('Should reset data when reading a newly created file fails', async () => {
  const error = new Error('Read failed');
  mockGetFile.mockRejectedValueOnce(error);

  const { result } = renderHook(useFileSystemAccess);

  act(() => result.current.set('previous'));
  expect(result.current.data).toBe('previous');

  await act(async () => {
    await expect(result.current.create()).rejects.toBe(error);
  });

  expect(result.current.data).toBeUndefined();
});

it('Should reject save when writing fails', async () => {
  const error = new Error('Write failed');
  mockWrite.mockRejectedValueOnce(error);

  const { result } = renderHook(useFileSystemAccess);

  await act(() => result.current.open());
  act(() => result.current.set('updated'));

  await act(async () => {
    await expect(result.current.save()).rejects.toBe(error);
  });

  expect(mockGetFile).toHaveBeenCalledOnce();
  expect(result.current.data).toBe('updated');
});
