/* eslint-disable react-refresh/only-export-components */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";

export const Route = createFileRoute()({
    head: () => ({ meta: [{ title: "Sign up — TaskFlow" }] }),
    component: SignupPage,
});

const schema = z.object({
    user_name: z.string().min(2, "Name required"),
    user_email: z.string().email("Invalid email"),
    user_password: z.string().min(6, "Min 6 characters"),
    confirm_password: z.string().min(6, "Confirm password"),
}).refine((d) => d.user_password === d.confirm_password, {
    path: ["confirm_password"], message: "Passwords don't match",
});
type FormData = z.infer<typeof schema>;

function SignupPage() {
    const { signup } = useAuth();
    const nav = useNavigate();
    const [loading, setLoading] = useState(false);
    const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

    const onSubmit = async (data: FormData) => {
        setLoading(true);
        try {
            await signup(data);
            toast.success("Account created!");
            nav({ to: "/" });
        } catch (e: any) {
            toast.error(e.message);
        } finally { setLoading(false); }
    };

    const input = "w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500";

    return (
        <div className="min-h-screen flex items-center justify-center bg-muted px-4 py-8">
            <div className="w-full max-w-md bg-card border border-border rounded-2xl p-8">
                <div className="flex items-center gap-2 mb-6">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold">T</div>
                    <span className="font-semibold text-xl">TaskFlow</span>
                </div>
                <h1 className="text-2xl font-semibold mb-1">Create your account</h1>
                <p className="text-sm text-muted-foreground mb-6">Start managing projects in minutes.</p>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Full name</label>
                        <input {...register("user_name")} className={input} />
                        {errors.user_name && <p className="text-xs text-rose-600 mt-1">{errors.user_name.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input type="email" {...register("user_email")} className={input} />
                        {errors.user_email && <p className="text-xs text-rose-600 mt-1">{errors.user_email.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Password</label>
                        <input type="password" {...register("user_password")} className={input} />
                        {errors.user_password && <p className="text-xs text-rose-600 mt-1">{errors.user_password.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Confirm password</label>
                        <input type="password" {...register("confirm_password")} className={input} />
                        {errors.confirm_password && <p className="text-xs text-rose-600 mt-1">{errors.confirm_password.message}</p>}
                    </div>
                    <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-emerald-500 text-white font-medium hover:bg-emerald-600 disabled:opacity-60">
                        {loading ? "Creating…" : "Create account"}
                    </button>
                </form>
                <p className="text-sm text-muted-foreground mt-6 text-center">
                    Already have an account? <Link to="/login" className="text-emerald-600 font-medium">Sign in</Link>
                </p>
            </div>
        </div>
    );
}