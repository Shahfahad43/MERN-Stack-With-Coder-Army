// src/pages/ProblemsPage.jsx
import { Link } from "react-router";

export default function ProblemsPage() {
  return (
    <div className="min-h-screen bg-base-200 p-6">
      <div className="max-w-4xl mx-auto card bg-base-100 shadow-md p-8 space-y-4">
        <h1 className="text-2xl font-bold">Problems Page (Dummy)</h1>
        <p className="text-sm text-base-content/70">
          You are now on <code>/problems</code>.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/" className="btn btn-sm btn-outline">
            Home
          </Link>
          <Link
            to="/problems/valid-sum-of-two-numbers"
            className="btn btn-sm btn-primary"
          >
            Open Sample Problem Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
