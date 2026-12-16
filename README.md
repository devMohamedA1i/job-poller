# rt-job-poller

Adaptive long-running task poller with exponential backoff, visibility-aware throttling, and AbortSignal support. Built with TypeScript for realtime sync, state machines, and presence, it runs locally in the browser and its test suite is fully testable offline.

## Problem

Job polling loops hammer servers in background tabs and spin hot on errors. This poller backs off exponentially, slows when hidden, and stops cleanly on abort.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { JobPoller } from 'rt-job-poller';

const poller = new JobPoller(fetchJobStatus, { intervalMs: 2000, onResult: render });
poller.start();
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Polling is tick-driven (`tick(now)`) so tests control time. Failures grow the delay ×2 (capped), hidden tabs multiply it, and an `AbortLike` signal halts polling immediately. Results/errors route to callbacks.

## Usage

```ts
import { adaptiveDelay } from 'rt-job-poller';

console.log(adaptiveDelay(1000, 2, false));
```

## License

Apache-2.0. See [LICENSE](LICENSE).
