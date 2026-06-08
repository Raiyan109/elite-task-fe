/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { AppShell } from "../components/AppShell";
import type { IUser } from "../lib/types";

export const Route = createFileRoute()({
    head: () => ({ meta: [{ title: "Users — TaskFlow" }] }),
    component: UsersPage,
});

function UsersPage() {
    const { role } = useAuth();
    const nav = useNavigate();
    const [users, setUsers] = useState<IUser[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (role && role.name !== "admin") { nav({ to: "/" }); return; }
        api<{ data: any }>("/user")
            .then((r) => { const d: any = r.data; setUsers(Array.isArray(d) ? d : d?.data || []); })
            .catch((e) => toast.error(e.message))
            .finally(() => setLoading(false));
    }, [role, nav]);

    return (
        <AppShell title="Users & Roles" subtitle="Manage team members and their permissions">
            <div className="bg-card border border-border rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
                        <tr>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading…</td></tr>}
                        {!loading && users.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No users available (endpoint may be restricted).</td></tr>}
                        {users.map((u) => {
                            const roleName = typeof u.roleId === "object" ? u.roleId?.name : "—";
                            return (
                                <tr key={u._id} className="border-t border-border">
                                    <td className="px-4 py-3 font-medium">{u.user_name}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{u.user_email}</td>
                                    <td className="px-4 py-3"><span className="px-2 py-1 rounded-full text-xs bg-emerald-100 text-emerald-700">{roleName}</span></td>
                                    <td className="px-4 py-3">{u.user_status || "active"}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </AppShell>
    );
}