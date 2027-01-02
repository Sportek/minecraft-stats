import { authMetadata } from "@/lib/auth-metadata";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) => authMetadata(params, "forgotPassword");

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
