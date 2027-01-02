import { BRAND_LOGO } from "@/lib/brand";
import Image from "next/image";
import { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Shared shell for the authentication screens: the mark and title above a panel. */
const AuthCard = ({ title, subtitle, children }: AuthCardProps) => {
  return (
    <>
      <div className="mb-5 flex flex-col items-center text-center">
        <Image src={BRAND_LOGO} alt="" width={64} height={64} priority />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
      </div>

      <div className="sm:rounded-lg sm:border sm:border-line sm:bg-tile sm:p-6">{children}</div>
    </>
  );
};

export default AuthCard;
