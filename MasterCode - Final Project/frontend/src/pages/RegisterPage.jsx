import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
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
import { registerUser } from "../store/authSlice";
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

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data) => {
    try {
      await dispatch(
        registerUser({
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          email: data.email.trim(),
          password: data.password,
        }),
      ).unwrap();
      toast.success("Account created successfully");
      navigate("/problems", { replace: true });
    } catch (err) {
      toast.error(err || "Registration failed");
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
            Create Account
          </Typography>
          <Typography variant="body2" sx={{ color: "#a3a3a3", mb: 3 }}>
            Register to track solved problems and submissions.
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
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2.5}>
              <TextField
                label="First Name"
                fullWidth
                sx={darkInputSx}
                error={Boolean(errors.firstName)}
                helperText={errors.firstName?.message}
                {...register("firstName", {
                  required: "First name is required",
                })}
              />

              <TextField
                label="Last Name"
                fullWidth
                sx={darkInputSx}
                error={Boolean(errors.lastName)}
                helperText={errors.lastName?.message}
                {...register("lastName", {
                  required: "Last name is required",
                })}
              />

              <TextField
                label="Email"
                type="email"
                fullWidth
                autoComplete="email"
                sx={darkInputSx}
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
                {...register("email", {
                  required: "Email is required",
                })}
              />

              <TextField
                label="Password"
                type="password"
                fullWidth
                autoComplete="new-password"
                sx={darkInputSx}
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                {...register("password", {
                  required: "Password is required",
                })}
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
                {isSubmitting ? "Creating account..." : "Register"}
              </Button>
            </Stack>
          </Box>

          <Typography
            variant="body2"
            sx={{ mt: 3, textAlign: "center", color: "#a3a3a3" }}
          >
            Already have an account?{" "}
            <Link
              to="/login"
              style={{
                color: "#ffffff",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Login
            </Link>
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}
