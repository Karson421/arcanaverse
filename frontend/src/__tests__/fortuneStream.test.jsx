import { act, renderHook, waitFor } from '@testing-library/react';
import { useFortuneStream } from '../hooks/useFortuneStream';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['legacy', 'data: # Moon\n\n\ndata: New city\nTry a local café.\n\n'],
  [
    'JSON',
    'data: {"content":"# Moon\\n"}\n\ndata: {"content":"New city\\nTry a local café."}\n\n',
  ],
])(
  'keeps multiline %s readings across split bytes and saves the final text',
  async (_, wire) => {
    const bytes = new TextEncoder().encode(wire);
    let offset = 0;
    const read = async () =>
      offset < bytes.length
        ? { value: bytes.slice(offset, ++offset), done: false }
        : { done: true };
    vi.stubGlobal('fetch', async () => ({
      ok: true,
      body: { getReader: () => ({ read }) },
    }));
    const save = vi.fn();
    const { result } = renderHook(() =>
      useFortuneStream({ onSaveResult: save }),
    );
    await act(async () => result.current.startFortuneStream({}));
    const expected = '# Moon\nNew city\nTry a local café.';
    await waitFor(() => expect(save).toHaveBeenCalledWith(expected));
    expect(result.current.streamingText).toBe(expected);
  },
);

it('keeps one pending reading and shows its first frame before EOF', async () => {
  let send;
  const read = () =>
    new Promise((resolve) => {
      send = resolve;
    });
  const fetchMock = vi.fn(async () => ({
    ok: true,
    body: { getReader: () => ({ read }) },
  }));
  vi.stubGlobal('fetch', fetchMock);
  const save = vi.fn();
  const { result } = renderHook(() => useFortuneStream({ onSaveResult: save }));
  await act(async () => {
    result.current.startFortuneStream({});
    result.current.startFortuneStream({});
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(result.current.streamLoading).toBe(true);
  expect(result.current.streamError).toBeNull();
  await act(async () =>
    send({
      value: new TextEncoder().encode('data: {"content":"# Moon"}\n\n'),
      done: false,
    }),
  );
  expect(result.current.streamingText).toBe('# Moon');
  expect(result.current.streamLoading).toBe(false);
  expect(result.current.isStreaming).toBe(true);
  await act(async () => send({ done: true }));
  expect(save).toHaveBeenCalledWith('# Moon');
  await act(async () => result.current.startFortuneStream({}));
  expect(fetchMock).toHaveBeenCalledTimes(2);
  await act(async () => send({ done: true }));
  expect(result.current.streamError).toMatch(/No answer/);
  expect(result.current.streamLoading).toBe(false);
});

it('renders the full reading when the completion event is in the same chunk', async () => {
  const body =
    'data: {"content":"One full answer."}\n\ndata: {"type":"complete"}\n\n';
  vi.stubGlobal('fetch', async () => ({
    ok: true,
    body: {
      getReader: () => ({
        read: async () => ({
          value: new TextEncoder().encode(body),
          done: false,
        }),
      }),
    },
  }));
  const save = vi.fn();
  const { result } = renderHook(() => useFortuneStream({ onSaveResult: save }));
  await act(async () => result.current.startFortuneStream({}));
  await waitFor(() => expect(save).toHaveBeenCalledWith('One full answer.'));
  expect(result.current.streamingText).toBe('One full answer.');
  expect(result.current.streamLoading).toBe(false);
});
