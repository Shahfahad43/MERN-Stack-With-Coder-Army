// src/pages/ProblemWorkspacePage.jsx
import { Link, useParams } from "react-router";

export default function ProblemWorkspacePage() {
  const { slugOrId } = useParams();

  return (
    <div className="min-h-screen bg-base-200 p-6">
      <div className="max-w-5xl mx-auto card bg-base-100 shadow-md p-8 space-y-4">
        <h1 className="text-2xl font-bold">Problem Workspace Page (Dummy)</h1>
        <p className="text-sm text-base-content/70">
          Current problem param: <code>{slugOrId}</code>
        </p>
        <div className="flex gap-3 pt-2">
          <Link to="/problems" className="btn btn-sm btn-primary">
            Back to Problems
          </Link>
          <Link to="/" className="btn btn-sm btn-outline">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
