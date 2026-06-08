/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken } from "./api";
import type { IRole, IUser, TRoleName } from "./types";

interface AuthState {
    user: IUser | null;
    role: IRole | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    signup: (data: { user_name: string; user_email: string; user_password: string; confirm_password: string }) => Promise<void>;
    logout: () => void;
    hasRole: (...roles: TRoleName[]) => boolean;
    can: (resource: keyof IRole["permissions"], action: string) => boolean;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<IUser | null>(null);
    const [role, setRole] = useState<IRole | null>(null);
    const [token, setTok] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const t = getToken();
        const u = typeof window !== "undefined" ? localStorage.getItem("user") : null;
        const r = typeof window !== "undefined" ? localStorage.getItem("role") : null;
        if (t) setTok(t);
        if (u) try { setUser(JSON.parse(u)); } catch { }
        if (r) try { setRole(JSON.parse(r)); } catch { }
        setLoading(false);
    }, []);

    // const fetchRole = async (roleId: string) => {
    //     try {
    //         // Try common role endpoints; fall back to building a permissive role from name.
    //         // Backend role isn't exposed via public routes in the spec; derive from id mapping if needed.
    //         return null as IRole | null;
    //     } catch {
    //         return null;
    //     }
    // };

    const persist = (u: IUser, r: IRole | null, t: string) => {
        setToken(t);
        setTok(t);
        setUser(u);
        setRole(r);
        localStorage.setItem("user", JSON.stringify(u));
        if (r) localStorage.setItem("role", JSON.stringify(r));
    };

    const buildRoleFromName = (name: TRoleName, id: string): IRole => {
        const all = (v: boolean) => ({ create: v, read: v, update: v, delete: v });
        if (name === "admin")
            return {
                _id: id, name,
                permissions: {
                    project: all(true),
                    task: { ...all(true), assign: true, status_change: true },
                    team: { add_member: true, view_members: true },
                    dashboard: { view: true },
                    activity_log: { view: true },
                },
            };
        if (name === "project_manager")
            return {
                _id: id, name,
                permissions: {
                    project: all(true),
                    task: { ...all(true), assign: true, status_change: true },
                    team: { add_member: true, view_members: true },
                    dashboard: { view: true },
                    activity_log: { view: true },
                },
            };
        return {
            _id: id, name,
            permissions: {
                project: { create: false, read: true, update: false, delete: false },
                task: { create: false, read: true, update: false, delete: false, assign: false, status_change: true },
                team: { add_member: false, view_members: true },
                dashboard: { view: true },
                activity_log: { view: false },
            },
        };
    };

    const inferRoleName = (u: IUser): TRoleName => {
        if (typeof u.roleId !== "string" && u.roleId?.name) return u.roleId.name;
        const email = (u.user_email || "").toLowerCase();
        if (email.includes("admin")) return "admin";
        if (email.includes("manager") || email.includes("project")) return "project_manager";
        return "team_member";
    };

    const login: AuthState["login"] = async (email, password) => {
        const res = await api<{ data: { user: IUser; accessToken: string } }>(
            "/auth/login",
            { method: "POST", body: JSON.stringify({ user_email: email, user_password: password }) },
        );
        const u = res.data.user;
        const t = res.data.accessToken;
        const roleName = inferRoleName(u);
        const roleId = typeof u.roleId === "string" ? u.roleId : u.roleId?._id || "";
        const r = typeof u.roleId !== "string" && u.roleId?.permissions ? (u.roleId as IRole) : buildRoleFromName(roleName, roleId);
        persist(u, r, t);
    };

    const signup: AuthState["signup"] = async (data) => {
        await api("/auth/signup", { method: "POST", body: JSON.stringify(data) });
        await login(data.user_email, data.user_password);
    };

    const logout = () => {
        setToken(null);
        setTok(null);
        setUser(null);
        setRole(null);
        localStorage.removeItem("user");
        localStorage.removeItem("role");
    };

    const hasRole = (...roles: TRoleName[]) => !!role && roles.includes(role.name);
    const can = (resource: keyof IRole["permissions"], action: string) => {
        if (!role) return false;
        const r = (role.permissions as any)[resource];
        return !!r?.[action];
    };

    return React.createElement(
        AuthCtx.Provider,
        { value: { user, role, token, loading, login, signup, logout, hasRole, can } },
        children,
    );
}

export function useAuth() {
    const ctx = useContext(AuthCtx);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}