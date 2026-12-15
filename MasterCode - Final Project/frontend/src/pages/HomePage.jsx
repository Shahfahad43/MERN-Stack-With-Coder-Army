import { Link } from "react-router";
import { useSelector } from "react-redux";
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Stack,
  Chip,
  Divider,
} from "@mui/material";
import {
  Terminal,
  ArrowRight,
  Layers,
  Cpu,
  CheckCircle2,
  Code2,
} from "lucide-react";
import Header from "../components/Header";

const FEATURES = [
  {
    icon: <Layers size={18} color="#ffffff" />,
    title: "Curated Problem Set",
    description:
      "Filter algorithmic problems by difficulty and topic tags, with clear constraints and examples.",
  },
  {
    icon: <Cpu size={18} color="#ffffff" />,
    title: "Instant Code Execution",
    description:
      "Write solutions in JavaScript, Python, C++, or Java and test against custom or sample inputs.",
  },
  {
    icon: <CheckCircle2 size={18} color="#ffffff" />,
    title: "Submission Tracking",
    description:
      "Evaluate against visible and hidden test cases, inspect runtime, and track solved problems.",
  },
];

const LANGUAGES = ["JavaScript", "Python", "C++", "Java"];

export default function HomePage() {
  const { user } = useSelector((state) => state.auth);
  const solvedCount = Array.isArray(user?.solvedProblems)
    ? user.solvedProblems.length
    : 0;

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

      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 }, flex: 1 }}>
        {/* Hero Section */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1.15fr 0.85fr" },
            gap: 4,
            alignItems: "center",
            mb: 8,
          }}
        >
          <Box>
            <Chip
              label="Algorithmic Practice Platform"
              size="small"
              sx={{
                mb: 2.5,
                bgcolor: "#0f0f0f",
                color: "#a3a3a3",
                border: "1px solid #242424",
                fontWeight: 500,
              }}
            />

            <Typography
              variant="h2"
              fontWeight={700}
              sx={{
                fontSize: { xs: "2.1rem", sm: "2.85rem", md: "3.15rem" },
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                mb: 2.5,
              }}
            >
              Master data structures and write cleaner code.
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: "#9ca3af",
                fontSize: "1.05rem",
                lineHeight: 1.7,
                maxWidth: 520,
                mb: 4,
              }}
            >
              A distraction-free coding workspace built for focused problem
              solving. Read specifications, run test cases, and verify every
              submission.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ mb: 3.5 }}
            >
              <Button
                component={Link}
                to="/problems"
                variant="contained"
                size="large"
                disableRipple
                startIcon={<Terminal size={18} />}
                endIcon={<ArrowRight size={18} />}
                sx={{
                  bgcolor: "#ffffff",
                  color: "#000000",
                  fontWeight: 600,
                  textTransform: "none",
                  px: 3,
                  py: 1.25,
                  transition: "none",
                  "&:hover": { bgcolor: "#e5e5e5" },
                }}
              >
                Explore Problems
              </Button>

              {!user ? (
                <Button
                  component={Link}
                  to="/register"
                  variant="outlined"
                  size="large"
                  disableRipple
                  sx={{
                    color: "#ffffff",
                    borderColor: "#2a2a2a",
                    textTransform: "none",
                    px: 3,
                    py: 1.25,
                    transition: "none",
                    "&:hover": { borderColor: "#525252", bgcolor: "#0d0d0d" },
                  }}
                >
                  Create Free Account
                </Button>
              ) : (
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    px: 2.5,
                    py: 1.25,
                    borderRadius: 1.5,
                    bgcolor: "#0a0a0a",
                    border: "1px solid #222222",
                    color: "#d4d4d4",
                    fontSize: "0.9rem",
                  }}
                >
                  Solved Problems:{" "}
                  <Box
                    component="span"
                    sx={{ color: "#ffffff", fontWeight: 700, ml: 0.75 }}
                  >
                    {solvedCount}
                  </Box>
                </Box>
              )}
            </Stack>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {LANGUAGES.map((lang) => (
                <Chip
                  key={lang}
                  label={lang}
                  size="small"
                  sx={{
                    bgcolor: "#080808",
                    color: "#8e8e8e",
                    border: "1px solid #1e1e1e",
                    fontSize: "0.78rem",
                  }}
                />
              ))}
            </Stack>
          </Box>

          {/* Static Code Preview Card */}
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#080808",
              border: "1px solid #1f1f1f",
              borderRadius: 2.5,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                px: 2.5,
                py: 1.5,
                bgcolor: "#0d0d0d",
                borderBottom: "1px solid #1f1f1f",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Code2 size={15} color="#a3a3a3" />
                <Typography
                  variant="caption"
                  sx={{ color: "#d4d4d4", fontFamily: "monospace" }}
                >
                  two_sum.js
                </Typography>
              </Stack>
              <Chip
                label="Accepted"
                size="small"
                sx={{
                  height: 22,
                  fontSize: "0.72rem",
                  bgcolor: "#052e16",
                  color: "#4ade80",
                  border: "1px solid #14532d",
                }}
              />
            </Box>

            <Box
              component="pre"
              sx={{
                m: 0,
                p: 2.5,
                fontFamily: "monospace",
                fontSize: "0.84rem",
                lineHeight: 1.65,
                color: "#e5e5e5",
                overflowX: "auto",
              }}
            >
              {`const fs = require("fs");

function solve() {
  const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/);
  const n = Number(tokens[0]);
  const target = Number(tokens[1]);
  const seen = new Map();

  for (let i = 0; i < n; i++) {
    const num = Number(tokens[i + 2]);
    const need = target - num;
    if (seen.has(need)) {
      console.log(seen.get(need), i);
      return;
    }
    seen.set(num, i);
  }
}

solve();`}
            </Box>

            <Divider sx={{ borderColor: "#1f1f1f" }} />

            <Box
              sx={{
                px: 2.5,
                py: 1.5,
                bgcolor: "#0a0a0a",
                display: "flex",
                justifyContent: "space-between",
                color: "#8e8e8e",
                fontSize: "0.8rem",
                fontFamily: "monospace",
              }}
            >
              <span>Test Cases: 12 / 12 passed</span>
              <span>Runtime: 42 ms</span>
            </Box>
          </Paper>
        </Box>

        {/* Feature Cards Grid */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
            gap: 2.5,
          }}
        >
          {FEATURES.map((item) => (
            <Paper
              key={item.title}
              elevation={0}
              sx={{
                p: 3,
                bgcolor: "#080808",
                border: "1px solid #1f1f1f",
                borderRadius: 2.5,
              }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1.5,
                  bgcolor: "#121212",
                  border: "1px solid #242424",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  mb: 2,
                }}
              >
                {item.icon}
              </Box>
              <Typography
                variant="subtitle1"
                fontWeight={600}
                sx={{ color: "#ffffff", mb: 1 }}
              >
                {item.title}
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "#9ca3af", lineHeight: 1.65 }}
              >
                {item.description}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Container>

      {/* Minimal Static Footer */}
      <Box
        component="footer"
        sx={{
          borderTop: "1px solid #1a1a1a",
          py: 2.5,
          bgcolor: "#000000",
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ color: "#737373" }}>
            MasterCode — Coding Practice Workspace
          </Typography>
          <Typography variant="caption" sx={{ color: "#737373" }}>
            Built with MongoDB, Express, React & Node.js
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
