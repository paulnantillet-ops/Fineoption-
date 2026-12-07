import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Inscription — FinOptim" };

export default function Page() {
  return (
    <>
      <Nav />
      <main className="auth-wrap">
        <Suspense>
          <AuthForm mode="register" />
        </Suspense>
      </main>
    </>
  );
}
