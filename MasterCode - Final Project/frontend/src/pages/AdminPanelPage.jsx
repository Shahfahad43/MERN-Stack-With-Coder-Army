import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Stack,
  Chip,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Alert,
  InputAdornment,
} from "@mui/material";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ShieldCheck,
  ArrowLeft,
  Video,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import Header from "../components/Header";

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

export default function AdminPanelPage() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [problemToDelete, setProblemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProblems = async (isActiveRef = { current: true }) => {
    try {
      setLoading(true);
      setError("");
      const res = await axiosInstance.get("/problems");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.problems)
          ? res.data.problems
          : [];
      if (isActiveRef.current) {
        setProblems(list);
      }
    } catch (err) {
      if (isActiveRef.current) {
        setError(err?.message || "Failed to load problems");
      }
    } finally {
      if (isActiveRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const activeRef = { current: true };
    loadProblems(activeRef);
    return () => {
      activeRef.current = false;
    };
  }, []);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return problems;

    return problems.filter((problem) => {
      const titleMatch = String(problem.title || "")
        .toLowerCase()
        .includes(q);
      const tagMatch = Array.isArray(problem.tags)
        ? problem.tags.some((t) => String(t).toLowerCase().includes(q))
        : false;
      const diffMatch = String(problem.difficulty || "")
        .toLowerCase()
        .includes(q);
      return titleMatch || tagMatch || diffMatch;
    });
  }, [problems, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!problemToDelete || deleting) return;
    const targetId = String(problemToDelete._id || problemToDelete.id || "");

    if (!targetId) {
      toast.error("Invalid problem ID");
      return;
    }

    try {
      setDeleting(true);
      await axiosInstance.delete(`/admin/problems/${targetId}`);
      setProblems((prev) =>
        prev.filter((p) => String(p._id || p.id) !== targetId),
      );
      toast.success(`Deleted "${problemToDelete.title}"`);
      setProblemToDelete(null);
    } catch (err) {
      toast.error(err?.message || "Failed to delete problem");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#000000", color: "#ffffff" }}>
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
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ mb: 0.75 }}
            >
              <ShieldCheck size={20} color="#ffffff" />
              <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em">
                Admin Panel
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Manage coding problems in MasterCode
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Button
              component={Link}
              to="/problems"
              variant="outlined"
              disableRipple
              startIcon={<ArrowLeft size={16} />}
              sx={{
                color: "#d4d4d4",
                borderColor: "#262626",
                textTransform: "none",
                "&:hover": { borderColor: "#525252", bgcolor: "#0d0d0d" },
              }}
            >
              View Problems
            </Button>

            <Button
              component={Link}
              to="/admin/problems/create"
              variant="contained"
              disableRipple
              startIcon={<Plus size={16} />}
              sx={{
                bgcolor: "#ffffff",
                color: "#000000",
                fontWeight: 600,
                textTransform: "none",
                "&:hover": { bgcolor: "#e5e5e5" },
              }}
            >
              Create Problem
            </Button>
          </Stack>
        </Stack>

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            bgcolor: "#080808",
            border: "1px solid #1f1f1f",
            borderRadius: 2.5,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <TextField
            label="Search problem by title, tag, or difficulty"
            size="small"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ ...darkFieldSx, minWidth: { xs: "100%", sm: 340 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color="#9ca3af" />
                </InputAdornment>
              ),
            }}
          />

          <Typography variant="body2" sx={{ color: "#9ca3af" }}>
            Total Problems: {filteredProblems.length}
          </Typography>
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
                  <TableCell>Title</TableCell>
                  <TableCell width={130}>Difficulty</TableCell>
                  <TableCell>Tags</TableCell>
                  <TableCell align="right" width={210}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProblems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      align="center"
                      sx={{ py: 6, color: "#9ca3af", borderColor: "#1f1f1f" }}
                    >
                      No problems found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProblems.map((problem) => {
                    const id = String(problem._id || problem.id || "");
                    const diffStyle = DIFFICULTY_STYLES[problem.difficulty] || {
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
                          <Typography fontWeight={600}>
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
                          <Stack
                            direction="row"
                            spacing={1}
                            justifyContent="flex-end"
                          >
                            <Button
                              component={Link}
                              to={`/admin/problems/edit/${id}`}
                              size="small"
                              variant="outlined"
                              disableRipple
                              startIcon={<Pencil size={14} />}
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
                              Update
                            </Button>

                            {/* Video */}
                            <Button
                              component={Link}
                              to="/admin/videos"
                              variant="outlined"
                              disableRipple
                              startIcon={<Video size={16} />}
                              sx={{
                                color: "#ffffff",
                                borderColor: "#262626",
                                textTransform: "none",
                                "&:hover": {
                                  borderColor: "#525252",
                                  bgcolor: "#0d0d0d",
                                },
                              }}
                            >
                              Manage Videos
                            </Button>

                            <Button
                              size="small"
                              variant="outlined"
                              disableRipple
                              disabled={deleting}
                              startIcon={<Trash2 size={14} />}
                              onClick={() => setProblemToDelete(problem)}
                              sx={{
                                color: "#f87171",
                                borderColor: "#450a0a",
                                textTransform: "none",
                                "&:hover": {
                                  borderColor: "#f87171",
                                  bgcolor: "#1f0909",
                                },
                              }}
                            >
                              Delete
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Dialog
          open={Boolean(problemToDelete)}
          onClose={() => !deleting && setProblemToDelete(null)}
          PaperProps={{
            sx: {
              bgcolor: "#0a0a0a",
              color: "#ffffff",
              border: "1px solid #242424",
              minWidth: { xs: "90vw", sm: 420 },
            },
          }}
        >
          <DialogTitle fontWeight={700}>Delete Problem?</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ color: "#9ca3af" }}>
              Are you sure you want to permanently delete{" "}
              <strong style={{ color: "#ffffff" }}>
                {problemToDelete?.title}
              </strong>
              ? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              disabled={deleting}
              onClick={() => setProblemToDelete(null)}
              sx={{ color: "#d4d4d4", textTransform: "none" }}
            >
              Cancel
            </Button>
            <Button
              disabled={deleting}
              onClick={handleConfirmDelete}
              variant="contained"
              sx={{
                bgcolor: "#dc2626",
                color: "#ffffff",
                textTransform: "none",
                "&:hover": { bgcolor: "#b91c1c" },
              }}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
