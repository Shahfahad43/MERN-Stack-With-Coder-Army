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
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Alert,
  InputAdornment,
} from "@mui/material";
import {
  Video,
  VideoOff,
  Search,
  RefreshCw,
  Trash2,
  ArrowLeft,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import Header from "../components/Header";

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
  "& .MuiSvgIcon-root": { color: "#a3a3a3" },
};

const hasEditorialVideo = (problem) => {
  const url = problem?.editorialVideo?.videoUrl;
  return typeof url === "string" && url.trim().length > 0;
};

const getErrorMessage = (err, fallback) => {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  return (
    err?.response?.data?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
};

export default function AdminEditorialVideosPage() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [videoFilter, setVideoFilter] = useState("all"); // 'all' | 'has_video' | 'no_video'

  // Add / Replace modal state
  const [modalProblem, setModalProblem] = useState(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [publicId, setPublicId] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [durationSec, setDurationSec] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchProblems = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axiosInstance.get("/problems");
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.problems)
            ? res.data.problems
            : [];
        if (active) setProblems(list);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Failed to load problems"));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProblems();
    return () => {
      active = false;
    };
  }, []);

  const openVideoModal = (problem) => {
    const existing = problem?.editorialVideo || {};
    setModalProblem(problem);
    setVideoUrl(existing.videoUrl || "");
    setPublicId(existing.publicId || "");
    setVideoTitle(existing.title || `${problem.title} — Editorial`);
    setDurationSec(existing.durationSec ? String(existing.durationSec) : "");
    setNotes(existing.notes || "");
  };

  const closeVideoModal = () => {
    if (saving) return;
    setModalProblem(null);
    setVideoUrl("");
    setPublicId("");
    setVideoTitle("");
    setDurationSec("");
    setNotes("");
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!modalProblem || saving) return;

    if (!videoUrl.trim()) {
      toast.error("Video URL is required");
      return;
    }

    const problemId = String(modalProblem._id || modalProblem.id || "");
    const wasReplacing = hasEditorialVideo(modalProblem);

    const payload = {
      videoUrl: videoUrl.trim(),
      publicId: publicId.trim(),
      title: videoTitle.trim() || `${modalProblem.title} — Editorial`,
      durationSec: durationSec.trim() ? Number(durationSec) : 0,
      notes: notes.trim(),
    };

    try {
      setSaving(true);
      const res = await axiosInstance.put(
        `/video/admin/problems/${problemId}/editorial-video`,
        payload,
      );
      const savedVideo = res.data?.editorialVideo || {
        ...payload,
        updatedAt: new Date().toISOString(),
      };

      setProblems((prev) =>
        prev.map((p) =>
          String(p._id || p.id) === problemId
            ? { ...p, editorialVideo: savedVideo }
            : p,
        ),
      );

      toast.success(
        wasReplacing
          ? `Replaced editorial video for "${modalProblem.title}"`
          : `Added editorial video for "${modalProblem.title}"`,
      );
      setModalProblem(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save editorial video"));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const problemId = String(deleteTarget._id || deleteTarget.id || "");

    try {
      setDeleting(true);
      await axiosInstance.delete(
        `/video/admin/problems/${problemId}/editorial-video`,
      );

      setProblems((prev) =>
        prev.map((p) =>
          String(p._id || p.id) === problemId
            ? { ...p, editorialVideo: null }
            : p,
        ),
      );

      toast.success(`Deleted editorial video for "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete editorial video"));
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const withVideo = problems.filter(hasEditorialVideo).length;
    return {
      total: problems.length,
      withVideo,
      withoutVideo: problems.length - withVideo,
    };
  }, [problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return problems.filter((problem) => {
      const hasVid = hasEditorialVideo(problem);

      if (videoFilter === "has_video" && !hasVid) return false;
      if (videoFilter === "no_video" && hasVid) return false;

      if (q) {
        const titleMatch = String(problem.title || "")
          .toLowerCase()
          .includes(q);
        const videoTitleMatch = String(problem?.editorialVideo?.title || "")
          .toLowerCase()
          .includes(q);
        if (!titleMatch && !videoTitleMatch) return false;
      }

      return true;
    });
  }, [problems, searchQuery, videoFilter]);

  const isModalReplacing = hasEditorialVideo(modalProblem);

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
            <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em">
              Editorial Videos Manager
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af", mt: 0.5 }}>
              Highlight problems with or without editorial videos and manage
              Add, Replace, and Delete
            </Typography>
          </Box>

          <Button
            component={Link}
            to="/admin"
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
            Back to Admin
          </Button>
        </Stack>

        {/* Summary Highlights */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: 2.5,
            mb: 3,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              bgcolor: "#080808",
              border: "1px solid #1f1f1f",
              borderRadius: 2.5,
            }}
          >
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Total Problems
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {stats.total}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              bgcolor: "#080808",
              border: "1px solid #14532d",
              borderRadius: 2.5,
            }}
          >
            <Typography variant="body2" sx={{ color: "#4ade80" }}>
              With Editorial Video
            </Typography>
            <Typography
              variant="h4"
              fontWeight={700}
              sx={{ mt: 0.5, color: "#4ade80" }}
            >
              {stats.withVideo}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              bgcolor: "#080808",
              border: "1px solid #2a2a2a",
              borderRadius: 2.5,
            }}
          >
            <Typography variant="body2" sx={{ color: "#a3a3a3" }}>
              Without Editorial Video
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {stats.withoutVideo}
            </Typography>
          </Paper>
        </Box>

        {/* Search & Video Status Filter */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            bgcolor: "#080808",
            border: "1px solid #1f1f1f",
            borderRadius: 2.5,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr" },
            gap: 2,
          }}
        >
          <TextField
            label="Search problem or video title"
            size="small"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
            label="Editorial Video Status"
            size="small"
            value={videoFilter}
            onChange={(e) => setVideoFilter(e.target.value)}
            sx={darkFieldSx}
          >
            <MenuItem value="all">All Problems</MenuItem>
            <MenuItem value="has_video">Has Editorial Video</MenuItem>
            <MenuItem value="no_video">No Editorial Video</MenuItem>
          </TextField>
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
                  sx={{ "& th": { borderColor: "#1f1f1f", color: "#9ca3af" } }}
                >
                  <TableCell>Problem</TableCell>
                  <TableCell width={180}>Video Status</TableCell>
                  <TableCell>Editorial Title</TableCell>
                  <TableCell align="right" width={250}>
                    Manage Video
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
                      No problems match the selected filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProblems.map((problem) => {
                    const id = String(problem._id || problem.id || "");
                    const hasVid = hasEditorialVideo(problem);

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
                          {hasVid ? (
                            <Chip
                              icon={<Video size={14} color="#4ade80" />}
                              label="Has Video"
                              size="small"
                              sx={{
                                bgcolor: "#052e16",
                                color: "#4ade80",
                                border: "1px solid #14532d",
                                fontWeight: 600,
                              }}
                            />
                          ) : (
                            <Chip
                              icon={<VideoOff size={14} color="#a3a3a3" />}
                              label="No Video"
                              size="small"
                              sx={{
                                bgcolor: "#141414",
                                color: "#a3a3a3",
                                border: "1px solid #262626",
                                fontWeight: 600,
                              }}
                            />
                          )}
                        </TableCell>

                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{ color: hasVid ? "#d4d4d4" : "#737373" }}
                          >
                            {hasVid
                              ? problem.editorialVideo?.title ||
                                "Editorial Video"
                              : "—"}
                          </Typography>
                        </TableCell>

                        <TableCell align="right">
                          <Stack
                            direction="row"
                            spacing={1}
                            justifyContent="flex-end"
                          >
                            <Button
                              size="small"
                              variant="outlined"
                              disableRipple
                              startIcon={
                                hasVid ? (
                                  <RefreshCw size={14} />
                                ) : (
                                  <Plus size={14} />
                                )
                              }
                              onClick={() => openVideoModal(problem)}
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
                              {hasVid ? "Replace" : "Add Video"}
                            </Button>

                            {hasVid && (
                              <Button
                                size="small"
                                variant="outlined"
                                disableRipple
                                startIcon={<Trash2 size={14} />}
                                onClick={() => setDeleteTarget(problem)}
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
                            )}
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

        {/* Add / Replace Video Modal */}
        <Dialog
          open={Boolean(modalProblem)}
          onClose={closeVideoModal}
          PaperProps={{
            sx: {
              bgcolor: "#0a0a0a",
              color: "#ffffff",
              border: "1px solid #242424",
              width: "100%",
              maxWidth: 520,
            },
          }}
        >
          <Box component="form" onSubmit={handleSaveVideo}>
            <DialogTitle fontWeight={700}>
              {isModalReplacing
                ? `Replace Editorial Video — ${modalProblem?.title || ""}`
                : `Add Editorial Video — ${modalProblem?.title || ""}`}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField
                  label="Video URL (MP4 / Stream / Embed URL)"
                  size="small"
                  fullWidth
                  required
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  sx={darkFieldSx}
                />

                <TextField
                  label="Editorial Title"
                  size="small"
                  fullWidth
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  sx={darkFieldSx}
                />

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 2,
                  }}
                >
                  <TextField
                    label="Duration (seconds)"
                    type="number"
                    size="small"
                    fullWidth
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    sx={darkFieldSx}
                  />

                  <TextField
                    label="Public ID / Asset Key (optional)"
                    size="small"
                    fullWidth
                    value={publicId}
                    onChange={(e) => setPublicId(e.target.value)}
                    sx={darkFieldSx}
                  />
                </Box>

                <TextField
                  label="Editorial Notes (optional)"
                  multiline
                  minRows={2}
                  size="small"
                  fullWidth
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  sx={darkFieldSx}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button
                type="button"
                disabled={saving}
                onClick={closeVideoModal}
                sx={{ color: "#d4d4d4", textTransform: "none" }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                sx={{
                  bgcolor: "#ffffff",
                  color: "#000000",
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": { bgcolor: "#e5e5e5" },
                }}
              >
                {saving
                  ? "Saving..."
                  : isModalReplacing
                    ? "Replace Video"
                    : "Save Video"}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* Delete Video Confirmation Modal */}
        <Dialog
          open={Boolean(deleteTarget)}
          onClose={() => !deleting && setDeleteTarget(null)}
          PaperProps={{
            sx: {
              bgcolor: "#0a0a0a",
              color: "#ffffff",
              border: "1px solid #242424",
              maxWidth: 440,
            },
          }}
        >
          <DialogTitle fontWeight={700}>Delete Editorial Video?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ color: "#9ca3af" }}>
              Remove the editorial video from{" "}
              <strong style={{ color: "#ffffff" }}>
                {deleteTarget?.title}
              </strong>
              ? The problem itself will remain intact.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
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
              {deleting ? "Deleting..." : "Delete Video"}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
