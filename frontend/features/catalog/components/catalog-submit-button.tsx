"use client";

import { Loader2Icon } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

type CatalogSubmitButtonProps = {
  idleLabel: string;
  pendingLabel: string;
};

export function CatalogSubmitButton({
  idleLabel,
  pendingLabel,
}: CatalogSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending}
      className="min-h-10 w-full sm:min-h-9"
    >
      {pending && <Loader2Icon className="size-4 animate-spin" />}
      {pending ? pendingLabel : idleLabel}
    </Button>
  );
}
