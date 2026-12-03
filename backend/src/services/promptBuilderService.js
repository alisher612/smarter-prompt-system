
import aiService from "./ai/aiService.js";
import { assertCombinedPromptLength } from "../utils/promptLength.js";

const buildPrompt = async ({
  taskDescription,
  context,
  targetAudience,
  tone,
  outputFormat,
  constraints,
  additionalInstructions,
  userId,
}) => {
  await assertCombinedPromptLength(
    {
      taskDescription,
      context,
      targetAudience,
      tone,
      outputFormat,
      constraints,
      additionalInstructions,
    },
    "Prompt Builder requirements"
  );

  const requirements = {
    taskDescription,
    context: context || "Not specified",
    targetAudience: targetAudience || "Not specified",
    tone: tone || "Professional and clear",
    outputFormat: outputFormat || "Choose the most appropriate format",
    constraints: constraints || "No additional constraints specified",
    additionalInstructions:
      additionalInstructions || "None",
  };

  const systemInstructions = `
You are an expert prompt engineer.

Your task is to transform the user's requirements into a high-quality,
detailed, and reusable AI prompt.

Follow these rules:

1. Preserve the user's original objective.
2. Make the instructions clear, specific, and actionable.
3. Include relevant context and target audience.
4. Define the expected output format.
5. Include all supplied constraints.
6. Organize complex requirements into logical sections.
7. Specify the expected quality standards.
8. Avoid unnecessary repetition and vague instructions.
9. Do not answer or execute the user's task.
10. Generate only the improved prompt, not an explanation of your work.

Structure the generated prompt using suitable sections such as:
- Role
- Objective
- Context
- Requirements
- Constraints
- Expected Output
- Quality Standards

Only include sections that are relevant.
`;

  const userRequirements = `
USER REQUIREMENTS:

Task Description:
${requirements.taskDescription}

Context:
${requirements.context}

Target Audience:
${requirements.targetAudience}

Desired Tone:
${requirements.tone}

Output Format:
${requirements.outputFormat}

Constraints:
${requirements.constraints}

Additional Instructions:
${requirements.additionalInstructions}
`;

  const result = await aiService.generateResponse({
    prompt: `${systemInstructions}\n${userRequirements}`,
    userId,
    temperature: 0.4,
    maxOutputTokens: 2048,
  });

  return {
    generatedPrompt: result.text,
    model: result.model,
    usage: result.usage,
  };
};

const promptBuilderService = {
  buildPrompt,
};

export default promptBuilderService;
