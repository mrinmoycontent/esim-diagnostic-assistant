import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyConnectivityOutcome,
  runConnectivityTest,
} from '../src/utils/connectivityTest';

test('Success scenario (3/3) reports Internet reachable, latency in ms, cache-busting, and never reads body', async () => {
  const seenUrls: string[] = [];
  const seenInits: Array<RequestInit | undefined> = [];
  let cancelCalls = 0;
  let tick = 100;

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    seenUrls.push(String(input));
    seenInits.push(init);
    tick += 42;
    return {
      ok: true,
      status: 200,
      body: {
        cancel: async () => {
          cancelCalls += 1;
        },
      },
      text: async () => {
        throw new Error('Response body should never be read');
      },
    } as unknown as Response;
  }) as typeof fetch;

  const result = await runConnectivityTest({
    mode: 'mobile_data',
    endpoint: 'https://example.invalid/ping',
    delayBetweenMs: 0,
    timeoutMs: 500,
    fetchFn: mockFetch,
    now: () => tick,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'Internet reachable');
  assert.equal(result.reachabilityLabel, 'Reachable');
  assert.equal(result.successCount, 3);
  assert.equal(result.failedCount, 0);
  assert.equal(result.completedCount, 3);
  assert.equal(result.probes.length, 3);
  assert.ok(result.averageLatencyMs !== null && result.averageLatencyMs > 0);
  assert.equal(cancelCalls, 3);
  assert.ok(seenUrls.every((u) => u.includes('_cb=')));
  assert.ok(seenInits.every((i) => i?.cache === 'no-store' && i?.credentials === 'omit'));
  assert.match(result.explanation, /Mobile Data/i);
  assert.match(result.explanation, /does not identify which SIM/i);
});

test('Partial connectivity (2/3 success, 1 timeout) reports Connection unstable', async () => {
  let callIndex = 0;

  const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    callIndex += 1;
    if (callIndex === 2) {
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            const abortErr = new Error('The operation was aborted');
            abortErr.name = 'AbortError';
            reject(abortErr);
          },
          { once: true }
        );
      });
    }
    return {
      ok: true,
      status: 200,
      body: { cancel: async () => {} },
    } as unknown as Response;
  }) as typeof fetch;

  const result = await runConnectivityTest({
    mode: 'wifi',
    endpoint: 'https://example.invalid/ping',
    delayBetweenMs: 0,
    timeoutMs: 25,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'Connection unstable');
  assert.equal(result.reachabilityLabel, 'Partially reachable');
  assert.equal(result.successCount, 2);
  assert.equal(result.failedCount, 1);
  assert.equal(result.probes[1].status, 'timeout');
  assert.match(result.explanation, /Wi-Fi/i);
  assert.match(result.explanation, /timed out/i);
});

test('All requests timing out (3/3 timeout) reports No response without claiming confirmed carrier outage', async () => {
  const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    return await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener(
        'abort',
        () => {
          const abortErr = new Error('The operation was aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        },
        { once: true }
      );
    });
  }) as typeof fetch;

  const result = await runConnectivityTest({
    mode: 'mobile_data',
    endpoint: 'https://example.invalid/ping',
    delayBetweenMs: 0,
    timeoutMs: 20,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'No response');
  assert.equal(result.reachabilityLabel, 'Not reachable');
  assert.equal(result.successCount, 0);
  assert.equal(result.failedCount, 3);
  assert.equal(result.averageLatencyMs, null);
  assert.ok(result.probes.every((p) => p.status === 'timeout'));
  assert.match(result.explanation, /do not assume a confirmed carrier outage/i);
});

test('Failed network requests (offline vs DNS/network failure) report No response accurately', async () => {
  const mockFetch = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;

  const offlineResult = await runConnectivityTest({
    mode: 'mobile_data',
    delayBetweenMs: 0,
    timeoutMs: 200,
    fetchFn: mockFetch,
    isOnlineFn: () => false,
  });

  assert.equal(offlineResult.outcome, 'No response');
  assert.equal(offlineResult.testedOfflineInterface, true);
  assert.match(offlineResult.explanation, /offline/i);

  const onlineNetErrorResult = await runConnectivityTest({
    mode: 'wifi',
    delayBetweenMs: 0,
    timeoutMs: 200,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(onlineNetErrorResult.outcome, 'No response');
  assert.equal(onlineNetErrorResult.testedOfflineInterface, false);
  assert.match(onlineNetErrorResult.explanation, /network\/DNS/i);
  assert.match(onlineNetErrorResult.explanation, /cannot confirm a carrier-wide outage/i);
});

test('Remote endpoint HTTP 5xx server errors are distinguished as Test incomplete rather than confirmed internet loss', async () => {
  const mockFetch = (async () => {
    return {
      ok: false,
      status: 503,
      body: { cancel: async () => {} },
    } as unknown as Response;
  }) as typeof fetch;

  const result = await runConnectivityTest({
    mode: 'mobile_data',
    delayBetweenMs: 0,
    timeoutMs: 200,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'Test incomplete');
  assert.equal(result.reachabilityLabel, 'Incomplete');
  assert.equal(result.successCount, 0);
  assert.equal(result.failedCount, 3);
  assert.ok(result.probes.every((p) => p.status === 'server_error' && p.httpStatus === 503));
  assert.match(result.explanation, /HTTP 503/i);
  assert.match(result.explanation, /server-side error rather than a confirmed internet loss/i);
});

test('Caller cancellation mid-test produces Test incomplete', async () => {
  const controller = new AbortController();
  let callIndex = 0;

  const mockFetch = (async () => {
    callIndex += 1;
    if (callIndex === 1) {
      controller.abort();
      return {
        ok: true,
        status: 200,
        body: { cancel: async () => {} },
      } as unknown as Response;
    }
    throw new Error('Should not run after abort');
  }) as typeof fetch;

  const result = await runConnectivityTest({
    mode: 'wifi',
    delayBetweenMs: 0,
    timeoutMs: 200,
    signal: controller.signal,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'Test incomplete');
  assert.equal(result.completedCount, 1);
  assert.equal(result.totalPlanned, 3);
});

test('classifyConnectivityOutcome handles mixed failure modes cleanly', () => {
  const summary = classifyConnectivityOutcome(
    [
      { attempt: 1, status: 'success', latencyMs: 60 },
      { attempt: 2, status: 'network_error', latencyMs: null },
      { attempt: 3, status: 'server_error', latencyMs: 80, httpStatus: 500 },
    ],
    'mobile_data'
  );
  assert.equal(summary.outcome, 'Connection unstable');
  assert.equal(summary.averageLatencyMs, 60);
});
