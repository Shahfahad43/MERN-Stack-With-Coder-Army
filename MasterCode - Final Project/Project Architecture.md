Project Architecture:

Features: - Registering - User - Admin - Secure login and signup of the user - Problem - Problem Schema - Creating problem - Getting Problem - Updating Problem - Deleting Problem - User profile - Showing Problems => Filter - All Problems - By Difficulty level - Solved ones - Remaining ones.

    - Solving Problem
    	- Description
    	- Editorial - video integration
    	- Hints
    	- ChatAI - for solving that specific option only.

    - Admin
    	- All control of the problems like creating, updating, deleting, video integration, removing that video etc.

Backend: - Video - Name of the section: Editorial - location: inside the problem right with the submission - related video only to a specific problem - specifying the features and requirements of a specific video
=> Admin Features - Page showing all the problems -> Highlight those having video and those which have not. - Here the admin must be able to add videos with the problems and delete if wants so. - Replacing the video with another one and other important features.

Frontend: -

Technologies: - React + DaisyUI - Express - Node - Lucid --> For icons

Paid Features: - Storing and maintaining chat history. - Unlimited chat with AI.

Documentation of the project.
Making diagrams as well if possible.
Understanding how each element is made and knowing the functionality.
Using different libraries for different features like react-hook-form for Signup and login and FormData for uploading video.

### Frontend Libraries (`Frontend/`)

| Area                          | Recommended Library                                              | Role in Your App                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Core & Routing**            | `react`, `react-dom`, `react-router-dom`                         | UI rendering, multi-page navigation, and protected/admin route guards                                                 |
| **Styling & UI**              | `tailwindcss`, `daisyui`                                         | Utility styling and DaisyUI components (modals, badges, tables, drawers, tabs)                                        |
| **Icons**                     | `lucide-react`                                                   | Clean icons for run/submit buttons, difficulty tags, chat, and video controls                                         |
| **State Management**          | `@reduxjs/toolkit`, `react-redux`                                | Global state for auth, problem filters, workspace drafts, or chat sessions (or use Context + hooks for lighter state) |
| **HTTP Client**               | `axios`                                                          | API calls with base URL, auth headers/cookies, and centralized error interceptors                                     |
| **Code Editor**               | `@monaco-editor/react` (and `monaco-editor` if bundling locally) | VS Code-style code editor with syntax highlighting, themes, and language switching                                    |
| **Split Workspace Panes**     | `react-split` or `allotment`                                     | Resizable split panes between problem statement/video/AI chat and the code editor/console                             |
| **Markdown / Code Rendering** | `react-markdown`, `remark-gfm`                                   | Rendering problem statements, editorial notes, and formatted AI chat explanations                                     |
| **Video Walkthroughs**        | `react-player` or `video.js`                                     | Playing embedded tutorial/editorial videos or stream URLs with chapter/timestamp jumps                                |
| **Notifications**             | `react-hot-toast` or `sonner`                                    | Non-intrusive toast alerts for copy, submission status, or network errors                                             |

### Backend Libraries (`Backend/`)

| Area                             | Recommended Library                                                 | Role in Your App                                                                                             |
| -------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Web Server & Routing**         | `express`                                                           | Core HTTP server, middleware pipeline, and REST API routes                                                   |
| **Environment & Logging**        | `dotenv`, `morgan`                                                  | Loading `.env` variables and logging HTTP requests during development                                        |
| **Security & Request Guards**    | `helmet`, `cors`, `express-rate-limit`                              | Security headers, cross-origin access for `Frontend/`, and rate limiting on auth/AI/run routes               |
| **Auth & Validation**            | `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `zod` (or `validator`) | JWT/cookie auth, password hashing, and request payload schema validation                                     |
| **Database (MongoDB)**           | `mongoose`                                                          | Schemas and queries for `User`, `Problem`, `Submission`, `VideoEditorial`, `AiChatSession`, and `Discussion` |
| **AI Chat Tutor**                | `@google/genai`                                                     | Server-side AI responses grounded in the current problem, user code, and test output                         |
| **Code Execution / Sandboxing**  | Docker / `child_process` (or self-hosted runner API via `axios`)    | Running user code against test cases in an isolated environment with strict time/memory limits               |
| **Real-Time Updates (Optional)** | `socket.io`                                                         | Live status push if code execution or judge queues run asynchronously                                        |
| **Dev Tooling (Dev Dep)**        | `nodemon`                                                           | Automatic server restart on file changes during local development                                            |

### Practical Setup Advice

- **Keep AI & Execution Keys on the Backend:** Never put AI API keys, database URIs, or runner secrets in `Frontend/`; route AI prompts through `Backend/src/services/ai.service.js` so you can attach problem context, sanitize inputs, and enforce rate limits.
- **Start Lean Before Adding Heavyweight Tools:** Install core packages (`react-router-dom`, `tailwindcss`, `daisyui`, `axios`, `@monaco-editor/react` on `Frontend/`; `express`, `dotenv`, `cors`, `helmet`, `express-rate-limit`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `@google/genai` on `Backend/`) first, then add split panes, markdown/video players, or WebSockets as those views come online.

leetcode-clone/
├── Frontend/
│ ├── public/
│ ├── src/
│ │ ├── api/
│ │ │ ├── axios.js
│ │ │ ├── authApi.js
│ │ │ ├── problemApi.js
│ │ │ ├── submissionApi.js
│ │ │ ├── videoApi.js # Video metadata / signed URL / progress APIs
│ │ │ └── aiApi.js # Problem-scoped AI chat endpoints
│ │ ├── assets/
│ │ ├── components/
│ │ │ ├── common/
│ │ │ ├── problems/
│ │ │ ├── workspace/
│ │ │ │ ├── SplitPane.jsx
│ │ │ │ ├── ProblemStatement.jsx
│ │ │ │ ├── CodeEditor.jsx
│ │ │ │ ├── TestCasePanel.jsx
│ │ │ │ ├── OutputConsole.jsx
│ │ │ │ ├── VideoEditorialPanel.jsx # Problem video player & timestamps
│ │ │ │ └── ProblemAiChat.jsx # Context-aware AI tutor for current problem
│ │ │ └── submissions/
│ │ ├── config/
│ │ ├── context/
│ │ ├── hooks/
│ │ ├── layouts/
│ │ ├── pages/
│ │ ├── routes/
│ │ ├── store/
│ │ ├── styles/
│ │ ├── utils/
│ │ ├── App.jsx
│ │ └── main.jsx
│ ├── .env
│ ├── index.html
│ ├── package.json
│ └── vite.config.js
│
└── Backend/
├── src/
│ ├── config/
│ ├── controllers/
│ │ ├── auth.controller.js
│ │ ├── problem.controller.js
│ │ ├── submission.controller.js
│ │ ├── user.controller.js
│ │ ├── video.controller.js
│ │ └── ai.controller.js
│ ├── middleware/
│ │ ├── auth.middleware.js
│ │ ├── role.middleware.js
│ │ ├── validate.middleware.js
│ │ ├── rateLimit.middleware.js # Especially useful for AI chat requests
│ │ └── error.middleware.js
│ ├── models/
│ │ ├── User.js
│ │ ├── Problem.js
│ │ ├── Submission.js
│ │ ├── VideoEditorial.js # Linked to problemId, video URL/ID, chapters
│ │ ├── AiChatSession.js # Problem + user thread & message history
│ │ └── Discussion.js
│ ├── routes/
│ │ ├── auth.routes.js
│ │ ├── problem.routes.js
│ │ ├── submission.routes.js
│ │ ├── user.routes.js
│ │ ├── video.routes.js
│ │ └── ai.routes.js
│ ├── services/
│ │ ├── auth.service.js
│ │ ├── problem.service.js
│ │ ├── execution.service.js
│ │ ├── judge.service.js
│ │ ├── video.service.js # Stream/URL signing, upload/embed handling
│ │ └── ai.service.js # Prompt builder with problem + code + test output
│ ├── utils/
│ ├── app.js
│ └── server.js
├── .env
└── package.json
