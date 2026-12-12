import { act, renderHook } from '@testing-library/react';

import { createTrigger, renderHookServer } from '@/tests';

import { useEventSource } from './useEventSource';

const trigger = createTrigger<string, (event: MessageEvent) => void>();

const mockEventSourceClose = vi.fn();
const mockAddEventListener = vi.fn();
const mockRemoveEventListener = vi.fn();

class MockEventSource {
  static instances: MockEventSource[] = [];

  url: string;
  withCredentials: boolean;
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(url: string | URL, options?: EventSourceInit) {
    MockEventSource.instances.push(this);
    this.url = url.toString();
    this.withCredentials = options?.withCredentials ?? false;
  }

  close = mockEventSourceClose;
  addEventListener = (type: string, callback: (event: MessageEvent) => void) => {
    mockAddEventListener(type, callback);
    trigger.add(type, callback);
  };
  removeEventListener = (type: string, callback: (event: MessageEvent) => void) => {
    mockRemoveEventListener(type, callback);
    if (trigger.get(type) === callback) trigger.delete(type);
  };
}

const getLastEventSource = () => MockEventSource.instances.at(-1)!;

beforeEach(() => {
  MockEventSource.instances = [];
  vi.stubGlobal('EventSource', MockEventSource);
  trigger.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

it('Should use event source', () => {
  const { result } = renderHook(() => useEventSource('https://example.com/events'));

  expect(result.current.isConnecting).toBeTruthy();
  expect(result.current.opened).toBeFalsy();
  expect(result.current.isError).toBeFalsy();
  expect(result.current.data).toBeUndefined();
  expect(result.current.error).toBeUndefined();
  expect(result.current.instance).toBeDefined();
  expect(result.current.close).toBeTypeOf('function');
  expect(result.current.open).toBeTypeOf('function');
  expect(result.current.instance!.url).toBe('https://example.com/events');
  expect(result.current.instance!.withCredentials).toBe(false);
});

it('Should use event source on server side', () => {
  const { result } = renderHookServer(() => useEventSource('https://example.com/events'));

  expect(result.current.isConnecting).toBeFalsy();
  expect(result.current.opened).toBeFalsy();
  expect(result.current.isError).toBeFalsy();
  expect(result.current.data).toBeUndefined();
  expect(result.current.error).toBeUndefined();
  expect(result.current.instance).toBeUndefined();
  expect(result.current.close).toBeTypeOf('function');
  expect(result.current.open).toBeTypeOf('function');
});

it('Should handle URL object', () => {
  const url = new URL('https://example.com/events');
  const { result } = renderHook(() => useEventSource(url));

  expect(result.current.instance).toBeDefined();
  expect(result.current.instance!.url.toString()).toBe('https://example.com/events');
});

it('Should handle withCredentials option', () => {
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { withCredentials: true })
  );

  expect(result.current.instance!.withCredentials).toBeTruthy();
});

it('Should handle placeholderData', () => {
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      placeholderData: 'initial'
    })
  );

  expect(result.current.data).toBe('initial');
});

it('Should handle placeholderData as function', () => {
  const placeholderData = vi.fn(() => 'initial');
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { placeholderData })
  );

  expect(result.current.data).toBe('initial');
});

it('Should handle open', () => {
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { immediately: false })
  );

  expect(result.current.instance).toBeUndefined();

  act(() => result.current.open());

  expect(result.current.instance).toBeDefined();
  expect(result.current.isConnecting).toBeTruthy();
});

['connecting', 'opened', 'error'].forEach((state) => {
  it(`Should handle close when ${state}`, () => {
    const { result } = renderHook(() => useEventSource('https://example.com/events'));
    if (state === 'opened') act(() => result.current.instance!.onopen!(new Event('open')));
    if (state === 'error') act(() => result.current.instance!.onerror!(new Event('error')));

    act(() => result.current.close());

    expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
    expect(result.current.instance).toBeUndefined();
    expect(result.current.opened).toBeFalsy();
    expect(result.current.isConnecting).toBeFalsy();
    expect(result.current.isError).toBeFalsy();
    expect(result.current.error).toBeUndefined();
  });
});

it('Should close previous connection when reopened', () => {
  const { result } = renderHook(() => useEventSource('https://example.com/events', ['custom']));
  const eventSource = result.current.instance;
  act(() => result.current.open());

  expect(result.current.instance).not.toBe(eventSource);
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(mockRemoveEventListener).toHaveBeenCalledWith('custom', expect.any(Function));
  act(() => trigger.callback('custom', new MessageEvent('custom', { data: 'next' })));
  expect(result.current.data).toBe('next');
});

it('Should handle onopen event', () => {
  const onOpen = vi.fn();
  const { result } = renderHook(() => useEventSource('https://example.com/events', [], { onOpen }));

  expect(result.current.isConnecting).toBeTruthy();
  expect(result.current.opened).toBeFalsy();

  act(() => result.current.instance!.onopen!(new Event('open')));

  expect(result.current.isConnecting).toBeFalsy();
  expect(result.current.opened).toBeTruthy();
  expect(result.current.isError).toBeFalsy();
  expect(result.current.error).toBeUndefined();
  expect(onOpen).toHaveBeenCalledTimes(1);
});

it('Should handle onerror event', () => {
  const onError = vi.fn();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { onError })
  );

  const errorEvent = new Event('error');
  act(() => result.current.instance!.onerror!(errorEvent));

  expect(result.current.isConnecting).toBeFalsy();
  expect(result.current.opened).toBeFalsy();
  expect(result.current.isError).toBeTruthy();
  expect(result.current.error).toBe(errorEvent);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(errorEvent);
});

it('Should clear error when connection opens', () => {
  const { result } = renderHook(() => useEventSource('https://example.com/events'));
  const errorEvent = new Event('error');

  act(() => result.current.instance!.onerror!(errorEvent));
  expect(result.current.error).toBe(errorEvent);
  expect(result.current.isError).toBeTruthy();

  act(() => result.current.instance!.onopen!(new Event('open')));

  expect(result.current.error).toBeUndefined();
  expect(result.current.isError).toBeFalsy();
  expect(result.current.opened).toBeTruthy();
});

it('Should handle onmessage event', () => {
  const onMessage = vi.fn();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { onMessage })
  );

  const messageEvent = new MessageEvent('message', { data: 'value' });
  act(() => result.current.instance!.onmessage!(messageEvent));

  expect(result.current.data).toBe('value');
  expect(onMessage).toHaveBeenCalledTimes(1);
  expect(onMessage).toHaveBeenCalledWith(messageEvent);
});

it('Should handle custom events', () => {
  const { result } = renderHook(() => useEventSource('https://example.com/events', ['message']));

  expect(mockAddEventListener).toHaveBeenCalledTimes(1);
  expect(mockAddEventListener).toHaveBeenCalledWith('message', expect.any(Function));

  act(() => trigger.callback('message', new MessageEvent('message', { data: 'message' })));

  expect(result.current.data).toBe('message');
});

it('Should handle select function', () => {
  const select = vi.fn((data: string) => JSON.parse(data));
  const { result } = renderHook(() => useEventSource('https://example.com/events', [], { select }));

  const messageEvent = new MessageEvent('message', {
    data: '{"key": "value"}'
  });
  act(() => result.current.instance!.onmessage!(messageEvent));

  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith('{"key": "value"}');
  expect(result.current.data).toEqual({ key: 'value' });
});

it('Should retry on error once', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: true
    })
  );

  const eventSource = result.current.instance;
  act(() => result.current.instance!.onerror!(new Event('error')));
  expect(result.current.instance).not.toBe(eventSource);

  expect(result.current.isConnecting).toBeTruthy();

  act(() => result.current.instance!.onerror!(new Event('error')));

  expect(result.current.isConnecting).toBeFalsy();

  act(() => result.current.instance!.onopen!(new Event('open')));

  expect(result.current.isConnecting).toBeFalsy();
  expect(result.current.opened).toBeTruthy();
});

it('Should retry on error multiple times', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: 2
    })
  );

  act(() => result.current.instance!.onerror!(new Event('error')));

  expect(result.current.isConnecting).toBeTruthy();

  act(() => result.current.instance!.onerror!(new Event('error')));

  expect(result.current.isConnecting).toBeTruthy();

  act(() => result.current.instance!.onerror!(new Event('error')));

  expect(result.current.isConnecting).toBeFalsy();
});

it('Should retry with delay', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: 1,
      retryDelay: 100
    })
  );
  const eventSource = result.current.instance;
  act(() => eventSource!.onerror!(new Event('error')));

  act(() => vi.advanceTimersByTime(99));
  expect(result.current.instance).toBe(eventSource);
  expect(result.current.isConnecting).toBeFalsy();
  expect(result.current.isError).toBeTruthy();

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.instance).not.toBe(eventSource);
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(result.current.isConnecting).toBeTruthy();
  expect(result.current.isError).toBeFalsy();

  act(() => result.current.instance!.onerror!(new Event('error')));
  act(() => vi.advanceTimersByTime(100));
  expect(result.current.isConnecting).toBeFalsy();
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
});

it('Should retry with function delay', () => {
  vi.useFakeTimers();
  const retryDelay = vi.fn(() => 100);
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], { retry: 2, retryDelay })
  );
  const errorEvent = new Event('error');
  const eventSource = result.current.instance;
  act(() => eventSource!.onerror!(errorEvent));

  expect(retryDelay).toHaveBeenCalledExactlyOnceWith(1, errorEvent);
  act(() => vi.advanceTimersByTime(99));
  expect(result.current.instance).toBe(eventSource);
  expect(result.current.isConnecting).toBeFalsy();

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.instance).not.toBe(eventSource);
  expect(result.current.isConnecting).toBeTruthy();
});

it('Should cancel pending retry when closed', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: 1,
      retryDelay: 100
    })
  );
  const eventSource = getLastEventSource();

  act(() => eventSource.onerror!(new Event('error')));
  act(() => result.current.close());
  act(() => vi.advanceTimersByTime(100));

  expect(MockEventSource.instances).toEqual([eventSource]);
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(result.current.instance).toBeUndefined();
  expect(result.current.isConnecting).toBeFalsy();
});

it('Should cancel pending retry when reopened', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: 1,
      retryDelay: 100
    })
  );
  const eventSource = getLastEventSource();

  act(() => eventSource.onerror!(new Event('error')));
  act(() => result.current.open());
  const nextEventSource = getLastEventSource();

  act(() => vi.advanceTimersByTime(100));

  expect(nextEventSource).not.toBe(eventSource);
  expect(MockEventSource.instances).toEqual([eventSource, nextEventSource]);
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(result.current.instance).toBe(nextEventSource);
  expect(result.current.isConnecting).toBeTruthy();
});

it('Should handle immediately changes', () => {
  const { result, rerender } = renderHook(
    (immediately) => useEventSource('https://example.com/events', [], { immediately }),
    { initialProps: false }
  );
  expect(result.current.instance).toBeUndefined();
  rerender(true);
  expect(result.current.instance).toBeDefined();
  expect(result.current.isConnecting).toBeTruthy();
  rerender(false);
  expect(result.current.instance).toBeUndefined();
  expect(result.current.isConnecting).toBeFalsy();
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
});

it('Should cancel pending retry on unmount', () => {
  vi.useFakeTimers();
  const { unmount } = renderHook(() =>
    useEventSource('https://example.com/events', [], {
      retry: 1,
      retryDelay: 100
    })
  );
  const eventSource = getLastEventSource();

  act(() => eventSource.onerror!(new Event('error')));
  unmount();
  act(() => vi.advanceTimersByTime(100));

  expect(MockEventSource.instances).toEqual([eventSource]);
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
});

it('Should cleanup manually opened connection on unmount', () => {
  const { result, unmount } = renderHook(() =>
    useEventSource('https://example.com/events', ['custom'], {
      immediately: false
    })
  );
  act(() => result.current.open());
  unmount();
  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(trigger.get('custom')).toBeUndefined();
});

it('Should cleanup on unmount', () => {
  const { result, unmount } = renderHook(() =>
    useEventSource('https://example.com/events', ['message'])
  );

  expect(mockAddEventListener).toHaveBeenCalledTimes(1);

  expect(result.current.instance).toBeDefined();

  unmount();

  expect(mockEventSourceClose).toHaveBeenCalledTimes(1);
  expect(mockRemoveEventListener).toHaveBeenCalledWith('message', expect.any(Function));
  expect(trigger.get('message')).toBeUndefined();
});
