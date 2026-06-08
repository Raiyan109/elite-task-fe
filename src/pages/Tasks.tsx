/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, UserPlus, Search, Eye } from "lucide-react";
import { useAuth } from "../lib/auth";
import type { IProject, ITask, IUser } from "../lib/types";
import { api } from "../lib/api";
import { AppShell } from "../components/AppShell";
import { Modal } from "../components/Modal";

const schema = z.object({
    task_title: z.string().min(2, "Required"),
    task_description: z.string().min(1, "Required"),
    project_id: z.string().min(1, "Required"),
    task_dueDate: z.string().min(1, "Required"),
    task_priority: z.enum(["high", "medium", "low"]),
    task_status: z.enum(["todo", "in_progress", "completed"]),
    assignedMembers: z.array(z.string()),
});
type FormData = z.infer<typeof schema>;

const prio: Record<string, string> = {
    high: "bg-rose-100 text-rose-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-emerald-100 text-emerald-700",
};
const statusBadge: Record<string, string> = {
    todo: "bg-slate-100 text-slate-700",
    in_progress: "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
};

export default function Tasks() {
    const { can, user: me } = useAuth();
    const qc = useQueryClient();
    useEffect(() => { document.title = "Tasks — TaskFlow"; }, []);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [status, setStatus] = useState("");
    const [priority, setPriority] = useState("");
    const [search, setSearch] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [member, setMember] = useState("");
    const [sortBy, setSortBy] = useState("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<ITask | null>(null);
    const [viewing, setViewing] = useState<ITask | null>(null);
    const [assignModal, setAssignModal] = useState<ITask | null>(null);
    const [assignSel, setAssignSel] = useState<string[]>([]);

    const params = { page, limit, status, priority, search, sortBy, sortOrder, assignedMembers: member };
    const { data, isLoading } = useQuery({
        queryKey: ["tasks", params],
        queryFn: () => api<{ data: any }>("/task", { params }),
    });
    const items: ITask[] = (() => {
        const d: any = data?.data;
        return Array.isArray(d) ? d : d?.data || [];
    })();
    const totalPages = (data?.data as any)?.pagination?.totalPages || 1;

    const { data: projectsData } = useQuery({
        queryKey: ["projects", "all"],
        queryFn: () => api<{ data: any }>("/project", { params: { limit: 100 } }),
    });
    const projects: IProject[] = (() => {
        const d: any = projectsData?.data;
        return Array.isArray(d) ? d : d?.data || [];
    })();

    const { data: usersData } = useQuery({
        queryKey: ["users"],
        queryFn: () => api<{ data: any }>("/user"),
        retry: false,
    });
    const users: IUser[] = (() => {
        const d: any = usersData?.data;
        return Array.isArray(d) ? d : d?.data || [];
    })();

    const invalidate = () => qc.invalidateQueries({ queryKey: ["tasks"] });

    const saveMut = useMutation({
        mutationFn: (payload: FormData & { _id?: string }) => {
            const body = { ...payload, user_id: me?._id };
            delete (body as any)._id;
            return payload._id
                ? api(`/task/${payload._id}`, { method: "PATCH", body: JSON.stringify(body) })
                : api("/task", { method: "POST", body: JSON.stringify(body) });
        },
        onSuccess: () => { toast.success("Saved"); setOpen(false); setEditing(null); invalidate(); },
        onError: (e: any) => toast.error(e.message),
    });

    const deleteMut = useMutation({
        mutationFn: (id: string) => api(`/task/${id}`, { method: "DELETE" }),
        onSuccess: () => { toast.success("Deleted"); invalidate(); },
        onError: (e: any) => toast.error(e.message),
    });

    const assignMut = useMutation({
        mutationFn: ({ id, members }: { id: string; members: string[] }) =>
            api(`/task/assign-members/${id}`, { method: "POST", body: JSON.stringify({ members }) }),
        onSuccess: () => { toast.success("Members assigned"); setAssignModal(null); setAssignSel([]); invalidate(); },
        onError: (e: any) => toast.error(e.message),
    });

    const statusMut = useMutation({
        mutationFn: ({ id, task_status }: { id: string; task_status: string }) =>
            api(`/task/${id}`, { method: "PATCH", body: JSON.stringify({ task_status }) }),
        onSuccess: () => { toast.success("Status updated"); invalidate(); },
        onError: (e: any) => toast.error(e.message),
    });

    const { register, handleSubmit, reset, formState: { errors }, setValue, watch } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { assignedMembers: [] },
    });

    useEffect(() => {
        if (editing) {
            reset({
                task_title: editing.task_title,
                task_description: editing.task_description,
                project_id: typeof editing.project_id === "string" ? editing.project_id : editing.project_id?._id,
                task_dueDate: editing.task_dueDate?.slice(0, 10),
                task_priority: editing.task_priority,
                task_status: editing.task_status,
                assignedMembers: editing.assignedMembers?.map((m: any) => typeof m === "string" ? m : m._id) || [],
            });
        } else reset({ task_title: "", task_description: "", project_id: "", task_dueDate: "", task_priority: "medium", task_status: "todo", assignedMembers: [] });
    }, [editing, open, reset]);

    const selectedMembers = watch("assignedMembers") || [];

    const onSubmit = (data: FormData) => saveMut.mutate(editing ? { ...data, _id: editing._id } : data);

    const input = "w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

    return (
        <AppShell title="Tasks" subtitle="Track and organize all your team's tasks">
            <div className="bg-card border border-border rounded-xl p-4 mb-4 flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (setPage(1), setSearch(searchInput))} placeholder="Search tasks… (Enter)" className={`${input} pl-9`} />
                </div>
                <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${input} max-w-[160px]`}>
                    <option value="">All status</option>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>
                <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className={`${input} max-w-[160px]`}>
                    <option value="">All priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
                {users.length > 0 && (
                    <select value={member} onChange={(e) => { setMember(e.target.value); setPage(1); }} className={`${input} max-w-[180px]`}>
                        <option value="">All members</option>
                        {users.map((u) => <option key={u._id} value={u._id}>{u.user_name}</option>)}
                    </select>
                )}
                <select value={`${sortBy}:${sortOrder}`} onChange={(e) => { const [b, o] = e.target.value.split(":"); setSortBy(b); setSortOrder(o as any); }} className={`${input} max-w-[200px]`}>
                    <option value="createdAt:desc">Newest first</option>
                    <option value="createdAt:asc">Oldest first</option>
                    <option value="task_dueDate:asc">Due date ↑</option>
                    <option value="task_dueDate:desc">Due date ↓</option>
                    <option value="task_priority:desc">Priority ↓</option>
                    <option value="updatedAt:desc">Recently updated</option>
                </select>
                <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className={`${input} max-w-[100px]`}>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                </select>
                {can("task", "create") && (
                    <button onClick={() => { setEditing(null); setOpen(true); }} className="ml-auto flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 text-sm font-medium">
                        <Plus className="w-4 h-4" /> New Task
                    </button>
                )}
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
                            <tr>
                                <th className="px-4 py-3">Title</th>
                                <th className="px-4 py-3">Project</th>
                                <th className="px-4 py-3">Assignees</th>
                                <th className="px-4 py-3">Due</th>
                                <th className="px-4 py-3">Priority</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Loading…</td></tr>}
                            {!isLoading && items.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No tasks found.</td></tr>}
                            {items.map((t) => (
                                <tr key={t._id} className="border-t border-border hover:bg-muted/30">
                                    <td className="px-4 py-3">
                                        <div className="font-medium">{t.task_title}</div>
                                        <div className="text-xs text-muted-foreground max-w-xs truncate">{t.task_description}</div>
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{typeof t.project_id === "object" ? t.project_id?.project_name : "—"}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex -space-x-2">
                                            {(t.assignedMembers || []).slice(0, 3).map((m: any) => (
                                                <div key={m._id || m} title={m.user_name} className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 border-2 border-card flex items-center justify-center text-xs font-medium">
                                                    {(m.user_name || "?").charAt(0).toUpperCase()}
                                                </div>
                                            ))}
                                            {(t.assignedMembers?.length || 0) > 3 && <div className="w-7 h-7 rounded-full bg-muted border-2 border-card flex items-center justify-center text-xs">+{t.assignedMembers.length - 3}</div>}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">{new Date(t.task_dueDate).toLocaleDateString()}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${prio[t.task_priority]}`}>{t.task_priority}</span></td>
                                    <td className="px-4 py-3">
                                        {can("task", "status_change") ? (
                                            <select value={t.task_status} onChange={(e) => statusMut.mutate({ id: t._id, task_status: e.target.value })} className={`px-2 py-1 rounded-full text-xs font-medium border-0 ${statusBadge[t.task_status]}`}>
                                                <option value="todo">todo</option>
                                                <option value="in_progress">in progress</option>
                                                <option value="completed">completed</option>
                                            </select>
                                        ) : (
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge[t.task_status]}`}>{t.task_status.replace("_", " ")}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <button title="View" onClick={() => setViewing(t)} className="p-1.5 rounded hover:bg-muted"><Eye className="w-4 h-4" /></button>
                                            {can("task", "assign") && (
                                                <button title="Assign" onClick={() => { setAssignModal(t); setAssignSel(t.assignedMembers?.map((m: any) => m._id || m) || []); }} className="p-1.5 rounded hover:bg-muted"><UserPlus className="w-4 h-4" /></button>
                                            )}
                                            {can("task", "update") && (
                                                <button title="Edit" onClick={() => { setEditing(t); setOpen(true); }} className="p-1.5 rounded hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                                            )}
                                            {can("task", "delete") && (
                                                <button title="Delete" onClick={() => { if (confirm("Delete this task?")) deleteMut.mutate(t._id); }} className="p-1.5 rounded hover:bg-muted text-rose-600"><Trash2 className="w-4 h-4" /></button>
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

            <Modal open={open} onClose={() => { setOpen(false); setEditing(null); }} title={editing ? "Edit Task" : "Create Task"}>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Title</label>
                        <input {...register("task_title")} className={input} />
                        {errors.task_title && <p className="text-xs text-rose-600 mt-1">{errors.task_title.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea {...register("task_description")} rows={3} className={input} />
                        {errors.task_description && <p className="text-xs text-rose-600 mt-1">{errors.task_description.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Project</label>
                        <select {...register("project_id")} className={input}>
                            <option value="">Select project</option>
                            {projects.map((p) => <option key={p._id} value={p._id}>{p.project_name}</option>)}
                        </select>
                        {errors.project_id && <p className="text-xs text-rose-600 mt-1">{errors.project_id.message}</p>}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className="block text-sm font-medium mb-1">Due date</label>
                            <input type="date" {...register("task_dueDate")} className={input} />
                            {errors.task_dueDate && <p className="text-xs text-rose-600 mt-1">{errors.task_dueDate.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Priority</label>
                            <select {...register("task_priority")} className={input}>
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Status</label>
                            <select {...register("task_status")} className={input}>
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Progress</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                    </div>
                    {users.length > 0 && (
                        <div>
                            <label className="block text-sm font-medium mb-1">Assigned Members</label>
                            <div className="border border-border rounded-lg p-2 max-h-40 overflow-auto space-y-1">
                                {users.map((u) => {
                                    const checked = selectedMembers.includes(u._id);
                                    return (
                                        <label key={u._id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted text-sm cursor-pointer">
                                            <input type="checkbox" checked={checked} onChange={(e) => {
                                                const next = e.target.checked ? [...selectedMembers, u._id] : selectedMembers.filter((id) => id !== u._id);
                                                setValue("assignedMembers", next);
                                            }} />
                                            {u.user_name} <span className="text-xs text-muted-foreground">({u.user_email})</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => { setOpen(false); setEditing(null); }} className="px-4 py-2 border border-border rounded-lg text-sm">Cancel</button>
                        <button type="submit" disabled={saveMut.isPending} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                            {saveMut.isPending ? "Saving…" : editing ? "Update" : "Create"}
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.task_title || "Task"}>
                {viewing && (
                    <div className="space-y-3 text-sm">
                        <div><span className="text-muted-foreground">Description: </span>{viewing.task_description}</div>
                        <div><span className="text-muted-foreground">Project: </span>{typeof viewing.project_id === "object" ? viewing.project_id?.project_name : "—"}</div>
                        <div><span className="text-muted-foreground">Due: </span>{new Date(viewing.task_dueDate).toLocaleDateString()}</div>
                        <div className="flex gap-2 items-center"><span className="text-muted-foreground">Priority: </span><span className={`px-2 py-0.5 rounded-full text-xs ${prio[viewing.task_priority]}`}>{viewing.task_priority}</span></div>
                        <div className="flex gap-2 items-center"><span className="text-muted-foreground">Status: </span><span className={`px-2 py-0.5 rounded-full text-xs ${statusBadge[viewing.task_status]}`}>{viewing.task_status}</span></div>
                        <div><span className="text-muted-foreground">Assigned: </span>{(viewing.assignedMembers as any[])?.map((m: any) => m.user_name || m).join(", ") || "None"}</div>
                    </div>
                )}
            </Modal>

            <Modal open={!!assignModal} onClose={() => setAssignModal(null)} title="Assign Members">
                <div className="space-y-3">
                    {users.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No user list available. Provide member IDs:</p>
                    ) : (
                        <div className="border border-border rounded-lg p-2 max-h-60 overflow-auto space-y-1">
                            {users.map((u) => {
                                const checked = assignSel.includes(u._id);
                                return (
                                    <label key={u._id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted text-sm cursor-pointer">
                                        <input type="checkbox" checked={checked} onChange={(e) => {
                                            setAssignSel(e.target.checked ? [...assignSel, u._id] : assignSel.filter((id) => id !== u._id));
                                        }} />
                                        {u.user_name} <span className="text-xs text-muted-foreground">({u.user_email})</span>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                    {users.length === 0 && (
                        <input className={input} placeholder="Comma-separated user IDs" onChange={(e) => setAssignSel(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
                    )}
                    <div className="flex justify-end gap-2">
                        <button onClick={() => setAssignModal(null)} className="px-4 py-2 border border-border rounded-lg text-sm">Cancel</button>
                        <button onClick={() => assignModal && assignMut.mutate({ id: assignModal._id, members: assignSel })} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium">Assign</button>
                    </div>
                </div>
            </Modal>
        </AppShell>
    );
}