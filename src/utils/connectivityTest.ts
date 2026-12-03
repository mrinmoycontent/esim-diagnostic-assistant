import {
  ConnectivityMode,
  ConnectivityOutcomeLabel,
  ConnectivityProbeResult,
  ConnectivityTestSummary,
} from '../types';

export const DEFAULT_CONNECTIVITY_ENDPOINT = 'https://one.one.one.one/cdn-cgi/trace';
export const CONNECTIVITY_ENDPOINT_LABEL = 'Cloudflare Edge Reachability Endpoint (1.1.1.1 / HTTPS)';
export const CONNECTIVITY_REQUEST_COUNT = 3;
export const DEFAULT_CONNECTIVITY_TIMEOUT_MS = 5000;

export interface RunConnectivityTestOptions {
  mode: ConnectivityMode;
  endpoint?: string;
  endpointLabel?: string;
  requestCount?: number;
  timeoutMs?: number;
  delayBetweenMs?: number;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
  now?: () => number;
  isOnlineFn?: () => boolean;
  onProgress?: (probesSoFar: ConnectivityProbeResult[]) => void;
}

function buildCacheBustedUrl(baseUrl: string, attempt: number, timestamp: number): string {
  const separator = baseUrl.includes('?') ? '&' : '?';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${baseUrl}${separator}_cb=${timestamp}-${attempt}-${rand}`;
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { name?: string };
  return record.name === 'AbortError';
}

export function classifyConnectivityOutcome(
  probes: ConnectivityProbeResult[],
  mode: ConnectivityMode,
  options: {
    endpointLabel?: string;
    totalPlanned?: number;
    aborted?: boolean;
    testedOfflineInterface?: boolean;
  } = {}
): ConnectivityTestSummary {
  const totalPlanned = options.totalPlanned ?? CONNECTIVITY_REQUEST_COUNT;
  const endpointLabel = options.endpointLabel ?? CONNECTIVITY_ENDPOINT_LABEL;
  const completedProbes = probes.filter((p) => p.status !== 'cancelled');
  const completedCount = completedProbes.length;
  const successful = completedProbes.filter((p) => p.status === 'success');
  const successCount = successful.length;
  const failedProbes = completedProbes.filter((p) => p.status !== 'success');
  const failedCount = failedProbes.length;

  const latencies = successful
    .map((p) => p.latencyMs)
    .filter((ms): ms is number => typeof ms === 'number' && Number.isFinite(ms));

  const averageLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((acc, v) => acc + v, 0) / latencies.length)
      : null;
  const minLatencyMs = latencies.length > 0 ? Math.min(...latencies) : null;
  const maxLatencyMs = latencies.length > 0 ? Math.max(...latencies) : null;

  const timeoutCount = failedProbes.filter((p) => p.status === 'timeout').length;
  const networkErrorCount = failedProbes.filter((p) => p.status === 'network_error').length;
  const serverErrorCount = failedProbes.filter((p) => p.status === 'server_error').length;
  const testedOfflineInterface = Boolean(options.testedOfflineInterface);

  const connectionName = mode === 'mobile_data' ? 'Mobile Data' : 'Wi-Fi';
  const modeGuidance =
    mode === 'mobile_data'
      ? 'Check your active SIM/eSIM data selection, cellular data, applicable roaming settings, and provider service.'
      : 'Check your Wi-Fi connection, router/internet service, and captive portal sign-in.';
  const sampleServerCode = failedProbes.find((p) => p.status === 'server_error')?.httpStatus;

  let outcome: ConnectivityOutcomeLabel;
  let reachabilityLabel: ConnectivityTestSummary['reachabilityLabel'];
  let explanation: string;

  if (options.aborted || completedCount < totalPlanned) {
    outcome = 'Test incomplete';
    reachabilityLabel = 'Incomplete';
    explanation = `The test ended early (${completedCount} of ${totalPlanned} checks completed). Run all ${totalPlanned} checks again without switching apps or leaving this screen to see a complete reachability result.`;
  } else if (successCount === totalPlanned) {
    outcome = 'Internet reachable';
    reachabilityLabel = 'Reachable';
    explanation =
      mode === 'mobile_data'
        ? `All ${totalPlanned} lightweight test requests succeeded over your active Mobile Data connection (average ${averageLatencyMs} ms). Your browser can reach external internet servers, though this does not identify which SIM carried traffic or measure full download speed.`
        : `All ${totalPlanned} lightweight test requests succeeded over your active Wi-Fi connection (average ${averageLatencyMs} ms). Your Wi-Fi connection can reach external internet servers, though this does not measure full download speed.`;
  } else if (serverErrorCount > 0 && timeoutCount === 0 && networkErrorCount === 0) {
    outcome = 'Test incomplete';
    reachabilityLabel = 'Incomplete';
    if (successCount > 0) {
      explanation = `${successCount} of ${totalPlanned} requests succeeded while ${serverErrorCount} received HTTP ${sampleServerCode ?? 'server'} error responses over ${connectionName} (no timeout or network failures occurred). The test endpoint is responding inconsistently — this does not indicate your connection is unstable.`;
    } else {
      explanation = `All ${totalPlanned} requests reached the test server but received HTTP ${sampleServerCode ?? 'server'} error responses over ${connectionName} (no timeout or network failures occurred). This indicates a test-server issue rather than a confirmed failure on your internet connection.`;
    }
  } else if (successCount > 0) {
    outcome = 'Connection unstable';
    reachabilityLabel = 'Partially reachable';
    const parts: string[] = [];
    if (timeoutCount > 0) parts.push(`${timeoutCount} request(s) timed out`);
    if (networkErrorCount > 0) parts.push(`${networkErrorCount} request(s) had network/DNS errors`);
    if (serverErrorCount > 0) parts.push(`${serverErrorCount} request(s) returned HTTP server errors`);
    explanation = `${successCount} of ${totalPlanned} requests succeeded and ${failedCount} failed over ${connectionName} (${parts.join(', ')}). Traffic is getting through intermittently. ${modeGuidance}`;
  } else {
    outcome = 'No response';
    reachabilityLabel = 'Not reachable';
    if (testedOfflineInterface) {
      explanation =
        mode === 'mobile_data'
          ? `Your browser reports the device network interface is offline and all ${totalPlanned} requests received no response. Check that cellular data and your active SIM/eSIM data selection are ON and Airplane Mode is OFF.`
          : `Your browser reports the device network interface is offline and all ${totalPlanned} requests received no response. Check your Wi-Fi connection and router/internet service.`;
    } else if (timeoutCount === totalPlanned) {
      explanation =
        mode === 'mobile_data'
          ? `All ${totalPlanned} requests timed out waiting for a reply over Mobile Data. ${modeGuidance} Do not assume a confirmed carrier outage from this test alone.`
          : `All ${totalPlanned} requests timed out waiting for a reply over Wi-Fi. ${modeGuidance}`;
    } else {
      explanation =
        mode === 'mobile_data'
          ? `None of the ${totalPlanned} requests received a valid internet reply over Mobile Data (${timeoutCount} timed out, ${networkErrorCount} network/DNS errors${serverErrorCount ? `, ${serverErrorCount} server errors` : ''}). ${modeGuidance} This browser test alone cannot confirm a carrier-wide outage.`
          : `None of the ${totalPlanned} requests received a valid internet reply over Wi-Fi (${timeoutCount} timed out, ${networkErrorCount} network/DNS errors${serverErrorCount ? `, ${serverErrorCount} server errors` : ''}). ${modeGuidance}`;
    }
  }

  return {
    mode,
    endpointLabel,
    outcome,
    reachabilityLabel,
    successCount,
    failedCount,
    completedCount,
    totalPlanned,
    averageLatencyMs,
    minLatencyMs,
    maxLatencyMs,
    probes,
    explanation,
    testedOfflineInterface,
  };
}

export async function runConnectivityTest(
  options: RunConnectivityTestOptions
): Promise<ConnectivityTestSummary> {
  const endpoint = options.endpoint ?? DEFAULT_CONNECTIVITY_ENDPOINT;
  const endpointLabel = options.endpointLabel ?? CONNECTIVITY_ENDPOINT_LABEL;
  const requestCount = options.requestCount ?? CONNECTIVITY_REQUEST_COUNT;
  const timeoutMs = options.timeoutMs ?? DEFAULT_CONNECTIVITY_TIMEOUT_MS;
  const delayBetweenMs = options.delayBetweenMs ?? 150;
  const fetchFn = options.fetchFn ?? fetch;
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const isOnlineFn =
    options.isOnlineFn ??
    (() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true));

  const probes: ConnectivityProbeResult[] = [];
  const testedOfflineInterface = !isOnlineFn();

  for (let attempt = 1; attempt <= requestCount; attempt++) {
    if (options.signal?.aborted) {
      probes.push({
        attempt,
        status: 'cancelled',
        latencyMs: null,
        errorDetail: 'Test cancelled by user or navigation',
      });
      options.onProgress?.([...probes]);
      return classifyConnectivityOutcome(probes, options.mode, {
        endpointLabel,
        totalPlanned: requestCount,
        aborted: true,
        testedOfflineInterface,
      });
    }

    const requestController = new AbortController();
    let timedOut = false;

    const onParentAbort = () => {
      requestController.abort();
    };
    options.signal?.addEventListener('abort', onParentAbort, { once: true });

    const timeoutId = setTimeout(() => {
      timedOut = true;
      requestController.abort();
    }, timeoutMs);

    const startTime = now();
    const requestUrl = buildCacheBustedUrl(endpoint, attempt, Date.now());

    try {
      const response = await fetchFn(requestUrl, {
        method: 'GET',
        cache: 'no-store',
        mode: 'cors',
        credentials: 'omit',
        signal: requestController.signal,
      });

      const elapsed = Math.max(1, Math.round(now() - startTime));

      // Cancel/ignore response body immediately — never parse, read, or store IP/payload content.
      try {
        await response.body?.cancel?.();
      } catch {
        // Ignore stream cancel errors
      }

      if (response.ok) {
        probes.push({
          attempt,
          status: 'success',
          latencyMs: elapsed,
          httpStatus: response.status,
        });
      } else {
        probes.push({
          attempt,
          status: 'server_error',
          latencyMs: elapsed,
          httpStatus: response.status,
          errorDetail: `Endpoint returned HTTP ${response.status}`,
        });
      }
    } catch (err) {
      const elapsed = Math.max(1, Math.round(now() - startTime));

      if (options.signal?.aborted && !timedOut) {
        probes.push({
          attempt,
          status: 'cancelled',
          latencyMs: null,
          errorDetail: 'Test cancelled before completion',
        });
        options.onProgress?.([...probes]);
        return classifyConnectivityOutcome(probes, options.mode, {
          endpointLabel,
          totalPlanned: requestCount,
          aborted: true,
          testedOfflineInterface,
        });
      }

      if (timedOut || isAbortError(err)) {
        probes.push({
          attempt,
          status: 'timeout',
          latencyMs: elapsed,
          errorDetail: `Timed out after ${timeoutMs} ms`,
        });
      } else {
        const errMessage = err instanceof Error ? err.message : 'Network or DNS error';
        probes.push({
          attempt,
          status: 'network_error',
          latencyMs: null,
          errorDetail: errMessage,
        });
      }
    } finally {
      clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', onParentAbort);
    }

    options.onProgress?.([...probes]);

    if (attempt < requestCount && delayBetweenMs > 0 && !options.signal?.aborted) {
      await new Promise<void>((resolve) => {
        const waitId = setTimeout(resolve, delayBetweenMs);
        options.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(waitId);
            resolve();
          },
          { once: true }
        );
      });
    }
  }

  return classifyConnectivityOutcome(probes, options.mode, {
    endpointLabel,
    totalPlanned: requestCount,
    aborted: Boolean(options.signal?.aborted),
    testedOfflineInterface,
  });
}
