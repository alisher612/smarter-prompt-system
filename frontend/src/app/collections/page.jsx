
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Folder,
  FolderPlus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  FileText,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  AlertCircle,
  Layers,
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

import collectionApi from "@/lib/api/collectionApi";
import promptLibraryApi from "@/lib/api/promptLibraryApi";

const PAGE_SIZE = 12;

const COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#ec4899",
  "#f43f5e",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
  "#64748b",
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
];

const INITIAL_FORM = {
  name: "",
  description: "",
  color: "#6366f1",
};

function getCollectionId(collection) {
  return collection?._id || collection?.id;
}

function formatDate(date) {
  if (!date) return "Recently created";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCollectionsData(response) {
  return response?.data?.collections || response?.collections || [];
}

function getPagination(response) {
  return (
    response?.data?.pagination ||
    response?.pagination || {
      total: 0,
      page: 1,
      limit: PAGE_SIZE,
      totalPages: 1,
    }
  );
}

function getPromptCount(response) {
  return (
    response?.data?.pagination?.total ??
    response?.pagination?.total ??
    0
  );
}

function CollectionCard({
  collection,
  promptCount,
  onEdit,
  onDelete,
}) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-200 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
      <div
        className="h-1.5 w-full"
        style={{ backgroundColor: collection.color || "#6366f1" }}
      />

      <CardHeader className="flex-1">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: `${collection.color || "#6366f1"}18`,
              borderColor: `${collection.color || "#6366f1"}35`,
              color: collection.color || "#6366f1",
            }}
          >
            <Folder size={22} />
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(collection)}
              title="Edit collection"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
            >
              <Pencil size={15} />
            </button>

            <button
              type="button"
              onClick={() => onDelete(collection)}
              title="Delete collection"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-error/10 hover:text-error"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <CardTitle className="line-clamp-1 text-base transition-colors group-hover:text-primary">
          {collection.name}
        </CardTitle>

        <CardDescription className="mt-2 min-h-[42px] line-clamp-2">
          {collection.description || "No description added yet."}
        </CardDescription>
      </CardHeader>

      <CardContent className="mt-auto">
        <div className="flex items-center justify-between border-t border-border pt-4">
          <div className="flex items-center gap-2 text-xs text-muted">
            <FileText size={14} />
            <span>
              {promptCount} {promptCount === 1 ? "prompt" : "prompts"}
            </span>
          </div>

          <span className="flex items-center gap-1 text-xs text-muted">
            <CalendarDays size={13} />
            {formatDate(collection.createdAt)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function CollectionModal({
  collection,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (collection) {
      setForm({
        name: collection.name || "",
        description: collection.description || "",
        color: collection.color || "#6366f1",
      });
    } else {
      setForm(INITIAL_FORM);
    }

    setErrors({});
  }, [collection]);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "Collection name must contain at least 2 characters.";
    }

    if (form.name.trim().length > 50) {
      nextErrors.name = "Collection name cannot exceed 50 characters.";
    }

    if (form.description.length > 300) {
      nextErrors.description = "Description cannot exceed 300 characters.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    await onSave({
      name: form.name.trim(),
      description: form.description.trim(),
      color: form.color,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {collection ? "Edit Collection" : "Create Collection"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {collection
                ? "Update your collection details."
                : "Organize your saved prompts into a collection."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <Input
            label="Collection name"
            placeholder="e.g. Web Development"
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            error={errors.name}
            maxLength={50}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              Description
            </label>

            <textarea
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="What kind of prompts will you save here?"
              rows={3}
              maxLength={300}
              className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
            />

            <div className="mt-1 flex justify-between">
              <p className="text-xs text-error">
                {errors.description || ""}
              </p>
              <span className="text-xs text-muted">
                {form.description.length}/300
              </span>
            </div>
          </div>

          <div>
            <label className="mb-3 block text-sm font-medium text-foreground">
              Collection color
            </label>

            <div className="flex flex-wrap gap-3">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => updateField("color", color)}
                  aria-label={`Select ${color}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform hover:scale-105"
                  style={{
                    backgroundColor: color,
                    borderColor:
                      form.color === color
                        ? "var(--color-foreground)"
                        : "transparent",
                  }}
                >
                  {form.color === color && (
                    <Check size={16} className="text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving} disabled={saving}>
              {collection ? "Save Changes" : "Create Collection"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EmptyState({ search, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Folder size={30} />
      </div>

      <h3 className="text-lg font-semibold text-foreground">
        {search ? "No collections found" : "Your collections start here"}
      </h3>

      <p className="mt-2 max-w-md text-sm text-muted">
        {search
          ? "Try another search term to find a collection."
          : "Create collections to organize your saved prompts and keep everything easy to find."}
      </p>

      {!search && (
        <Button className="mt-6" onClick={onCreate}>
          <FolderPlus size={16} />
          Create Collection
        </Button>
      )}
    </div>
  );
}

function CollectionsContent() {
  const [collections, setCollections] = useState([]);
  const [promptCounts, setPromptCounts] = useState({});
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  const pendingRefresh = useRef(false);
  const searchTimer = useRef(null);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await collectionApi.getCollections({
        search,
        page,
        limit: PAGE_SIZE,
        sort,
      });

      const collectionList = getCollectionsData(response);
      const pageData = getPagination(response);

      setCollections(collectionList);
      setPagination(pageData);

      // Retrieve prompt counts for the displayed collections.
      const countResults = await Promise.all(
        collectionList.map(async (collection) => {
          const id = getCollectionId(collection);

          try {
            const promptResponse = await promptLibraryApi.getPrompts({
              collectionId: id,
              page: 1,
              limit: 1,
            });

            return [id, getPromptCount(promptResponse)];
          } catch {
            return [id, 0];
          }
        })
      );

      setPromptCounts(Object.fromEntries(countResults));

      if (pendingRefresh.current) {
        toast.success("Collections refreshed successfully.");
        pendingRefresh.current = false;
      }
    } catch (err) {
      setError(err.message || "Unable to load collections.");
      setCollections([]);
      setPagination({
        total: 0,
        page: 1,
        totalPages: 1,
      });

      if (pendingRefresh.current) {
        toast.error(err.message || "Unable to refresh collections.");
        pendingRefresh.current = false;
      }
    } finally {
      setLoading(false);
    }
  }, [search, page, sort, refreshKey]);

  useEffect(() => {
    fetchCollections();

    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, [fetchCollections]);

  function handleSearch(value) {
    setSearch(value);
    setPage(1);
  }

  function refreshCollections() {
    pendingRefresh.current = true;
    setRefreshKey((previous) => previous + 1);
  }

  function openCreateModal() {
    setSelectedCollection(null);
    setModalOpen(true);
  }

  function openEditModal(collection) {
    setSelectedCollection(collection);
    setModalOpen(true);
  }

  async function handleSave(formData) {
    setSaving(true);

    try {
      if (selectedCollection) {
        await collectionApi.updateCollection(
          getCollectionId(selectedCollection),
          formData
        );

        toast.success("Collection updated successfully.");
      } else {
        await collectionApi.createCollection(formData);
        toast.success("Collection created successfully.");
        setPage(1);
      }

      setModalOpen(false);
      setSelectedCollection(null);
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      toast.error(err.message || "Unable to save collection.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(collection) {
    const confirmed = window.confirm(
      `Delete "${collection.name}"?\n\nThe prompts inside this collection will be preserved, but they will no longer belong to this collection.`
    );

    if (!confirmed) return;

    const id = getCollectionId(collection);
    setDeletingId(id);

    try {
      await collectionApi.deleteCollection(id);

      toast.success("Collection deleted successfully.");

      if (collections.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        setRefreshKey((previous) => previous + 1);
      }
    } catch (err) {
      toast.error(err.message || "Unable to delete collection.");
    } finally {
      setDeletingId(null);
    }
  }

  const totalPrompts = Object.values(promptCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="primary">Organization</Badge>
            <span className="text-xs text-muted">Personal workspace</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Collections
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-muted">
            Organize your saved prompts into collections and keep your
            personal library structured.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={refreshCollections}
            disabled={loading}
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>

          <Button size="sm" onClick={openCreateModal}>
            <FolderPlus size={15} />
            New Collection
          </Button>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Folder size={21} />
            </div>
            <div>
              <p className="text-xs font-medium text-muted">
                Total Collections
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {pagination.total || 0}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success">
              <FileText size={21} />
            </div>
            <div>
              <p className="text-xs font-medium text-muted">
                Prompts in Displayed Collections
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {totalPrompts}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
              <Layers size={21} />
            </div>
            <div>
              <p className="text-xs font-medium text-muted">
                Current Page
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {pagination.page || page}
                <span className="ml-1 text-sm font-medium text-muted">
                  / {pagination.totalPages || 1}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Search and sorting */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <Input
            placeholder="Search collections..."
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="shrink-0 text-xs text-muted">Sort by</span>

          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Collection list */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Your Collections
            </h2>
            <p className="mt-1 text-xs text-muted">
              {pagination.total || 0}{" "}
              {(pagination.total || 0) === 1 ? "collection" : "collections"} found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <Card key={item} className="overflow-hidden">
                <div className="h-1.5 animate-pulse bg-elevated" />
                <CardContent className="space-y-4 p-5">
                  <div className="h-12 w-12 animate-pulse rounded-xl bg-elevated" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-elevated" />
                  <div className="h-3 w-full animate-pulse rounded bg-elevated" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-elevated" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-error/20 bg-error/5 px-6 py-12 text-center">
            <AlertCircle size={28} className="mx-auto text-error" />
            <h3 className="mt-4 font-semibold text-foreground">
              Unable to load collections
            </h3>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-5"
              onClick={refreshCollections}
            >
              <RefreshCw size={14} />
              Try Again
            </Button>
          </div>
        ) : collections.length === 0 ? (
          <EmptyState
            search={search}
            onCreate={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {collections.map((collection) => (
              <div
                key={getCollectionId(collection)}
                className={deletingId === getCollectionId(collection) ? "pointer-events-none opacity-50" : ""}
              >
                <CollectionCard
                  collection={collection}
                  promptCount={
                    promptCounts[getCollectionId(collection)] ?? 0
                  }
                  onEdit={openEditModal}
                  onDelete={handleDelete}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      {!loading && !error && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted">
            Page {pagination.page || page} of {pagination.totalPages}
          </p>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              <ChevronLeft size={15} />
              Previous
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Keep your prompts organized and easy to access.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </footer>

      {/* Create / Edit modal */}
      {modalOpen && (
        <CollectionModal
          collection={selectedCollection}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setModalOpen(false);
              setSelectedCollection(null);
            }
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

export default function CollectionsPage() {
  return (
    <RouteGuard>
      <AppShell>
        <CollectionsContent />
      </AppShell>
    </RouteGuard>
  );
}
