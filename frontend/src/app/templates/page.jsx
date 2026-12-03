"use client";


import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Sparkles,
  Star,
  FileText,
  ArrowRight,
  Copy,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  WandSparkles,
  Hash,
  Clock,
  AlertCircle,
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
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/Card";

import promptTemplateApi from "@/lib/api/promptTemplateApi";

const CATEGORIES = [
  "general",
  "development",
  "writing",
  "marketing",
  "education",
  "business",
  "research",
  "productivity",
  "other",
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "popular", label: "Most popular" },
  { value: "featured", label: "Featured first" },
];

function formatCategory(category = "general") {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function formatVariableName(name = "") {
  return name
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function TemplateCard({ template, onSelect }) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-200 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
      <CardHeader className="flex-1">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <FileText size={20} />
          </div>

          {template.isFeatured && (
            <Badge variant="warning">
              <span className="inline-flex items-center gap-1">
                <Star size={12} />
                Featured
              </span>
            </Badge>
          )}
        </div>

        <div className="mb-2">
          <Badge variant="primary">
            {formatCategory(template.category)}
          </Badge>
        </div>

        <CardTitle className="line-clamp-2 text-base transition-colors group-hover:text-primary">
          {template.title}
        </CardTitle>

        <CardDescription className="mt-2 line-clamp-3">
          {template.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="mt-auto">
        {Array.isArray(template.tags) && template.tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {template.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-elevated px-2 py-1 text-[11px] text-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Sparkles size={13} />
            {template.usageCount || 0} uses
          </span>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onSelect(template.slug)}
          >
            Explore
            <ArrowRight size={14} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TemplateDetailsModal({ template, loading, onClose }) {
  const [values, setValues] = useState({});
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (template) {
      const initialValues = {};

      (template.variables || []).forEach((variable) => {
        initialValues[variable.name] = variable.defaultValue || "";
      });

      setValues(initialValues);
      setGeneratedPrompt("");
      setCopied(false);
    }
  }, [template]);

  async function handleGenerate() {
    if (!template) return;

    const missingVariable = (template.variables || []).find(
      (variable) =>
        variable.required &&
        !String(values[variable.name] || "").trim()
    );

    if (missingVariable) {
      toast.error(
        `Please provide ${formatVariableName(missingVariable.name)}.`
      );
      return;
    }

    setGenerating(true);

    try {
      const response = await promptTemplateApi.useTemplate(
        template.slug,
        values
      );

      setGeneratedPrompt(response.data.generatedPrompt || "");
      toast.success("Your prompt has been generated.");
    } catch (error) {
      toast.error(error.message || "Unable to generate the prompt.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopy() {
    if (!generatedPrompt) return;

    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      toast.success("Prompt copied to clipboard.");

      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy the prompt.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-dialog-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <WandSparkles size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Template workspace
              </p>
              <p className="text-xs text-muted">
                Customize and generate your prompt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close template details"
            className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            <X size={19} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-muted">
              <RefreshCw size={25} className="animate-spin text-primary" />
              <p className="text-sm">Loading template details...</p>
            </div>
          ) : !template ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
              <AlertCircle size={28} className="text-error" />
              <p className="text-sm text-secondary">
                Unable to load this template.
              </p>
              <Button variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    {formatCategory(template.category)}
                  </Badge>
                  {template.isFeatured && (
                    <Badge variant="warning">
                      <Star size={11} className="mr-1 inline" />
                      Featured
                    </Badge>
                  )}
                </div>

                <h2
                  id="template-dialog-title"
                  className="text-xl font-bold text-foreground sm:text-2xl"
                >
                  {template.title}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-secondary">
                  {template.description}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-elevated/60 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FileText size={16} className="text-primary" />
                  Template information
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Hash size={13} />
                    {(template.variables || []).length} variables
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles size={13} />
                    {template.usageCount || 0} uses
                  </span>
                </div>

                {Array.isArray(template.tags) &&
                  template.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {template.tags.map((tag) => (
                        <Badge key={tag}>{tag}</Badge>
                      ))}
                    </div>
                  )}
              </div>

              {(template.variables || []).length > 0 ? (
                <div>
                  <div className="mb-4">
                    <h3 className="font-semibold text-foreground">
                      Customize your template
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      Fill in the fields below to personalize your prompt.
                      Required fields are marked with an asterisk.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {template.variables.map((variable) => (
                      <div key={variable.name}>
                        <label
                          htmlFor={`template-variable-${variable.name}`}
                          className="mb-2 block text-sm font-medium text-secondary"
                        >
                          {formatVariableName(variable.name)}
                          {variable.required && (
                            <span className="ml-1 text-error">*</span>
                          )}
                        </label>

                        {variable.description && (
                          <p className="mb-2 text-xs text-muted">
                            {variable.description}
                          </p>
                        )}

                        <textarea
                          id={`template-variable-${variable.name}`}
                          value={values[variable.name] || ""}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [variable.name]: event.target.value,
                            }))
                          }
                          placeholder={
                            variable.defaultValue ||
                            `Enter ${formatVariableName(variable.name).toLowerCase()}...`
                          }
                          rows={3}
                          maxLength={2000}
                          className="w-full resize-y rounded-xl border border-border bg-elevated px-3.5 py-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-elevated/50 p-4">
                  <p className="text-sm text-secondary">
                    This template does not require any additional variables.
                    You can generate the prompt directly.
                  </p>
                </div>
              )}

              <Button
                block
                loading={generating}
                disabled={generating}
                onClick={handleGenerate}
              >
                <WandSparkles size={16} />
                Generate prompt
              </Button>

              {generatedPrompt && (
                <div className="space-y-3 border-t border-border pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-foreground">
                        Generated prompt
                      </h3>
                      <p className="mt-1 text-xs text-muted">
                        Your customized prompt is ready to use.
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopy}
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? "Copied" : "Copy prompt"}
                    </Button>
                  </div>

                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-elevated p-4 text-sm leading-relaxed text-foreground">
                    {generatedPrompt}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TemplatesContent() {
  const [templates, setTemplates] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const pendingRefresh = useRef(false);
  const [error, setError] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function fetchTemplates() {
      setLoading(true);
      setError("");

      try {
        const response = await promptTemplateApi.getTemplates({
          search: debouncedSearch,
          category,
          sort,
          featured: featuredOnly ? "true" : "",
          page: pagination.page,
          limit: 12,
        });

        if (!active) return;

        setTemplates(response.data.templates || []);

        if (pendingRefresh.current) {
          toast.success("Templates refreshed successfully.");
          pendingRefresh.current = false;
        }
        setPagination((current) => ({
          ...current,
          ...(response.data.pagination || {}),
        }));
      } catch (requestError) {
        if (!active) return;

        setError(
          requestError.message || "Unable to load prompt templates."
        );
        setTemplates([]);

        if (pendingRefresh.current) {
          toast.error(requestError.message || "Unable to refresh templates.");
          pendingRefresh.current = false;
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTemplates();

    return () => {
      active = false;
    };
  }, [debouncedSearch, category, sort, featuredOnly, pagination.page, refreshKey]);

  function refreshTemplates() {
    pendingRefresh.current = true;
    setRefreshKey((current) => current + 1);
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setSort("newest");
    setFeaturedOnly(false);
    setPagination((current) => ({ ...current, page: 1 }));
  }

  async function openTemplate(slug) {
    setModalOpen(true);
    setSelectedTemplate(null);
    setDetailsLoading(true);

    try {
      const response = await promptTemplateApi.getTemplateBySlug(slug);
      setSelectedTemplate(response.data.template);
    } catch (requestError) {
      toast.error(
        requestError.message || "Unable to load template details."
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedTemplate(null);
  }

  function changeCategory(value) {
    setCategory(value);
    setPagination((current) => ({ ...current, page: 1 }));
  }

  function changeSort(value) {
    setSort(value);
    setPagination((current) => ({ ...current, page: 1 }));
  }

  function toggleFeatured() {
    setFeaturedOnly((current) => !current);
    setPagination((current) => ({ ...current, page: 1 }));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant="primary">
          <Sparkles size={12} className="mr-1 inline" />
          Prompt Library
        </Badge>

        <Button
          size="sm"
          variant="outline"
          onClick={refreshTemplates}
          disabled={loading}
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative">
          <div className="max-w-2xl">

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Prompt Templates
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
            Explore ready-made prompt templates, customize them with your
            own details, and generate prompts for your next task.
          </p>

          <div className="mt-5 flex flex-wrap gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <FileText size={14} className="text-primary" />
              Reusable templates
            </span>
            <span className="inline-flex items-center gap-1.5">
              <WandSparkles size={14} className="text-primary" />
              Custom prompt generation
            </span>
          </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input
              aria-label="Search prompt templates"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              placeholder="Search templates by title, description, or tag..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              aria-label="Filter templates by category"
              value={category}
              onChange={(event) => changeCategory(event.target.value)}
              className="h-11 rounded-xl border border-border bg-elevated px-3 text-sm text-foreground outline-none focus:border-primary"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {formatCategory(item)}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort templates"
              value={sort}
              onChange={(event) => changeSort(event.target.value)}
              className="h-11 rounded-xl border border-border bg-elevated px-3 text-sm text-foreground outline-none focus:border-primary"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={featuredOnly ? "primary" : "outline"}
              onClick={toggleFeatured}
            >
              <Star size={14} />
              Featured only
            </Button>

            {(search || category || featuredOnly || sort !== "newest") && (
              <Button size="sm" variant="ghost" onClick={resetFilters}>
                <RefreshCw size={13} />
                Reset filters
              </Button>
            )}
          </div>

          <p className="text-xs text-muted">
            {loading
              ? "Loading templates..."
              : `${pagination.total || 0} template${pagination.total === 1 ? "" : "s"} found`}
          </p>
        </div>
      </section>

      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-error/20 bg-error/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-error" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Could not load templates
              </p>
              <p className="mt-1 text-xs text-secondary">{error}</p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={refreshTemplates}
          >
            <RefreshCw size={13} />
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : !error && templates.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-5 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Search size={23} />
          </div>

          <h2 className="mt-4 font-semibold text-foreground">
            No templates found
          </h2>

          <p className="mt-2 max-w-sm text-sm text-muted">
            Try another search term or change your filters to discover
            available templates.
          </p>

          <Button
            variant="outline"
            size="sm"
            className="mt-5"
            onClick={resetFilters}
          >
            <RefreshCw size={14} />
            Clear filters
          </Button>
        </div>
      ) : !error ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => (
              <TemplateCard
                key={template._id || template.slug}
                template={template}
                onSelect={openTemplate}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-5 sm:flex-row">
              <p className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPreviousPage || loading}
                  onClick={() =>
                    setPagination((current) => ({
                      ...current,
                      page: Math.max(1, current.page - 1),
                    }))
                  }
                >
                  <ChevronLeft size={15} />
                  Previous
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage || loading}
                  onClick={() =>
                    setPagination((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                >
                  Next
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          )}
        </>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Your prompt templates are ready whenever you need them.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </footer>

      {modalOpen && (
        <TemplateDetailsModal
          template={selectedTemplate}
          loading={detailsLoading}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default function TemplatesPage() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <TemplatesContent />
      </AppShell>
    </RouteGuard>
  );
}
