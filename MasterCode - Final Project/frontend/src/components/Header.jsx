import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  Chip,
  Container,
} from "@mui/material";
import { Code2, LogOut, User } from "lucide-react";
import toast from "react-hot-toast";
import { logoutUser } from "../store/authSlice";

export default function Header() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const displayName =
    user?.firstName ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "Profile";

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      toast.success("Logged out");
      navigate("/login");
    } catch (err) {
      toast.error(
        typeof err === "string" ? err : err?.message || "Logout failed",
      );
    }
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "#000000",
        color: "#ffffff",
        borderBottom: "1px solid #1f1f1f",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar
          disableGutters
          sx={{ justifyContent: "space-between", gap: 2 }}
        >
          <Box
            component={Link}
            to="/"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              textDecoration: "none",
              color: "#ffffff",
            }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 1.5,
                bgcolor: "#111111",
                border: "1px solid #262626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Code2 size={18} color="#ffffff" />
            </Box>
            <Typography
              variant="h6"
              component="span"
              fontWeight={700}
              letterSpacing="-0.02em"
            >
              MasterCode
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Button
              component={Link}
              to="/problems"
              disableRipple
              sx={{
                color: "#d4d4d4",
                textTransform: "none",
                fontWeight: 500,
                transition: "none",
                "&:hover": { bgcolor: "#111111", color: "#ffffff" },
              }}
            >
              Problems
            </Button>

            {user?.role === "admin" && (
              <Button
                component={Link}
                to="/admin"
                size="small"
                disableRipple
                sx={{
                  color: "#d4d4d4",
                  textTransform: "none",
                  "&:hover": { color: "#ffffff", bgcolor: "#141414" },
                }}
              >
                Admin
              </Button>
            )}

            {user ? (
              <>
                <Chip
                  component={Link}
                  to="/profile"
                  clickable
                  avatar={
                    <Avatar
                      sx={{
                        width: 24,
                        height: 24,
                        bgcolor: "#262626",
                        color: "#ffffff",
                      }}
                    >
                      <User size={13} />
                    </Avatar>
                  }
                  label={displayName}
                  sx={{
                    bgcolor: "#111111",
                    color: "#ffffff",
                    border: "1px solid #262626",
                    textDecoration: "none",
                  }}
                />
                <Button
                  variant="outlined"
                  size="small"
                  disableRipple
                  startIcon={<LogOut size={15} />}
                  onClick={handleLogout}
                  sx={{
                    color: "#e5e5e5",
                    borderColor: "#2a2a2a",
                    textTransform: "none",
                    transition: "none",
                    "&:hover": { borderColor: "#525252", bgcolor: "#111111" },
                  }}
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/login"
                  variant="outlined"
                  size="small"
                  disableRipple
                  sx={{
                    color: "#ffffff",
                    borderColor: "#2e2e2e",
                    textTransform: "none",
                    px: 2,
                    transition: "none",
                    "&:hover": { borderColor: "#525252", bgcolor: "#111111" },
                  }}
                >
                  Login
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  size="small"
                  disableRipple
                  sx={{
                    bgcolor: "#ffffff",
                    color: "#000000",
                    fontWeight: 600,
                    textTransform: "none",
                    px: 2,
                    transition: "none",
                    "&:hover": { bgcolor: "#e5e5e5" },
                  }}
                >
                  Signup
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
