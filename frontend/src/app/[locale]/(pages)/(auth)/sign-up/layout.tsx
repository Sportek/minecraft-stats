import { authMetadata } from "@/lib/auth-metadata";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) => authMetadata(params, "signUp");

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
