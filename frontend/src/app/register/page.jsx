import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";
import GuestGuard from "@/components/auth/GuestGuard";

export const metadata = {
  title: "Create Account | Smarter Prompt System",
  description: "Create your Smarter Prompt System account.",
};

export default function RegisterPage() {
  return (
    <GuestGuard>
      <AuthLayout>
        <RegisterForm />
      </AuthLayout>
    </GuestGuard>
  );
}