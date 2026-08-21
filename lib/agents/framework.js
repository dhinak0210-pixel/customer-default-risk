/**
 * Standard Agent Framework for Hackathon AI Judging Panel
 */

export class AgentError extends Error {
  constructor(message, agentName, isTransient = true, originalError = null) {
    super(message);
    this.name = 'AgentError';
    this.agentName = agentName;
    this.isTransient = isTransient;
    this.originalError = originalError;
  }
}

/**
 * Creates a standard agent with a uniform interface and contract.
 */
export function createAgent({ name, role, timeoutMs = 30000, run }) {
  if (!name || typeof run !== 'function') {
    throw new Error('Agent requires a valid name and run() function.');
  }

  return {
    name,
    role: role || name,
    timeoutMs,
    async execute(ctx) {
      const startTime = Date.now();
      try {
        const result = await run(ctx);
        const durationMs = Date.now() - startTime;

        return {
          score: typeof result.score === 'number' ? result.score : 0,
          feedback: result.feedback || '',
          raw: result.raw || null,
          meta: {
            status: 'COMPLETED',
            durationMs,
            failureReason: null,
            ...(result.meta || {})
          }
        };
      } catch (err) {
        const durationMs = Date.now() - startTime;
        const isTransient = isTransientError(err);

        throw new AgentError(
          err.message || 'Agent execution failed',
          name,
          isTransient,
          err
        );
      }
    }
  };
}

/**
 * Classifies whether an error is transient (retryable) or permanent.
 */
export function isTransientError(err) {
  const msg = (err.message || '').toLowerCase();
  const status = err.status || err.statusCode || 0;

  if (status >= 500 || status === 429) return true;
  if (msg.includes('rate limit') || msg.includes('timeout') || msg.includes('econnreset') || msg.includes('etimedout')) {
    return true;
  }
  if (msg.includes('private repo') || msg.includes('not found') || msg.includes('invalid url') || msg.includes('unreachable')) {
    return false;
  }
  return true;
}

/**
 * Wraps an async function with exponential backoff retries.
 */
export async function withRetry(fn, options = {}) {
  const retries = options.retries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 500;
  const backoff = options.backoff ?? 2;

  let lastError = null;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isTransient = isTransientError(err);

      if (!isTransient || attempt === retries) {
        throw err;
      }

      const delayMs = baseDelayMs * Math.pow(backoff, attempt - 1);
      console.warn(`[Retry Helper] Attempt ${attempt}/${retries} failed for operation. Retrying in ${delayMs}ms... (Error: ${err.message})`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }

  throw lastError;
}

/**
 * Runs an agent safely with timeout, retries, and degraded-mode fallback.
 */
export async function safeRunAgent(agent, ctx, options = {}) {
  const startTime = Date.now();
  const timeoutMs = options.timeoutMs || agent.timeoutMs || 30000;

  try {
    const runPromise = withRetry(() => agent.execute(ctx), {
      retries: options.retries ?? 3,
      baseDelayMs: options.baseDelayMs ?? 500,
      backoff: options.backoff ?? 2
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => {
        reject(new AgentError(`Agent timed out after ${timeoutMs}ms`, agent.name, true));
      }, timeoutMs);
    });

    return await Promise.race([runPromise, timeoutPromise]);
  } catch (err) {
    const durationMs = Date.now() - startTime;
    const failureReason = err.message || 'Unknown agent execution error';

    console.error(`⚠️ [Degraded Mode] Agent "${agent.name}" failed: ${failureReason}. Applying fallback score (0).`);

    return {
      score: 0,
      feedback: `[${agent.name}]: Execution failed (${failureReason}).`,
      raw: null,
      meta: {
        status: 'FAILED',
        durationMs,
        failureReason,
        isTransient: err.isTransient ?? true
      }
    };
  }
}
