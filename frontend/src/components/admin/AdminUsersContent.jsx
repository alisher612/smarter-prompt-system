"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    Search,
    RefreshCw,
    Users,
    UserRound,
    ShieldCheck,
    Shield,
    Mail,
    CalendarDays,
    Eye,
    UserCog,
    Ban,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    X,
    AlertCircle,
    LoaderCircle,
    SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/api/adminApi";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import {
    Card,
    CardContent,
} from "@/components/ui/Card";

const PAGE_SIZE = 12;
const REFRESH_TOAST_ID = "admin-users-refresh";

const initialPagination = {
    totalUsers: 0,
    currentPage: 1,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
};

function getInitials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("") || "U";
}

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

function RoleBadge({ role }) {
    return (
        <Badge variant={role === "admin" ? "primary" : "default"}>
            {role === "admin" ? (
                <ShieldCheck size={12} className="mr-1" />
            ) : (
                <UserRound size={12} className="mr-1" />
            )}
            {role === "admin" ? "Administrator" : "User"}
        </Badge>
    );
}

function StatusBadge({ isActive }) {
    return (
        <Badge variant={isActive ? "success" : "error"}>
            <span
                className={`mr-1.5 size-1.5 rounded-full ${isActive ? "bg-success" : "bg-error"
                    }`}
            />
            {isActive ? "Active" : "Inactive"}
        </Badge>
    );
}

function UserAvatar({ name }) {
    return (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-xs font-bold text-primary-soft">
            {getInitials(name)}
        </div>
    );
}

function UserDetailsModal({ user, onClose }) {
    if (!user) return null;

    const details = [
        {
            label: "Email address",
            value: user.email,
            icon: Mail,
        },
        {
            label: "Platform role",
            value: user.role === "admin" ? "Administrator" : "User",
            icon: Shield,
        },
        {
            label: "Account created",
            value: formatDate(user.createdAt),
            icon: CalendarDays,
        },
        {
            label: "Last updated",
            value: formatDate(user.updatedAt),
            icon: RefreshCw,
        },
    ];

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-details-title"
                className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                        <h2
                            id="user-details-title"
                            className="font-display text-base font-semibold"
                        >
                            User details
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                            Account information and platform access.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close user details"
                        className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-5">
                    <div className="flex items-center gap-4">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-lg font-bold text-primary-soft">
                            {getInitials(user.name)}
                        </div>

                        <div className="min-w-0">
                            <h3 className="truncate font-display text-lg font-semibold">
                                {user.name}
                            </h3>
                            <p className="truncate text-sm text-muted">{user.email}</p>

                            <div className="mt-2 flex flex-wrap gap-2">
                                <RoleBadge role={user.role} />
                                <StatusBadge isActive={user.isActive} />
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 divide-y divide-border rounded-xl border border-border">
                        {details.map((detail) => {
                            const Icon = detail.icon;

                            return (
                                <div
                                    key={detail.label}
                                    className="flex items-center gap-3 px-4 py-3.5"
                                >
                                    <Icon size={16} className="shrink-0 text-muted" />

                                    <div className="min-w-0 flex-1">
                                        <p className="text-[11px] text-muted">
                                            {detail.label}
                                        </p>
                                        <p className="mt-0.5 break-all text-sm font-medium">
                                            {detail.value || "Not available"}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-5 flex justify-end">
                        <Button variant="outline" onClick={onClose}>
                            Close
                        </Button>
                    </div>
                </div>
            </section>
        </div>
    );
}

function ActionConfirmation({
    action,
    isSubmitting,
    onCancel,
    onConfirm,
}) {
    if (!action) return null;

    const isDeactivation =
        action.type === "status" && action.value === false;

    const isRoleChange = action.type === "role";

    const title = isRoleChange
        ? "Change user role?"
        : isDeactivation
            ? "Deactivate this account?"
            : "Activate this account?";

    const description = isRoleChange
        ? `This will change ${action.user.name}'s role to ${action.value === "admin" ? "Administrator" : "User"
        }.`
        : isDeactivation
            ? `${action.user.name} will lose access to their account until it is activated again.`
            : `${action.user.name} will be able to access their account again.`;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
            <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-action-title"
                className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl"
            >
                <div className="flex size-11 items-center justify-center rounded-xl bg-warning/10 text-warning">
                    <AlertCircle size={21} />
                </div>

                <h2
                    id="confirm-action-title"
                    className="mt-4 font-display text-lg font-semibold"
                >
                    {title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-secondary">
                    {description}
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant={
                            isDeactivation ? "destructive" : "primary"
                        }
                        onClick={onConfirm}
                        loading={isSubmitting}
                    >
                        Confirm change
                    </Button>
                </div>
            </section>
        </div>
    );
}

export default function AdminUsersContent() {
    const { user: currentAdmin } = useAuth();

    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState(initialPagination);

    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const isManualRefresh = useRef(false);

    const [selectedUser, setSelectedUser] = useState(null);
    const [isDetailsLoading, setIsDetailsLoading] = useState(false);

    const [pendingAction, setPendingAction] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch users whenever search, filters, sorting, or page changes.
    useEffect(() => {
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
            setIsLoading(true);
            setError("");

            adminApi
                .getUsers(
                    {
                        search: search.trim(),
                        role,
                        status,
                        page,
                        limit: PAGE_SIZE,
                        sort,
                    },
                    { signal: controller.signal }
                )
                .then((response) => {
                    if (controller.signal.aborted) return;

                    setUsers(response.data.users || []);
                    setPagination(
                        response.data.pagination || initialPagination
                    );

                    if (isManualRefresh.current) {
                        toast.success("Users refreshed successfully.", {
                            id: REFRESH_TOAST_ID,
                        });
                    }
                })
                .catch((err) => {
                    if (
                        controller.signal.aborted ||
                        err.name === "AbortError"
                    ) {
                        return;
                    }

                    const message =
                        err.message || "Unable to load platform users.";

                    setError(message);
                    setUsers([]);

                    if (isManualRefresh.current) {
                        toast.error(message, { id: REFRESH_TOAST_ID });
                    }
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setIsLoading(false);
                        setIsRefreshing(false);
                        isManualRefresh.current = false;
                    }
                });
        }, 300);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [search, role, status, sort, page, reloadKey]);

    const handleRefresh = () => {
        if (isLoading || isRefreshing) return;

        isManualRefresh.current = true;
        setIsRefreshing(true);

        toast.loading("Refreshing platform users...", {
            id: REFRESH_TOAST_ID,
        });

        setReloadKey((current) => current + 1);
    };

    const handleOpenDetails = async (userId) => {
        setIsDetailsLoading(true);
        setSelectedUser(null);

        try {
            const response = await adminApi.getUserById(userId);
            setSelectedUser(response.data.user);
        } catch (err) {
            toast.error(err.message || "Unable to load user details.");
        } finally {
            setIsDetailsLoading(false);
        }
    };

    const handleConfirmAction = async () => {
        if (!pendingAction) return;

        const { type, user: targetUser, value } = pendingAction;

        setIsSubmitting(true);

        try {
            let response;

            if (type === "status") {
                response = await adminApi.updateUserStatus(
                    targetUser._id,
                    value
                );
            } else {
                response = await adminApi.updateUserRole(
                    targetUser._id,
                    value
                );
            }

            const updatedUser = response.data.user;

            if (selectedUser?._id === updatedUser._id) {
                setSelectedUser(updatedUser);
            }

            toast.success(
                type === "status"
                    ? `Account ${value ? "activated" : "deactivated"} successfully.`
                    : "User role updated successfully."
            );

            setPendingAction(null);
            setReloadKey((current) => current + 1);
        } catch (err) {
            toast.error(
                err.message || "Unable to update this user."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFilterChange = (setter, value) => {
        setter(value);
        setPage(1);
    };

    const startIndex =
        pagination.totalUsers === 0
            ? 0
            : (pagination.currentPage - 1) * PAGE_SIZE + 1;

    const endIndex = Math.min(
        pagination.currentPage * PAGE_SIZE,
        pagination.totalUsers
    );

    return (
        <div className="animate-fade-in space-y-7">
            {/* Page heading */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2">
                        <Badge variant="primary">
                            <ShieldCheck size={12} className="mr-1" />
                            Platform management
                        </Badge>
                    </div>

                    <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                        User Management
                    </h1>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
                        View registered accounts, manage platform access, and
                        control user roles.
                    </p>
                </div>

                <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={isLoading}
                >
                    <RefreshCw
                        size={15}
                        className={isRefreshing ? "animate-spin" : ""}
                    />
                    Refresh users
                </Button>
            </section>

            {/* Overview card */}
            <Card>
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Users size={21} />
                        </div>

                        <div>
                            <p className="text-xs text-muted">Registered accounts</p>
                            <p className="mt-0.5 font-display text-2xl font-bold tabular-nums">
                                {pagination.totalUsers.toLocaleString("en-US")}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="rounded-lg border border-border bg-elevated px-3 py-2">
                            {users.length} shown on this page
                        </span>
                        <span className="rounded-lg border border-border bg-elevated px-3 py-2">
                            Page {pagination.currentPage} of{" "}
                            {Math.max(pagination.totalPages, 1)}
                        </span>
                    </div>
                </CardContent>
            </Card>

            {/* Search and filters */}
            <Card>
                <CardContent className="space-y-4 p-5">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal size={16} className="text-primary" />
                        <h2 className="text-sm font-semibold">Search and filters</h2>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <div className="relative md:col-span-2 xl:col-span-1">
                            <Search
                                size={17}
                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                            />
                            <Input
                                id="user-search"
                                type="search"
                                placeholder="Search name or email..."
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                className="pl-10"
                            />
                        </div>

                        <select
                            aria-label="Filter by role"
                            value={role}
                            onChange={(event) =>
                                handleFilterChange(setRole, event.target.value)
                            }
                            className="h-11 rounded-xl border border-border bg-elevated px-3.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                        >
                            <option value="">All roles</option>
                            <option value="user">Users</option>
                            <option value="admin">Administrators</option>
                        </select>

                        <select
                            aria-label="Filter by account status"
                            value={status}
                            onChange={(event) =>
                                handleFilterChange(setStatus, event.target.value)
                            }
                            className="h-11 rounded-xl border border-border bg-elevated px-3.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                        >
                            <option value="">All statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>

                        <select
                            aria-label="Sort users"
                            value={sort}
                            onChange={(event) =>
                                handleFilterChange(setSort, event.target.value)
                            }
                            className="h-11 rounded-xl border border-border bg-elevated px-3.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                        >
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="name_asc">Name: A to Z</option>
                            <option value="name_desc">Name: Z to A</option>
                        </select>
                    </div>
                </CardContent>
            </Card>

            {/* User directory */}
            <Card className="overflow-hidden">
                <div className="flex flex-col justify-between gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-display text-sm font-semibold">
                            Platform users
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                            Account directory and administrative actions.
                        </p>
                    </div>

                    <Badge variant="default">
                        {pagination.totalUsers.toLocaleString("en-US")} total
                    </Badge>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="m-5 flex flex-col gap-3 rounded-xl border border-error/20 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="flex items-start gap-2">
                            <AlertCircle
                                size={17}
                                className="mt-0.5 shrink-0 text-error"
                            />
                            <p className="text-sm text-secondary">{error}</p>
                        </div>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={handleRefresh}
                        >
                            Try again
                        </Button>
                    </div>
                )}

                {isLoading ? (
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8">
                        <LoaderCircle
                            size={26}
                            className="animate-spin text-primary"
                        />
                        <p className="text-sm text-muted">Loading platform users...</p>
                    </div>
                ) : users.length === 0 ? (
                    <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-elevated text-muted">
                            <Users size={22} />
                        </div>

                        <h3 className="mt-4 text-sm font-semibold">
                            No users found
                        </h3>

                        <p className="mt-1 max-w-sm text-xs leading-6 text-muted">
                            No accounts match your current search or filter criteria.
                            Try changing your filters.
                        </p>

                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            onClick={() => {
                                setSearch("");
                                setRole("");
                                setStatus("");
                                setSort("newest");
                                setPage(1);
                            }}
                        >
                            Clear filters
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left">
                                <thead>
                                    <tr className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                        <th className="px-5 py-3.5">User</th>
                                        <th className="px-4 py-3.5">Role</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5">Joined</th>
                                        <th className="px-5 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-border">
                                    {users.map((targetUser) => {
                                        const isCurrentAdmin =
                                            targetUser._id === currentAdmin?._id;

                                        return (
                                            <tr
                                                key={targetUser._id}
                                                className="transition-colors hover:bg-hover/50"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <UserAvatar name={targetUser.name} />

                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <p className="max-w-[220px] truncate text-sm font-semibold">
                                                                    {targetUser.name}
                                                                </p>

                                                                {isCurrentAdmin && (
                                                                    <Badge variant="info">You</Badge>
                                                                )}
                                                            </div>

                                                            <p className="mt-1 max-w-[240px] truncate text-xs text-muted">
                                                                {targetUser.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-4">
                                                    <RoleBadge role={targetUser.role} />
                                                </td>

                                                <td className="px-4 py-4">
                                                    <StatusBadge isActive={targetUser.isActive} />
                                                </td>

                                                <td className="px-4 py-4 text-xs text-secondary">
                                                    {formatDate(targetUser.createdAt)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            title="View user details"
                                                            aria-label={`View details for ${targetUser.name}`}
                                                            onClick={() =>
                                                                handleOpenDetails(targetUser._id)
                                                            }
                                                            className="rounded-lg p-2 text-muted transition-colors hover:bg-primary/10 hover:text-primary"
                                                        >
                                                            <Eye size={16} />
                                                        </button>

                                                        {!isCurrentAdmin && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    title={
                                                                        targetUser.isActive
                                                                            ? "Deactivate account"
                                                                            : "Activate account"
                                                                    }
                                                                    aria-label={`${targetUser.isActive
                                                                            ? "Deactivate"
                                                                            : "Activate"
                                                                        } ${targetUser.name}`}
                                                                    onClick={() =>
                                                                        setPendingAction({
                                                                            type: "status",
                                                                            user: targetUser,
                                                                            value: !targetUser.isActive,
                                                                        })
                                                                    }
                                                                    className={`rounded-lg p-2 transition-colors ${targetUser.isActive
                                                                            ? "text-muted hover:bg-error/10 hover:text-error"
                                                                            : "text-muted hover:bg-success/10 hover:text-success"
                                                                        }`}
                                                                >
                                                                    {targetUser.isActive ? (
                                                                        <Ban size={16} />
                                                                    ) : (
                                                                        <CheckCircle2 size={16} />
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    title="Change user role"
                                                                    aria-label={`Change role for ${targetUser.name}`}
                                                                    onClick={() =>
                                                                        setPendingAction({
                                                                            type: "role",
                                                                            user: targetUser,
                                                                            value:
                                                                                targetUser.role === "admin"
                                                                                    ? "user"
                                                                                    : "admin",
                                                                        })
                                                                    }
                                                                    className="rounded-lg p-2 text-muted transition-colors hover:bg-primary/10 hover:text-primary"
                                                                >
                                                                    <UserCog size={16} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-muted">
                                Showing{" "}
                                <span className="font-semibold text-foreground">
                                    {startIndex}–{endIndex}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground">
                                    {pagination.totalUsers}
                                </span>{" "}
                                users
                            </p>

                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={!pagination.hasPreviousPage || isLoading}
                                    onClick={() =>
                                        setPage((current) => Math.max(1, current - 1))
                                    }
                                >
                                    <ChevronLeft size={15} />
                                    Previous
                                </Button>

                                <span className="min-w-20 text-center text-xs tabular-nums text-secondary">
                                    {pagination.currentPage} /{" "}
                                    {Math.max(pagination.totalPages, 1)}
                                </span>

                                <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={!pagination.hasNextPage || isLoading}
                                    onClick={() =>
                                        setPage((current) => current + 1)
                                    }
                                >
                                    Next
                                    <ChevronRight size={15} />
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </Card>

            {typeof document !== "undefined" &&
                isDetailsLoading &&
                createPortal(
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-5 py-4 text-sm">
                            <LoaderCircle
                                size={18}
                                className="animate-spin text-primary"
                            />
                            Loading user details...
                        </div>
                    </div>,
                    document.body
                )}

            {typeof document !== "undefined" &&
                selectedUser &&
                createPortal(
                    <UserDetailsModal
                        user={selectedUser}
                        onClose={() => setSelectedUser(null)}
                    />,
                    document.body
                )}

            {typeof document !== "undefined" &&
                pendingAction &&
                createPortal(
                    <ActionConfirmation
                        action={pendingAction}
                        isSubmitting={isSubmitting}
                        onCancel={() => setPendingAction(null)}
                        onConfirm={handleConfirmAction}
                    />,
                    document.body
                )}
        </div>
    );
}