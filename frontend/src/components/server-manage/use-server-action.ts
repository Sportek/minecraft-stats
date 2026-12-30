import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { useState } from "react";

export function useServerAction() {
  const { getToken } = useAuth();
  const { toast } = useToast();
  const [isBusy, setBusy] = useState(false);

  const run = async (action: (token: string) => Promise<unknown>, done: string, failed: string) => {
    setBusy(true);
    try {
      await action(getToken() ?? "");
      toast({ title: done, variant: "success" });
      return true;
    } catch (error) {
      toast({ title: failed, description: error instanceof Error ? error.message : undefined, variant: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { isBusy, run };
}
