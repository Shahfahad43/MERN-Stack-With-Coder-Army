// src/App.jsx
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { useDispatch } from "react-redux";
import { Toaster } from "react-hot-toast";
import { fetchCurrentUser } from "./store/authSlice";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProblemsPage from "./pages/ProblemsPage";
import ProblemWorkspacePage from "./pages/ProblemWorkspacePage";
import ProfilePage from "./pages/ProfilePage";
import AdminPanelPage from "./pages/AdminPanelPage";
import CreateProblemPage from "./pages/CreateProblemPage";
import EditProblemPage from "./pages/EditProblemPage";
import AdminEditorialVideosPage from "./pages/AdminEditorialVideosPage";

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/problems" element={<ProblemsPage />} />
        <Route
          path="/problems/:slugOrId"
          element={
            <ProtectedRoute>
              <ProblemWorkspacePage />
            </ProtectedRoute>
          }
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPanelPage />} />
        <Route path="/admin/problems/create" element={<CreateProblemPage />} />
        <Route path="/admin/problems/edit/:id" element={<EditProblemPage />} />
        <Route path="/admin/videos" element={<AdminEditorialVideosPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
