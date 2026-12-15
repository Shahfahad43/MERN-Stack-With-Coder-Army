import { Link, useLocation, useNavigate } from "react-router";
import { useForm, Controller } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
} from "@mui/material";
import toast from "react-hot-toast";
import { loginUser } from "../store/authSlice";
import Header from "../components/Header";

const darkInputSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#000000",
    color: "#ffffff",
    "& fieldset": { borderColor: "#2a2a2a" },
    "&:hover fieldset": { borderColor: "#525252" },
    "&.Mui-focused fieldset": { borderColor: "#ffffff" },
  },
  "& .MuiInputLabel-root": {
    color: "#a3a3a3",
    "&.Mui-focused": { color: "#ffffff" },
  },
  "& .MuiFormHelperText-root": {
    color: "#f87171",
  },
};

const getErrorMessage = (err, fallback = "Login failed") => {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err?.message === "string") return err.message;
  return fallback;
};

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { error } = useSelector((state) => state.auth);

  const redirectTo = location.state?.from?.pathname || "/problems";

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data) => {
    try {
      await dispatch(
        loginUser({
          email: data.email.trim(),
          password: data.password,
        }),
      ).unwrap();
      toast.success("Logged in successfully");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Login failed"));
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#000000", color: "#ffffff" }}>
      <Header />

      <Container maxWidth="xs" sx={{ py: { xs: 6, sm: 9 } }}>
        <Paper
          elevation={0}
          sx={{
            p: 4,
            bgcolor: "#0a0a0a",
            color: "#ffffff",
            border: "1px solid #222222",
            borderRadius: 3,
          }}
        >
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Login
          </Typography>
          <Typography variant="body2" sx={{ color: "#a3a3a3", mb: 3 }}>
            Sign in to access problems and run your code.
          </Typography>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 2.5,
                bgcolor: "#1f0909",
                color: "#fca5a5",
                border: "1px solid #7f1d1d",
              }}
            >
              {getErrorMessage(error, "Login failed")}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2.5}>
              <Controller
                name="email"
                control={control}
                rules={{ required: "Email is required" }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Email"
                    type="email"
                    fullWidth
                    autoComplete="email"
                    sx={darkInputSx}
                    error={Boolean(errors.email)}
                    helperText={errors.email?.message}
                  />
                )}
              />

              <Controller
                name="password"
                control={control}
                rules={{ required: "Password is required" }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Password"
                    type="password"
                    fullWidth
                    autoComplete="current-password"
                    sx={darkInputSx}
                    error={Boolean(errors.password)}
                    helperText={errors.password?.message}
                  />
                )}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={isSubmitting}
                fullWidth
                sx={{
                  bgcolor: "#ffffff",
                  color: "#000000",
                  fontWeight: 600,
                  py: 1.25,
                  "&:hover": {
                    bgcolor: "#e5e5e5",
                  },
                }}
              >
                {isSubmitting ? "Logging in..." : "Login"}
              </Button>
            </Stack>
          </Box>

          <Typography
            variant="body2"
            sx={{ mt: 3, textAlign: "center", color: "#a3a3a3" }}
          >
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              style={{
                color: "#ffffff",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Register
            </Link>
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}
