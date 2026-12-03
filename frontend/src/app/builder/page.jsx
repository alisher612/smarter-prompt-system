"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clipboard,
  ClipboardCheck,
  FileText,
  Lightbulb,
  RotateCcw,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import AppShell from "@/components/layout/AppShell";
import RouteGuard from "@/components/auth/RouteGuard";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import promptBuilderApi from "@/lib/api/promptBuilderApi";

const INITIAL_FORM = {
  taskDescription: "",
  context: "",
  targetAudience: "",
  tone: "Professional and clear",
  outputFormat: "Choose the most appropriate format",
  constraints: "",
  additionalInstructions: "",
};

const FIELD_LIMITS = {
  taskDescription: 5000,
  context: 5000,
  targetAudience: 500,
  tone: 100,
  outputFormat: 200,
  constraints: 3000,
  additionalInstructions: 3000,
};

const textareaClass =
  "w-full rounded-xl border border-border bg-elevated px-3.5 py-3 text-sm text-foreground placeholder:text-muted transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 resize-y";

function CharacterCount({ value, limit }) {
  const count = value.length;
  const exceeded = count > limit;

  return (
    <span
      className={`text-xs tabular-nums ${
        exceeded ? "text-error" : "text-muted"
      }`}
    >
      {count.toLocaleString()} / {limit.toLocaleString()}
    </span>
  );
}

function TextareaField({
  id,
  label,
  description,
  value,
  onChange,
  limit,
  rows = 4,
  placeholder,
  required = false,
  error,
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-sm font-medium text-secondary"
        >
          {label}
          {required && <span className="ml-1 text-error">*</span>}
        </label>

        <CharacterCount value={value} limit={limit} />
      </div>

      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        maxLength={limit}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : description ? `${id}-description` : undefined}
        className={`${textareaClass} ${
          error ? "border-error" : ""
        }`}
      />

      {error ? (
        <p id={`${id}-error`} className="text-xs text-error">
          {error}
        </p>
      ) : description ? (
        <p id={`${id}-description`} className="text-xs text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  description,
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm font-medium text-secondary"
      >
        {label}
      </label>

      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${textareaClass} h-11 resize-none py-0`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      {description && (
        <p className="text-xs text-muted">{description}</p>
      )}
    </div>
  );
}

function PromptBuilderContent() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [metadata, setMetadata] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [copied, setCopied] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === "taskDescription") {
      setTaskError("");
    }
  };

  const handleGenerate = async (event) => {
    event.preventDefault();

    const task = form.taskDescription.trim();

    if (task.length < 10) {
      setTaskError(
        "Task description must contain at least 10 characters."
      );
      toast.error("Please provide a more detailed task description.");
      return;
    }

    if (task.length > FIELD_LIMITS.taskDescription) {
      setTaskError("Task description cannot exceed 5,000 characters.");
      return;
    }

    setTaskError("");
    setIsGenerating(true);
    setGeneratedPrompt("");
    setMetadata(null);
    setCopied(false);

    try {
      const response = await promptBuilderApi.buildPrompt({
        taskDescription: task,
        context: form.context.trim(),
        targetAudience: form.targetAudience.trim(),
        tone: form.tone.trim(),
        outputFormat: form.outputFormat.trim(),
        constraints: form.constraints.trim(),
        additionalInstructions: form.additionalInstructions.trim(),
      });

      const result = response.data;

      if (!result?.generatedPrompt) {
        throw new Error("The server did not return a generated prompt.");
      }

      setGeneratedPrompt(result.generatedPrompt);
      setMetadata({
        model: result.model,
        usage: result.usage,
      });

      toast.success("Your prompt has been generated successfully.");
    } catch (error) {
      if (error.name !== "AbortError") {
        toast.error(
          error.message || "Unable to generate your prompt."
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedPrompt) return;

    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      toast.success("Generated prompt copied to clipboard.");

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error("Unable to copy the prompt. Please copy it manually.");
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setGeneratedPrompt("");
    setMetadata(null);
    setTaskError("");
    setCopied(false);
    toast.success("Prompt Builder has been reset.");
  };

  const tokenUsage = metadata?.usage;
  const totalTokens =
    tokenUsage?.totalTokenCount ??
    tokenUsage?.totalTokens ??
    null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-10">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <WandSparkles size={20} />
            </div>

            <Badge variant="primary">AI Workspace</Badge>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Prompt Builder
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Turn your ideas into clear, structured, and reusable AI
            prompts. Describe your requirements and let AI handle the
            prompt engineering.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleReset}
          disabled={isGenerating}
          className="shrink-0"
        >
          <RotateCcw size={15} />
          Reset
        </Button>
      </div>

      {/* Information banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
        <Lightbulb
          size={19}
          className="mt-0.5 shrink-0 text-primary"
        />

        <div>
          <p className="text-sm font-medium text-foreground">
            Better input produces better prompts
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Explain your objective clearly. Add context, audience,
            constraints, and expected output to help AI understand
            exactly what you need.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        {/* Requirements form */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-primary" />
              <CardTitle>Your Requirements</CardTitle>
            </div>

            <CardDescription>
              Provide the details needed to construct your prompt.
              Fields marked with * are required.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={handleGenerate} className="space-y-5">
              <TextareaField
                id="taskDescription"
                label="Task Description"
                value={form.taskDescription}
                onChange={(value) =>
                  updateField("taskDescription", value)
                }
                limit={FIELD_LIMITS.taskDescription}
                rows={5}
                required
                error={taskError}
                placeholder="Example: Create a detailed learning roadmap for someone who wants to become a professional full-stack web developer..."
                description="Describe what you want the AI to accomplish. Be specific about your objective."
              />

              <TextareaField
                id="context"
                label="Context"
                value={form.context}
                onChange={(value) => updateField("context", value)}
                limit={FIELD_LIMITS.context}
                rows={3}
                placeholder="Provide relevant background information, existing knowledge, or project details..."
              />

              <Input
                id="targetAudience"
                label="Target Audience"
                value={form.targetAudience}
                onChange={(event) =>
                  updateField("targetAudience", event.target.value)
                }
                maxLength={FIELD_LIMITS.targetAudience}
                placeholder="e.g. Beginners, software developers, business owners"
                hint={`${form.targetAudience.length} / ${FIELD_LIMITS.targetAudience} characters`}
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <SelectField
                  id="tone"
                  label="Desired Tone"
                  value={form.tone}
                  onChange={(value) => updateField("tone", value)}
                  options={[
                    "Professional and clear",
                    "Friendly and conversational",
                    "Formal and academic",
                    "Simple and beginner-friendly",
                    "Technical and detailed",
                    "Persuasive and engaging",
                    "Creative and expressive",
                    "Concise and direct",
                  ]}
                />

                <SelectField
                  id="outputFormat"
                  label="Output Format"
                  value={form.outputFormat}
                  onChange={(value) =>
                    updateField("outputFormat", value)
                  }
                  options={[
                    "Choose the most appropriate format",
                    "Step-by-step guide",
                    "Bullet points",
                    "Detailed explanation",
                    "Structured report",
                    "Table",
                    "JSON",
                    "Markdown",
                    "Code with explanation",
                    "Checklist",
                    "Essay",
                  ]}
                />
              </div>

              <TextareaField
                id="constraints"
                label="Constraints"
                value={form.constraints}
                onChange={(value) =>
                  updateField("constraints", value)
                }
                limit={FIELD_LIMITS.constraints}
                rows={3}
                placeholder="Example: Use beginner-friendly language, avoid paid tools, and keep the solution within a limited budget..."
              />

              <TextareaField
                id="additionalInstructions"
                label="Additional Instructions"
                value={form.additionalInstructions}
                onChange={(value) =>
                  updateField("additionalInstructions", value)
                }
                limit={FIELD_LIMITS.additionalInstructions}
                rows={3}
                placeholder="Add any other requirements or preferences..."
              />

              <div className="border-t border-border pt-5">
                <Button
                  type="submit"
                  size="lg"
                  loading={isGenerating}
                  disabled={isGenerating}
                  className="w-full"
                >
                  {!isGenerating && <Sparkles size={17} />}
                  {isGenerating
                    ? "Generating Your Prompt..."
                    : "Generate Prompt"}
                  {!isGenerating && <ArrowRight size={17} />}
                </Button>

                <p className="mt-3 text-center text-xs text-muted">
                  <Zap
                    size={12}
                    className="mr-1 inline-block text-primary"
                  />
                  Powered by AI prompt engineering
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Generated result */}
        <div className="space-y-5 xl:sticky xl:top-6">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles size={18} />
                  </div>

                  <div>
                    <CardTitle>Generated Prompt</CardTitle>
                    <CardDescription>
                      Your AI-engineered result
                    </CardDescription>
                  </div>
                </div>

                {generatedPrompt && (
                  <Badge variant="success">Generated</Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              {isGenerating ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center gap-5 text-center">
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                    <Sparkles size={27} />
                    <span className="absolute inset-0 animate-ping rounded-2xl border border-primary/20" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-foreground">
                      Crafting your prompt
                    </h3>
                    <p className="max-w-xs text-sm leading-relaxed text-muted">
                      AI is organizing your requirements into a
                      structured and reusable prompt. This may take
                      a few moments.
                    </p>
                  </div>
                </div>
              ) : generatedPrompt ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      GENERATED CONTENT
                    </span>

                    <span className="text-xs text-muted">
                      {generatedPrompt.length.toLocaleString()} characters
                    </span>
                  </div>

                  <div className="max-h-[600px] min-h-[300px] overflow-y-auto rounded-xl border border-border bg-elevated p-4">
                    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-7 text-foreground sm:text-sm">
                      {generatedPrompt}
                    </pre>
                  </div>

                  <Button
                    onClick={handleCopy}
                    size="lg"
                    className="w-full"
                  >
                    {copied ? (
                      <ClipboardCheck size={17} />
                    ) : (
                      <Clipboard size={17} />
                    )}
                    {copied ? "Copied to Clipboard" : "Copy Generated Prompt"}
                  </Button>

                  <Button
                    onClick={handleGenerate}
                    variant="outline"
                    disabled={isGenerating}
                    className="w-full"
                  >
                    <RotateCcw size={15} />
                    Generate Again
                  </Button>

                  {metadata && (
                    <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-elevated p-3">
                        <p className="text-xs text-muted">AI Model</p>
                        <p className="mt-1 break-all text-sm font-medium text-foreground">
                          {metadata.model || "Not available"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-elevated p-3">
                        <p className="text-xs text-muted">
                          Total Token Usage
                        </p>
                        <p className="mt-1 text-sm font-medium tabular-nums text-foreground">
                          {totalTokens !== null
                            ? totalTokens.toLocaleString()
                            : "Not available"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center gap-5 px-4 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-elevated text-muted">
                    <WandSparkles size={27} />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-foreground">
                      Your prompt will appear here
                    </h3>

                    <p className="max-w-xs text-sm leading-relaxed text-muted">
                      Complete the requirements form and click
                      Generate Prompt. Your structured prompt will
                      appear in this workspace.
                    </p>
                  </div>

                  <Badge variant="default">
                    Waiting for your requirements
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tips */}
          <Card>
            <CardContent className="flex items-start gap-3 pt-5">
              <Lightbulb
                size={19}
                className="mt-0.5 shrink-0 text-primary"
              />

              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  Prompt engineering tip
                </h3>
                <p className="text-xs leading-relaxed text-muted">
                  Instead of saying what you want in one short sentence,
                  explain the objective, provide relevant context, and
                  define the expected result. Specific instructions
                  help produce more useful prompts.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Your requirements are processed using your authenticated SPS account.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function PromptBuilderPage() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <PromptBuilderContent />
      </AppShell>
    </RouteGuard>
  );
}