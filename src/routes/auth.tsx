import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CakeSlice } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { AppNav } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({ meta: [{ title: "Вход — CakeCraft" }] }),
});

function AuthPage() {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (userId) void navigate({ to: "/", replace: true });
  }, [userId, navigate]);

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
        <div className="text-center">
          <CakeSlice className="mx-auto h-10 w-10 text-rose" />
          <h1 className="mt-3 font-display text-3xl font-bold">CakeCraft</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Маркетплейс авторских тортов: заказчики создают десерты, кондитеры берут заказы.
          </p>
        </div>

        <Card>
          <Tabs defaultValue="signin">
            <CardHeader className="pb-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Вход</TabsTrigger>
                <TabsTrigger value="signup">Регистрация</TabsTrigger>
              </TabsList>
            </CardHeader>
            <TabsContent value="signin">
              <CardContent>
                <SignInForm />
              </CardContent>
            </TabsContent>
            <TabsContent value="signup">
              <CardContent>
                <SignUpForm />
              </CardContent>
            </TabsContent>
          </Tabs>
        </Card>
      </main>
    </div>
  );
}

function useSubmitAction() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return async (error: unknown) => {
    if (error) throw error;
    await queryClient.invalidateQueries();
    void navigate({ to: "/" });
  };
}

function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submitAction = useSubmitAction();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    supabase.auth
      .signInWithPassword({ email, password })
      .then(submitAction)
      .catch((err: { message?: string }) => {
        toast.error(
          err?.message?.includes("Invalid login")
            ? "Неверная почта или пароль."
            : "Не удалось войти. Попробуйте ещё раз.",
        );
      })
      .finally(() => setBusy(false));
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <CardDescription>Войдите, чтобы создавать заказы и обсуждать их в чате.</CardDescription>
      <div className="space-y-2">
        <Label htmlFor="signin-email">Почта</Label>
        <Input id="signin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signin-password">Пароль</Label>
        <Input
          id="signin-password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Входим…" : "Войти"}
      </Button>
    </form>
  );
}

function SignUpForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submitAction = useSubmitAction();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    supabase.auth
      .signUp({
        email,
        password,
        options: { data: { full_name: name.trim() || undefined } },
      })
      .then(submitAction)
      .catch((err: { message?: string }) => {
        toast.error(
          err?.message?.includes("already registered")
            ? "Этот адрес уже зарегистрирован — попробуйте войти."
            : "Не удалось создать аккаунт. Попробуйте ещё раз.",
        );
      })
      .finally(() => setBusy(false));
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <CardDescription>Создайте аккаунт: заказы и чаты привязываются к нему.</CardDescription>
      <div className="space-y-2">
        <Label htmlFor="signup-name">Имя</Label>
        <Input id="signup-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-email">Почта</Label>
        <Input id="signup-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-password">Пароль</Label>
        <Input
          id="signup-password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Создаём аккаунт…" : "Зарегистрироваться"}
      </Button>
    </form>
  );
}
