import { useEffect, useRef, useState } from 'react';

import { getRetry } from '@/utils/helpers';

/** The use event source options type */
export interface UseEventSourceOptions<QueryData, Data> extends EventSourceInit {
  /** Immediately open the connection when calling this hook */
  immediately?: boolean;
  /* The placeholder data for the hook */
  placeholderData?: (() => Data) | Data;
  /* The retry count of requests */
  retry?: boolean | number;
  /* The retry delay of requests */
  retryDelay?: ((retry: number, event: Event) => number) | number;
  /* The onError function to be invoked */
  onError?: (error: Event) => void;
  /* The onMessage function to be invoked */
  onMessage?: (event: Event & { data?: Data }) => void;
  /* The onOpen function to be invoked */
  onOpen?: () => void;
  /* The select function to be invoked */
  select?: (data: QueryData) => Data;
}

/** The use event source return type */
interface UseEventSourceReturn<Data = any> {
  /** The latest data received via the EventSource */
  data?: Data;
  /** The current error */
  error?: Event;
  /** The instance of the EventSource */
  instance?: EventSource;
  /* Whether the EventSource connection is being established */
  isConnecting: boolean;
  /* Whether the EventSource connection has an error */
  isError: boolean;
  /* Whether the EventSource connection is open */
  opened: boolean;
  /** Closes the EventSource connection gracefully */
  close: () => void;
  /** Reopen the EventSource connection */
  open: () => void;
}

/**
 * @name useEventSource
 * @description - Hook that provides a reactive wrapper for event source
 * @category Browser
 * @usage low
 *
 * @browserapi EventSource https://developer.mozilla.org/en-US/docs/Web/API/EventSource
 *
 * @param {string | URL} url The URL of the EventSource
 * @param {string[]} [events=[]] List of events to listen to
 * @param {UseEventSourceOptions} [options={}] Configuration options
 * @returns {UseEventSourceReturn<Data>} The EventSource state and controls
 *
 * @example
 * const { instance, data, isConnecting, opened, isError, close, open } = useEventSource('url', ['message']);
 */
export const useEventSource = <QueryData = any, Data = QueryData>(
  url: string | URL,
  events: string[] = [],
  options: UseEventSourceOptions<QueryData, Data> = {}
): UseEventSourceReturn<Data> => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState<Event | undefined>(undefined);
  const [data, setData] = useState<Data | undefined>(options.placeholderData);
  const [eventSource, setEventSource] = useState<EventSource>();

  const retryCountRef = useRef(options.retry ? getRetry(options.retry) : 0);
  const eventSourceRef = useRef<EventSource>(undefined);
  const retryTimeoutIdRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const onEventRef = useRef((event: Event & { data?: Data }) => setData(event.data));

  const immediately = options.immediately ?? true;

  const close = () => {
    clearTimeout(retryTimeoutIdRef.current);
    if (!eventSourceRef.current) return;

    setOpened(false);
    setIsConnecting(false);
    setError(undefined);

    events.forEach((eventName) =>
      eventSourceRef.current!.removeEventListener(eventName, onEventRef.current)
    );

    eventSourceRef.current.close();
    eventSourceRef.current = undefined;
    setEventSource(undefined);
  };

  const open = () => {
    close();

    const eventSource = new EventSource(url, {
      withCredentials: options.withCredentials ?? false
    });
    eventSourceRef.current = eventSource;
    setEventSource(eventSource);

    setIsConnecting(true);

    eventSource.onopen = () => {
      setOpened(true);
      setIsConnecting(false);
      setError(undefined);
      options.onOpen?.();
    };

    eventSource.onerror = (event) => {
      setOpened(false);
      setIsConnecting(false);
      setError(event);
      options.onError?.(event);

      if (retryCountRef.current > 0) {
        retryCountRef.current -= 1;

        const retryDelay =
          typeof options.retryDelay === 'function'
            ? options.retryDelay(retryCountRef.current, event)
            : options.retryDelay;

        if (retryDelay) {
          retryTimeoutIdRef.current = setTimeout(open, retryDelay);
          return;
        }

        return open();
      }

      retryCountRef.current = options.retry ? getRetry(options.retry) : 0;
    };

    eventSource.onmessage = (event) => {
      const data = options.select ? options.select(event.data) : event.data;
      setData(data);
      options.onMessage?.(event);
    };

    events.forEach((eventName) => eventSource.addEventListener(eventName, onEventRef.current));
  };

  useEffect(() => {
    if (immediately) open();
    return () => {
      close();
    };
  }, [immediately]);

  return {
    instance: eventSource,
    data,
    error,
    isConnecting,
    opened,
    isError: !!error,
    close,
    open
  };
};
