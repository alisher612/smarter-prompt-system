"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  GitCompareArrows,
  Loader2,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import AppShell from "@/components/layout/AppShell";
import RouteGuard from "@/components/auth/RouteGuard";
import promptComparisonApi from "@/lib/api/promptComparisonApi";

const INITIAL_FORM = {
  originalPrompt: "",
  optimizedPrompt: "",
};

const CRITERIA = [
  { key: "relevance", label: "Relevance" },
  { key: "clarity", label: "Clarity" },
  { key: "completeness", label: "Completeness" },
  { key: "structure", label: "Structure" },
  { key: "accuracy", label: "Accuracy" },
];

function Score({ value }) {
  return (
    <div className="flex items-end gap-1">
      <span className="text-4xl font-bold tracking-tight text-foreground text-foreground">
        {Number(value).toFixed(1)}
      </span>
      <span className="mb-1 text-sm text-muted text-muted">
        / 10
      </span>
    </div>
  );
}

function ScoreBar({ label, original, optimized }) {
  const originalScore = Math.min(10, Math.max(0, Number(original) || 0));
  const optimizedScore = Math.min(10, Math.max(0, Number(optimized) || 0));

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-foreground">
        {label}
      </h4>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-secondary">Original Prompt</span>
          <span className="font-semibold text-secondary tabular-nums">
            {originalScore}/10
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-[#92929f] transition-all duration-700"
            style={{ width: `${originalScore * 10}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-primary">Optimized Prompt</span>
          <span className="font-semibold text-primary tabular-nums">
            {optimizedScore}/10
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-primary transition-all duration-700"
            style={{ width: `${optimizedScore * 10}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function SingleScoreBar({ label, value, optimized = false }) {
  const score = Math.min(10, Math.max(0, Number(value) || 0));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-secondary">{label}</span>
        <span
          className={`text-xs font-semibold tabular-nums ${
            optimized ? "text-primary" : "text-secondary"
          }`}
        >
          {score}/10
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-elevated">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            optimized ? "bg-primary" : "bg-[#92929f]"
          }`}
          style={{ width: `${score * 10}%` }}
        />
      </div>
    </div>
  );
}

function EvaluationCard({ title, evaluation, optimized = false }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-foreground">
          {title}
        </h3>

        {optimized && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Optimized
          </span>
        )}
      </div>

      <Score value={evaluation.overallScore} />

      <p className="mt-1 text-xs text-muted">
        Overall quality score. Higher scores indicate better prompt quality.
      </p>

      <div className="mt-6 space-y-5">
        {CRITERIA.map((criterion) => (
          <SingleScoreBar
            key={criterion.key}
            label={criterion.label}
            value={evaluation.criteria[criterion.key]}
            optimized={optimized}
          />
        ))}
      </div>

      <div className="mt-6 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
        <div>
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            <ThumbsUp size={15} />
            Strengths
          </h4>

          <ul className="space-y-2">
            {evaluation.strengths.map((item, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-sm leading-relaxed text-muted"
              >
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-500"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-rose-600 dark:text-rose-400">
            <ThumbsDown size={15} />
            Weaknesses
          </h4>

          <ul className="space-y-2">
            {evaluation.weaknesses.map((item, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-sm leading-relaxed text-muted"
              >
                <XCircle
                  size={15}
                  className="mt-0.5 shrink-0 text-rose-500"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ResponseCard({ title, data, optimized = false }) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.response);
      toast.success(`${title} response copied.`);
    } catch {
      toast.error("Unable to copy response.");
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface border-border bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-border p-4 border-border">
        <div>
          <h3 className="font-semibold text-foreground text-foreground">
            {title}
          </h3>
          <p className="mt-1 text-xs text-muted text-muted">
            Model: {data.model || "AI model"}
          </p>
        </div>

        {optimized && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary bg-primary/10 text-primary">
            Optimized
          </span>
        )}
      </div>

      <div className="max-h-[420px] overflow-y-auto p-5">
        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground text-secondary">
          {data.response}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-3 border-border">
        <span className="text-xs text-muted text-muted">
          Generated response
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-secondary transition hover:bg-hover text-secondary hover:bg-hover"
        >
          <Copy size={14} />
          Copy
        </button>
      </div>
    </div>
  );
}

function ComparisonResults({ result }) {
  const { original, optimized, evaluation } = result;

  const recommendation = evaluation.comparison.recommendation;

  const recommendationConfig = {
    original: {
      title: "Original prompt performs better",
      description: "The original prompt received the stronger evaluation.",
      color: "border-border bg-elevated border-border bg-surface",
      icon: <ArrowLeft size={20} />,
    },
    optimized: {
      title: "Optimized prompt performs better",
      description: "The optimized prompt received the stronger evaluation.",
      color: "border-primary/30 bg-primary/10 border-primary/30 bg-primary/10",
      icon: <Trophy size={20} />,
    },
    equal: {
      title: "Both prompts perform equally",
      description: "The evaluation found no meaningful overall advantage.",
      color: "border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10",
      icon: <GitCompareArrows size={20} />,
    },
  };

  const config = recommendationConfig[recommendation];

  const totalTokens =
    (original.usage?.totalTokenCount || 0) +
    (optimized.usage?.totalTokenCount || 0) +
    (evaluation.usage?.totalTokenCount || 0);

  return (
    <section className="mt-10 space-y-8" id="comparison-results">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary text-primary">
          <Sparkles size={16} />
          AI Evaluation Results
        </div>
        <h2 className="text-2xl font-bold text-foreground text-foreground">
          Comparison Results
        </h2>
        <p className="text-sm text-muted text-muted">
          Both prompts were executed with identical generation settings and evaluated by AI.
        </p>
      </div>

      <div className={`rounded-2xl border p-5 ${config.color}`}>
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-surface p-3 text-primary shadow-sm bg-surface">
            {config.icon}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-foreground text-foreground">
              {config.title}
            </h3>
            <p className="mt-1 text-sm text-secondary text-muted">
              {config.description}
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-current/10 pt-4">
          <p className="text-sm font-semibold text-foreground text-foreground">
            AI Summary
          </p>
          <p className="mt-2 text-sm leading-7 text-foreground text-secondary">
            {evaluation.comparison.summary}
          </p>

          <p className="mt-4 text-sm font-semibold text-foreground text-foreground">
            Recommendation Reason
          </p>
          <p className="mt-2 text-sm leading-7 text-foreground text-secondary">
            {evaluation.comparison.reason}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <EvaluationCard
          title="Original Prompt Evaluation"
          evaluation={evaluation.originalEvaluation}
        />

        <EvaluationCard
          title="Optimized Prompt Evaluation"
          evaluation={evaluation.optimizedEvaluation}
          optimized
        />
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 border-border bg-surface">
        <div className="mb-5">
          <h3 className="font-semibold text-foreground">
            Evaluation Comparison
          </h3>
          <p className="mt-1 text-sm text-muted">
            Compare both prompts side by side. Each score is out of 10; a longer bar means a higher score.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 text-xs font-semibold">
          <div className="flex items-center gap-2 text-secondary text-secondary">
            <span className="h-2.5 w-2.5 rounded-full bg-elevated0" />
            Original Prompt
          </div>
          <div className="flex items-center gap-2 text-primary text-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-primary/100" />
            Optimized Prompt
          </div>
        </div>

        <div className="space-y-6">
          <ScoreBar
            label="Overall Score"
            original={evaluation.originalEvaluation.overallScore}
            optimized={evaluation.optimizedEvaluation.overallScore}
          />

          {CRITERIA.map((criterion) => (
            <ScoreBar
              key={criterion.key}
              label={criterion.label}
              original={evaluation.originalEvaluation.criteria[criterion.key]}
              optimized={evaluation.optimizedEvaluation.criteria[criterion.key]}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-xl font-bold text-foreground text-foreground">
          Generated AI Responses
        </h3>

        <div className="grid gap-5 lg:grid-cols-2">
          <ResponseCard title="Original Response" data={original} />
          <ResponseCard
            title="Optimized Response"
            data={optimized}
            optimized
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-4 border-border bg-surface">
        <div>
          <p className="text-sm font-semibold text-foreground text-foreground">
            AI Usage
          </p>
          <p className="mt-1 text-xs text-muted text-muted">
            Three AI requests were used for this comparison.
          </p>
        </div>

        <div className="text-right">
          <p className="text-lg font-bold text-foreground text-foreground">
            {totalTokens.toLocaleString()}
          </p>
          <p className="text-xs text-muted text-muted">
            Total tokens
          </p>
        </div>
      </div>

      <p className="text-center text-xs leading-6 text-muted text-muted">
        AI evaluation scores are estimates, not objective benchmarks. Actual response quality can vary between generations.
      </p>
    </section>
  );
}

function ComparisonContent() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [isComparing, setIsComparing] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleCompare = async (event) => {
    event.preventDefault();

    if (form.originalPrompt.trim().length < 10) {
      toast.error("Original prompt must contain at least 10 characters.");
      return;
    }

    if (form.optimizedPrompt.trim().length < 10) {
      toast.error("Optimized prompt must contain at least 10 characters.");
      return;
    }

    setIsComparing(true);
    setResult(null);

    try {
      const response = await promptComparisonApi.comparePrompts({
        originalPrompt: form.originalPrompt,
        optimizedPrompt: form.optimizedPrompt,
      });

      setResult(response.data);
      toast.success("Prompt comparison completed successfully.");

      setTimeout(() => {
        document.getElementById("comparison-results")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (error) {
      toast.error(error.message || "Unable to compare prompts. Please try again.");
    } finally {
      setIsComparing(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    toast.success("Comparison form reset.");
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary bg-primary/10 text-primary">
              <GitCompareArrows size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground text-foreground sm:text-3xl">
                Compare Prompts
              </h1>
              <p className="mt-1 text-sm text-muted text-muted">
                Discover which prompt produces the better AI response.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={isComparing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-secondary transition hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50 border-border text-secondary hover:bg-hover"
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary border-primary/20 bg-primary/10 text-primary">
            <Sparkles size={14} />
            AI Powered Evaluation
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 border-primary/20 bg-primary/10">
        <div className="flex items-start gap-3">
          <GitCompareArrows className="mt-0.5 shrink-0 text-primary text-primary" size={20} />
          <div>
            <h2 className="font-semibold text-foreground text-foreground">
              How comparison works
            </h2>
            <p className="mt-1 text-sm leading-6 text-secondary text-muted">
              Both prompts are executed using the same generation settings. AI then evaluates their responses based on relevance, clarity, completeness, structure, and accuracy.
            </p>
            <p className="mt-2 text-xs font-medium text-primary text-primary">
              Each comparison uses 3 AI requests from your daily quota.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleCompare} className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-5 border-border bg-surface">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground text-foreground">
                  Original Prompt
                </h2>
                <p className="mt-1 text-xs text-muted text-muted">
                  Your initial prompt
                </p>
              </div>
              <span className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold text-secondary bg-elevated text-secondary">
                A
              </span>
            </div>

            <textarea
              value={form.originalPrompt}
              onChange={(event) => updateField("originalPrompt", event.target.value)}
              placeholder="Enter your original prompt here..."
              rows={13}
              maxLength={50000}
              required
              className="w-full resize-y rounded-xl border border-border bg-elevated px-4 py-3 text-sm leading-7 text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 border-border bg-elevated text-foreground placeholder:text-muted"
            />

            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>Minimum 10 characters</span>
              <span>{form.originalPrompt.length.toLocaleString()} / 50,000</span>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/30 bg-surface p-5 border-primary/30 bg-surface">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground text-foreground">
                  Optimized Prompt
                </h2>
                <p className="mt-1 text-xs text-muted text-muted">
                  Your improved version
                </p>
              </div>
              <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 text-primary">
                B
              </span>
            </div>

            <textarea
              value={form.optimizedPrompt}
              onChange={(event) => updateField("optimizedPrompt", event.target.value)}
              placeholder="Paste your optimized prompt here..."
              rows={13}
              maxLength={50000}
              required
              className="w-full resize-y rounded-xl border border-border bg-elevated px-4 py-3 text-sm leading-7 text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 border-border bg-elevated text-foreground placeholder:text-muted"
            />

            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>Minimum 10 characters</span>
              <span>{form.optimizedPrompt.length.toLocaleString()} / 50,000</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 border-border bg-surface">
          <div>
            <h3 className="font-semibold text-foreground text-foreground">
              Ready to compare?
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted text-muted">
              The AI will generate two responses and evaluate both.
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-3 sm:w-auto">

            <button
              type="submit"
              disabled={isComparing}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/15 transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {isComparing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Comparing...
                </>
              ) : (
                <>
                  <GitCompareArrows size={17} />
                  Compare Prompts
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {isComparing && (
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 text-center border-primary/20 bg-primary/10">
          <Loader2 className="mx-auto animate-spin text-primary text-primary" size={30} />
          <h3 className="mt-4 font-semibold text-foreground text-foreground">
            Evaluating your prompts...
          </h3>
          <p className="mt-2 text-sm text-secondary text-muted">
            Generating both responses and analyzing their quality. This may take a little time.
          </p>
        </div>
      )}

      {result && <ComparisonResults result={result} />}

      {!result && !isComparing && (
        <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center border-border">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-elevated text-muted bg-elevated text-muted">
            <GitCompareArrows size={25} />
          </div>
          <h3 className="mt-4 font-semibold text-foreground text-foreground">
            Your comparison will appear here
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted text-muted">
            Enter both prompts above and start a comparison to see AI responses, evaluation scores, strengths, weaknesses, and recommendations.
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Your prompts and generated responses are processed using your authenticated SPS account.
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

export default function ComparisonPage() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <ComparisonContent />
      </AppShell>
    </RouteGuard>
  );
}