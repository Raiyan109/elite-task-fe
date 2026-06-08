/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-refresh/only-export-components */
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, UserPlus, Search } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { AppShell } from "../components/AppShell";
import { Modal } from "../components/Modal";
import type { IProject, IUser } from "../lib/types";

export const Route = createFileRoute()({
    head: () => ({ meta: [{ title: "Projects — TaskFlow" }] }),
    component: ProjectsPage,
});

const schema = z.object({
    project_name: z.string().min(2, "Required"),
    project_description: z.string().optional(),
    project_deadline: z.string().min(1, "Required"),
    project_status: z.enum(["active", "completed", "on_hold"]),
});
type FormData = z.infer<typeof schema>;

const statusBadge: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700",
    completed: "bg-indigo-100 text-indigo-700",
    on_hold: "bg-amber-100 text-amber-700",
};

function ProjectsPage() {
    const { can } = useAuth();
    const [items, setItems] = useState<IProject[]>([]);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [status, setStatus] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<IProject | null>(null);
    const [memberModal, setMemberModal] = useState<IProject | null>(null);
    const [memberEmail, setMemberEmail] = useState("");

    const load = () => {
        setLoading(true);
        api<{ data: any }>("/project", { params: { page, limit, status, search, sortBy, sortOrder } })
            .then((res) => {
                const d: any = res.data;
                const list = Array.isArray(d) ? d : d?.data || [];
                setItems(list);
                setTotalPages(d?.pagination?.totalPages || 1);
            })
            .catch((e) => toast.error(e.message))
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, status, sortBy, sortOrder]);

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
        resolver: zodResolver(schema),
    });

    useEffect(() => {
        if (editing) {
            reset({
                project_name: editing.project_name,
                project_description: editing.project_description || "",
                project_deadline: editing.project_deadline?.slice(0, 10),
                project_status: editing.project_status,
            });
        } else reset({ project_name: "", project_description: "", project_deadline: "", project_status: "active" });
    }, [editing, open, reset]);

    const onSubmit = async (data: FormData) => {
        try {
            if (editing) {
                await api(`/project/${editing._id}`, { method: "PATCH", body: JSON.stringify(data) });
                toast.success("Project updated");
            } else {
                await api("/project", { method: "POST", body: JSON.stringify(data) });
                toast.success("Project created");
            }
            setOpen(false); setEditing(null); load();
        } catch (e: any) { toast.error(e.message); }
    };

    const onDelete = async (id: string) => {
        if (!confirm("Delete this project?")) return;
        try { await api(`/project/${id}`, { method: "DELETE" }); toast.success("Deleted"); load(); }
        catch (e: any) { toast.error(e.message); }
    };

    const onAddMember = async () => {
        if (!memberModal || !memberEmail) return;
        try {
            await api(`/project/add-members/${memberModal._id}`, { method: "POST", body: JSON.stringify({ members: [memberEmail] }) });
            toast.success("Member added");
            setMemberModal(null); setMemberEmail("");
        } catch (e: any) { toast.error(e.message); }
    };

    const input = "w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

    return (
        <AppShell title="Projects" subtitle="Manage all your projects in one place">
            <div className="bg-card border border-border rounded-xl p-4 mb-4 flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (setPage(1), load())}
                        placeholder="Search projects…"
                        className={`${input} pl-9`}
                    />
                </div>
                <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${input} max-w-[180px]`}>
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                </select>
                <select value={`${sortBy}:${sortOrder}`} onChange={(e) => { const [b, o] = e.target.value.split(":"); setSortBy(b); setSortOrder(o as any); }} className={`${input} max-w-[200px]`}>
                    <option value="createdAt:desc">Newest first</option>
                    <option value="createdAt:asc">Oldest first</option>
                    <option value="project_deadline:asc">Deadline ↑</option>
                    <option value="project_deadline:desc">Deadline ↓</option>
                </select>
                {can("project", "create") && (
                    <button onClick={() => { setEditing(null); setOpen(true); }} className="ml-auto flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 text-sm font-medium">
                        <Plus className="w-4 h-4" /> New Project
                    </button>
                )}
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
                            <tr>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Description</th>
                                <th className="px-4 py-3">Deadline</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Members</th>
                                <th className="px-4 py-3">Created By</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Loading…</td></tr>}
                            {!loading && items.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No projects yet.</td></tr>}
                            {items.map((p) => (
                                <tr key={p._id} className="border-t border-border hover:bg-muted/30">
                                    <td className="px-4 py-3 font-medium">{p.project_name}</td>
                                    <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{p.project_description}</td>
                                    <td className="px-4 py-3">{p.project_deadline ? new Date(p.project_deadline).toLocaleDateString() : "—"}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge[p.project_status]}`}>{p.project_status.replace("_", " ")}</span></td>
                                    <td className="px-4 py-3">{p.members?.length || 0}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{typeof p.user_id === "object" ? (p.user_id as IUser)?.user_name : "—"}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            {can("team", "add_member") && (
                                                <button title="Add member" onClick={() => setMemberModal(p)} className="p-1.5 rounded hover:bg-muted"><UserPlus className="w-4 h-4" /></button>
                                            )}
                                            {can("project", "update") && (
                                                <button title="Edit" onClick={() => { setEditing(p); setOpen(true); }} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                                            )}
                                            {can("project", "delete") && (
                                                <button title="Delete" onClick={() => onDelete(p._id)} className="p-1.5 rounded hover:bg-muted text-rose-600"><Trash2 className="w-4 h-4" /></button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm">
                    <span className="text-muted-foreground">Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 border border-border rounded disabled:opacity-40">Prev</button>
                        <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 border border-border rounded disabled:opacity-40">Next</button>
                    </div>
                </div>
            </div>

            <Modal open={open} onClose={() => { setOpen(false); setEditing(null); }} title={editing ? "Edit Project" : "Create Project"}>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Project name</label>
                        <input {...register("project_name")} className={input} />
                        {errors.project_name && <p className="text-xs text-rose-600 mt-1">{errors.project_name.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea {...register("project_description")} rows={3} className={input} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium mb-1">Deadline</label>
                            <input type="date" {...register("project_deadline")} className={input} />
                            {errors.project_deadline && <p className="text-xs text-rose-600 mt-1">{errors.project_deadline.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Status</label>
                            <select {...register("project_status")} className={input}>
                                <option value="active">Active</option>
                                <option value="on_hold">On Hold</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => { setOpen(false); setEditing(null); }} className="px-4 py-2 border border-border rounded-lg text-sm">Cancel</button>
                        <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                            {isSubmitting ? "Saving…" : editing ? "Update" : "Create"}
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal open={!!memberModal} onClose={() => setMemberModal(null)} title="Add Member">
                <div className="space-y-3">
                    <label className="block text-sm font-medium">Member email or ID</label>
                    <input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} className={input} placeholder="user@example.com" />
                    <div className="flex justify-end gap-2">
                        <button onClick={() => setMemberModal(null)} className="px-4 py-2 border border-border rounded-lg text-sm">Cancel</button>
                        <button onClick={onAddMember} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium">Add</button>
                    </div>
                </div>
            </Modal>
        </AppShell>
    );
}