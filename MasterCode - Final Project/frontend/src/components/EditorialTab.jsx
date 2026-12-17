import { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Divider,
} from "@mui/material";
import { Video, VideoOff, Clock, FileText } from "lucide-react";
import axiosInstance from "../api/axiosInstance";

const formatDuration = (seconds) => {
  const total = Number(seconds) || 0;
  if (total <= 0) return null;
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const getEmbedUrl = (rawUrl) => {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    // Standard YouTube watch link
    if (url.hostname.includes("youtube.com") && url.searchParams.get("v")) {
      return `https://www.youtube.com/embed/${url.searchParams.get("v")}`;
    }
    // Short youtu.be link
    if (url.hostname === "youtu.be") {
      const id = url.pathname.replace("/", "");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    // Already an embed link or Vimeo player link
    if (
      url.pathname.includes("/embed/") ||
      url.hostname.includes("player.vimeo.com")
    ) {
      return rawUrl;
    }
    return null;
  } catch {
    return null;
  }
};

export default function EditorialTab({ problemId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [video, setVideo] = useState(null);

  useEffect(() => {
    if (!problemId) return;
    let active = true;

    const loadEditorial = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axiosInstance.get(
          `/video/problems/${problemId}/editorial-video`,
        );
        if (!active) return;
        setVideo(res.data?.hasVideo ? res.data.editorialVideo : null);
      } catch (err) {
        if (!active) return;
        const msg =
          err?.response?.data?.message ||
          err?.data?.message ||
          err?.message ||
          "Failed to load editorial video";
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadEditorial();
    return () => {
      active = false;
    };
  }, [problemId]);

  if (loading) {
    return (
      <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
        <CircularProgress size={26} sx={{ color: "#ffffff" }} />
      </Box>
    );
  }

  if (error) {
    return (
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
    );
  }

  if (!video || !video.videoUrl) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: 4,
          textAlign: "center",
          bgcolor: "#080808",
          border: "1px solid #1f1f1f",
          borderRadius: 2,
        }}
      >
        <VideoOff size={32} color="#525252" />
        <Typography variant="subtitle1" fontWeight={600} sx={{ mt: 1.5 }}>
          No Editorial Video Yet
        </Typography>
        <Typography variant="body2" sx={{ color: "#9ca3af", mt: 0.5 }}>
          The editorial walkthrough for this problem has not been added yet.
        </Typography>
      </Paper>
    );
  }

  const embedUrl = getEmbedUrl(video.videoUrl);
  const formattedDuration = formatDuration(video.durationSec);

  return (
    <Stack spacing={2.5}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Video size={18} color="#4ade80" />
          <Typography variant="h6" fontWeight={700}>
            {video.title || "Editorial Walkthrough"}
          </Typography>
        </Stack>

        {formattedDuration && (
          <Chip
            icon={<Clock size={13} color="#d4d4d4" />}
            label={formattedDuration}
            size="small"
            sx={{
              bgcolor: "#141414",
              color: "#d4d4d4",
              border: "1px solid #262626",
            }}
          />
        )}
      </Stack>

      {/* Video Player */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          aspectRatio: "16 / 9",
          bgcolor: "#000000",
          border: "1px solid #1f1f1f",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        {embedUrl ? (
          <Box
            component="iframe"
            src={embedUrl}
            title={video.title || "Editorial Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sx={{ width: "100%", height: "100%", border: 0 }}
          />
        ) : (
          <Box
            component="video"
            src={video.videoUrl}
            controls
            preload="metadata"
            sx={{ width: "100%", height: "100%", display: "block" }}
          />
        )}
      </Box>

      {/* Optional Editorial Notes */}
      {video.notes && (
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            bgcolor: "#080808",
            border: "1px solid #1f1f1f",
            borderRadius: 2,
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <FileText size={16} color="#a3a3a3" />
            <Typography variant="subtitle2" fontWeight={700}>
              Editorial Notes
            </Typography>
          </Stack>
          <Divider sx={{ borderColor: "#1a1a1a", mb: 1.5 }} />
          <Typography
            variant="body2"
            sx={{ color: "#d4d4d4", whiteSpace: "pre-line", lineHeight: 1.65 }}
          >
            {video.notes}
          </Typography>
        </Paper>
      )}
    </Stack>
  );
}
