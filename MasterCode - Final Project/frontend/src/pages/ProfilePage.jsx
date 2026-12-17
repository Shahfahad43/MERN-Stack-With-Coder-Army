import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Stack,
  Divider,
  LinearProgress,
  CircularProgress,
  Alert,
  Chip,
  Avatar,
} from "@mui/material";
import {
  Save,
  CheckCircle2,
  Trophy,
  Layers,
  Mail,
  User,
  Calendar,
  Target,
  Code2,
  ArrowRight,
  MapPin,
  Globe,
  ExternalLink,
  Link2,
} from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import { updateUserProfile } from "../store/authSlice";
import Header from "../components/Header";

/* ------------------------------------------------------------------ */
/*  Theme constants — single source of truth                          */
/* ------------------------------------------------------------------ */
const T = {
  bg: "#000000",
  surface: "#0a0a0a",
  surfaceAlt: "#0d0d0d",
  border: "#1f1f1f",
  borderSoft: "#1a1a1a",
  text: "#f5f5f5",
  textMuted: "#a3a3a3",
  textDim: "#737373",
  accent: "#ffffff",
  easy: "#4ade80",
  medium: "#fbbf24",
  hard: "#f87171",
  info: "#38bdf8",
};

const SCORE_BY_DIFFICULTY = { easy: 10, medium: 20, hard: 30 };

const DIFFICULTY_COLOR = {
  Easy: T.easy,
  Medium: T.medium,
  Hard: T.hard,
};

const darkInputSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: T.bg,
    color: T.text,
    fontSize: "0.9rem",
    "& fieldset": { borderColor: "#262626" },
    "&:hover fieldset": { borderColor: "#3f3f3f" },
    "&.Mui-focused fieldset": { borderColor: T.accent, borderWidth: "1px" },
    "&.Mui-disabled": {
      color: T.textMuted,
      "& fieldset": { borderColor: "#1a1a1a" },
    },
  },
  "& .MuiInputLabel-root": {
    color: T.textMuted,
    fontSize: "0.85rem",
    "&.Mui-focused": { color: T.accent },
    "&.Mui-disabled": { color: T.textDim },
  },
  "& .MuiInputBase-input::placeholder": { color: T.textDim },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */
const formatDateTime = (value) => {
  if (!value) return "Recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recorded";
  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeExternalUrl = (raw) => {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const getInitials = (userObj) => {
  const first = userObj?.firstName?.[0] || userObj?.username?.[0] || "C";
  const last = userObj?.lastName?.[0] || "";
  return `${first}${last}`.toUpperCase();
};

const extractSolvedEntry = (entry) => {
  if (entry === null || entry === undefined) return null;

  if (typeof entry === "string" || typeof entry === "number") {
    const id = String(entry).trim();
    return id && id !== "undefined"
      ? { id, title: "", solvedAt: null, language: "" }
      : null;
  }

  if (typeof entry !== "object") return null;

  const rawRef =
    entry.problemId ?? entry.problem ?? entry._id ?? entry.id ?? null;

  if (rawRef && typeof rawRef === "object") {
    const id = String(rawRef._id ?? rawRef.id ?? "").trim();
    if (!id) return null;
    return {
      id,
      title: rawRef.title || entry.title || "",
      solvedAt: entry.solvedAt || entry.createdAt || null,
      language: entry.language || "",
    };
  }

  const id = String(rawRef ?? "").trim();
  if (!id || id === "undefined" || id === "null") return null;

  return {
    id,
    title: entry.title || entry.problemTitle || "",
    solvedAt: entry.solvedAt || entry.createdAt || null,
    language: entry.language || "",
  };
};

/* ------------------------------------------------------------------ */
/*  Reusable sub-components                                           */
/* ------------------------------------------------------------------ */
function KpiCard({ label, value, caption, icon, accent = T.accent, loading }) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: "relative",
        p: 2.5,
        bgcolor: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 2.5,
        overflow: "hidden",
        transition: "border-color 150ms ease, transform 150ms ease",
        "&:hover": {
          borderColor: "#2e2e2e",
          transform: "translateY(-1px)",
        },
      }}
    >
      <Box
        sx={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          bgcolor: accent,
          opacity: 0.85,
        }}
      />
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 1.25 }}
      >
        <Typography
          variant="body2"
          sx={{
            color: T.textMuted,
            fontSize: "0.8rem",
            letterSpacing: "0.01em",
          }}
        >
          {label}
        </Typography>
        <Box sx={{ color: accent, display: "flex" }}>{icon}</Box>
      </Stack>
      <Typography
        variant="h4"
        fontWeight={700}
        sx={{ color: T.text, lineHeight: 1.1, letterSpacing: "-0.02em" }}
      >
        {loading ? "—" : value}
      </Typography>
      {caption && (
        <Typography
          variant="caption"
          sx={{
            mt: 0.75,
            color: T.textDim,
            fontSize: "0.72rem",
            lineHeight: 1.4,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {caption}
        </Typography>
      )}
    </Paper>
  );
}

function SectionCard({ title, icon, action, children, sx }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        bgcolor: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 2.5,
        ...sx,
      }}
    >
      {(title || action) && (
        <>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              {icon && (
                <Box sx={{ color: T.text, display: "flex" }}>{icon}</Box>
              )}
              {title && (
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: T.text }}
                >
                  {title}
                </Typography>
              )}
            </Stack>
            {action}
          </Stack>
          <Divider sx={{ borderColor: T.borderSoft, mb: 2.5 }} />
        </>
      )}
      {children}
    </Paper>
  );
}

function InfoRow({ label, value, capitalize }) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      spacing={2}
      sx={{
        py: 1.25,
        "& + &": { borderTop: `1px solid ${T.borderSoft}` },
      }}
    >
      <Typography
        variant="body2"
        sx={{ color: T.textMuted, fontSize: "0.85rem" }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        fontWeight={600}
        sx={{
          color: T.text,
          fontSize: "0.85rem",
          textTransform: capitalize ? "capitalize" : "none",
          textAlign: "right",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          maxWidth: "60%",
        }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                              */
/* ------------------------------------------------------------------ */
export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [profileUser, setProfileUser] = useState(user);
  const [formState, setFormState] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    username: user?.username || "",
    avatarUrl: user?.avatarUrl || "",
    bio: user?.bio || "",
    location: user?.location || "",
    githubUrl: user?.githubUrl || "",
    linkedinUrl: user?.linkedinUrl || "",
  });
  const [saving, setSaving] = useState(false);

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isDirtyRef = useRef(false);

  const hydrateFormFromUser = (u) => {
    if (!u) return;
    setFormState({
      firstName: u.firstName || "",
      lastName: u.lastName || "",
      username: u.username || "",
      avatarUrl: u.avatarUrl || "",
      bio: u.bio || "",
      location: u.location || "",
      githubUrl: u.githubUrl || "",
      linkedinUrl: u.linkedinUrl || "",
    });
  };

  useEffect(() => {
    if (user) {
      setProfileUser((prev) => ({ ...prev, ...user }));
      if (!isDirtyRef.current) {
        hydrateFormFromUser(user);
      }
    }
  }, [user]);

  useEffect(() => {
    let active = true;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [problemsRes, profileRes] = await Promise.allSettled([
          axiosInstance.get("/problems"),
          axiosInstance.get("/profile"),
        ]);

        if (!active) return;

        if (problemsRes.status === "fulfilled") {
          const rawData = problemsRes.value.data;
          let list = [];
          if (Array.isArray(rawData)) list = rawData;
          else if (Array.isArray(rawData?.problems)) list = rawData.problems;
          else if (Array.isArray(rawData?.data)) list = rawData.data;
          else if (Array.isArray(rawData?.data?.problems))
            list = rawData.data.problems;
          setProblems(list);
        } else {
          setError(
            problemsRes.reason?.response?.data?.message ||
              problemsRes.reason?.message ||
              "Failed to load problems",
          );
        }

        if (profileRes.status === "fulfilled") {
          const fetchedUser =
            profileRes.value.data?.user ||
            profileRes.value.data?.profile ||
            (profileRes.value.data?._id || profileRes.value.data?.email
              ? profileRes.value.data
              : null);
          if (fetchedUser) {
            setProfileUser((prev) => ({ ...prev, ...fetchedUser }));
            if (!isDirtyRef.current) {
              hydrateFormFromUser(fetchedUser);
            }
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      active = false;
    };
  }, []);

  const activeUser = profileUser || user;

  const handleFieldChange = (field) => (e) => {
    isDirtyRef.current = true;
    const val = e.target.value;
    setFormState((prev) => ({ ...prev, [field]: val }));
  };

  const problemMap = useMemo(() => {
    const map = new Map();
    if (!Array.isArray(problems)) return map;
    for (const p of problems) {
      const id = String(p?._id ?? p?.id ?? "").trim();
      if (id) map.set(id, p);
    }
    return map;
  }, [problems]);

  const solvedItems = useMemo(() => {
    const rawList = Array.isArray(activeUser?.solvedProblems)
      ? activeUser.solvedProblems
      : [];
    const seen = new Set();
    const items = [];

    for (const raw of rawList) {
      const parsed = extractSolvedEntry(raw);
      if (!parsed?.id || seen.has(parsed.id)) continue;
      seen.add(parsed.id);

      const matchedProblem = problemMap.get(parsed.id);
      const difficulty =
        matchedProblem?.difficulty || raw?.difficulty || "General";
      const difficultyKey = String(difficulty).toLowerCase();
      const points = SCORE_BY_DIFFICULTY[difficultyKey] ?? 0;

      items.push({
        id: parsed.id,
        name:
          parsed.title ||
          matchedProblem?.title ||
          `Problem (${parsed.id.slice(-6)})`,
        solvedAt: parsed.solvedAt,
        difficulty,
        language: parsed.language || "",
        points,
      });
    }

    items.sort((a, b) => {
      const ta = a.solvedAt ? new Date(a.solvedAt).getTime() : 0;
      const tb = b.solvedAt ? new Date(b.solvedAt).getTime() : 0;
      return tb - ta;
    });

    return items;
  }, [activeUser?.solvedProblems, problemMap]);

  const totalProblemsCount = problems.length;
  const solvedProblemsCount = solvedItems.length;
  const completionPercent =
    totalProblemsCount > 0
      ? Math.min(
          100,
          Math.round((solvedProblemsCount / totalProblemsCount) * 100),
        )
      : 0;

  const totalScore = useMemo(
    () => solvedItems.reduce((sum, item) => sum + item.points, 0),
    [solvedItems],
  );

  const difficultyStats = useMemo(() => {
    const stats = {
      Easy: { solved: 0, total: 0, color: T.easy },
      Medium: { solved: 0, total: 0, color: T.medium },
      Hard: { solved: 0, total: 0, color: T.hard },
    };

    const solvedIds = new Set(solvedItems.map((s) => s.id));

    for (const p of problems) {
      const diff = p.difficulty;
      if (stats[diff]) {
        stats[diff].total += 1;
        const pid = String(p._id || p.id || "");
        if (solvedIds.has(pid)) stats[diff].solved += 1;
      }
    }

    return stats;
  }, [problems, solvedItems]);

  const languagesUsed = useMemo(() => {
    const counts = new Map();
    for (const item of solvedItems) {
      if (item.language) {
        const lang = String(item.language).toLowerCase();
        counts.set(lang, (counts.get(lang) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [solvedItems]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!formState.firstName.trim() || !formState.lastName.trim()) {
      toast.error("First name and last name are required");
      return;
    }

    const payload = {
      firstName: formState.firstName.trim(),
      lastName: formState.lastName.trim(),
      username: formState.username.trim(),
      avatarUrl: formState.avatarUrl.trim(),
      bio: formState.bio.trim(),
      location: formState.location.trim(),
      githubUrl: formState.githubUrl.trim(),
      linkedinUrl: formState.linkedinUrl.trim(),
    };

    try {
      setSaving(true);
      const updated = await dispatch(updateUserProfile(payload)).unwrap();
      const merged = {
        ...payload,
        ...(updated && typeof updated === "object" ? updated : {}),
      };
      setProfileUser((prev) => ({ ...prev, ...merged }));
      hydrateFormFromUser(merged);
      isDirtyRef.current = false;
      toast.success("Profile updated");
    } catch (err) {
      toast.error(
        typeof err === "string"
          ? err
          : err?.response?.data?.message || err?.message || "Update failed",
      );
    } finally {
      setSaving(false);
    }
  };

  const fullName =
    [activeUser?.firstName, activeUser?.lastName].filter(Boolean).join(" ") ||
    activeUser?.username ||
    "Coder";

  const avatarSrc = activeUser?.avatarUrl || formState.avatarUrl || undefined;
  const bioText = activeUser?.bio ?? formState.bio ?? "";
  const locationText = activeUser?.location ?? formState.location ?? "";
  const usernameText = activeUser?.username ?? formState.username ?? "";
  const gitHubHref = normalizeExternalUrl(
    activeUser?.githubUrl || formState.githubUrl,
  );
  const linkedInHref = normalizeExternalUrl(
    activeUser?.linkedinUrl || formState.linkedinUrl,
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: T.bg, color: T.text }}>
      <Header />

      <Container maxWidth="lg" sx={{ py: { xs: 4, sm: 6 } }}>
        {/* ---------- GitHub-Inspired Top Profile Header ---------- */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={3}
          sx={{ mb: 4, pb: 3, borderBottom: `1px solid ${T.border}` }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2.5}
            alignItems={{ xs: "flex-start", sm: "center" }}
            sx={{ minWidth: 0, flex: 1 }}
          >
            <Avatar
              src={avatarSrc}
              alt={fullName}
              sx={{
                width: { xs: 88, sm: 108 },
                height: { xs: 88, sm: 108 },
                bgcolor: T.surfaceAlt,
                color: T.text,
                border: "2px solid #2b2b2b",
                fontSize: "2rem",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {getInitials(activeUser)}
            </Avatar>

            <Box sx={{ minWidth: 0, width: "100%" }}>
              <Stack
                direction="row"
                spacing={1.25}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <Typography
                  variant="h4"
                  fontWeight={700}
                  letterSpacing="-0.02em"
                  sx={{ color: T.text, lineHeight: 1.2 }}
                >
                  {fullName}
                </Typography>
                {usernameText && (
                  <Typography
                    variant="body1"
                    sx={{
                      color: T.textMuted,
                      fontFamily: "monospace",
                      fontSize: "0.95rem",
                    }}
                  >
                    @{usernameText}
                  </Typography>
                )}
                <Chip
                  label={activeUser?.role || "Member"}
                  size="small"
                  sx={{
                    bgcolor: T.surfaceAlt,
                    color: "#d4d4d4",
                    border: `1px solid ${T.border}`,
                    textTransform: "capitalize",
                    fontWeight: 600,
                    fontSize: "0.72rem",
                    height: 24,
                  }}
                />
              </Stack>

              {bioText ? (
                <Typography
                  variant="body2"
                  sx={{
                    color: T.text,
                    mt: 1,
                    maxWidth: 640,
                    lineHeight: 1.55,
                  }}
                >
                  {bioText}
                </Typography>
              ) : (
                <Typography
                  variant="body2"
                  sx={{ color: T.textDim, mt: 0.75, fontStyle: "italic" }}
                >
                  No bio added yet — update your profile below.
                </Typography>
              )}

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={{ xs: 0.75, sm: 2.5 }}
                flexWrap="wrap"
                useFlexGap
                sx={{ mt: 1.5, color: T.textMuted }}
              >
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Mail size={14} />
                  <Typography variant="body2" sx={{ fontSize: "0.85rem" }}>
                    {activeUser?.email || "No email available"}
                  </Typography>
                </Stack>
                {locationText && (
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <MapPin size={14} />
                    <Typography variant="body2" sx={{ fontSize: "0.85rem" }}>
                      {locationText}
                    </Typography>
                  </Stack>
                )}
                <Globe size={14} /> aur <ExternalLink size={14} /> se replace
                karo:
                {gitHubHref && (
                  <Stack
                    component="a"
                    href={gitHubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                    sx={{
                      color: T.textMuted,
                      textDecoration: "none",
                      fontSize: "0.85rem",
                      "&:hover": { color: T.text, textDecoration: "underline" },
                    }}
                  >
                    <Globe size={14} />
                    <span>GitHub</span>
                  </Stack>
                )}
                {linkedInHref && (
                  <Stack
                    component="a"
                    href={linkedInHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                    sx={{
                      color: T.textMuted,
                      textDecoration: "none",
                      fontSize: "0.85rem",
                      "&:hover": { color: T.text, textDecoration: "underline" },
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>LinkedIn</span>
                  </Stack>
                )}
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Calendar size={14} />
                  <Typography variant="body2" sx={{ fontSize: "0.85rem" }}>
                    Joined:{" "}
                    {activeUser?.createdAt
                      ? formatDateTime(activeUser.createdAt)
                      : "Active Member"}
                  </Typography>
                </Stack>
              </Stack>
            </Box>
          </Stack>

          <Button
            component={Link}
            to="/problems"
            variant="outlined"
            disableRipple
            endIcon={<ArrowRight size={16} />}
            sx={{
              alignSelf: { xs: "flex-start", md: "center" },
              minWidth: 180,
              height: 52,
              px: 2,
              bgcolor: T.surfaceAlt,
              color: T.text,
              fontWeight: 600,
              fontSize: "0.85rem",
              textTransform: "none",
              borderColor: T.border,
              borderRadius: 1.5,
              flexShrink: 0,
              "& .MuiButton-endIcon": { ml: 0.75, mr: 0 },
              "&:hover": {
                bgcolor: "#141414",
                borderColor: "#3f3f3f",
              },
            }}
          >
            Practice Problems
          </Button>
        </Stack>

        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 3,
              bgcolor: "#1f0909",
              color: "#fca5a5",
              border: "1px solid #7f1d1d",
              "& .MuiAlert-icon": { color: "#f87171" },
            }}
          >
            {error}
          </Alert>
        )}

        {/* ---------- KPI Row ---------- */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(4, 1fr)",
            },
            gap: 2.5,
            mb: 4,
          }}
        >
          <KpiCard
            label="Total Score"
            value={totalScore}
            caption="Easy 10 · Medium 20 · Hard 30"
            accent={T.medium}
            loading={loading && problems.length === 0}
            icon={<Trophy size={18} />}
          />
          <KpiCard
            label="Problems Solved"
            value={`${solvedProblemsCount} / ${totalProblemsCount}`}
            caption="Solved out of total problems"
            accent={T.easy}
            loading={loading}
            icon={<CheckCircle2 size={18} />}
          />
          <KpiCard
            label="Completion Rate"
            value={`${completionPercent}%`}
            caption="Based on all available problems"
            accent={T.info}
            loading={loading}
            icon={<Target size={18} />}
          />
          <KpiCard
            label="Languages Used"
            value={languagesUsed.length}
            caption={
              languagesUsed.length > 0
                ? languagesUsed.map(([l, c]) => `${l} (${c})`).join(", ")
                : "No language tag recorded"
            }
            accent="#a3a3a3"
            loading={loading}
            icon={<Code2 size={18} />}
          />
        </Box>

        {/* ---------- Difficulty Breakdown ---------- */}
        <SectionCard
          title="Difficulty Breakdown"
          icon={<Target size={18} />}
          sx={{ mb: 4 }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
              gap: 3,
            }}
          >
            {Object.entries(difficultyStats).map(([level, info]) => {
              const pct =
                info.total > 0
                  ? Math.round((info.solved / info.total) * 100)
                  : 0;
              return (
                <Box key={level}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 1 }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          bgcolor: info.color,
                        }}
                      />
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{ color: info.color, fontSize: "0.85rem" }}
                      >
                        {level}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="body2"
                      sx={{ color: T.textMuted, fontSize: "0.8rem" }}
                    >
                      {info.solved} / {info.total}{" "}
                      <Box component="span" sx={{ color: T.textDim }}>
                        ({pct}%)
                      </Box>
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={pct}
                    sx={{
                      height: 7,
                      borderRadius: 99,
                      bgcolor: "#161616",
                      "& .MuiLinearProgress-bar": {
                        bgcolor: info.color,
                        borderRadius: 99,
                      },
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        </SectionCard>

        {/* ---------- Main Grid ---------- */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "0.95fr 1.05fr" },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Stack spacing={3}>
            <SectionCard
              title="Account & Profile Summary"
              icon={<User size={18} />}
            >
              <Stack>
                <InfoRow label="Full Name" value={fullName} />
                <InfoRow
                  label="Username"
                  value={usernameText ? `@${usernameText}` : "—"}
                />
                <InfoRow
                  label="Email Address"
                  value={activeUser?.email || "—"}
                />
                <InfoRow label="Location" value={locationText || "—"} />
                <InfoRow
                  label="Role"
                  value={activeUser?.role || "user"}
                  capitalize
                />
                <InfoRow
                  label="Solved / Total"
                  value={`${solvedProblemsCount} / ${totalProblemsCount}`}
                />
              </Stack>
            </SectionCard>

            <SectionCard
              title="Edit Profile Information"
              icon={<User size={18} />}
            >
              <Typography
                variant="body2"
                sx={{ color: T.textMuted, mb: 3, fontSize: "0.85rem" }}
              >
                Update your profile picture, bio, location, and social links.
              </Typography>

              <Box component="form" onSubmit={handleSaveProfile}>
                <Stack spacing={2.5}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      label="First Name"
                      size="small"
                      fullWidth
                      value={formState.firstName}
                      onChange={handleFieldChange("firstName")}
                      sx={darkInputSx}
                    />

                    <TextField
                      label="Last Name"
                      size="small"
                      fullWidth
                      value={formState.lastName}
                      onChange={handleFieldChange("lastName")}
                      sx={darkInputSx}
                    />
                  </Stack>

                  <TextField
                    label="Username"
                    size="small"
                    fullWidth
                    placeholder="e.g. dev_handle"
                    value={formState.username}
                    onChange={handleFieldChange("username")}
                    sx={darkInputSx}
                  />

                  <TextField
                    label="Profile Picture URL"
                    size="small"
                    fullWidth
                    placeholder="https://avatars.githubusercontent.com/u/..."
                    value={formState.avatarUrl}
                    onChange={handleFieldChange("avatarUrl")}
                    InputProps={{
                      startAdornment: (
                        <Link2
                          size={15}
                          style={{ color: T.textDim, marginRight: 8 }}
                        />
                      ),
                    }}
                    sx={darkInputSx}
                  />

                  <TextField
                    label="Bio"
                    size="small"
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    placeholder="Write a short bio about your coding focus..."
                    value={formState.bio}
                    onChange={handleFieldChange("bio")}
                    sx={darkInputSx}
                  />

                  <TextField
                    label="Location"
                    size="small"
                    fullWidth
                    placeholder="City, Country"
                    value={formState.location}
                    onChange={handleFieldChange("location")}
                    sx={darkInputSx}
                  />

                  <TextField
                    label="GitHub URL"
                    size="small"
                    fullWidth
                    placeholder="https://github.com/username"
                    value={formState.githubUrl}
                    onChange={handleFieldChange("githubUrl")}
                    sx={darkInputSx}
                  />

                  <TextField
                    label="LinkedIn URL"
                    size="small"
                    fullWidth
                    placeholder="https://linkedin.com/in/username"
                    value={formState.linkedinUrl}
                    onChange={handleFieldChange("linkedinUrl")}
                    sx={darkInputSx}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    disableRipple
                    disabled={saving}
                    startIcon={<Save size={16} />}
                    sx={{
                      bgcolor: T.accent,
                      color: "#000000",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      textTransform: "none",
                      py: 1.1,
                      borderRadius: 1.5,
                      "& .MuiButton-startIcon": { mr: 0.75, ml: 0 },
                      "&:hover": { bgcolor: "#e5e5e5" },
                      "&:active": { transform: "scale(0.99)" },
                      "&.Mui-disabled": {
                        bgcolor: "#262626",
                        color: "#737373",
                      },
                    }}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </Stack>
              </Box>
            </SectionCard>
          </Stack>

          {/* ---------- Solved Problems ---------- */}
          <SectionCard
            title="Solved Problems"
            icon={<Layers size={18} />}
            action={
              <Typography
                variant="body2"
                sx={{
                  color: T.textMuted,
                  fontSize: "0.8rem",
                  px: 1.25,
                  py: 0.5,
                  bgcolor: T.surfaceAlt,
                  border: `1px solid ${T.border}`,
                  borderRadius: 1.5,
                }}
              >
                {solvedProblemsCount} solved
              </Typography>
            }
          >
            {loading ? (
              <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
                <CircularProgress size={26} sx={{ color: T.accent }} />
              </Box>
            ) : solvedItems.length === 0 ? (
              <Box
                sx={{
                  py: 6,
                  textAlign: "center",
                  border: `1px dashed ${T.border}`,
                  borderRadius: 2,
                  bgcolor: T.surfaceAlt,
                }}
              >
                <Typography variant="body2" sx={{ color: T.textMuted }}>
                  No solved problems recorded yet.
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: T.textDim, display: "block", mt: 0.5 }}
                >
                  Start solving problems to see your progress here.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.25}>
                {solvedItems.map((item) => {
                  const diffColor =
                    DIFFICULTY_COLOR[item.difficulty] || "#a3a3a3";
                  return (
                    <Box
                      key={item.id}
                      sx={{
                        px: 2,
                        py: 1.5,
                        borderRadius: 2,
                        bgcolor: T.bg,
                        border: `1px solid ${T.borderSoft}`,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 2,
                        transition:
                          "border-color 150ms ease, bgcolor 150ms ease",
                        "&:hover": {
                          borderColor: "#2e2e2e",
                          bgcolor: "#080808",
                        },
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1.25}
                        alignItems="center"
                        sx={{ minWidth: 0, flex: 1 }}
                      >
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            bgcolor: diffColor,
                            flexShrink: 0,
                          }}
                        />
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{
                            color: T.text,
                            fontSize: "0.85rem",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.name}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="caption"
                        sx={{
                          color: T.textMuted,
                          whiteSpace: "nowrap",
                          fontSize: "0.75rem",
                          flexShrink: 0,
                        }}
                      >
                        {formatDateTime(item.solvedAt)}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </SectionCard>
        </Box>
      </Container>
    </Box>
  );
}

// some information can't be updated. so deal with it as well.
