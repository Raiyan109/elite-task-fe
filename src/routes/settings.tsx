/* eslint-disable react-refresh/only-export-components */
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "../lib/auth";
import { AppShell } from "../components/AppShell";

export const Route = createFileRoute()({
    head: () => ({ meta: [{ title: "Settings — TaskFlow" }] }),
    component: SettingsPage,
});

function SettingsPage() {
    const { user, role } = useAuth();
    const input = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";
    return (
        <AppShell title="Settings" subtitle="Your profile and preferences">
            <div className="max-w-2xl space-y-6">
                <div className="bg-card border border-border rounded-xl p-6">
                    <h2 className="font-semibold mb-4">Profile</h2>
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl font-semibold">
                            {user?.user_name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="font-medium">{user?.user_name}</div>
                            <div className="text-sm text-muted-foreground">{user?.user_email}</div>
                            <div className="text-xs text-muted-foreground mt-1">Role: {role?.name?.replace("_", " ")}</div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium mb-1">Name</label>
                            <input value={user?.user_name || ""} disabled className={input} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Email</label>
                            <input value={user?.user_email || ""} disabled className={input} />
                        </div>
                    </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                    <h2 className="font-semibold mb-2">Permissions</h2>
                    <pre className="text-xs bg-muted rounded p-3 overflow-auto">{JSON.stringify(role?.permissions, null, 2)}</pre>
                </div>
            </div>
        </AppShell>
    );
}