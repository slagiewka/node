// AbortController and AbortSignal.timeout creation throughput.
// Run:
//   ./node abort-controller-bench.mjs
//   bun run abort-controller-bench.mjs
//   deno run abort-controller-bench.mjs
// Options: --scenario=all|controller|timeout --n=1000000 --warmup=10000 --delay=1

const args = globalThis.Deno?.args ?? globalThis.process?.argv?.slice(2) ?? [];
const arg = (name, fallback) =>
  args.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;

const scenario = arg('scenario', 'all');
const iterations = Number(arg('n', '1000000'));
const warmupIterations = Number(arg('warmup', '10000'));
const delay = Number(arg('delay', '1'));

if (!Number.isSafeInteger(iterations) || iterations <= 0) {
  throw new TypeError('--n must be a positive safe integer');
}
if (!Number.isSafeInteger(warmupIterations) || warmupIterations < 0) {
  throw new TypeError('--warmup must be a non-negative safe integer');
}
if (!Number.isSafeInteger(delay) || delay < 0 || delay > 0xffffffff) {
  throw new TypeError('--delay must be an unsigned 32-bit integer');
}

const runtime = globalThis.Bun !== undefined ?
  `Bun ${globalThis.Bun.version}` :
  globalThis.Deno !== undefined ?
    `Deno ${globalThis.Deno.version.deno} (V8 ${globalThis.Deno.version.v8})` :
    `Node.js ${globalThis.process.version}`;

let sink;

function createControllerSignals(n) {
  let signal;
  for (let i = 0; i < n; i++) {
    signal = new AbortController().signal;
  }
  sink = signal;
}

function createTimeoutSignals(n) {
  let signal;
  for (let i = 0; i < n; i++) {
    signal = AbortSignal.timeout(delay);
  }
  sink = signal;
}

const benchmarks = {
  controller: ['AbortController.signal', createControllerSignals],
  timeout: ['AbortSignal.timeout', createTimeoutSignals],
};

const selected = scenario === 'all' ?
  Object.keys(benchmarks) :
  [scenario];

for (const name of selected) {
  if (benchmarks[name] === undefined) {
    throw new TypeError(`unknown --scenario=${name}; expected all, controller, or timeout`);
  }
}

console.log(runtime);
console.log(
  `${iterations.toLocaleString('en-US')} iterations, ` +
  `${warmupIterations.toLocaleString('en-US')} warmup iterations`);

for (const name of selected) {
  const [label, run] = benchmarks[name];
  run(warmupIterations);

  const start = performance.now();
  run(iterations);
  const elapsed = performance.now() - start;
  const operationsPerSecond = iterations / (elapsed / 1000);

  console.log(
    `${label.padEnd(24)} ${operationsPerSecond.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    }).padStart(15)} ops/s  ${elapsed.toFixed(2).padStart(10)} ms`);
}

if (sink === undefined) {
  throw new Error('benchmark result was not retained');
}
