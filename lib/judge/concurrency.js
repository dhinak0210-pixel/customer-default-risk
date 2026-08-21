/**
 * Concurrency Limiter Queue for Hackathon AI Judging Panel
 */

export const MAX_CONCURRENCY = 3;

/**
 * Runs an array of task functions with controlled max concurrency.
 */
export async function runConcurrently(tasks, maxConcurrency = MAX_CONCURRENCY) {
  const results = new Array(tasks.length);
  let executing = [];
  let index = 0;

  for (const task of tasks) {
    const taskIndex = index++;
    const p = Promise.resolve().then(() => task()).then(res => {
      results[taskIndex] = res;
    });

    executing.push(p);

    if (executing.length >= maxConcurrency) {
      await Promise.race(executing);
      executing = executing.filter(e => e !== p);
    }
  }

  await Promise.all(executing);
  return results;
}
