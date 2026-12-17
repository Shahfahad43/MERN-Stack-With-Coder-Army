import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Tabs,
  Tab,
  MenuItem,
  TextField,
  Stack,
  Divider,
  CircularProgress,
  Alert,
} from "@mui/material";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import { normalizeExecutionResult } from "../utils/submissionResult";
import Header from "../components/Header";
import AskMasterSidePanel from "../components/AskMasterSidePanel";
import EditorialTab from "../components/EditorialTab";

import { useDispatch } from "react-redux";
import { addSolvedProblemLocal } from "../store/authSlice";

const LANGUAGES = [
  {
    label: "JavaScript",
    value: "javascript",
    monacoLang: "javascript",
    id: 102,
  },
  { label: "Python", value: "python", monacoLang: "python", id: 113 },
  { label: "C++", value: "cpp", monacoLang: "cpp", id: 105 },
  { label: "Java", value: "java", monacoLang: "java", id: 91 },
];

const DEFAULT_STARTER = {
  javascript: `// Write your solution here\nconsole.log("Hello MasterCode");`,
  python: `# Write your solution here\nprint("Hello MasterCode")`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello MasterCode" << endl;\n    return 0;\n}`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello MasterCode");\n    }\n}`,
};

const DIFFICULTY_STYLES = {
  Easy: { bgcolor: "#052e16", color: "#4ade80", border: "1px solid #14532d" },
  Medium: { bgcolor: "#422006", color: "#fbbf24", border: "1px solid #78350f" },
  Hard: { bgcolor: "#450a0a", color: "#f87171", border: "1px solid #7f1d1d" },
};

const extractStarterForLang = (problem, langKey) => {
  const starter = problem?.starterCode;
  if (!starter) return DEFAULT_STARTER[langKey] || "";
  if (typeof starter === "string") return starter;

  if (Array.isArray(starter)) {
    const match = starter.find(
      (item) =>
        String(item?.language || item?.lang || "").toLowerCase() ===
        langKey.toLowerCase(),
    );
    return match?.code || match?.starterCode || DEFAULT_STARTER[langKey] || "";
  }

  return (
    starter[langKey] ||
    starter[langKey.toLowerCase()] ||
    starter[langKey.toUpperCase()] ||
    DEFAULT_STARTER[langKey] ||
    ""
  );
};

const getStatusColor = (status = "") => {
  const s = String(status).toLowerCase();
  if (s === "accepted") return "#4ade80";
  if (s === "executed") return "#38bdf8";
  return "#f87171";
};

export default function ProblemWorkspacePage() {
  const dispatch = useDispatch();
  const { slugOrId } = useParams();

  const [askMasterOpen, setAskMasterOpen] = useState(true);

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [leftTab, setLeftTab] = useState("description");
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  const [selectedLang, setSelectedLang] = useState("javascript");
  const [code, setCode] = useState(DEFAULT_STARTER.javascript);
  const [customInput, setCustomInput] = useState("");
  const [execResult, setExecResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentLangObj = useMemo(
    () => LANGUAGES.find((l) => l.value === selectedLang) || LANGUAGES[0],
    [selectedLang],
  );

  const resolvedProblemId = problem?._id || problem?.id || slugOrId;

  useEffect(() => {
    let active = true;

    const fetchProblem = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axiosInstance.get(`/problems/${slugOrId}`);
        const doc = res.data?.problem || res.data;
        if (active && doc) {
          setProblem(doc);
          setCode(extractStarterForLang(doc, "javascript"));
          const firstInput =
            doc?.visibleTestCases?.[0]?.input ??
            doc?.visibleTestCases?.[0]?.stdin ??
            "";
          setCustomInput(firstInput);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Failed to load problem details");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    if (slugOrId) {
      fetchProblem();
    }

    return () => {
      active = false;
    };
  }, [slugOrId]);

  const loadSubmissionsForProblem = async (problemId) => {
    if (!problemId) return;
    try {
      setLoadingSubs(true);
      const res = await axiosInstance.get(`/submissions/problem/${problemId}`);
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.submissions)
          ? res.data.submissions
          : [];
      setSubmissions(list);
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingSubs(false);
    }
  };

  const handleLanguageChange = (nextLang) => {
    setSelectedLang(nextLang);
    setCode(extractStarterForLang(problem, nextLang));
  };

  const handleResetCode = () => {
    setCode(extractStarterForLang(problem, selectedLang));
    toast.success("Starter code restored");
  };

  const handleTabChange = async (_, nextTab) => {
    setLeftTab(nextTab);
    if (nextTab === "submissions" && resolvedProblemId) {
      await loadSubmissionsForProblem(resolvedProblemId);
    }
  };

  const handleRun = async () => {
    if (!code || !code.trim()) {
      toast.error("Please write some code first");
      return;
    }
    if (!resolvedProblemId) {
      toast.error("Problem ID missing");
      return;
    }

    try {
      setRunning(true);
      const payload = {
        problemId: resolvedProblemId,
        code,
        language: currentLangObj.value,
        customInput,
      };
      const res = await axiosInstance.post(
        `/submissions/run/${resolvedProblemId}`,
        payload,
      );
      const normalized = normalizeExecutionResult(res.data, "run");
      setExecResult(normalized);
      toast.success(
        normalized.status === "Executed"
          ? "Code executed"
          : `${normalized.status} (${normalized.passedCount}/${normalized.totalCount})`,
      );
    } catch (err) {
      const msg = err?.message || "Run failed";
      setExecResult({
        mode: "run",
        status: "Request Failed",
        passedCount: 0,
        totalCount: 0,
        testCases: [],
        stdout: "",
        stderr: msg,
        runtime: null,
        memory: null,
      });
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!code || !code.trim()) {
      toast.error("Please write some code first");
      return;
    }
    if (!resolvedProblemId) {
      toast.error("Problem ID missing");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        problemId: resolvedProblemId,
        code,
        language: currentLangObj.value,
      };
      const res = await axiosInstance.post(
        `/submissions/submit/${resolvedProblemId}`,
        payload,
      );
      const normalized = normalizeExecutionResult(res.data, "submit");
      setExecResult(normalized);

      if (String(normalized.status).toLowerCase() === "accepted") {
        dispatch(addSolvedProblemLocal(resolvedProblemId));
        toast.success(
          `Accepted (${normalized.passedCount}/${normalized.totalCount || normalized.passedCount} passed)`,
        );
      } else {
        toast.error(normalized.status || "Submission failed");
      }

      await loadSubmissionsForProblem(resolvedProblemId);
    } catch (err) {
      const msg = err?.message || "Submit failed";
      setExecResult({
        mode: "submit",
        status: "Request Failed",
        passedCount: 0,
        totalCount: 0,
        testCases: [],
        stdout: "",
        stderr: msg,
        runtime: null,
        memory: null,
      });
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const visibleCases = Array.isArray(problem?.visibleTestCases)
    ? problem.visibleTestCases
    : [];

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#000000",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header />

      <Box
        sx={{
          px: { xs: 2, md: 3 },
          py: 1.25,
          bgcolor: "#080808",
          borderBottom: "1px solid #1d1d1d",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          flexWrap: "wrap",
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Button
            component={Link}
            to="/problems"
            size="small"
            disableRipple
            startIcon={<ArrowLeft size={16} />}
            sx={{
              color: "#d4d4d4",
              textTransform: "none",
              "&:hover": { bgcolor: "#141414", color: "#ffffff" },
            }}
          >
            Problems
          </Button>
          <Divider
            orientation="vertical"
            flexItem
            sx={{ borderColor: "#242424" }}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<Sparkles size={15} />}
            onClick={() => setAskMasterOpen((prev) => !prev)}
            sx={{
              color: askMasterOpen ? "#4ade80" : "#ffffff",
              borderColor: askMasterOpen ? "#14532d" : "#262626",
              bgcolor: askMasterOpen ? "#052e16" : "transparent",
              textTransform: "none",
            }}
          >
            Ask Master
          </Button>
          <Typography variant="subtitle1" fontWeight={600} noWrap>
            {problem?.title || `Problem: ${slugOrId}`}
          </Typography>
        </Stack>

        {problem?.difficulty && (
          <Chip
            label={problem.difficulty}
            size="small"
            sx={{
              ...(DIFFICULTY_STYLES[problem.difficulty] || {
                bgcolor: "#141414",
                color: "#d4d4d4",
                border: "1px solid #262626",
              }),
              fontWeight: 600,
            }}
          />
        )}
      </Box>

      {loading && (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <CircularProgress sx={{ color: "#ffffff" }} />
        </Box>
      )}

      {!loading && error && (
        <Box sx={{ p: 3 }}>
          <Alert
            severity="error"
            sx={{
              bgcolor: "#1f0909",
              color: "#fca5a5",
              border: "1px solid #7f1d1d",
            }}
          >
            {error}
          </Alert>
        </Box>
      )}

      {!loading && !error && (
        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            minHeight: { md: "calc(100vh - 116px)" },
          }}
        >
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
            }}
          >
            <Box
              sx={{
                borderRight: { lg: "1px solid #1d1d1d" },
                borderBottom: { xs: "1px solid #1d1d1d", lg: "none" },
                bgcolor: "#050505",
                display: "flex",
                flexDirection: "column",
                overflowY: "auto",
              }}
            >
              <Tabs
                value={leftTab}
                onChange={handleTabChange}
                sx={{
                  px: 2,
                  borderBottom: "1px solid #1a1a1a",
                  "& .MuiTab-root": {
                    color: "#9ca3af",
                    textTransform: "none",
                    fontWeight: 500,
                  },
                  "& .Mui-selected": {
                    color: "#ffffff !important",
                  },
                  "& .MuiTabs-indicator": {
                    bgcolor: "#ffffff",
                  },
                }}
              >
                <Tab label="Description" value="description" />
                <Tab
                  label={`Submissions (${submissions.length})`}
                  value="submissions"
                />
                <Tab label="Editorial" value="editorial" />
              </Tabs>

              <Box sx={{ p: 3, flex: 1 }}>
                {leftTab === "description" ? (
                  <Stack spacing={3}>
                    <Box>
                      <Typography
                        variant="h5"
                        fontWeight={700}
                        sx={{ mb: 1.5 }}
                      >
                        {problem?.title}
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                      >
                        {(Array.isArray(problem?.tags) ? problem.tags : []).map(
                          (tag) => (
                            <Chip
                              key={tag}
                              label={tag}
                              size="small"
                              sx={{
                                bgcolor: "#111111",
                                color: "#d4d4d4",
                                border: "1px solid #242424",
                              }}
                            />
                          ),
                        )}
                      </Stack>
                    </Box>

                    <Box
                      sx={{
                        color: "#e5e5e5",
                        lineHeight: 1.75,
                        "& code": {
                          bgcolor: "#141414",
                          px: 0.75,
                          py: 0.25,
                          borderRadius: 1,
                          fontFamily: "monospace",
                        },
                        "& pre": {
                          bgcolor: "#0d0d0d",
                          p: 2,
                          borderRadius: 1.5,
                          border: "1px solid #202020",
                          overflowX: "auto",
                        },
                      }}
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {problem?.description || "No description provided."}
                      </ReactMarkdown>
                    </Box>

                    {visibleCases.length > 0 && (
                      <Stack spacing={2}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          sx={{ color: "#d4d4d4" }}
                        >
                          Visible Test Cases
                        </Typography>
                        {visibleCases.map((tc, idx) => (
                          <Paper
                            key={idx}
                            elevation={0}
                            sx={{
                              p: 2,
                              bgcolor: "#0b0b0b",
                              border: "1px solid #1f1f1f",
                              borderRadius: 2,
                              fontFamily: "monospace",
                              fontSize: "0.82rem",
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{ color: "#9ca3af", display: "block" }}
                            >
                              Case {idx + 1}
                            </Typography>
                            <Box
                              sx={{
                                mt: 1,
                                color: "#e5e5e5",
                                whiteSpace: "pre-wrap",
                              }}
                            >
                              Input: {tc.input ?? tc.stdin ?? ""}
                            </Box>
                            <Box
                              sx={{
                                mt: 0.5,
                                color: "#4ade80",
                                whiteSpace: "pre-wrap",
                              }}
                            >
                              Expected Output:{" "}
                              {tc.output ?? tc.expectedOutput ?? ""}
                            </Box>
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </Stack>
                ) : leftTab === "editorial" ? (
                  <EditorialTab problemId={problem?._id || problem?.id} />
                ) : (
                  <Box>
                    {loadingSubs ? (
                      <Box
                        sx={{
                          py: 6,
                          display: "flex",
                          justifyContent: "center",
                        }}
                      >
                        <CircularProgress size={26} sx={{ color: "#ffffff" }} />
                      </Box>
                    ) : submissions.length === 0 ? (
                      <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                        No submissions found for this problem yet.
                      </Typography>
                    ) : (
                      <Stack spacing={1.5}>
                        {submissions.map((sub, i) => {
                          const subStatus =
                            sub.status || sub.verdict || "Submitted";
                          return (
                            <Paper
                              key={sub._id || i}
                              elevation={0}
                              sx={{
                                p: 2,
                                bgcolor: "#0b0b0b",
                                border: "1px solid #1f1f1f",
                                borderRadius: 2,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <Box>
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  sx={{ color: getStatusColor(subStatus) }}
                                >
                                  {subStatus}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  sx={{ color: "#9ca3af" }}
                                >
                                  Language: {sub.language || "N/A"}
                                </Typography>
                              </Box>
                              <Typography
                                variant="caption"
                                sx={{ color: "#9ca3af" }}
                              >
                                {sub.runtimeMs || sub.runtime
                                  ? `${sub.runtimeMs || sub.runtime} ms`
                                  : ""}
                              </Typography>
                            </Paper>
                          );
                        })}
                      </Stack>
                    )}
                  </Box>
                )}
              </Box>
            </Box>

            <Box
              sx={{
                bgcolor: "#000000",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Box
                sx={{
                  px: 2,
                  py: 1.25,
                  bgcolor: "#080808",
                  borderBottom: "1px solid #1d1d1d",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <TextField
                  select
                  size="small"
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  sx={{
                    minWidth: 150,
                    "& .MuiOutlinedInput-root": {
                      bgcolor: "#000000",
                      color: "#ffffff",
                      "& fieldset": { borderColor: "#262626" },
                    },
                    "& .MuiSvgIcon-root": { color: "#a3a3a3" },
                  }}
                >
                  {LANGUAGES.map((lang) => (
                    <MenuItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </MenuItem>
                  ))}
                </TextField>

                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    disableRipple
                    startIcon={<RotateCcw size={14} />}
                    onClick={handleResetCode}
                    sx={{
                      color: "#d4d4d4",
                      borderColor: "#262626",
                      textTransform: "none",
                      "&:hover": {
                        borderColor: "#525252",
                        bgcolor: "#111111",
                      },
                    }}
                  >
                    Reset
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disableRipple
                    disabled={running || submitting}
                    startIcon={<Play size={14} />}
                    onClick={handleRun}
                    sx={{
                      color: "#ffffff",
                      borderColor: "#333333",
                      textTransform: "none",
                      "&:hover": {
                        borderColor: "#ffffff",
                        bgcolor: "#111111",
                      },
                    }}
                  >
                    {running ? "Running..." : "Run"}
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    disableRipple
                    disabled={running || submitting}
                    startIcon={<Send size={14} />}
                    onClick={handleSubmit}
                    sx={{
                      bgcolor: "#ffffff",
                      color: "#000000",
                      fontWeight: 600,
                      textTransform: "none",
                      "&:hover": { bgcolor: "#e5e5e5" },
                    }}
                  >
                    {submitting ? "Submitting..." : "Submit"}
                  </Button>
                </Stack>
              </Box>

              <Box
                sx={{
                  height: { xs: 300, lg: "46%" },
                  borderBottom: "1px solid #1d1d1d",
                }}
              >
                <Editor
                  height="100%"
                  language={currentLangObj.monacoLang}
                  value={code}
                  theme="vs-dark"
                  onChange={(val) => setCode(val ?? "")}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </Box>

              <Box
                sx={{
                  flex: 1,
                  p: 2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  bgcolor: "#050505",
                  overflowY: "auto",
                }}
              >
                <Box>
                  <Typography
                    variant="caption"
                    sx={{ color: "#9ca3af", display: "block", mb: 0.75 }}
                  >
                    Custom Input (stdin for Run)
                  </Typography>
                  <TextField
                    multiline
                    minRows={2}
                    maxRows={4}
                    fullWidth
                    placeholder="Enter custom test input..."
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        bgcolor: "#000000",
                        color: "#ffffff",
                        fontFamily: "monospace",
                        fontSize: "0.82rem",
                        "& fieldset": { borderColor: "#222222" },
                      },
                    }}
                  />
                </Box>

                {!execResult ? (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2,
                      bgcolor: "#000000",
                      border: "1px solid #1e1e1e",
                      borderRadius: 1.5,
                      color: "#8e8e8e",
                      fontFamily: "monospace",
                      fontSize: "0.82rem",
                    }}
                  >
                    Click Run to test against custom/sample input, or Submit to
                    verify all test cases.
                  </Paper>
                ) : (
                  <Stack spacing={1.5}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.5,
                        bgcolor: "#090909",
                        border: "1px solid #222222",
                        borderRadius: 1.5,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 1,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        fontWeight={700}
                        sx={{ color: getStatusColor(execResult.status) }}
                      >
                        {execResult.status}
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={2}
                        sx={{
                          color: "#a3a3a3",
                          fontSize: "0.78rem",
                          fontFamily: "monospace",
                        }}
                      >
                        {execResult.totalCount > 0 && (
                          <span>
                            Passed: {execResult.passedCount}/
                            {execResult.totalCount}
                          </span>
                        )}
                        {execResult.runtime != null && (
                          <span>Runtime: {execResult.runtime} ms</span>
                        )}
                        {execResult.memory != null && (
                          <span>Memory: {execResult.memory} KB</span>
                        )}
                      </Stack>
                    </Paper>

                    {execResult.testCases.length > 0 && (
                      <Stack spacing={1}>
                        {execResult.testCases.map((tc, idx) => {
                          const passed = Boolean(tc?.passed);
                          return (
                            <Paper
                              key={idx}
                              elevation={0}
                              sx={{
                                p: 1.5,
                                bgcolor: "#000000",
                                border: `1px solid ${passed ? "#14532d" : "#7f1d1d"}`,
                                borderRadius: 1.5,
                                fontFamily: "monospace",
                                fontSize: "0.78rem",
                              }}
                            >
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                sx={{ mb: 0.5 }}
                              >
                                <Typography
                                  variant="caption"
                                  fontWeight={700}
                                  sx={{
                                    color: passed ? "#4ade80" : "#f87171",
                                  }}
                                >
                                  Test Case {idx + 1} —{" "}
                                  {passed ? "Passed" : "Failed"}
                                </Typography>
                                {passed ? (
                                  <CheckCircle2 size={15} color="#4ade80" />
                                ) : (
                                  <XCircle size={15} color="#f87171" />
                                )}
                              </Stack>
                              {tc?.input != null && (
                                <Box
                                  sx={{
                                    color: "#d4d4d4",
                                    whiteSpace: "pre-wrap",
                                  }}
                                >
                                  Input: {tc.input}
                                </Box>
                              )}
                              {tc?.expectedOutput != null && (
                                <Box
                                  sx={{
                                    color: "#9ca3af",
                                    whiteSpace: "pre-wrap",
                                  }}
                                >
                                  Expected: {tc.expectedOutput}
                                </Box>
                              )}
                              {(tc?.actualOutput != null ||
                                tc?.stdout != null) && (
                                <Box
                                  sx={{
                                    color: passed ? "#4ade80" : "#fca5a5",
                                    whiteSpace: "pre-wrap",
                                  }}
                                >
                                  Actual: {tc.actualOutput ?? tc.stdout}
                                </Box>
                              )}
                            </Paper>
                          );
                        })}
                      </Stack>
                    )}

                    {execResult.stdout && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          bgcolor: "#000000",
                          border: "1px solid #222222",
                          borderRadius: 1.5,
                          fontFamily: "monospace",
                          fontSize: "0.8rem",
                          color: "#e5e5e5",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "#9ca3af", display: "block", mb: 0.5 }}
                        >
                          stdout
                        </Typography>
                        {execResult.stdout}
                      </Paper>
                    )}

                    {execResult.stderr && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          bgcolor: "#140707",
                          border: "1px solid #7f1d1d",
                          borderRadius: 1.5,
                          fontFamily: "monospace",
                          fontSize: "0.8rem",
                          color: "#fca5a5",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "#f87171", display: "block", mb: 0.5 }}
                        >
                          stderr / message
                        </Typography>
                        {execResult.stderr}
                      </Paper>
                    )}
                  </Stack>
                )}
              </Box>
            </Box>
          </Box>

          <AskMasterSidePanel
            open={askMasterOpen}
            onClose={() => setAskMasterOpen(false)}
            problemId={problem?._id || problem?.id}
            problemTitle={problem?.title}
            code={code}
            language={selectedLang}
          />
        </Box>
      )}
    </Box>
  );
}
