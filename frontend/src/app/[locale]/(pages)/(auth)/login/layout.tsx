import { authMetadata } from "@/lib/auth-metadata";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) => authMetadata(params, "login");

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
