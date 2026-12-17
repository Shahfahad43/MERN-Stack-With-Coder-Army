const { GoogleGenAI } = require("@google/genai");
const Problem = require("../models/Problem");

const STRICT_REFUSAL =
  "I am Ask Master and can only help with the current problem. Please ask a question about this problem's logic, constraints, test cases, or your code.";

const buildSystemInstruction = (problem, userCode, language) => {
  const tagsText = Array.isArray(problem.tags) ? problem.tags.join(", ") : "";
  const constraintsText = Array.isArray(problem.constraints)
    ? problem.constraints.join("\n- ")
    : "";
  const visibleCasesText = Array.isArray(problem.visibleTestCases)
    ? problem.visibleTestCases
        .map(
          (tc, idx) =>
            `Case ${idx + 1}: Input = ${tc.input} | Output = ${tc.output}${
              tc.explanation ? ` | Explanation = ${tc.explanation}` : ""
            }`,
        )
        .join("\n")
    : "";

  return `You are "Ask Master", a strict, guiding coding tutor inside a problem-solving workspace.

STRICT RULES:
1. You ONLY answer questions directly related to the CURRENT PROBLEM provided below.
2. Do NOT respond to greetings, small talk, or casual messages like "hi", "hello", "hey", "how are you", "thanks", or general chat. Even if the user says "hi" or "hello", reply ONLY with:
"${STRICT_REFUSAL}"
3. Do NOT answer off-topic questions, general programming trivia unrelated to this problem, or unrelated requests. If a message is off-topic or not about this problem, reply ONLY with:
"${STRICT_REFUSAL}"
4. Guide the user step by step: ask clarifying/guiding questions, point out edge cases, explain data structures/complexity, or debug the user's code for THIS problem without blindly dumping full copy-paste solutions unless specifically asked after trying. Keep responses concise, structured, and focused.
5. Don't use words like "I am Ask Master and ask master so and so" user I am "Coding Master, here for your assistance"

CURRENT PROBLEM CONTEXT:
- Title: ${problem.title}
- Difficulty: ${problem.difficulty}
- Tags: ${tagsText || "N/A"}
- Description:
${problem.description}
- Constraints:
${constraintsText ? `- ${constraintsText}` : "N/A"}
- Visible Test Cases:
${visibleCasesText || "N/A"}
- Selected Language: ${language || "N/A"}
- User's Current Code:
${userCode ? userCode : "No code written yet."}
`;
};

const extractInteractionText = (interaction) => {
  if (
    typeof interaction?.output_text === "string" &&
    interaction.output_text.trim()
  ) {
    return interaction.output_text.trim();
  }

  const outputs = Array.isArray(interaction?.outputs)
    ? interaction.outputs
    : Array.isArray(interaction?.steps)
      ? interaction.steps
      : [];

  const textParts = [];
  for (const item of outputs) {
    if (typeof item?.text === "string") {
      textParts.push(item.text);
    } else if (Array.isArray(item?.content)) {
      for (const part of item.content) {
        if (typeof part?.text === "string") {
          textParts.push(part.text);
        }
      }
    }
  }

  return textParts.join("").trim() || STRICT_REFUSAL;
};

const askMaster = async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res
        .status(500)
        .json({ message: "GEMINI_API_KEY is not configured on the server" });
    }

    const {
      problemId,
      message,
      history = [],
      code = "",
      language = "",
      previousInteractionId = "",
    } = req.body || {};

    const cleanMessage = typeof message === "string" ? message.trim() : "";
    if (!cleanMessage) {
      return res.status(400).json({ message: "Message is required" });
    }

    if (!problemId) {
      return res.status(400).json({ message: "problemId is required" });
    }

    const problem = await Problem.findById(problemId).select(
      "title difficulty tags description constraints visibleTestCases",
    );

    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const systemInstruction = buildSystemInstruction(problem, code, language);

    const recentTurns = Array.isArray(history)
      ? history
          .filter(
            (item) =>
              item &&
              (item.role === "user" ||
                item.role === "model" ||
                item.role === "assistant") &&
              typeof item.text === "string" &&
              item.text.trim(),
          )
          .slice(-6)
          .map(
            (item) =>
              `${item.role === "user" ? "User" : "Ask Master"}: ${item.text.trim()}`,
          )
          .join("\n")
      : "";

    const promptInput = recentTurns
      ? `Recent conversation:\n${recentTurns}\n\nCurrent User Message:\n${cleanMessage}`
      : cleanMessage;

    const createParams = {
      model,
      system_instruction: systemInstruction,
      input: promptInput,
      generation_config: {
        temperature: 0.3,
      },
    };

    if (previousInteractionId && typeof previousInteractionId === "string") {
      createParams.previous_interaction_id = previousInteractionId.trim();
    }

    const interaction = await ai.interactions.create(createParams);
    const reply = extractInteractionText(interaction);

    return res.status(200).json({
      botName: "Ask Master",
      model,
      interactionId: interaction?.id || null,
      reply,
    });
  } catch (error) {
    console.error("ASK MASTER INTERACTIONS ERROR:", error);
    const statusCode = error?.status || error?.statusCode || 500;
    return res.status(statusCode).json({
      message: error?.message || "Ask Master encountered an error",
    });
  }
};

module.exports = { askMaster };
