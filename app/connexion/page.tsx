import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Connexion — FinOptim" };

export default function Page() {
  return (
    <>
      <Nav />
      <main className="auth-wrap">
        <Suspense>
          <AuthForm mode="login" />
        </Suspense>
      </main>
    </>
  );
}
