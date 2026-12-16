import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Chip,
  Button,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  InputAdornment,
} from "@mui/material";
import { Search, CheckCircle2, Circle } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import Header from "../components/Header";

const MAX_PAGES = 10;
const PAGE_SIZE = 10;

const DIFFICULTY_STYLES = {
  Easy: { bgcolor: "#052e16", color: "#4ade80", border: "1px solid #14532d" },
  Medium: { bgcolor: "#422006", color: "#fbbf24", border: "1px solid #78350f" },
  Hard: { bgcolor: "#450a0a", color: "#f87171", border: "1px solid #7f1d1d" },
};

const darkFieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#000000",
    color: "#ffffff",
    "& fieldset": { borderColor: "#242424" },
    "&:hover fieldset": { borderColor: "#404040" },
    "&.Mui-focused fieldset": { borderColor: "#ffffff" },
  },
  "& .MuiInputLabel-root": {
    color: "#a3a3a3",
    "&.Mui-focused": { color: "#ffffff" },
  },
  "& .MuiSvgIcon-root": {
    color: "#a3a3a3",
  },
};

const extractSolvedId = (entry) => {
  if (!entry) return "";
  if (typeof entry === "string" || typeof entry === "number") {
    return String(entry);
  }
  if (typeof entry === "object") {
    const raw = entry.problemId ?? entry.problem ?? entry._id ?? entry.id ?? "";
    if (typeof raw === "object" && raw !== null) {
      return String(raw._id ?? raw.id ?? "");
    }
    return String(raw);
  }
  return "";
};

export default function ProblemsPage() {
  const { user } = useSelector((state) => state.auth);

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [solveStatus, setSolveStatus] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    const loadProblems = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axiosInstance.get("/problems");
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.problems)
            ? res.data.problems
            : [];
        if (active) {
          setProblems(list);
        }
      } catch (err) {
        const msg = err?.message || "Failed to load problems";
        if (active) {
          setError(msg);
        }
        toast.error(msg);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProblems();
    return () => {
      active = false;
    };
  }, []);

  const solvedIdSet = useMemo(() => {
    const entries = Array.isArray(user?.solvedProblems)
      ? user.solvedProblems
      : [];
    const ids = new Set();

    for (const item of entries) {
      const id = extractSolvedId(item);
      if (id) {
        ids.add(id);
      }
    }

    return ids;
  }, [user]);

  const checkIsSolved = useCallback(
    (problem) => {
      const candidateIds = [problem?._id, problem?.id]
        .filter(Boolean)
        .map(String);
      return candidateIds.some((id) => solvedIdSet.has(id));
    },
    [solvedIdSet],
  );

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    for (const p of problems) {
      if (Array.isArray(p.tags)) {
        for (const t of p.tags) {
          if (t) tagSet.add(String(t));
        }
      }
    }
    return Array.from(tagSet).sort();
  }, [problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return problems.filter((problem) => {
      const isSolved = checkIsSolved(problem);

      if (
        difficulty !== "all" &&
        String(problem.difficulty || "").toLowerCase() !==
          difficulty.toLowerCase()
      ) {
        return false;
      }

      if (solveStatus === "solved" && !isSolved) {
        return false;
      }

      if (solveStatus === "remaining" && isSolved) {
        return false;
      }

      if (selectedTag !== "all") {
        const tags = Array.isArray(problem.tags) ? problem.tags : [];
        if (!tags.includes(selectedTag)) {
          return false;
        }
      }

      if (q) {
        const titleMatch = String(problem.title || "")
          .toLowerCase()
          .includes(q);
        const tagMatch = Array.isArray(problem.tags)
          ? problem.tags.some((t) => String(t).toLowerCase().includes(q))
          : false;
        if (!titleMatch && !tagMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    problems,
    difficulty,
    solveStatus,
    selectedTag,
    searchQuery,
    checkIsSolved,
  ]);

  const totalPages = Math.min(
    MAX_PAGES,
    Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE)),
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  const paginatedProblems = useMemo(() => {
    const startIndex = (page - 1) * PAGE_SIZE;
    return filteredProblems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredProblems, page]);

  const resetFilters = () => {
    setSearchQuery("");
    setDifficulty("all");
    setSolveStatus("all");
    setSelectedTag("all");
    setPage(1);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#000000",
        color: "#ffffff",
      }}
    >
      <Header />

      <Container maxWidth="lg" sx={{ py: { xs: 4, sm: 6 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em">
              Problems
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af", mt: 0.5 }}>
              Showing {paginatedProblems.length} of {filteredProblems.length}{" "}
              matching problems (max {MAX_PAGES} pages)
            </Typography>
          </Box>

          <Button
            variant="outlined"
            disableRipple
            onClick={resetFilters}
            sx={{
              color: "#d4d4d4",
              borderColor: "#262626",
              textTransform: "none",
              "&:hover": { borderColor: "#525252", bgcolor: "#0d0d0d" },
            }}
          >
            Reset Filters
          </Button>
        </Stack>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            bgcolor: "#080808",
            border: "1px solid #1f1f1f",
            borderRadius: 2.5,
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                md: "2fr 1fr 1fr 1fr",
              },
              gap: 2,
            }}
          >
            <TextField
              label="Search title or tag"
              size="small"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              sx={darkFieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={16} color="#9ca3af" />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              select
              label="Difficulty"
              size="small"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setPage(1);
              }}
              sx={darkFieldSx}
            >
              <MenuItem value="all">All Difficulties</MenuItem>
              <MenuItem value="Easy">Easy</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="Hard">Hard</MenuItem>
            </TextField>

            <TextField
              select
              label="Status"
              size="small"
              value={solveStatus}
              onChange={(e) => {
                setSolveStatus(e.target.value);
                setPage(1);
              }}
              sx={darkFieldSx}
            >
              <MenuItem value="all">All Problems</MenuItem>
              <MenuItem value="solved">Solved</MenuItem>
              <MenuItem value="remaining">Remaining</MenuItem>
            </TextField>

            <TextField
              select
              label="Topic Tag"
              size="small"
              value={selectedTag}
              onChange={(e) => {
                setSelectedTag(e.target.value);
                setPage(1);
              }}
              sx={darkFieldSx}
            >
              <MenuItem value="all">All Tags</MenuItem>
              {availableTags.map((tag) => (
                <MenuItem key={tag} value={tag}>
                  {tag}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </Paper>

        {loading && (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
            <CircularProgress sx={{ color: "#ffffff" }} />
          </Box>
        )}

        {!loading && error && (
          <Alert
            severity="error"
            sx={{
              mb: 3,
              bgcolor: "#1f0909",
              color: "#fca5a5",
              border: "1px solid #7f1d1d",
            }}
          >
            {error}
          </Alert>
        )}

        {!loading && !error && (
          <>
            <TableContainer
              component={Paper}
              elevation={0}
              sx={{
                bgcolor: "#080808",
                border: "1px solid #1f1f1f",
                borderRadius: 2.5,
              }}
            >
              <Table>
                <TableHead>
                  <TableRow
                    sx={{
                      "& th": { borderColor: "#1f1f1f", color: "#9ca3af" },
                    }}
                  >
                    <TableCell width={80}>Status</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell width={130}>Difficulty</TableCell>
                    <TableCell>Tags</TableCell>
                    <TableCell align="right" width={130}>
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedProblems.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        align="center"
                        sx={{ py: 6, color: "#9ca3af", borderColor: "#1f1f1f" }}
                      >
                        No problems match the selected filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedProblems.map((problem) => {
                      const id = String(problem._id || problem.id || "");
                      const slugOrId = problem.slug || id;
                      const isSolved = checkIsSolved(problem);
                      const diffStyle = DIFFICULTY_STYLES[
                        problem.difficulty
                      ] || {
                        bgcolor: "#141414",
                        color: "#d4d4d4",
                        border: "1px solid #262626",
                      };

                      return (
                        <TableRow
                          key={id}
                          sx={{
                            "& td": {
                              borderColor: "#171717",
                              color: "#ffffff",
                            },
                            "&:hover": { bgcolor: "#0e0e0e" },
                          }}
                        >
                          <TableCell>
                            {isSolved ? (
                              <CheckCircle2 size={18} color="#4ade80" />
                            ) : (
                              <Circle size={18} color="#525252" />
                            )}
                          </TableCell>

                          <TableCell>
                            <Typography
                              fontWeight={600}
                              sx={{ color: "#ffffff" }}
                            >
                              {problem.title}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Chip
                              label={problem.difficulty || "General"}
                              size="small"
                              sx={{ ...diffStyle, fontWeight: 600, height: 24 }}
                            />
                          </TableCell>

                          <TableCell>
                            <Stack
                              direction="row"
                              spacing={0.75}
                              flexWrap="wrap"
                              useFlexGap
                            >
                              {(Array.isArray(problem.tags)
                                ? problem.tags
                                : []
                              ).map((tag) => (
                                <Chip
                                  key={tag}
                                  label={tag}
                                  size="small"
                                  sx={{
                                    bgcolor: "#111111",
                                    color: "#d4d4d4",
                                    border: "1px solid #242424",
                                    height: 22,
                                    fontSize: "0.75rem",
                                  }}
                                />
                              ))}
                            </Stack>
                          </TableCell>

                          <TableCell align="right">
                            <Button
                              component={Link}
                              to={`/problems/${slugOrId}`}
                              variant="outlined"
                              size="small"
                              disableRipple
                              sx={{
                                color: "#ffffff",
                                borderColor: "#2a2a2a",
                                textTransform: "none",
                                "&:hover": {
                                  borderColor: "#ffffff",
                                  bgcolor: "#141414",
                                },
                              }}
                            >
                              Solve
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box
              sx={{
                mt: 4,
                display: "flex",
                justifyContent: "center",
              }}
            >
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_, value) => setPage(value)}
                shape="rounded"
                size="medium"
                sx={{
                  "& .MuiPaginationItem-root": {
                    color: "#d4d4d4",
                    borderColor: "#262626",
                  },
                  "& .Mui-selected": {
                    bgcolor: "#ffffff !important",
                    color: "#000000 !important",
                    fontWeight: 700,
                  },
                }}
              />
            </Box>
          </>
        )}
      </Container>
    </Box>
  );
}
