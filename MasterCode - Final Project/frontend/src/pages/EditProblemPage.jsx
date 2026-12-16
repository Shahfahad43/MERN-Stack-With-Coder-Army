import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useForm, useFieldArray } from "react-hook-form";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Button,
  Stack,
  Divider,
  CircularProgress,
} from "@mui/material";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../api/axiosInstance";
import Header from "../components/Header";

const LANGUAGES = ["javascript", "python", "cpp", "java"];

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

const toLangMap = (source) => {
  const base = { javascript: "", python: "", cpp: "", java: "" };
  if (!source) return base;
  if (Array.isArray(source)) {
    for (const item of source) {
      const lang = String(item?.language || "").toLowerCase();
      if (lang in base) {
        base[lang] = item?.code || "";
      }
    }
    return base;
  }
  if (typeof source === "object") {
    for (const lang of LANGUAGES) {
      if (source[lang] != null) {
        base[lang] = String(source[lang]);
      }
    }
  }
  return base;
};

export default function EditProblemPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: "",
      description: "",
      difficulty: "Easy",
      tagsInput: "",
      starterCode: { javascript: "", python: "", cpp: "", java: "" },
      code: { javascript: "", python: "", cpp: "", java: "" },
      visibleTestCases: [{ input: "", output: "", explanation: "" }],
      hiddenTestCases: [{ input: "", output: "" }],
    },
  });

  const {
    fields: visibleFields,
    append: appendVisible,
    remove: removeVisible,
  } = useFieldArray({ control, name: "visibleTestCases" });

  const {
    fields: hiddenFields,
    append: appendHidden,
    remove: removeHidden,
  } = useFieldArray({ control, name: "hiddenTestCases" });

  useEffect(() => {
    let active = true;

    const loadProblem = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(`/admin/problems/${id}`);
        const doc = res.data?.problem || res.data;
        if (!active || !doc) return;

        reset({
          title: doc.title || "",
          description: doc.description || "",
          difficulty: doc.difficulty || "Easy",
          tagsInput: Array.isArray(doc.tags) ? doc.tags.join(", ") : "",
          starterCode: toLangMap(doc.starterCode),
          code: toLangMap(doc.code),
          visibleTestCases:
            Array.isArray(doc.visibleTestCases) &&
            doc.visibleTestCases.length > 0
              ? doc.visibleTestCases
              : [{ input: "", output: "", explanation: "" }],
          hiddenTestCases:
            Array.isArray(doc.hiddenTestCases) && doc.hiddenTestCases.length > 0
              ? doc.hiddenTestCases
              : [{ input: "", output: "" }],
        });
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.data?.message ||
          err?.message ||
          "Failed to load problem";
        toast.error(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (id) loadProblem();
    return () => {
      active = false;
    };
  }, [id, reset]);

  const onSubmit = async (values) => {
    const parsedTags = values.tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const formattedStarterCode = LANGUAGES.map((lang) => ({
      language: lang,
      code: values.starterCode?.[lang] ?? "",
    }));

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      difficulty: values.difficulty,
      tags: parsedTags,
      starterCode: formattedStarterCode,
      code: values.code,
      visibleTestCases: values.visibleTestCases.filter(
        (tc) => tc.input?.trim() || tc.output?.trim(),
      ),
      hiddenTestCases: values.hiddenTestCases.filter(
        (tc) => tc.input?.trim() || tc.output?.trim(),
      ),
    };

    try {
      setSubmitting(true);
      await axiosInstance.put(`/admin/problems/${id}`, payload);
      toast.success("Problem updated successfully");
      navigate("/admin");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        "Failed to update problem";
      toast.error(msg);
    } finally {
      setSubmitting(false);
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
            <Typography variant="h4" fontWeight={700} letterSpacing="-0.02em">
              Update Problem
            </Typography>
            <Typography variant="body2" sx={{ color: "#9ca3af", mt: 0.5 }}>
              Edit problem details, test cases, starter code, and reference
              solution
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

        {loading ? (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
            <CircularProgress sx={{ color: "#ffffff" }} />
          </Box>
        ) : (
          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            <Stack spacing={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  bgcolor: "#080808",
                  border: "1px solid #1f1f1f",
                  borderRadius: 2.5,
                }}
              >
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2.5 }}>
                  Basic Details
                </Typography>

                <Stack spacing={2.5}>
                  <TextField
                    label="Title"
                    size="small"
                    fullWidth
                    error={Boolean(errors.title)}
                    helperText={errors.title?.message}
                    {...register("title", { required: "Title is required" })}
                    sx={darkFieldSx}
                  />

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "220px 1fr" },
                      gap: 2,
                    }}
                  >
                    <TextField
                      select
                      label="Difficulty"
                      size="small"
                      {...register("difficulty", { required: true })}
                      sx={darkFieldSx}
                    >
                      <MenuItem value="Easy">Easy</MenuItem>
                      <MenuItem value="Medium">Medium</MenuItem>
                      <MenuItem value="Hard">Hard</MenuItem>
                    </TextField>

                    <TextField
                      label="Tags (comma separated)"
                      size="small"
                      fullWidth
                      {...register("tagsInput")}
                      sx={darkFieldSx}
                    />
                  </Box>

                  <TextField
                    label="Description (Markdown)"
                    multiline
                    minRows={5}
                    fullWidth
                    error={Boolean(errors.description)}
                    helperText={errors.description?.message}
                    {...register("description", {
                      required: "Description is required",
                    })}
                    sx={darkFieldSx}
                  />
                </Stack>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  bgcolor: "#080808",
                  border: "1px solid #1f1f1f",
                  borderRadius: 2.5,
                }}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6" fontWeight={700}>
                    Visible Test Cases
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    disableRipple
                    startIcon={<Plus size={14} />}
                    onClick={() =>
                      appendVisible({ input: "", output: "", explanation: "" })
                    }
                    sx={{
                      color: "#ffffff",
                      borderColor: "#2a2a2a",
                      textTransform: "none",
                    }}
                  >
                    Add Case
                  </Button>
                </Stack>

                <Stack spacing={2}>
                  {visibleFields.map((field, index) => (
                    <Box
                      key={field.id}
                      sx={{
                        p: 2,
                        bgcolor: "#000000",
                        border: "1px solid #1a1a1a",
                        borderRadius: 2,
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1.5 }}
                      >
                        <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                          Visible Case #{index + 1}
                        </Typography>
                        {visibleFields.length > 1 && (
                          <Button
                            size="small"
                            onClick={() => removeVisible(index)}
                            sx={{ color: "#f87171", minWidth: "auto" }}
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </Stack>

                      <Stack spacing={1.5}>
                        <TextField
                          label="Input"
                          multiline
                          minRows={2}
                          size="small"
                          fullWidth
                          {...register(`visibleTestCases.${index}.input`, {
                            required: true,
                          })}
                          sx={darkFieldSx}
                        />
                        <TextField
                          label="Expected Output"
                          multiline
                          minRows={2}
                          size="small"
                          fullWidth
                          {...register(`visibleTestCases.${index}.output`, {
                            required: true,
                          })}
                          sx={darkFieldSx}
                        />
                        <TextField
                          label="Explanation (optional)"
                          size="small"
                          fullWidth
                          {...register(`visibleTestCases.${index}.explanation`)}
                          sx={darkFieldSx}
                        />
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  bgcolor: "#080808",
                  border: "1px solid #1f1f1f",
                  borderRadius: 2.5,
                }}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="h6" fontWeight={700}>
                    Hidden Test Cases
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    disableRipple
                    startIcon={<Plus size={14} />}
                    onClick={() => appendHidden({ input: "", output: "" })}
                    sx={{
                      color: "#ffffff",
                      borderColor: "#2a2a2a",
                      textTransform: "none",
                    }}
                  >
                    Add Case
                  </Button>
                </Stack>

                <Stack spacing={2}>
                  {hiddenFields.map((field, index) => (
                    <Box
                      key={field.id}
                      sx={{
                        p: 2,
                        bgcolor: "#000000",
                        border: "1px solid #1a1a1a",
                        borderRadius: 2,
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1.5 }}
                      >
                        <Typography variant="caption" sx={{ color: "#9ca3af" }}>
                          Hidden Case #{index + 1}
                        </Typography>
                        {hiddenFields.length > 1 && (
                          <Button
                            size="small"
                            onClick={() => removeHidden(index)}
                            sx={{ color: "#f87171", minWidth: "auto" }}
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </Stack>

                      <Stack spacing={1.5}>
                        <TextField
                          label="Input"
                          multiline
                          minRows={2}
                          size="small"
                          fullWidth
                          {...register(`hiddenTestCases.${index}.input`, {
                            required: true,
                          })}
                          sx={darkFieldSx}
                        />
                        <TextField
                          label="Expected Output"
                          multiline
                          minRows={2}
                          size="small"
                          fullWidth
                          {...register(`hiddenTestCases.${index}.output`, {
                            required: true,
                          })}
                          sx={darkFieldSx}
                        />
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  bgcolor: "#080808",
                  border: "1px solid #1f1f1f",
                  borderRadius: 2.5,
                }}
              >
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                  Starter Code & Reference Solution
                </Typography>

                <Stack spacing={3}>
                  {LANGUAGES.map((lang) => (
                    <Box key={lang}>
                      <Typography
                        variant="subtitle2"
                        fontWeight={700}
                        sx={{
                          mb: 1,
                          textTransform: "uppercase",
                          color: "#d4d4d4",
                        }}
                      >
                        {lang}
                      </Typography>
                      <Box
                        sx={{
                          display: "grid",
                          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                          gap: 2,
                        }}
                      >
                        <TextField
                          label={`Starter Code (${lang})`}
                          multiline
                          minRows={4}
                          fullWidth
                          {...register(`starterCode.${lang}`)}
                          sx={{
                            ...darkFieldSx,
                            "& textarea": {
                              fontFamily: "monospace",
                              fontSize: "0.82rem",
                            },
                          }}
                        />
                        <TextField
                          label={`Reference Solution (${lang})`}
                          multiline
                          minRows={4}
                          fullWidth
                          {...register(`code.${lang}`)}
                          sx={{
                            ...darkFieldSx,
                            "& textarea": {
                              fontFamily: "monospace",
                              fontSize: "0.82rem",
                            },
                          }}
                        />
                      </Box>
                      <Divider sx={{ borderColor: "#161616", mt: 2.5 }} />
                    </Box>
                  ))}
                </Stack>
              </Paper>

              <Stack direction="row" justifyContent="flex-end" spacing={2}>
                <Button
                  component={Link}
                  to="/admin"
                  variant="outlined"
                  sx={{
                    color: "#d4d4d4",
                    borderColor: "#262626",
                    textTransform: "none",
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={submitting}
                  startIcon={<Save size={16} />}
                  sx={{
                    bgcolor: "#ffffff",
                    color: "#000000",
                    fontWeight: 600,
                    textTransform: "none",
                    px: 3,
                    "&:hover": { bgcolor: "#e5e5e5" },
                  }}
                >
                  {submitting ? "Updating..." : "Save Changes"}
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Container>
    </Box>
  );
}
