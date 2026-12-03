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

test('Partial connectivity (2/3 success, 1 timeout) reports Connection unstable with mode-specific guidance', async () => {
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
  assert.match(result.explanation, /router\/internet service/i);
  assert.doesNotMatch(result.explanation, /\b(APN|roaming|SIM|eSIM)\b/i);
});

test('Mobile-data timeout explanation (3/3) checks active SIM/eSIM, cellular data, roaming, and provider service', async () => {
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
  assert.match(result.explanation, /active SIM\/eSIM data selection/i);
  assert.match(result.explanation, /cellular data/i);
  assert.match(result.explanation, /roaming settings/i);
  assert.match(result.explanation, /provider service/i);
  assert.doesNotMatch(result.explanation, /captive portal|router/i);
  assert.match(result.explanation, /do not assume a confirmed carrier outage/i);
});

test('Wi-Fi timeout explanation (3/3) checks Wi-Fi, router/internet service, and captive portal without mentioning APN, SIM, or roaming', async () => {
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
    mode: 'wifi',
    endpoint: 'https://example.invalid/ping',
    delayBetweenMs: 0,
    timeoutMs: 20,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(result.outcome, 'No response');
  assert.equal(result.reachabilityLabel, 'Not reachable');
  assert.ok(result.probes.every((p) => p.status === 'timeout'));
  assert.match(result.explanation, /Wi-Fi connection/i);
  assert.match(result.explanation, /router\/internet service/i);
  assert.match(result.explanation, /captive portal sign-in/i);
  assert.doesNotMatch(result.explanation, /\b(APN|roaming|SIM|eSIM)\b/i);
});

test('Failed network requests (offline vs DNS/network failure) give mode-appropriate No response explanations', async () => {
  const mockFetch = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;

  const offlineMobile = await runConnectivityTest({
    mode: 'mobile_data',
    delayBetweenMs: 0,
    timeoutMs: 200,
    fetchFn: mockFetch,
    isOnlineFn: () => false,
  });

  assert.equal(offlineMobile.outcome, 'No response');
  assert.equal(offlineMobile.testedOfflineInterface, true);
  assert.match(offlineMobile.explanation, /offline/i);
  assert.match(offlineMobile.explanation, /SIM\/eSIM/i);

  const onlineWifiError = await runConnectivityTest({
    mode: 'wifi',
    delayBetweenMs: 0,
    timeoutMs: 200,
    fetchFn: mockFetch,
    isOnlineFn: () => true,
  });

  assert.equal(onlineWifiError.outcome, 'No response');
  assert.equal(onlineWifiError.testedOfflineInterface, false);
  assert.match(onlineWifiError.explanation, /network\/DNS/i);
  assert.match(onlineWifiError.explanation, /captive portal sign-in/i);
  assert.doesNotMatch(onlineWifiError.explanation, /\b(APN|roaming|SIM|eSIM)\b/i);
});

test('Three HTTP 503 responses classify as Test incomplete and identify test-server error', async () => {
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
  assert.match(result.explanation, /test-server issue/i);
});

test('Two successful requests plus one HTTP 503 classify as Test incomplete and blame inconsistent endpoint rather than unstable connection', async () => {
  let idx = 0;
  const mockFetch = (async () => {
    idx += 1;
    if (idx === 3) {
      return {
        ok: false,
        status: 503,
        body: { cancel: async () => {} },
      } as unknown as Response;
    }
    return {
      ok: true,
      status: 200,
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
  assert.equal(result.successCount, 2);
  assert.equal(result.failedCount, 1);
  assert.match(result.explanation, /endpoint is responding inconsistently/i);
  assert.match(result.explanation, /does not indicate your connection is unstable/i);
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

test('classifyConnectivityOutcome handles mixed genuine network failure + server error as Connection unstable', () => {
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
  assert.match(summary.explanation, /network\/DNS errors/i);
  assert.match(summary.explanation, /HTTP server errors/i);
});
