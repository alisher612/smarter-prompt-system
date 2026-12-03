import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import GuestGuard from "@/components/auth/GuestGuard";

export const metadata = {
  title: "Sign In | Smarter Prompt System",
  description: "Sign in to your Smarter Prompt System account.",
};

export default function LoginPage() {
  return (
    <GuestGuard>
      <AuthLayout>
        <LoginForm />
      </AuthLayout>
    </GuestGuard>
  );
}