/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import type { IUser } from "../lib/types";
import { AppShell } from "../components/AppShell";

export default function Users() {
    const { role } = useAuth();
    const nav = useNavigate();
    useEffect(() => { document.title = "Users — TaskFlow"; }, []);
    useEffect(() => { if (role && role.name !== "admin") nav("/"); }, [role, nav]);

    const { data, isLoading } = useQuery({
        queryKey: ["users"],
        queryFn: () => api<{ data: any }>("/user"),
        enabled: role?.name === "admin",
        retry: false,
    });
    const users: IUser[] = (() => {
        const d: any = data?.data;
        return Array.isArray(d) ? d : d?.data || [];
    })();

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
                        {isLoading && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading…</td></tr>}
                        {!isLoading && users.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No users available.</td></tr>}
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