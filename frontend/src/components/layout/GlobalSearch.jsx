
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  ArrowUpRight,
  FileText,
  LayoutTemplate,
  LoaderCircle,
  CornerDownLeft,
} from "lucide-react";
import { toast } from "sonner";

import promptLibraryApi from "@/lib/api/promptLibraryApi";
import promptTemplateApi from "@/lib/api/promptTemplateApi";

export default function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef(null);
  const requestId = useRef(0);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchVersion, setSearchVersion] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [prompts, setPrompts] = useState([]);
  const [templates, setTemplates] = useState([]);

  const closeSearch = useCallback(() => {
    requestId.current += 1;
    setIsOpen(false);
    setQuery("");
    setSubmittedQuery("");
    setHasSearched(false);
    setLoading(false);
    setPrompts([]);
    setTemplates([]);
  }, []);

  const openSearch = useCallback(() => {
    setIsOpen(true);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(event) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        openSearch();
      }

      if (event.key === "Escape" && isOpen) {
        closeSearch();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openSearch, closeSearch, isOpen]);

  // Focus input when dialog opens
  useEffect(() => {
    if (!isOpen) return;

    const timeout = setTimeout(() => inputRef.current?.focus(), 60);

    return () => clearTimeout(timeout);
  }, [isOpen]);

  // Perform search only after Enter is pressed
  useEffect(() => {
    if (!submittedQuery) return;

    const currentRequest = ++requestId.current;
    let cancelled = false;

    async function performSearch() {
      const [promptResult, templateResult] = await Promise.allSettled([
        promptLibraryApi.getPrompts({
          search: submittedQuery,
          page: 1,
          limit: 10,
          sort: "updated",
        }),
        promptTemplateApi.getTemplates({
          search: submittedQuery,
          page: 1,
          limit: 10,
          sort: "popular",
        }),
      ]);

      if (cancelled || currentRequest !== requestId.current) return;

      if (
        promptResult.status === "rejected" &&
        templateResult.status === "rejected"
      ) {
        setPrompts([]);
        setTemplates([]);
        setLoading(false);
        toast.error("Unable to search. Please try again.");
        return;
      }

      setPrompts(
        promptResult.status === "fulfilled"
          ? promptResult.value.data?.prompts || []
          : []
      );

      setTemplates(
        templateResult.status === "fulfilled"
          ? templateResult.value.data?.templates || []
          : []
      );

      setLoading(false);
    }

    performSearch();

    return () => {
      cancelled = true;
    };
  }, [submittedQuery, searchVersion]);

  function handleSubmit(event) {
    event.preventDefault();

    const searchTerm = query.trim();

    if (!searchTerm) {
      toast.error("Please enter a search keyword.");
      inputRef.current?.focus();
      return;
    }

    requestId.current += 1;

    setPrompts([]);
    setTemplates([]);
    setHasSearched(true);
    setLoading(true);
    setSubmittedQuery(searchTerm);
    setSearchVersion((version) => version + 1);
  }

  function navigateTo(href) {
    closeSearch();
    router.push(href);
  }

  const hasResults = prompts.length > 0 || templates.length > 0;

  function ResultItem({ icon: Icon, title, description, onClick }) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-violet-50 dark:hover:bg-violet-500/10"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-violet-100 bg-violet-50 text-violet-600 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400">
          <Icon size={17} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
            {description}
          </span>
        </span>

        <ArrowUpRight
          size={16}
          className="shrink-0 text-slate-400 transition-colors group-hover:text-violet-600 dark:group-hover:text-violet-400"
        />
      </button>
    );
  }

  return (
    <>
      {/* Desktop Search Trigger */}
      <button
        type="button"
        onClick={openSearch}
        aria-label="Open global search"
        className="hidden h-10 w-52 min-w-0 items-center gap-2.5 rounded-lg border border-border bg-surface px-3 text-sm text-muted transition-colors hover:border-primary/40 hover:bg-hover md:flex lg:w-60"
      >
        <Search size={16} className="shrink-0" />

        <span className="min-w-0 flex-1 truncate text-left">
          Search anything...
        </span>

        <kbd className="shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl K
        </kbd>
      </button>

      {/* Mobile Search Trigger */}
      <button
        type="button"
        onClick={openSearch}
        aria-label="Open search"
        className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-hover hover:text-foreground md:hidden"
      >
        <Search size={17} />
      </button>

      {/* Search Dialog */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/20 px-3 pt-[12vh] dark:bg-black/65 sm:px-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global search"
            className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#15151D] dark:text-white"
          >
            {/* Search Input */}
            <form
              onSubmit={handleSubmit}
              className="flex h-[58px] items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-700"
            >
              <Search
                size={19}
                className="shrink-0 text-violet-600 dark:text-violet-400"
              />

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search prompts and templates..."
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
              />

              {loading && (
                <LoaderCircle
                  size={17}
                  className="shrink-0 animate-spin text-violet-600 dark:text-violet-400"
                />
              )}

              <button
                type="submit"
                disabled={loading}
                aria-label="Search"
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-violet-600 transition-colors hover:bg-violet-50 disabled:opacity-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
              >
                <CornerDownLeft size={16} />
              </button>

              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X size={17} />
              </button>
            </form>

            {/* Results Area */}
            <div className="max-h-[52vh] overflow-y-auto p-2.5">
              {!hasSearched && (
                <div className="px-3 py-5 text-center">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
                    <Search size={19} />
                  </div>

                  <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-100">
                    Search your workspace
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Find saved prompts and reusable templates.
                  </p>
                </div>
              )}

              {loading && (
                <div className="flex items-center justify-center gap-2 py-7 text-xs text-slate-500 dark:text-slate-400">
                  <LoaderCircle size={16} className="animate-spin" />
                  Searching your workspace...
                </div>
              )}

              {!loading && hasSearched && hasResults && (
                <>
                  {prompts.length > 0 && (
                    <section className="mb-3">
                      <div className="px-2.5 pb-1.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                          Saved Prompts
                        </span>
                      </div>

                      {prompts.map((prompt) => (
                        <ResultItem
                          key={prompt._id || prompt.id}
                          icon={FileText}
                          title={prompt.title}
                          description={
                            prompt.description ||
                            prompt.category ||
                            "Saved prompt"
                          }
                          onClick={() => navigateTo("/library")}
                        />
                      ))}
                    </section>
                  )}

                  {templates.length > 0 && (
                    <section>
                      <div className="px-2.5 pb-1.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                          Prompt Templates
                        </span>
                      </div>

                      {templates.map((template) => (
                        <ResultItem
                          key={template._id || template.slug}
                          icon={LayoutTemplate}
                          title={template.title}
                          description={
                            template.description ||
                            template.category ||
                            "Prompt template"
                          }
                          onClick={() => navigateTo("/templates")}
                        />
                      ))}
                    </section>
                  )}
                </>
              )}

              {!loading && hasSearched && !hasResults && (
                <div className="px-3 py-7 text-center">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <Search size={18} />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    No results found
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Nothing matched "{submittedQuery}". Try another keyword.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex h-9 items-center justify-between border-t border-slate-200 px-4 dark:border-slate-700">
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Search saved prompts and templates
              </span>

              <button
                type="button"
                onClick={closeSearch}
                className="text-[10px] font-medium text-slate-500 transition-colors hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400"
              >
                ESC to close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
