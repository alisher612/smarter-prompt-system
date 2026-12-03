
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
    Search,
    RefreshCw,
    FileText,
    Plus,
    Eye,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    X,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Clock3,
    Star,
    Copy,
    Layers3,
    Code2,
    Sparkles,
    Filter,
    RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import adminApi from "@/lib/api/adminApi";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import {
    Card,
    CardContent,
} from "@/components/ui/Card";

const PAGE_SIZE = 12;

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

const initialPagination = {
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
};

const emptyForm = {
    title: "",
    slug: "",
    description: "",
    category: "general",
    promptTemplate: "",
    tags: "",
    status: "draft",
    isFeatured: false,
    variables: [],
};

function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(parsedDate);
}

function formatCategory(category = "general") {
    return category.charAt(0).toUpperCase() + category.slice(1);
}

function slugify(value = "") {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function StatusBadge({ status }) {
    const published = status === "published";

    return (
        <Badge variant={published ? "success" : "warning"}>
            {published ? (
                <CheckCircle2 size={12} className="mr-1" />
            ) : (
                <Clock3 size={12} className="mr-1" />
            )}
            {published ? "Published" : "Draft"}
        </Badge>
    );
}

function FeaturedBadge({ isFeatured }) {
    if (!isFeatured) return null;

    return (
        <Badge variant="primary">
            <Star size={11} className="mr-1 fill-current" />
            Featured
        </Badge>
    );
}

function TemplateFormModal({
    template,
    isSubmitting,
    onClose,
    onSubmit,
}) {
    const isEditing = Boolean(template);

    const [form, setForm] = useState(() => {
        if (!template) return emptyForm;

        return {
            title: template.title || "",
            slug: template.slug || "",
            description: template.description || "",
            category: template.category || "general",
            promptTemplate: template.promptTemplate || "",
            tags: (template.tags || []).join(", "),
            status: template.status || "draft",
            isFeatured: Boolean(template.isFeatured),
            variables: (template.variables || []).map((variable) => ({
                name: variable.name || "",
                description: variable.description || "",
                required: Boolean(variable.required),
                defaultValue: variable.defaultValue || "",
            })),
        };
    });

    const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditing);

    const updateField = (field, value) => {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const updateVariable = (index, field, value) => {
        setForm((current) => ({
            ...current,
            variables: current.variables.map((variable, variableIndex) =>
                variableIndex === index
                    ? { ...variable, [field]: value }
                    : variable
            ),
        }));
    };

    const addVariable = () => {
        if (form.variables.length >= 20) {
            toast.error("A template can have a maximum of 20 variables.");
            return;
        }

        setForm((current) => ({
            ...current,
            variables: [
                ...current.variables,
                {
                    name: "",
                    description: "",
                    required: true,
                    defaultValue: "",
                },
            ],
        }));
    };

    const removeVariable = (index) => {
        setForm((current) => ({
            ...current,
            variables: current.variables.filter(
                (_, variableIndex) => variableIndex !== index
            ),
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const tags = form.tags
            .split(",")
            .map((tag) => tag.trim().toLowerCase())
            .filter(Boolean);

        const variables = form.variables.map((variable) => ({
            name: variable.name.trim(),
            description: variable.description.trim(),
            required: variable.required,
            defaultValue: variable.defaultValue,
        }));

        const payload = {
            title: form.title.trim(),
            slug: form.slug.trim(),
            description: form.description.trim(),
            category: form.category,
            promptTemplate: form.promptTemplate.trim(),
            tags,
            status: form.status,
            isFeatured: form.isFeatured,
            variables,
        };

        onSubmit(payload);
    };

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-5"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="template-form-title"
                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]"
            >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4">
                    <div>
                        <h2
                            id="template-form-title"
                            className="font-display text-base font-semibold"
                        >
                            {isEditing ? "Edit prompt template" : "Create prompt template"}
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                            Configure the prompt, variables, and publishing options.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close template form"
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <Input
                                id="template-title"
                                label="Template title"
                                placeholder="e.g. Professional Email Writer"
                                value={form.title}
                                onChange={(event) => {
                                    const title = event.target.value;

                                    setForm((current) => ({
                                        ...current,
                                        title,
                                        slug: slugManuallyEdited
                                            ? current.slug
                                            : slugify(title),
                                    }));
                                }}
                                required
                                minLength={3}
                                maxLength={100}
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <Input
                                id="template-slug"
                                label="URL slug"
                                placeholder="professional-email-writer"
                                value={form.slug}
                                onChange={(event) => {
                                    setSlugManuallyEdited(true);
                                    updateField("slug", slugify(event.target.value));
                                }}
                                required
                                minLength={3}
                                maxLength={120}
                            />
                            <p className="mt-1.5 text-xs text-muted">
                                Lowercase letters, numbers, and hyphens only.
                            </p>
                        </div>

                        <div className="sm:col-span-2">
                            <label
                                htmlFor="template-description"
                                className="mb-2 block text-sm font-medium text-secondary"
                            >
                                Description
                            </label>
                            <textarea
                                id="template-description"
                                value={form.description}
                                onChange={(event) =>
                                    updateField("description", event.target.value)
                                }
                                placeholder="Explain what this template helps users accomplish..."
                                required
                                minLength={10}
                                maxLength={500}
                                rows={3}
                                className="w-full resize-y rounded-xl border border-border bg-elevated px-3.5 py-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="template-category"
                                className="mb-2 block text-sm font-medium text-secondary"
                            >
                                Category
                            </label>
                            <select
                                id="template-category"
                                value={form.category}
                                onChange={(event) =>
                                    updateField("category", event.target.value)
                                }
                                className="h-11 w-full rounded-xl border border-border bg-elevated px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            >
                                {CATEGORIES.map((category) => (
                                    <option key={category} value={category}>
                                        {formatCategory(category)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="template-status"
                                className="mb-2 block text-sm font-medium text-secondary"
                            >
                                Publishing status
                            </label>
                            <select
                                id="template-status"
                                value={form.status}
                                onChange={(event) =>
                                    updateField("status", event.target.value)
                                }
                                className="h-11 w-full rounded-xl border border-border bg-elevated px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        <div className="sm:col-span-2">
                            <label
                                htmlFor="template-prompt"
                                className="mb-2 block text-sm font-medium text-secondary"
                            >
                                Prompt template
                            </label>
                            <textarea
                                id="template-prompt"
                                value={form.promptTemplate}
                                onChange={(event) =>
                                    updateField("promptTemplate", event.target.value)
                                }
                                placeholder={"Act as a professional writer. Create a {{content_type}} about {{topic}} for {{audience}}..."}
                                required
                                minLength={10}
                                maxLength={20000}
                                rows={9}
                                className="w-full resize-y rounded-xl border border-border bg-elevated px-3.5 py-3 font-mono text-sm leading-6 text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            />
                            <p className="mt-1.5 text-xs text-muted">
                                Use double curly braces for variables, e.g.{" "}
                                <code className="rounded bg-hover px-1.5 py-0.5 text-primary-soft">
                                    {"{{topic}}"}
                                </code>
                                .
                            </p>
                        </div>

                        <div className="sm:col-span-2">
                            <Input
                                id="template-tags"
                                label="Tags"
                                placeholder="writing, content, productivity"
                                value={form.tags}
                                onChange={(event) =>
                                    updateField("tags", event.target.value)
                                }
                                hint="Separate tags with commas. Maximum 10 tags."
                            />
                        </div>
                    </div>

                    <div className="rounded-xl border border-border bg-elevated/50 p-4">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-semibold">
                                    Template variables
                                </h3>
                                <p className="mt-1 text-xs text-muted">
                                    Define the values users must provide when using this prompt.
                                </p>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addVariable}
                            >
                                <Plus size={14} />
                                Add variable
                            </Button>
                        </div>

                        {form.variables.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center">
                                <Code2 size={20} className="mx-auto text-muted" />
                                <p className="mt-2 text-sm text-secondary">
                                    No variables defined
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                    Add variables if your prompt needs user-provided values.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {form.variables.map((variable, index) => (
                                    <div
                                        key={`variable-${index}`}
                                        className="rounded-xl border border-border bg-surface p-3"
                                    >
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="text-xs font-semibold text-secondary">
                                                Variable {index + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeVariable(index)}
                                                aria-label={`Remove variable ${index + 1}`}
                                                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-error/10 hover:text-error"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <Input
                                                id={`variable-name-${index}`}
                                                label="Variable name"
                                                placeholder="topic"
                                                value={variable.name}
                                                onChange={(event) =>
                                                    updateVariable(
                                                        index,
                                                        "name",
                                                        event.target.value
                                                            .toLowerCase()
                                                            .replace(/[^a-z0-9_]/g, "")
                                                    )
                                                }
                                                required
                                            />

                                            <Input
                                                id={`variable-default-${index}`}
                                                label="Default value"
                                                placeholder="Optional"
                                                value={variable.defaultValue}
                                                onChange={(event) =>
                                                    updateVariable(
                                                        index,
                                                        "defaultValue",
                                                        event.target.value
                                                    )
                                                }
                                            />

                                            <div className="sm:col-span-2">
                                                <Input
                                                    id={`variable-description-${index}`}
                                                    label="Description"
                                                    placeholder="What should the user enter?"
                                                    value={variable.description}
                                                    onChange={(event) =>
                                                        updateVariable(
                                                            index,
                                                            "description",
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-secondary">
                                            <input
                                                type="checkbox"
                                                checked={variable.required}
                                                onChange={(event) =>
                                                    updateVariable(
                                                        index,
                                                        "required",
                                                        event.target.checked
                                                    )
                                                }
                                                className="size-4 accent-primary"
                                            />
                                            Required variable
                                        </label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-hover">
                        <input
                            type="checkbox"
                            checked={form.isFeatured}
                            onChange={(event) =>
                                updateField("isFeatured", event.target.checked)
                            }
                            className="mt-0.5 size-4 accent-primary"
                        />
                        <span>
                            <span className="block text-sm font-medium">
                                Feature this template
                            </span>
                            <span className="mt-1 block text-xs text-muted">
                                Mark this template as featured for discovery and promotion.
                            </span>
                        </span>
                    </label>

                    <div className="flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" loading={isSubmitting}>
                            {isEditing ? "Save changes" : "Create template"}
                        </Button>
                    </div>
                </form>
            </section>
        </div>
    );
}

function TemplateDetailsModal({ template, onClose, onEdit }) {
    if (!template) return null;

    const copyPrompt = async () => {
        try {
            await navigator.clipboard.writeText(
                template.promptTemplate || ""
            );
            toast.success("Prompt copied to clipboard.");
        } catch {
            toast.error("Unable to copy the prompt. Check clipboard permissions.");
        }
    };

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-5"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="template-details-title"
                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl"
            >
                <div className="flex items-start justify-between border-b border-border px-5 py-4">
                    <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap gap-2">
                            <StatusBadge status={template.status} />
                            <FeaturedBadge isFeatured={template.isFeatured} />
                            <Badge>{formatCategory(template.category)}</Badge>
                        </div>
                        <h2
                            id="template-details-title"
                            className="font-display text-lg font-semibold"
                        >
                            {template.title}
                        </h2>
                        <p className="mt-1 break-all text-xs text-muted">
                            /{template.slug}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close template details"
                        className="ml-3 rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-5 p-5">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                            Description
                        </p>
                        <p className="mt-2 text-sm leading-6 text-secondary">
                            {template.description}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border bg-elevated/50 p-3">
                            <p className="text-xs text-muted">Usage count</p>
                            <p className="mt-1 text-lg font-semibold tabular-nums">
                                {template.usageCount || 0}
                            </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated/50 p-3">
                            <p className="text-xs text-muted">Created</p>
                            <p className="mt-1 text-sm font-semibold">
                                {formatDate(template.createdAt)}
                            </p>
                        </div>
                    </div>

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                Prompt content
                            </p>
                            <button
                                type="button"
                                onClick={copyPrompt}
                                className="inline-flex items-center gap-1.5 text-xs text-primary-soft hover:text-primary"
                            >
                                <Copy size={13} />
                                Copy prompt
                            </button>
                        </div>
                        <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-elevated p-4 font-mono text-xs leading-6 text-secondary">
                            {template.promptTemplate}
                        </pre>
                    </div>

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                            Variables ({template.variables?.length || 0})
                        </p>
                        {template.variables?.length ? (
                            <div className="mt-2 space-y-2">
                                {template.variables.map((variable) => (
                                    <div
                                        key={variable.name}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                                    >
                                        <div>
                                            <code className="text-xs text-primary-soft">
                                                {`{{${variable.name}}}`}
                                            </code>
                                            <p className="mt-1 text-xs text-muted">
                                                {variable.description || "No description"}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {variable.required ? (
                                                <Badge variant="warning">Required</Badge>
                                            ) : (
                                                <Badge>Optional</Badge>
                                            )}
                                            {variable.defaultValue && (
                                                <Badge variant="info">Has default</Badge>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-2 text-sm text-muted">
                                This template has no variables.
                            </p>
                        )}
                    </div>

                    {template.tags?.length > 0 && (
                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                                Tags
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {template.tags.map((tag) => (
                                    <Badge key={tag}>{tag}</Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
                        <Button variant="outline" onClick={onClose}>
                            Close
                        </Button>
                        <Button
                            onClick={() => {
                                onClose();
                                onEdit(template);
                            }}
                        >
                            <Pencil size={14} />
                            Edit template
                        </Button>
                    </div>
                </div>
            </section>
        </div>
    );
}

function DeleteConfirmation({ template, isSubmitting, onCancel, onConfirm }) {
    if (!template) return null;

    return (
        <div
            className="fixed inset-0 z-[210] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            role="presentation"
        >
            <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-template-title"
                className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl"
            >
                <div className="flex size-11 items-center justify-center rounded-xl bg-error/10 text-error">
                    <AlertCircle size={21} />
                </div>

                <h2
                    id="delete-template-title"
                    className="mt-4 font-display text-base font-semibold"
                >
                    Delete prompt template?
                </h2>
                <p className="mt-2 text-sm leading-6 text-secondary">
                    You are about to permanently delete{" "}
                    <strong className="text-foreground">{template.title}</strong>.
                    This action cannot be undone.
                </p>

                <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={onConfirm}
                        loading={isSubmitting}
                    >
                        <Trash2 size={14} />
                        Delete template
                    </Button>
                </div>
            </section>
        </div>
    );
}

function StatCard({ label, value, description, icon: Icon, accent = "primary" }) {
    const accentClasses = {
        primary: "bg-primary/10 text-primary-soft border-primary/15",
        success: "bg-success/10 text-success border-success/15",
        warning: "bg-warning/10 text-warning border-warning/15",
        info: "bg-info/10 text-info border-info/15",
    };

    return (
        <Card className="min-w-0">
            <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                    <p className="text-xs font-medium text-muted">{label}</p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                        {value}
                    </p>
                    <p className="mt-1 text-xs text-muted">{description}</p>
                </div>
                <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${accentClasses[accent]}`}
                >
                    <Icon size={18} />
                </div>
            </CardContent>
        </Card>
    );
}

export default function AdminTemplatesContent() {
    const [templates, setTemplates] = useState([]);
    const [pagination, setPagination] = useState(initialPagination);

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [submittingSlug, setSubmittingSlug] = useState(null);

    const [formTemplate, setFormTemplate] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [templateToDelete, setTemplateToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);

        return () => clearTimeout(timeout);
    }, [searchInput]);

    const fetchTemplates = useCallback(async (signal, showRefreshToast = false) => {
        const toastId = showRefreshToast
            ? toast.loading("Refreshing prompt templates...")
            : undefined;

        try {
            const response = await adminApi.getTemplates(
                {
                    page,
                    limit: PAGE_SIZE,
                    search: search || undefined,
                    category: category || undefined,
                    status: status || undefined,
                    sort,
                },
                { signal }
            );

            setTemplates(response.data?.templates || []);
            setPagination({
                ...initialPagination,
                ...(response.data?.pagination || {}),
            });

            if (showRefreshToast) {
                toast.success("Prompt templates refreshed successfully.", {
                    id: toastId,
                });
            }
        } catch (error) {
            if (error.name !== "AbortError") {
                const message = error.message || "Unable to load prompt templates.";

                if (showRefreshToast) {
                    toast.error(message, { id: toastId });
                } else {
                    toast.error(message);
                }

                setTemplates([]);
            }
        } finally {
            if (!signal.aborted) {
                setIsLoading(false);
            }
        }
    }, [page, search, category, status, sort]);

    useEffect(() => {
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
            setIsLoading(true);
            fetchTemplates(controller.signal);
        }, 0);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [fetchTemplates, reloadKey]);

    const handleRefresh = () => {
        if (isLoading) return;

        setIsLoading(true);
        fetchTemplates(new AbortController().signal, true);
    };
    const pageStats = useMemo(() => {
        const published = templates.filter(
            (template) => template.status === "published"
        ).length;

        const drafts = templates.filter(
            (template) => template.status === "draft"
        ).length;

        const usage = templates.reduce(
            (total, template) => total + (template.usageCount || 0),
            0
        );

        return { published, drafts, usage };
    }, [templates]);

    const resetFilters = () => {
        setSearchInput("");
        setSearch("");
        setCategory("");
        setStatus("");
        setSort("newest");
        setPage(1);
    };

    const openCreateModal = () => {
        setFormTemplate(null);
        setIsFormOpen(true);
    };

    const openEditModal = (template) => {
        setFormTemplate(template);
        setIsFormOpen(true);
    };

    const closeFormModal = () => {
        if (isSaving) return;

        setIsFormOpen(false);
        setFormTemplate(null);
    };

    const handleSaveTemplate = async (payload) => {
        setIsSaving(true);

        try {
            if (formTemplate) {
                await adminApi.updateTemplate(formTemplate.slug, payload);
                toast.success("Template updated successfully.");
            } else {
                await adminApi.createTemplate(payload);
                toast.success("Template created successfully.");
            }

            setIsFormOpen(false);
            setFormTemplate(null);
            setPage(1);
            setReloadKey((current) => current + 1);
        } catch (error) {
            toast.error(error.message || "Unable to save this template.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleQuickUpdate = async (template, updates) => {
        setSubmittingSlug(template.slug);

        try {
            await adminApi.updateTemplate(template.slug, updates);

            toast.success(
                updates.status
                    ? `Template ${updates.status === "published" ? "published" : "moved to drafts"}.`
                    : `Template ${updates.isFeatured ? "featured" : "removed from featured"}.`
            );

            setReloadKey((current) => current + 1);
        } catch (error) {
            toast.error(error.message || "Unable to update this template.");
        } finally {
            setSubmittingSlug(null);
        }
    };

    const handleDeleteTemplate = async () => {
        if (!templateToDelete) return;

        setIsDeleting(true);

        try {
            await adminApi.deleteTemplate(templateToDelete.slug);

            toast.success("Template deleted successfully.");
            setTemplateToDelete(null);

            if (templates.length === 1 && page > 1) {
                setPage((current) => current - 1);
            } else {
                setReloadKey((current) => current + 1);
            }
        } catch (error) {
            toast.error(error.message || "Unable to delete this template.");
        } finally {
            setIsDeleting(false);
        }
    };

    const hasActiveFilters = Boolean(
        search || category || status || sort !== "newest"
    );

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="flex size-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary-soft">
                            <Layers3 size={18} />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-soft">
                            Content management
                        </span>
                    </div>
                    <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                        Prompt Templates
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
                        Create, organize, and manage reusable prompts across the platform.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        <RefreshCw
                            size={15}
                            className={isLoading ? "animate-spin" : ""}
                        />
                        Refresh
                    </Button>
                    <Button onClick={openCreateModal}>
                        <Plus size={16} />
                        Create template
                    </Button>
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total templates"
                    value={pagination.total}
                    description="Templates matching current filters"
                    icon={FileText}
                    accent="primary"
                />
                <StatCard
                    label="Published on page"
                    value={pageStats.published}
                    description="Published templates in this page"
                    icon={CheckCircle2}
                    accent="success"
                />
                <StatCard
                    label="Drafts on page"
                    value={pageStats.drafts}
                    description="Unpublished templates in this page"
                    icon={Clock3}
                    accent="warning"
                />
                <StatCard
                    label="Usage on page"
                    value={pageStats.usage.toLocaleString()}
                    description="Combined usage of visible templates"
                    icon={Sparkles}
                    accent="info"
                />
            </div>

            <Card>
                <CardContent className="space-y-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 xl:flex-row">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={16}
                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                            />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Search by title, description, slug, or tag..."
                                className="h-11 w-full rounded-xl border border-border bg-elevated pl-10 pr-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:w-auto">
                            <select
                                aria-label="Filter by category"
                                value={category}
                                onChange={(event) => {
                                    setCategory(event.target.value);
                                    setPage(1);
                                }}
                                className="h-11 min-w-0 rounded-xl border border-border bg-elevated px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                            >
                                <option value="">All categories</option>
                                {CATEGORIES.map((item) => (
                                    <option key={item} value={item}>
                                        {formatCategory(item)}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by status"
                                value={status}
                                onChange={(event) => {
                                    setStatus(event.target.value);
                                    setPage(1);
                                }}
                                className="h-11 min-w-0 rounded-xl border border-border bg-elevated px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                            >
                                <option value="">All statuses</option>
                                <option value="published">Published</option>
                                <option value="draft">Draft</option>
                            </select>

                            <select
                                aria-label="Sort templates"
                                value={sort}
                                onChange={(event) => {
                                    setSort(event.target.value);
                                    setPage(1);
                                }}
                                className="col-span-2 h-11 min-w-0 rounded-xl border border-border bg-elevated px-3 text-sm text-foreground focus:border-primary focus:outline-none sm:col-span-1"
                            >
                                <option value="newest">Newest first</option>
                                <option value="oldest">Oldest first</option>
                                <option value="popular">Most used</option>
                                <option value="featured">Featured first</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <div className="flex items-center gap-2 text-xs text-muted">
                            <Filter size={13} />
                            <span>
                                {pagination.total} matching{" "}
                                {pagination.total === 1 ? "template" : "templates"}
                            </span>
                            {hasActiveFilters && (
                                <Badge variant="primary">Filters active</Badge>
                            )}
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-soft transition-colors hover:text-primary"
                            >
                                <RotateCcw size={12} />
                                Clear filters
                            </button>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-5">
                    <div>
                        <h2 className="font-display text-sm font-semibold">
                            Template library
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                            Manage the reusable prompts available on the platform.
                        </p>
                    </div>
                    <Badge>{pagination.total} total</Badge>
                </div>

                {isLoading ? (
                    <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-secondary">
                        <LoaderCircle size={19} className="animate-spin text-primary" />
                        Loading templates...
                    </div>
                ) : templates.length === 0 ? (
                    <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                        <div className="flex size-14 items-center justify-center rounded-2xl border border-border bg-elevated text-muted">
                            <FileText size={23} />
                        </div>
                        <h3 className="mt-4 font-display text-base font-semibold">
                            No templates found
                        </h3>
                        <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                            {hasActiveFilters
                                ? "Try changing your search or filters to find templates."
                                : "Create your first prompt template to start building your library."}
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                            {hasActiveFilters && (
                                <Button variant="outline" onClick={resetFilters}>
                                    Clear filters
                                </Button>
                            )}
                            <Button onClick={openCreateModal}>
                                <Plus size={15} />
                                Create template
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-border bg-elevated/50 text-[11px] uppercase tracking-wider text-muted">
                                        <th className="px-5 py-3 font-semibold">Template</th>
                                        <th className="px-4 py-3 font-semibold">Category</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 font-semibold">Usage</th>
                                        <th className="px-4 py-3 font-semibold">Created</th>
                                        <th className="px-5 py-3 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {templates.map((template) => (
                                        <tr
                                            key={template._id || template.slug}
                                            className="transition-colors hover:bg-hover/50"
                                        >
                                            <td className="max-w-[340px] px-5 py-4">
                                                <div className="flex items-start gap-3">
                                                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary-soft">
                                                        <FileText size={16} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedTemplate(template)}
                                                            className="max-w-full truncate text-left text-sm font-semibold transition-colors hover:text-primary-soft"
                                                        >
                                                            {template.title}
                                                        </button>
                                                        <p className="mt-1 truncate text-xs text-muted">
                                                            {template.description}
                                                        </p>
                                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                                            <FeaturedBadge isFeatured={template.isFeatured} />
                                                            {(template.tags || []).slice(0, 2).map((tag) => (
                                                                <span
                                                                    key={tag}
                                                                    className="rounded-md bg-elevated px-1.5 py-0.5 text-[10px] text-muted"
                                                                >
                                                                    #{tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-4">
                                                <Badge>{formatCategory(template.category)}</Badge>
                                            </td>

                                            <td className="px-4 py-4">
                                                <StatusBadge status={template.status} />
                                            </td>

                                            <td className="px-4 py-4">
                                                <span className="text-sm font-medium tabular-nums">
                                                    {(template.usageCount || 0).toLocaleString()}
                                                </span>
                                            </td>

                                            <td className="px-4 py-4 text-xs text-muted">
                                                {formatDate(template.createdAt)}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        title="View details"
                                                        aria-label={`View ${template.title}`}
                                                        onClick={() => setSelectedTemplate(template)}
                                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
                                                    >
                                                        <Eye size={15} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Edit template"
                                                        aria-label={`Edit ${template.title}`}
                                                        onClick={() => openEditModal(template)}
                                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-primary/10 hover:text-primary-soft"
                                                    >
                                                        <Pencil size={15} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title={template.isFeatured ? "Remove featured" : "Feature template"}
                                                        aria-label="Toggle featured status"
                                                        disabled={submittingSlug === template.slug}
                                                        onClick={() =>
                                                            handleQuickUpdate(template, {
                                                                isFeatured: !template.isFeatured,
                                                            })
                                                        }
                                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-warning/10 hover:text-warning disabled:opacity-50"
                                                    >
                                                        <Star
                                                            size={15}
                                                            className={template.isFeatured ? "fill-warning text-warning" : ""}
                                                        />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title={template.status === "published" ? "Move to drafts" : "Publish"}
                                                        aria-label="Toggle publishing status"
                                                        disabled={submittingSlug === template.slug}
                                                        onClick={() =>
                                                            handleQuickUpdate(template, {
                                                                status: template.status === "published"
                                                                    ? "draft"
                                                                    : "published",
                                                            })
                                                        }
                                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-success/10 hover:text-success disabled:opacity-50"
                                                    >
                                                        {template.status === "published" ? (
                                                            <Clock3 size={15} />
                                                        ) : (
                                                            <CheckCircle2 size={15} />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Delete template"
                                                        aria-label={`Delete ${template.title}`}
                                                        onClick={() => setTemplateToDelete(template)}
                                                        className="rounded-lg p-2 text-muted transition-colors hover:bg-error/10 hover:text-error"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="divide-y divide-border md:hidden">
                            {templates.map((template) => (
                                <div
                                    key={template._id || template.slug}
                                    className="space-y-3 p-4"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary-soft">
                                            <FileText size={17} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedTemplate(template)}
                                                className="text-left text-sm font-semibold hover:text-primary-soft"
                                            >
                                                {template.title}
                                            </button>
                                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                                                {template.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <StatusBadge status={template.status} />
                                        <Badge>{formatCategory(template.category)}</Badge>
                                        <FeaturedBadge isFeatured={template.isFeatured} />
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                                        <div className="text-xs text-muted">
                                            <span className="font-semibold text-foreground">
                                                {(template.usageCount || 0).toLocaleString()}
                                            </span>{" "}
                                            uses · {formatDate(template.createdAt)}
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                title="View details"
                                                onClick={() => setSelectedTemplate(template)}
                                                className="rounded-lg p-2 text-muted hover:bg-hover hover:text-foreground"
                                            >
                                                <Eye size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                title="Edit template"
                                                onClick={() => openEditModal(template)}
                                                className="rounded-lg p-2 text-muted hover:bg-primary/10 hover:text-primary-soft"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                title={template.isFeatured ? "Remove featured" : "Feature template"}
                                                disabled={submittingSlug === template.slug}
                                                onClick={() =>
                                                    handleQuickUpdate(template, {
                                                        isFeatured: !template.isFeatured,
                                                    })
                                                }
                                                className="rounded-lg p-2 text-muted hover:bg-warning/10 hover:text-warning disabled:opacity-50"
                                            >
                                                <Star
                                                    size={15}
                                                    className={template.isFeatured ? "fill-warning text-warning" : ""}
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                title={template.status === "published" ? "Move to drafts" : "Publish"}
                                                disabled={submittingSlug === template.slug}
                                                onClick={() =>
                                                    handleQuickUpdate(template, {
                                                        status: template.status === "published"
                                                            ? "draft"
                                                            : "published",
                                                    })
                                                }
                                                className="rounded-lg p-2 text-muted hover:bg-success/10 hover:text-success disabled:opacity-50"
                                            >
                                                {template.status === "published" ? (
                                                    <Clock3 size={15} />
                                                ) : (
                                                    <CheckCircle2 size={15} />
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                title="Delete template"
                                                onClick={() => setTemplateToDelete(template)}
                                                className="rounded-lg p-2 text-muted hover:bg-error/10 hover:text-error"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {!isLoading && templates.length > 0 && (
                    <div className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-xs text-muted">
                            Page{" "}
                            <span className="font-semibold text-foreground">
                                {pagination.page}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-foreground">
                                {Math.max(pagination.totalPages, 1)}
                            </span>
                            <span className="mx-2 text-border">|</span>
                            {pagination.total} total templates
                        </p>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!pagination.hasPreviousPage || isLoading}
                                onClick={() => setPage((current) => Math.max(1, current - 1))}
                            >
                                <ChevronLeft size={15} />
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!pagination.hasNextPage || isLoading}
                                onClick={() => setPage((current) => current + 1)}
                            >
                                Next
                                <ChevronRight size={15} />
                            </Button>
                        </div>
                    </div>
                )}
            </Card>

            {typeof document !== "undefined" &&
                isFormOpen &&
                createPortal(
                    <TemplateFormModal
                        key={formTemplate?.slug || "new-template"}
                        template={formTemplate}
                        isSubmitting={isSaving}
                        onClose={closeFormModal}
                        onSubmit={handleSaveTemplate}
                    />,
                    document.body
                )}

            {typeof document !== "undefined" &&
                selectedTemplate &&
                createPortal(
                    <TemplateDetailsModal
                        template={selectedTemplate}
                        onClose={() => setSelectedTemplate(null)}
                        onEdit={openEditModal}
                    />,
                    document.body
                )}

            {typeof document !== "undefined" &&
                templateToDelete &&
                createPortal(
                    <DeleteConfirmation
                        template={templateToDelete}
                        isSubmitting={isDeleting}
                        onCancel={() => {
                            if (!isDeleting) setTemplateToDelete(null);
                        }}
                        onConfirm={handleDeleteTemplate}
                    />,
                    document.body
                )}
        </div>
    );
}
