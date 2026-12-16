export function normalizeExecutionResult(rawData, mode = "run") {
  const payload =
    rawData?.submission || rawData?.data || rawData?.result || rawData || {};

  const testCases = Array.isArray(payload.testCaseResults)
    ? payload.testCaseResults
    : Array.isArray(payload.testCases)
      ? payload.testCases
      : Array.isArray(payload.results)
        ? payload.results
        : [];

  const totalCount =
    typeof payload.totalTestCases === "number"
      ? payload.totalTestCases
      : typeof payload.totalCount === "number"
        ? payload.totalCount
        : testCases.length;

  const passedCount =
    typeof payload.passedTestCases === "number"
      ? payload.passedTestCases
      : typeof payload.passedCount === "number"
        ? payload.passedCount
        : testCases.filter((tc) => Boolean(tc?.passed)).length;

  const status =
    payload.status ||
    payload.verdict ||
    (mode === "submit"
      ? totalCount > 0 && passedCount === totalCount
        ? "Accepted"
        : "Wrong Answer"
      : "Executed");

  const stdout =
    payload.stdout ??
    payload.output ??
    (testCases[0]
      ? (testCases[0].actualOutput ??
        testCases[0].stdout ??
        testCases[0].output ??
        "")
      : "");

  const stderr =
    payload.errorOutput ??
    payload.stderr ??
    payload.compileOutput ??
    payload.compile_output ??
    payload.error ??
    "";

  const runtime =
    payload.runtimeMs ??
    payload.runtime ??
    payload.time ??
    payload.executionTime ??
    null;

  const memory = payload.memoryKb ?? payload.memory ?? null;

  return {
    mode,
    status,
    passedCount,
    totalCount,
    testCases,
    stdout:
      typeof stdout === "string" ? stdout : JSON.stringify(stdout, null, 2),
    stderr:
      typeof stderr === "string" ? stderr : JSON.stringify(stderr, null, 2),
    runtime,
    memory,
    raw: payload,
  };
}
