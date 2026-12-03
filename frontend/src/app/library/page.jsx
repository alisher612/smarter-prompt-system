
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  Folder,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Tag,
  Trash2,
  X,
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
} from "@/components/ui/Card";

import promptLibraryApi from "@/lib/api/promptLibraryApi";
import collectionApi from "@/lib/api/collectionApi";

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
  { value: "updated", label: "Recently updated" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title_asc", label: "Title: A to Z" },
  { value: "title_desc", label: "Title: Z to A" },
];

const inputClass =
  "w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10";

const textareaClass =
  "w-full resize-y rounded-xl border border-border bg-elevated px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10";

function getPromptId(prompt) {
  return prompt?._id || prompt?.id;
}

function formatCategory(value = "general") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDate(value) {
  if (!value) return "Recently";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function parseTags(value) {
  return [
    ...new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
    ),
  ].slice(0, 10);
}

/* -------------------------------------------------------
   Empty state
------------------------------------------------------- */

function EmptyState({ filtered, onReset, onCreate }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Bookmark size={25} />
      </div>

      <h3 className="mt-4 text-base font-semibold text-foreground">
        {filtered ? "No matching prompts" : "Your library is empty"}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
        {filtered
          ? "Try changing your search or filters to find your saved prompts."
          : "Save useful prompts here so you can organize, edit, and reuse them whenever you need."}
      </p>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {filtered ? (
          <Button variant="outline" onClick={onReset}>
            Clear filters
          </Button>
        ) : (
          <>
            <Button onClick={onCreate}>
              <Plus size={15} />
              Save your first prompt
            </Button>

            <Link
              href="/builder"
              className="inline-flex items-center rounded-xl border border-border px-4 py-2 text-sm font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground"
            >
              Open Prompt Builder
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   Prompt card
------------------------------------------------------- */

function PromptCard({
  prompt,
  collectionName,
  onView,
  onEdit,
  onFavorite,
  onDelete,
  onVersions,
  onCopy,
  favoriteLoading,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const preview = (prompt.content || "").trim();

  return (
    <Card className="group flex h-full flex-col transition-colors hover:border-primary/30">
      <CardContent className="flex flex-1 flex-col pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText size={19} />
            </div>

            <div className="min-w-0">
              <h3 className="break-words text-sm font-semibold text-foreground">
                {prompt.title}
              </h3>

              <p className="mt-1 text-[11px] text-muted">
                Updated {formatDate(prompt.updatedAt)}
              </p>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onFavorite(prompt)}
              disabled={favoriteLoading}
              aria-label={
                prompt.isFavorite
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              title={
                prompt.isFavorite
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-warning disabled:opacity-50"
            >
              <Star
                size={16}
                className={
                  prompt.isFavorite
                    ? "fill-warning text-warning"
                    : ""
                }
              />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              aria-label="More prompt actions"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
            >
              <MoreHorizontal size={17} />
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close menu"
                  className="fixed inset-0 z-20 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />

                <div className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onVersions(prompt);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-secondary hover:bg-hover hover:text-foreground"
                  >
                    <RotateCcw size={14} />
                    Version history
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(prompt);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-secondary hover:bg-hover hover:text-foreground"
                  >
                    <Pencil size={14} />
                    Edit prompt
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(prompt);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-error hover:bg-error/10"
                  >
                    <Trash2 size={14} />
                    Delete prompt
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {prompt.description && (
          <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-secondary">
            {prompt.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <Badge variant="primary">
            {formatCategory(prompt.category)}
          </Badge>

          <Badge>v{prompt.currentVersion || 1}</Badge>

          {collectionName && (
            <Badge>
              <Folder size={10} className="mr-1" />
              {collectionName}
            </Badge>
          )}
        </div>

        <div className="mt-4 flex-1 overflow-hidden rounded-xl border border-border bg-elevated">
          <pre className="line-clamp-5 whitespace-pre-wrap break-words p-3 font-mono text-[11px] leading-relaxed text-muted">
            {preview || "No prompt content available."}
          </pre>
        </div>

        {prompt.tags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {prompt.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md bg-hover px-2 py-1 text-[10px] text-muted"
              >
                <Tag size={10} />
                {tag}
              </span>
            ))}

            {prompt.tags.length > 4 && (
              <span className="rounded-md px-1 py-1 text-[10px] text-muted">
                +{prompt.tags.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onView(prompt)}
          >
            <Eye size={13} />
            View
          </Button>

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onCopy(prompt.content)}
            >
              <Copy size={13} />
              Copy
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onEdit(prompt)}
            >
              <Pencil size={12} />
              Edit
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------
   Create / edit prompt modal
------------------------------------------------------- */

function PromptEditorModal({
  prompt,
  collections,
  saving,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState(prompt?.title || "");
  const [description, setDescription] = useState(
    prompt?.description || ""
  );
  const [category, setCategory] = useState(
    prompt?.category || "general"
  );
  const [collectionId, setCollectionId] = useState(() => {
    const value = prompt?.collectionId;

    if (typeof value === "object" && value !== null) {
      return value._id || "";
    }

    return value || "";
  });
  const [content, setContent] = useState(prompt?.content || "");
  const [tags, setTags] = useState(
    prompt?.tags?.join(", ") || ""
  );
  const [changeNote, setChangeNote] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.error("Please provide a title and prompt content.");
      return;
    }

    onSave({
      title: title.trim(),
      description: description.trim(),
      category,
      collectionId: collectionId || null,
      content,
      tags: parseTags(tags),
      changeNote: changeNote.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {prompt ? "Edit prompt" : "Save a new prompt"}
            </h2>

            <p className="mt-1 text-xs text-muted">
              {prompt
                ? "Update the prompt details and content."
                : "Add a prompt to your personal library."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
            aria-label="Close editor"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[75vh] space-y-4 overflow-y-auto p-5 sm:p-6"
        >
          <Input
            id="library-title"
            label="Prompt title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Full Stack Development Assistant"
            maxLength={100}
            required
          />

          <div>
            <label
              htmlFor="library-description"
              className="mb-2 block text-sm font-medium text-secondary"
            >
              Description
            </label>

            <textarea
              id="library-description"
              className={textareaClass + " min-h-20"}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Briefly describe what this prompt does..."
              maxLength={500}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="library-category"
                className="mb-2 block text-sm font-medium text-secondary"
              >
                Category
              </label>

              <select
                id="library-category"
                className={inputClass}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {formatCategory(item)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="library-collection"
                className="mb-2 block text-sm font-medium text-secondary"
              >
                Collection
              </label>

              <select
                id="library-collection"
                className={inputClass}
                value={collectionId}
                onChange={(event) => setCollectionId(event.target.value)}
              >
                <option value="">No collection</option>

                {collections.map((collection) => (
                  <option key={collection._id} value={collection._id}>
                    {collection.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="library-content"
              className="mb-2 block text-sm font-medium text-secondary"
            >
              Prompt content
            </label>

            <textarea
              id="library-content"
              className={textareaClass + " min-h-48 font-mono text-xs leading-relaxed"}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write or paste your prompt here..."
              maxLength={20000}
              required
            />

            <p className="mt-1 text-right text-[11px] text-muted">
              {content.length.toLocaleString()} / 20,000 characters
            </p>
          </div>

          <Input
            id="library-tags"
            label="Tags"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="react, development, frontend"
            hint="Separate tags with commas. Maximum 10 tags."
          />

          {prompt && (
            <Input
              id="library-change-note"
              label="Version change note"
              value={changeNote}
              onChange={(event) => setChangeNote(event.target.value)}
              placeholder="Describe what changed in this version (optional)"
              maxLength={500}
            />
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>

            <Button type="submit" loading={saving}>
              {prompt ? "Save changes" : "Save prompt"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   Prompt details modal
------------------------------------------------------- */

function PromptDetailsModal({ prompt, onClose, onEdit, onCopy }) {
  if (!prompt) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-2">
              <Badge variant="primary">
                {formatCategory(prompt.category)}
              </Badge>

              <Badge>Version {prompt.currentVersion || 1}</Badge>
            </div>

            <h2 className="break-words text-lg font-semibold text-foreground">
              {prompt.title}
            </h2>

            <p className="mt-1 text-xs text-muted">
              Updated {formatDate(prompt.updatedAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:bg-hover hover:text-foreground"
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5 sm:p-6">
          {prompt.description && (
            <p className="text-sm leading-relaxed text-secondary">
              {prompt.description}
            </p>
          )}

          {prompt.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {prompt.tags.map((tag) => (
                <Badge key={tag}>
                  <Tag size={11} className="mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border bg-elevated">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-xs font-medium text-secondary">
                Prompt content
              </span>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => onCopy(prompt.content)}
              >
                <Copy size={13} />
                Copy
              </Button>
            </div>

            <pre className="whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-foreground">
              {prompt.content}
            </pre>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-4 sm:px-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>

          <Button onClick={() => onEdit(prompt)}>
            <Pencil size={14} />
            Edit prompt
          </Button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   Version history modal
------------------------------------------------------- */

function VersionsModal({ prompt, onClose, onRestore }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadVersions() {
      setLoading(true);

      try {
        const response = await promptLibraryApi.getVersions(
          getPromptId(prompt),
          { page: 1, limit: 50, sort: "newest" }
        );

        if (active) {
          setVersions(response.data?.versions || []);
        }
      } catch (error) {
        if (active) {
          toast.error(error.message || "Unable to load version history.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadVersions();

    return () => {
      active = false;
    };
  }, [prompt]);

  async function handleRestore(version) {
    const versionNumber = version.versionNumber;

    if (
      !window.confirm(
        `Restore version ${versionNumber}? This will create a new version using its content.`
      )
    ) {
      return;
    }

    setRestoring(versionNumber);

    try {
      await onRestore(prompt, versionNumber);
      onClose();
    } finally {
      setRestoring(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Version history
            </h2>

            <p className="mt-1 text-xs text-muted">{prompt.title}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:bg-hover hover:text-foreground"
            aria-label="Close version history"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted">
              <RefreshCw size={17} className="animate-spin text-primary" />
              Loading version history...
            </div>
          ) : versions.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">
              No version history found.
            </div>
          ) : (
            versions.map((version) => {
              const isCurrent =
                version.versionNumber === prompt.currentVersion;

              return (
                <div
                  key={version._id || version.versionNumber}
                  className="rounded-xl border border-border bg-elevated p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          Version {version.versionNumber}
                        </span>

                        {isCurrent && (
                          <Badge variant="success">Current</Badge>
                        )}

                        {version.source && (
                          <Badge>{formatCategory(version.source)}</Badge>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-muted">
                        {formatDate(version.createdAt)}
                      </p>
                    </div>

                    {!isCurrent && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={restoring === version.versionNumber}
                        onClick={() => handleRestore(version)}
                      >
                        <RotateCcw size={13} />
                        Restore
                      </Button>
                    )}
                  </div>

                  {version.changeNote && (
                    <p className="mt-3 text-xs text-secondary">
                      {version.changeNote}
                    </p>
                  )}

                  <pre className="mt-3 max-h-28 overflow-hidden whitespace-pre-wrap break-words rounded-lg border border-border bg-surface p-3 font-mono text-[11px] leading-relaxed text-muted">
                    {version.content}
                  </pre>
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end border-t border-border px-5 py-4 sm:px-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   Main Prompt Library page content
------------------------------------------------------- */

function PromptLibraryContent() {
  const [prompts, setPrompts] = useState([]);
  const [collections, setCollections] = useState([]);

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [totalPrompts, setTotalPrompts] = useState(0);
  const [totalFavorites, setTotalFavorites] = useState(0);
  const [totalCollections, setTotalCollections] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [favoriteFilter, setFavoriteFilter] = useState(false);
  const [collectionFilter, setCollectionFilter] = useState("");
  const [sort, setSort] = useState("updated");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [favoriteLoadingId, setFavoriteLoadingId] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(null);
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [versionsPrompt, setVersionsPrompt] = useState(null);

  const pendingRefresh = useRef(false);

  const collectionNames = useMemo(
    () =>
      Object.fromEntries(
        collections.map((collection) => [
          collection._id,
          collection.name,
        ])
      ),
    [collections]
  );

  // Debounce search to avoid sending a request for every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchLibrary = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");

      try {
        const filters = {
          search: debouncedSearch,
          category,
          favorite: favoriteFilter ? "true" : "",
          collectionId: collectionFilter,
          sort,
          page: pagination.page,
          limit: 12,
        };

        const [
          promptResponse,
          collectionResponse,
          totalResponse,
          favoriteResponse,
        ] = await Promise.all([
          promptLibraryApi.getPrompts(filters, { signal }),

          collectionApi.getCollections(
            { page: 1, limit: 50, sort: "newest" },
            { signal }
          ),

          promptLibraryApi.getPrompts(
            { page: 1, limit: 1 },
            { signal }
          ),

          promptLibraryApi.getPrompts(
            { favorite: "true", page: 1, limit: 1 },
            { signal }
          ),
        ]);

        if (signal?.aborted) return;

        setPrompts(promptResponse.data?.prompts || []);

        setPagination((current) => ({
          ...current,
          ...(promptResponse.data?.pagination || {}),
        }));

        setCollections(collectionResponse.data?.collections || []);

        setTotalPrompts(totalResponse.data?.pagination?.total || 0);

        setTotalFavorites(
          favoriteResponse.data?.pagination?.total || 0
        );

        setTotalCollections(
          collectionResponse.data?.pagination?.total || 0
        );

        if (pendingRefresh.current) {
          toast.success("Prompt library refreshed successfully.");
          pendingRefresh.current = false;
        }
      } catch (requestError) {
        if (
          requestError.name === "AbortError" ||
          signal?.aborted
        ) {
          return;
        }

        setError(
          requestError.message || "Unable to load your prompt library."
        );

        setPrompts([]);

        if (pendingRefresh.current) {
          toast.error(
            requestError.message || "Unable to refresh the library."
          );

          pendingRefresh.current = false;
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      debouncedSearch,
      category,
      favoriteFilter,
      collectionFilter,
      sort,
      pagination.page,
      refreshKey,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchLibrary(controller.signal);

    return () => controller.abort();
  }, [fetchLibrary]);

  function refreshLibrary(showToast = true) {
    pendingRefresh.current = showToast;
    setRefreshKey((current) => current + 1);
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setFavoriteFilter(false);
    setCollectionFilter("");
    setSort("updated");

    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function openCreateModal() {
    setEditingPrompt(null);
    setEditorOpen(true);
  }

  function openEditModal(prompt) {
    setSelectedPrompt(null);
    setEditingPrompt(prompt);
    setEditorOpen(true);
  }

  async function handleSavePrompt(formData) {
    setSaving(true);

    try {
      if (!editingPrompt) {
        const { changeNote, ...promptData } = formData;

        await promptLibraryApi.createPrompt({
          ...promptData,
          source: "original",
        });

        toast.success("Prompt saved to your library.");
      } else {
        const promptId = getPromptId(editingPrompt);

        const metadata = {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          tags: formData.tags,
          collectionId: formData.collectionId,
        };

        await promptLibraryApi.updateMetadata(promptId, metadata);

        if (formData.content !== editingPrompt.content) {
          await promptLibraryApi.updateContent(promptId, {
            content: formData.content,
            source: "edited",
            changeNote: formData.changeNote,
          });
        }

        toast.success("Prompt updated successfully.");
      }

      setEditorOpen(false);
      setEditingPrompt(null);

      refreshLibrary(false);
    } catch (error) {
      toast.error(error.message || "Unable to save the prompt.");
    } finally {
      setSaving(false);
    }
  }

  async function handleFavorite(prompt) {
    const promptId = getPromptId(prompt);

    setFavoriteLoadingId(promptId);

    try {
      await promptLibraryApi.updateFavorite(
        promptId,
        !prompt.isFavorite
      );

      setPrompts((current) =>
        current.map((item) =>
          getPromptId(item) === promptId
            ? { ...item, isFavorite: !prompt.isFavorite }
            : item
        )
      );

      setTotalFavorites((current) =>
        Math.max(
          0,
          current + (prompt.isFavorite ? -1 : 1)
        )
      );

      toast.success(
        prompt.isFavorite
          ? "Removed from favorites."
          : "Added to favorites."
      );
    } catch (error) {
      toast.error(error.message || "Unable to update favorite.");
    } finally {
      setFavoriteLoadingId(null);
    }
  }

  async function handleCopy(content) {
    try {
      await navigator.clipboard.writeText(content || "");
      toast.success("Prompt copied to clipboard.");
    } catch {
      toast.error("Unable to copy. Please check clipboard permissions.");
    }
  }

  async function handleDelete(prompt) {
    if (
      !window.confirm(
        `Delete "${prompt.title}" and its complete version history? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await promptLibraryApi.deletePrompt(getPromptId(prompt));

      toast.success("Prompt deleted successfully.");

      if (prompts.length === 1 && pagination.page > 1) {
        setPagination((current) => ({
          ...current,
          page: current.page - 1,
        }));
      } else {
        refreshLibrary();
      }
    } catch (error) {
      toast.error(error.message || "Unable to delete the prompt.");
    }
  }

  async function handleRestore(prompt, versionNumber) {
    try {
      await promptLibraryApi.restoreVersion(
        getPromptId(prompt),
        versionNumber,
        `Restored from version ${versionNumber}`
      );

      toast.success(
        `Version ${versionNumber} restored successfully.`
      );

      refreshLibrary();
    } catch (error) {
      toast.error(error.message || "Unable to restore this version.");
      throw error;
    }
  }

  const hasFilters =
    Boolean(search) ||
    Boolean(category) ||
    favoriteFilter ||
    Boolean(collectionFilter) ||
    sort !== "updated";

  return (
    <div className="space-y-6">
      {/* Page heading and actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Prompt Library
            </h1>

            <Badge variant="primary">Personal workspace</Badge>
          </div>

          <p className="mt-1 text-sm text-muted">
            Organize, manage, and reuse your saved prompts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={refreshLibrary}
            disabled={loading}
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>

          <Button size="sm" onClick={openCreateModal}>
            <Plus size={15} />
            Save Prompt
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 pt-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText size={20} />
            </div>

            <div>
              <p className="text-xs text-muted">Total saved prompts</p>

              <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                {loading && totalPrompts === 0 ? "—" : totalPrompts}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 pt-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <Star size={20} />
            </div>

            <div>
              <p className="text-xs text-muted">Favorite prompts</p>

              <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                {loading && totalFavorites === 0 ? "—" : totalFavorites}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 pt-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success">
              <Folder size={20} />
            </div>

            <div>
              <p className="text-xs text-muted">Your collections</p>

              <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                {loading && totalCollections === 0
                  ? "—"
                  : totalCollections}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Search and filters */}
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Find your prompts
            </h2>

            <p className="mt-1 text-xs text-muted">
              Search and filter your saved prompt collection.
            </p>
          </div>

          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={resetFilters}
            >
              <RefreshCw size={13} />
              Reset filters
            </Button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative md:col-span-2 xl:col-span-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />

            <Input
              id="library-search"
              aria-label="Search prompts"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);

                setPagination((current) => ({
                  ...current,
                  page: 1,
                }));
              }}
              placeholder="Search prompts..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter by category"
            className={inputClass}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);

              setPagination((current) => ({
                ...current,
                page: 1,
              }));
            }}
          >
            <option value="">All categories</option>

            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {formatCategory(item)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by collection"
            className={inputClass}
            value={collectionFilter}
            onChange={(event) => {
              setCollectionFilter(event.target.value);

              setPagination((current) => ({
                ...current,
                page: 1,
              }));
            }}
          >
            <option value="">All collections</option>

            {collections.map((collection) => (
              <option key={collection._id} value={collection._id}>
                {collection.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort prompts"
            className={inputClass}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);

              setPagination((current) => ({
                ...current,
                page: 1,
              }));
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={favoriteFilter ? "primary" : "outline"}
            onClick={() => {
              setFavoriteFilter((current) => !current);

              setPagination((current) => ({
                ...current,
                page: 1,
              }));
            }}
          >
            <Star
              size={13}
              className={favoriteFilter ? "fill-current" : ""}
            />
            Favorites only
          </Button>

          <span className="text-xs text-muted">
            {loading
              ? "Loading prompts..."
              : `${pagination.total} prompt${pagination.total === 1 ? "" : "s"} found`}
          </span>
        </div>
      </section>

      {/* Error state */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/20 bg-error/5 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-error"
            />

            <div>
              <p className="text-sm font-medium text-foreground">
                Unable to load your prompt library
              </p>

              <p className="mt-1 text-xs text-muted">{error}</p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={refreshLibrary}
          >
            <RefreshCw size={13} />
            Retry
          </Button>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="animate-pulse">
              <CardContent className="space-y-4 pt-5">
                <div className="h-10 w-10 rounded-xl bg-elevated" />
                <div className="h-4 w-2/3 rounded bg-elevated" />
                <div className="h-3 w-full rounded bg-elevated" />
                <div className="h-3 w-4/5 rounded bg-elevated" />
                <div className="h-24 rounded-xl bg-elevated" />
                <div className="h-9 rounded-lg bg-elevated" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !error && prompts.length === 0 ? (
        <EmptyState
          filtered={hasFilters}
          onReset={resetFilters}
          onCreate={openCreateModal}
        />
      ) : !error ? (
        <>
          {/* Prompt cards */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {prompts.map((prompt) => (
              <PromptCard
                key={getPromptId(prompt)}
                prompt={prompt}
                collectionName={
                  typeof prompt.collectionId === "object"
                    ? prompt.collectionId?.name
                    : collectionNames[prompt.collectionId]
                }
                onView={setSelectedPrompt}
                onEdit={openEditModal}
                onFavorite={handleFavorite}
                onDelete={handleDelete}
                onVersions={setVersionsPrompt}
                onCopy={handleCopy}
                favoriteLoading={
                  favoriteLoadingId === getPromptId(prompt)
                }
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <p className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}

                <span className="mx-2 text-border">•</span>

                {pagination.total} total prompts
              </p>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPreviousPage || loading}
                  onClick={() =>
                    setPagination((current) => ({
                      ...current,
                      page: current.page - 1,
                    }))
                  }
                >
                  <ChevronLeft size={14} />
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
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* Footer - matches Prompt Templates page */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Your saved prompts are ready whenever you need them.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </footer>

      {/* Create / edit modal */}
      {editorOpen && (
        <PromptEditorModal
          key={editingPrompt ? getPromptId(editingPrompt) : "new-prompt"}
          prompt={editingPrompt}
          collections={collections}
          saving={saving}
          onClose={() => {
            setEditorOpen(false);
            setEditingPrompt(null);
          }}
          onSave={handleSavePrompt}
        />
      )}

      {/* Details modal */}
      {selectedPrompt && (
        <PromptDetailsModal
          prompt={selectedPrompt}
          onClose={() => setSelectedPrompt(null)}
          onEdit={openEditModal}
          onCopy={handleCopy}
        />
      )}

      {/* Version history modal */}
      {versionsPrompt && (
        <VersionsModal
          prompt={versionsPrompt}
          onClose={() => setVersionsPrompt(null)}
          onRestore={handleRestore}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------
   Page wrapper
------------------------------------------------------- */

export default function PromptLibraryPage() {
  return (
    <RouteGuard>
      <AppShell>
        <PromptLibraryContent />
      </AppShell>
    </RouteGuard>
  );
}
