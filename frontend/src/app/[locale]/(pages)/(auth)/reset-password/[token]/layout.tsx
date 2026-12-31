import { authMetadata } from "@/lib/auth-metadata";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) => authMetadata(params, "resetPassword");

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
