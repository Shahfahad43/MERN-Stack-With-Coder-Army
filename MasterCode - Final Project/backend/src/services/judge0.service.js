const JUDGE0_BASE_URL = (
  process.env.ONLINECOMPILER_JUDGE0_URL ||
  "https://api.onlinecompiler.io/api/judge0"
).replace(/\/+$/, "");

const LANGUAGE_ID_MAP = {
  javascript: Number(process.env.JUDGE0_LANG_JAVASCRIPT) || 102,
  python: Number(process.env.JUDGE0_LANG_PYTHON) || 113,
  cpp: Number(process.env.JUDGE0_LANG_CPP) || 105,
  java: Number(process.env.JUDGE0_LANG_JAVA) || 91,
};

const toBase64 = (str = "") =>
  Buffer.from(String(str), "utf8").toString("base64");

const fromBase64 = (str) =>
  str ? Buffer.from(String(str), "base64").toString("utf8") : "";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeOutput = (value = "") =>
  String(value)
    .replace(/\r\n/g, "\n")
    .trim()
    .replace(/,\s+/g, ",")
    .replace(/\[\s+/g, "[")
    .replace(/\s+\]/g, "]");

const getHeaders = () => {
  if (!process.env.ONLINECOMPILER_API_KEY) {
    throw new Error(
      "ONLINECOMPILER_API_KEY is missing in environment variables",
    );
  }
  return {
    "Content-Type": "application/json",
    "X-Auth-Token": process.env.ONLINECOMPILER_API_KEY,
  };
};

const getLanguageId = (language) => {
  const normalized = String(language || "")
    .toLowerCase()
    .trim();
  const id = LANGUAGE_ID_MAP[normalized];
  if (!id) {
    throw new Error(`Unsupported language: ${language}`);
  }
  return id;
};

const executeSingleCase = async ({
  language,
  sourceCode,
  stdin = "",
  expectedOutput,
  cpuTimeLimit = 2,
  memoryLimitKb = 128000,
  maxPolls = 25,
  pollIntervalMs = 700,
}) => {
  const languageId = getLanguageId(language);
  const headers = getHeaders();

  const hasExpected = expectedOutput !== undefined && expectedOutput !== null;

  const payload = {
    language_id: languageId,
    source_code: toBase64(sourceCode),
    stdin: toBase64(stdin),
    cpu_time_limit: cpuTimeLimit,
    memory_limit: memoryLimitKb,
  };

  if (hasExpected) {
    payload.expected_output = toBase64(expectedOutput);
  }

  const createRes = await fetch(
    `${JUDGE0_BASE_URL}/submissions?base64_encoded=true&wait=false`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    },
  );

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(
      `Judge0 create submission failed (${createRes.status}): ${errText}`,
    );
  }

  let data = await createRes.json();
  const token = data.token;

  if (!token) {
    throw new Error("Judge0 did not return a submission token");
  }

  let attempts = 0;
  while (
    attempts < maxPolls &&
    (!data.status || data.status.id === 1 || data.status.id === 2)
  ) {
    await sleep(pollIntervalMs);
    attempts += 1;

    const statusRes = await fetch(
      `${JUDGE0_BASE_URL}/submissions/${encodeURIComponent(token)}?base64_encoded=true`,
      {
        method: "GET",
        headers,
      },
    );

    if (!statusRes.ok) {
      const errText = await statusRes.text();
      throw new Error(`Judge0 poll failed (${statusRes.status}): ${errText}`);
    }

    data = await statusRes.json();
  }

  const statusId = data.status?.id || 0;
  const statusDescription = data.status?.description || "Unknown";
  const stdout = fromBase64(data.stdout).replace(/\r\n/g, "\n").trimEnd();
  const stderr = fromBase64(data.stderr).replace(/\r\n/g, "\n").trim();
  const compileOutput = fromBase64(data.compile_output)
    .replace(/\r\n/g, "\n")
    .trim();
  const message = fromBase64(data.message).replace(/\r\n/g, "\n").trim();
  const timeMs = data.time ? Math.round(parseFloat(data.time) * 1000) : 0;
  const memoryKb = data.memory ? Number(data.memory) : 0;

  let passed = false;
  if (hasExpected) {
    passed =
      statusId === 3 &&
      normalizeOutput(stdout) === normalizeOutput(expectedOutput);
  } else {
    passed = statusId === 3 && !stderr && !compileOutput;
  }

  return {
    token,
    statusId,
    statusDescription,
    passed,
    stdout,
    stderr,
    compileOutput: compileOutput || message,
    timeMs,
    memoryKb,
  };
};

const mapJudgeStatus = (results, hasAnyExpectedOutput) => {
  for (const r of results) {
    if (r.statusId === 6) {
      return {
        status: "Compilation Error",
        errorOutput: r.compileOutput || r.stderr,
      };
    }
    if (r.statusId === 5) {
      return {
        status: "Time Limit Exceeded",
        errorOutput: r.stderr || "Time limit exceeded",
      };
    }
    if (r.statusId >= 7 && r.statusId <= 14) {
      return {
        status: "Runtime Error",
        errorOutput: r.stderr || r.compileOutput || r.statusDescription,
      };
    }
    if (r.statusId === 1 || r.statusId === 2) {
      return {
        status: "Processing Timeout",
        errorOutput: "Execution is still processing on Judge0. Try again.",
      };
    }
  }

  if (!hasAnyExpectedOutput) {
    const failed = results.find((r) => !r.passed);
    if (failed) {
      return {
        status: "Runtime Error",
        errorOutput:
          failed.stderr || failed.compileOutput || failed.statusDescription,
      };
    }
    return { status: "Executed", errorOutput: "" };
  }

  const allPassed = results.every((r) => r.passed);
  if (allPassed) {
    return { status: "Accepted", errorOutput: "" };
  }

  return {
    status: "Wrong Answer",
    errorOutput: "",
  };
};

const runTestSuite = async ({
  language,
  sourceCode,
  testCases,
  cpuTimeLimit = 2,
}) => {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new Error("At least one test case is required");
  }

  const hasAnyExpectedOutput = testCases.some(
    (tc) => tc.output !== undefined && tc.output !== null,
  );

  const testCaseResults = [];
  let maxRuntimeMs = 0;
  let maxMemoryKb = 0;
  let passedCount = 0;

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const execResult = await executeSingleCase({
      language,
      sourceCode,
      stdin: tc.input ?? "",
      expectedOutput: tc.output,
      cpuTimeLimit,
    });

    if (execResult.passed) passedCount += 1;
    if (execResult.timeMs > maxRuntimeMs) maxRuntimeMs = execResult.timeMs;
    if (execResult.memoryKb > maxMemoryKb) maxMemoryKb = execResult.memoryKb;

    testCaseResults.push({
      testCaseIndex: i,
      isHidden: Boolean(tc.isHidden),
      passed: execResult.passed,
      statusId: execResult.statusId,
      statusDescription: execResult.statusDescription,
      stdout: execResult.stdout,
      actualOutput: execResult.stdout,
      stderr: execResult.stderr,
      compileOutput: execResult.compileOutput,
      timeMs: execResult.timeMs,
      memoryKb: execResult.memoryKb,
    });
  }

  const { status, errorOutput } = mapJudgeStatus(
    testCaseResults,
    hasAnyExpectedOutput,
  );

  return {
    status,
    passedTestCases: passedCount,
    totalTestCases: testCases.length,
    runtimeMs: maxRuntimeMs,
    memoryKb: maxMemoryKb,
    errorOutput,
    testCaseResults,
  };
};

module.exports = {
  LANGUAGE_ID_MAP,
  getLanguageId,
  executeSingleCase,
  runTestSuite,
};
