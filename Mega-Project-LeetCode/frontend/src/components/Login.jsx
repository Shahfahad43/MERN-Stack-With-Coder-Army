import { useForm } from "react-hook-form";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { loginUser, clearError } from "../features/auth/authSlice";

// form validation using zod and the use of hook-resolver
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Invalid email!"),
  password: z.string().min(8, "The password should be at least 8 characters."),
});

function Login() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, error } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  useEffect(() => {
    if (status === "succeeded") navigate("/profile");
  }, [status, navigate]);

  const submitData = (data) => {
    dispatch(loginUser({ emailId: data.email, password: data.password }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200 px-4">
      <form
        onSubmit={handleSubmit(submitData)}
        className="card w-full max-w-md bg-base-100 shadow-xl p-8 space-y-4"
      >
        <h2 className="text-2xl font-bold text-center">Login</h2>
        <p className="text-sm text-base-content/60 text-center -mt-2">
          Login to continue the journey!
        </p>

        {/* Email */}
        <div className="form-control">
          <label className="label">
            <span className="label-text">Email</span>
          </label>
          <input
            type="email"
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^\S+@\S+\.\S+$/,
                message: "Enter a valid email",
              },
            })}
            placeholder="Enter your email"
            className={`input input-bordered w-full ${
              errors.email ? "input-error" : ""
            }`}
          />
          {errors.email && (
            <label className="label">
              <span className="label-text-alt text-error">
                {errors.email.message}
              </span>
            </label>
          )}
        </div>

        {/* Password */}
        <div className="form-control">
          <label className="label">
            <span className="label-text">Password</span>
          </label>
          <input
            type="password"
            {...register("password", {
              required: "Password is required",
              minLength: {
                value: 6,
                message: "Password must be at least 6 characters",
              },
            })}
            placeholder="Enter your password"
            className={`input input-bordered w-full ${
              errors.password ? "input-error" : ""
            }`}
          />
          {errors.password && (
            <label className="label">
              <span className="label-text-alt text-error">
                {errors.password.message}
              </span>
            </label>
          )}
        </div>

        <button
          type="submit"
          disabled={status === "loading"}
          className="btn bg-[#FFA116] hover:bg-[#e8910f] w-full mt-2"
        >
          {status === "loading" ? "Logging in ..." : "Log in"}
        </button>
        {error ? (
          <p className="text-error text-sm text-center">{String(error)}</p>
        ) : null}

        <p className="text-sm text-center text-base-content/70">
          Didn't register yet?{" "}
          <a href="/signup" className="link link-primary">
            Sign Up
          </a>
        </p>
      </form>
    </div>
  );
}

export default Login;
