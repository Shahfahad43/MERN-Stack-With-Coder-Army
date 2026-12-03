import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../features/auth/authSlice";

function Profile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!user) navigate("/login", { replace: true });
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200 px-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl p-8 space-y-4 text-center">
        <h1 className="text-3xl font-bold">Hello, {user.firstName}!</h1>
        <p className="text-base-content/70">{user.emailId}</p>

        <button
          onClick={() => dispatch(logoutUser())}
          disabled={status === "loading"}
          className="btn btn-error w-full mt-4"
        >
          {status === "loading" ? "Logging out..." : "Log Out"}
        </button>
      </div>
    </div>
  );
}

export default Profile;
