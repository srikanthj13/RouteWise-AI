import { Bookmark, LogIn, LogOut, Settings, UserRound } from "lucide-react";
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
  const { user, isAuthenticated, logout } = useAuth();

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
          "rounded-xl cursor-pointer",
          placement === "sidebar" && "text-muted-foreground hover:text-foreground",
          className
        )}
      >
        <UserRound aria-hidden="true" className="size-5" strokeWidth={1.8} />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={placement === "sidebar" ? "right" : "bottom"}
        align="end"
        sideOffset={8}
        className="w-52 border-sidebar-border bg-sidebar/95 backdrop-blur-xl"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {isAuthenticated ? (
              <div>
                <p className="truncate text-xs font-bold text-foreground">
                  {user?.name || "Traveler"}
                </p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  {user?.email || "Authenticated"}
                </p>
              </div>
            ) : (
              "Traveler Account"
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/saved-trips")}>
            <Bookmark className="size-4 shrink-0" />
            Saved Trips
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/account")}>
            <Settings className="size-4 shrink-0" />
            Account Settings
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {isAuthenticated ? (
          <DropdownMenuItem
            variant="destructive"
            onClick={async () => {
              await logout();
              navigate("/");
            }}
          >
            <LogOut className="size-4 shrink-0" />
            Sign out
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => navigate("/login")}>
            <LogIn className="size-4 shrink-0" />
            Sign in
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
