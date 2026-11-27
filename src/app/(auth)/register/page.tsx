import { Suspense } from "react";
import { RegisterForm } from "@/components/auth";

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
