"use client";

import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  openProfileDrawer,
  type ProfileDrawerTab,
} from "@/components/perfil/ProfileDrawer";

interface OpenProfileDrawerButtonProps {
  tab?: ProfileDrawerTab;
  label?: string;
  className?: string;
}

/** Triggers the shared ProfileDrawer from server-rendered dashboard views. */
export function OpenProfileDrawerButton({
  tab = "perfil",
  label = "Mi perfil",
  className,
}: OpenProfileDrawerButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      onClick={() => openProfileDrawer(tab)}
      className={className}
    >
      <Settings className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
