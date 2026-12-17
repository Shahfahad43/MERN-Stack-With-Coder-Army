import { useEffect, useRef, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  Stack,
  CircularProgress,
  Chip,
  Tooltip,
} from "@mui/material";
import { Send, Bot, User, Trash2, Sparkles, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import axiosInstance from "../api/axiosInstance";

const WELCOME_TEXT =
  "Ask me about this problem's approach, hints, edge cases, complexity, or your code while you solve.";

export default function AskMasterSidePanel({
  open,
  onClose,
  problemId,
  problemTitle,
  code = "",
  language = "javascript",
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    setMessages([]);
    setInput("");
  }, [problemId]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, open]);

  if (!open) return null;

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending || !problemId) return;

    const userMsg = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await axiosInstance.post("/ask-master", {
        problemId,
        message: trimmed,
        history: messages.slice(-8),
        code,
        language,
      });

      const reply =
        res.data?.reply ||
        "I am Ask Master and can only help with the current problem.";

      setMessages((prev) => [...prev, { role: "model", text: reply }]);
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        "Ask Master failed to respond. Please try again.";

      setMessages((prev) => [
        ...prev,
        { role: "model", text: `Error: ${errMsg}`, isError: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        width: { xs: "100%", md: 390 },
        flexShrink: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "#070707",
        borderLeft: { md: "1px solid #1f1f1f" },
        borderTop: { xs: "1px solid #1f1f1f", md: "none" },
        color: "#ffffff",
      }}
    >
      {/* Header */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: "1px solid #1f1f1f",
          bgcolor: "#0a0a0a",
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Sparkles size={16} color="#4ade80" />
          <Typography variant="subtitle2" fontWeight={700}>
            Ask Master
          </Typography>
          <Chip
            label="Strict"
            size="small"
            sx={{
              height: 20,
              fontSize: "0.68rem",
              bgcolor: "#052e16",
              color: "#4ade80",
              border: "1px solid #14532d",
            }}
          />
        </Stack>

        <Stack direction="row" spacing={0.5}>
          {messages.length > 0 && (
            <Tooltip title="Clear chat">
              <IconButton
                size="small"
                onClick={() => setMessages([])}
                sx={{ color: "#9ca3af", "&:hover": { color: "#f87171" } }}
              >
                <Trash2 size={15} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title="Close panel">
            <IconButton
              size="small"
              onClick={onClose}
              sx={{ color: "#9ca3af", "&:hover": { color: "#ffffff" } }}
            >
              <X size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Messages */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 2,
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
        {messages.length === 0 ? (
          <Box
            sx={{
              p: 2.5,
              bgcolor: "#0b0b0b",
              border: "1px solid #1b1b1b",
              borderRadius: 2,
              textAlign: "center",
              my: "auto",
            }}
          >
            <Bot size={26} color="#4ade80" />
            <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 1 }}>
              {problemTitle || "Current Problem"}
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af", mt: 0.75 }}>
              {WELCOME_TEXT}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: "#737373", display: "block", mt: 1 }}
            >
              Greetings and off-topic questions are not answered.
            </Typography>
          </Box>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            return (
              <Stack
                key={idx}
                direction="row"
                spacing={1}
                alignItems="flex-start"
                justifyContent={isUser ? "flex-end" : "flex-start"}
              >
                {!isUser && (
                  <Box
                    sx={{
                      p: 0.65,
                      borderRadius: "50%",
                      bgcolor: "#052e16",
                      border: "1px solid #14532d",
                      display: "flex",
                      mt: 0.25,
                    }}
                  >
                    <Bot size={13} color="#4ade80" />
                  </Box>
                )}

                <Paper
                  elevation={0}
                  sx={{
                    px: 1.75,
                    py: 1.1,
                    maxWidth: "84%",
                    borderRadius: 2,
                    bgcolor: isUser
                      ? "#1a1a1a"
                      : msg.isError
                        ? "#1f0909"
                        : "#0e0e0e",
                    border: isUser
                      ? "1px solid #303030"
                      : msg.isError
                        ? "1px solid #7f1d1d"
                        : "1px solid #1f1f1f",
                    color: msg.isError ? "#fca5a5" : "#e5e5e5",
                    fontSize: "0.85rem",
                    lineHeight: 1.55,
                    "& p": { m: 0 },
                    "& p + p": { mt: 0.75 },
                    "& code": {
                      bgcolor: "#141414",
                      px: 0.5,
                      py: 0.1,
                      borderRadius: 0.75,
                      fontFamily: "monospace",
                      fontSize: "0.78rem",
                    },
                    "& pre": {
                      bgcolor: "#050505",
                      p: 1,
                      borderRadius: 1,
                      border: "1px solid #202020",
                      overflowX: "auto",
                      my: 0.75,
                    },
                  }}
                >
                  {isUser ? (
                    <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                      {msg.text}
                    </Typography>
                  ) : (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.text}
                    </ReactMarkdown>
                  )}
                </Paper>

                {isUser && (
                  <Box
                    sx={{
                      p: 0.65,
                      borderRadius: "50%",
                      bgcolor: "#1a1a1a",
                      border: "1px solid #303030",
                      display: "flex",
                      mt: 0.25,
                    }}
                  >
                    <User size={13} color="#d4d4d4" />
                  </Box>
                )}
              </Stack>
            );
          })
        )}

        {sending && (
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={15} sx={{ color: "#4ade80" }} />
            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
              Master is guiding...
            </Typography>
          </Stack>
        )}

        <div ref={endRef} />
      </Box>

      {/* Input */}
      <Box
        component="form"
        onSubmit={handleSend}
        sx={{
          display: "flex",
          gap: 1,
          alignItems: "flex-end",
          p: 1.5,
          borderTop: "1px solid #1f1f1f",
          bgcolor: "#0a0a0a",
        }}
      >
        <TextField
          fullWidth
          multiline
          maxRows={3}
          size="small"
          placeholder="Ask about hints, logic, or your code..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          sx={{
            "& .MuiOutlinedInput-root": {
              bgcolor: "#000000",
              color: "#ffffff",
              fontSize: "0.85rem",
              "& fieldset": { borderColor: "#242424" },
              "&:hover fieldset": { borderColor: "#404040" },
              "&.Mui-focused fieldset": { borderColor: "#4ade80" },
            },
          }}
        />
        <IconButton
          type="submit"
          disabled={sending || !input.trim()}
          sx={{
            bgcolor: "#ffffff",
            color: "#000000",
            borderRadius: 1.5,
            p: 1,
            "&:hover": { bgcolor: "#e5e5e5" },
            "&.Mui-disabled": { bgcolor: "#1f1f1f", color: "#525252" },
          }}
        >
          <Send size={16} />
        </IconButton>
      </Box>
    </Paper>
  );
}
