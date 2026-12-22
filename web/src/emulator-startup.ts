import type { StartupReporter } from './emulator.ts';

// Observe the body consumed by instantiateStreaming without buffering the WASM.
export function trackEmulatorResponse(
  response: Response,
  total: number,
  report?: StartupReporter,
): Response {
  if (!response.ok)
    throw new Error(`Emulator download failed (${response.status}). Please try again.`);
  if (!response.body) throw new Error('The emulator response has no data. Please try again.');
  const reader = response.body.getReader();
  let received = 0;
  report?.('download', { received, total });
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const chunk = await reader.read();
        if (chunk.done) {
          report?.('compile');
          controller.close();
        } else {
          received += chunk.value.byteLength;
          report?.('download', { received, total });
          controller.enqueue(chunk.value);
        }
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  // Streaming compilation requires the WASM MIME type. Transport compression
  // headers describe the encoded response, not these already decoded bytes.
  return new Response(body, { headers: { 'Content-Type': 'application/wasm' } });
}
