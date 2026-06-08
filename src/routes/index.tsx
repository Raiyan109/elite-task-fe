/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import {
    PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    LineChart, Line, CartesianGrid, Legend,
} from "recharts";
import { CheckCircle2, Clock, AlertTriangle, ListTodo } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { AppShell } from "../components/AppShell";

export const Route = createFileRoute()({
    head: () => ({ meta: [{ title: "Dashboard — TaskFlow" }] }),
    component: Dashboard,
});

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#6366f1", "#06b6d4"];

function safeArray(v: any): any[] {
    if (Array.isArray(v)) return v;
    if (Array.isArray(v?.data)) return v.data;
    return [];
}

function Kpi({ label, value, icon: Icon, color }: any) {
    return (
        <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{label}</span>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
                    <Icon className="w-4 h-4 text-white" />
                </div>
            </div>
            <div className="text-3xl font-semibold">{value ?? "—"}</div>
        </div>
    );
}

function Dashboard() {
    const { user } = useAuth();
    const [kpi, setKpi] = useState<any>({});
    const [byPriority, setByPriority] = useState<any[]>([]);
    const [byStatus, setByStatus] = useState<any[]>([]);
    const [progress, setProgress] = useState<any[]>([]);
    const [productivity, setProductivity] = useState<any[]>([]);
    const [deadlines, setDeadlines] = useState<any[]>([]);
    const [high, setHigh] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        setLoading(true);
        Promise.allSettled([
            api("/dashboard/kpi"),
            api("/dashboard/tasks-by-priority"),
            api("/dashboard/task-status"),
            api("/dashboard/project-progress"),
            api("/dashboard/team-productivity"),
            api("/dashboard/upcoming-deadlines"),
            api("/dashboard/high-priority"),
        ]).then(([k, p, s, pr, prod, d, h]) => {
            if (k.status === "fulfilled") setKpi((k.value as any).data || {});
            if (p.status === "fulfilled") setByPriority(safeArray((p.value as any).data));
            if (s.status === "fulfilled") setByStatus(safeArray((s.value as any).data));
            if (pr.status === "fulfilled") setProgress(safeArray((pr.value as any).data));
            if (prod.status === "fulfilled") setProductivity(safeArray((prod.value as any).data));
            if (d.status === "fulfilled") setDeadlines(safeArray((d.value as any).data));
            if (h.status === "fulfilled") setHigh(safeArray((h.value as any).data));
            setLoading(false);
        });
    }, [user]);

    return (
        <AppShell title="Dashboard" subtitle="Overview of your team's activity">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Kpi label="Total Tasks" value={kpi.totalTasks} icon={ListTodo} color="bg-emerald-500" />
                <Kpi label="Pending Tasks" value={kpi.pendingTasks ?? kpi.todoTasks} icon={Clock} color="bg-amber-500" />
                <Kpi label="Completed" value={kpi.completedTasks} icon={CheckCircle2} color="bg-indigo-500" />
                <Kpi label="Overdue" value={kpi.overdueTasks} icon={AlertTriangle} color="bg-rose-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">Tasks by Priority</h3>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie data={byPriority} dataKey="count" nameKey="_id" outerRadius={90} label>
                                    {byPriority.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">Task Status Distribution</h3>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <BarChart data={byStatus}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="_id" fontSize={12} />
                                <YAxis fontSize={12} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">Project Progress Trend</h3>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <LineChart data={progress}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="_id" fontSize={12} />
                                <YAxis fontSize={12} />
                                <Tooltip />
                                <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} />
                                <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">Team Productivity</h3>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <BarChart data={productivity} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis type="number" fontSize={12} />
                                <YAxis dataKey="user_name" type="category" fontSize={12} width={100} />
                                <Tooltip />
                                <Bar dataKey="completed" fill="#10b981" radius={[0, 6, 6, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">Upcoming Deadlines</h3>
                    <ul className="space-y-2">
                        {deadlines.length === 0 && <li className="text-sm text-muted-foreground">No deadlines.</li>}
                        {deadlines.slice(0, 6).map((t: any) => (
                            <li key={t._id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                                <span className="truncate">{t.task_title}</span>
                                <span className="text-muted-foreground text-xs">{new Date(t.task_dueDate).toLocaleDateString()}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="bg-card border border-border rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-4">High-Priority Tasks</h3>
                    <ul className="space-y-2">
                        {high.length === 0 && <li className="text-sm text-muted-foreground">No high-priority tasks.</li>}
                        {high.slice(0, 6).map((t: any) => (
                            <li key={t._id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                                <span className="truncate">{t.task_title}</span>
                                <span className="px-2 py-0.5 rounded-full text-xs bg-rose-100 text-rose-700">high</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {loading && <p className="text-xs text-muted-foreground mt-4">Loading analytics…</p>}
        </AppShell>
    );
}
