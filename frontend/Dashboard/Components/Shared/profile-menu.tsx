import { Bookmark, Lock, Settings, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function ProfileMenu({
  placement,
  className,
}: {
  placement: "sidebar" | "topbar";
  className?: string;
}) {
  const navigate = useNavigate();
  const { user, avatarUrl, lockProfile } = useAuth();
  const displayName = user?.display_name || user?.name || "Local Profile";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open profile menu"
        title="Profile & Trips"
        className={cn(
          buttonVariants({
            variant: placement === "topbar" ? "secondary" : "ghost",
            size: "icon-lg",
          }),
          "rounded-xl cursor-pointer overflow-hidden",
          placement === "sidebar" && "text-muted-foreground hover:text-foreground",
          className
        )}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="size-6 rounded-full object-cover"
          />
        ) : (
          <UserRound aria-hidden="true" className="size-5" strokeWidth={1.8} />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={placement === "sidebar" ? "right" : "bottom"}
        align="end"
        sideOffset={8}
        className="w-56 border-sidebar-border bg-sidebar/95 backdrop-blur-xl"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div>
              <p className="truncate text-xs font-bold text-foreground">
                {displayName}
              </p>
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                Encrypted Local Profile
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/saved-trips")}>
            <Bookmark className="size-4 shrink-0" />
            Saved Trips
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/profile")}>
            <Settings className="size-4 shrink-0" />
            Profile Settings
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await lockProfile();
          }}
        >
          <Lock className="size-4 shrink-0" />
          Lock & Switch Profile
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
