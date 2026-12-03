import { useForm } from "react-hook-form";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { registerUser, clearError } from "../features/auth/authSlice";

// form validation using zod and the use of hook-resolver
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const signUpSchema = z.object({
  firstName: z.string().min(3, "The name must be at least 3 characters."),
  email: z.string().email("Invalid email!"),
  password: z.string().min(8, "The password should be at least 8 characters."),
});

function SignUp() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(signUpSchema) });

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
    dispatch(
      registerUser({
        firstName: data.firstName,
        emailId: data.email,
        password: data.password,
        // no lastName, no age — let the backend accept them as "not provided"
      }),
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200 px-4">
      <form
        onSubmit={handleSubmit(submitData)}
        className="card w-full max-w-md bg-base-100 shadow-xl p-8 space-y-4"
      >
        <h2 className="text-2xl font-bold text-center">Create an account</h2>
        <p className="text-sm text-base-content/60 text-center -mt-2">
          Sign up to start coding
        </p>

        {/* Name */}
        <div className="form-control">
          <label className="label">
            <span className="label-text">Name</span>
          </label>
          <input
            type="text"
            {...register("firstName", { required: "Name is required" })}
            placeholder="Enter your name"
            className={`input input-bordered w-full ${
              errors.firstName ? "input-error" : ""
            }`}
          />
          {/* && => if the first exist then run the second. => if error exists, run the error message. We can use the ternary operator as well for this. like {error.firstName ? here will be the error code : null} => if error exists, run the error message otherwise return null */}
          {errors.firstName && (
            <label className="label">
              <span className="label-text-alt text-error">
                {errors.firstName.message}
              </span>
            </label>
          )}
        </div>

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
          {status === "loading" ? "Signing up..." : "Sign Up"}
        </button>

        {error ? (
          <p className="text-error text-sm text-center">{String(error)}</p>
        ) : null}
        <p className="text-sm text-center text-base-content/70">
          Already have an account?{" "}
          <a href="/login" className="link link-primary">
            Log in
          </a>
        </p>
      </form>
    </div>
  );
}

export default SignUp;

// The ordinary way of making a form

// import { useState } from "react";

// function SignUp() {
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     console.log(name, email, password);
//   };

//   return (
//     <form
//       className="min-h-screen flex flex-col justify-center items-center gap-y-5"
//       onSubmit={handleSubmit}
//     >
//       {/* Name */}
//       <input
//         type="text"
//         value={name}
//         placeholder="Enter your name"
//         onChange={(e) => setName(e.target.value)}
//       />

//       {/* Email */}
//       <input
//         type="email"
//         value={email}
//         placeholder="Enter your email"
//         onChange={(e) => setEmail(e.target.value)}
//       />

//       {/* Password */}
//       <input
//         type="password"
//         value={password}
//         placeholder="Enter your password"
//         onChange={(e) => setPassword(e.target.value)}
//       />

//       <button type="submit">Submit</button>
//     </form>
//   );
// }

// export default SignUp;
