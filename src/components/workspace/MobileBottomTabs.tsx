import { MessageSquare, FileText, Code2, Rocket, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceTab = "chat" | "text" | "code" | "deploy" | "live";

interface MobileBottomTabsProps {
  active: WorkspaceTab;
  onChange: (tab: WorkspaceTab) => void;
}

const TABS: { id: WorkspaceTab; label: string; icon: typeof MessageSquare }[] = [
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "text", label: "Text", icon: FileText },
  { id: "code", label: "Code", icon: Code2 },
  { id: "deploy", label: "Deploy", icon: Rocket },
  { id: "live", label: "Live", icon: Radio },
];

/**
 * Apple-style mobile bottom tab bar.
 * Hidden on >= md breakpoints. 44px touch targets, liquid-glass surface.
 */
export function MobileBottomTabs({ active, onChange }: MobileBottomTabsProps) {
  return (
    <nav
      className={cn(
        "md:hidden fixed bottom-0 inset-x-0 z-40",
        "border-t border-border/60",
        "bg-background/80 backdrop-blur-2xl supports-[backdrop-filter]:bg-background/60",
        "pb-[env(safe-area-inset-bottom)]"
      )}
      aria-label="Workspace navigation"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? "page" : undefined}
                aria-label={label}
                className={cn(
                  "w-full min-h-[56px] flex flex-col items-center justify-center gap-0.5",
                  "transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground/80"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform",
                    isActive && "scale-110"
                  )}
                  strokeWidth={isActive ? 2.4 : 2}
                />
                <span className="text-[10px] font-medium tracking-tight">
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default MobileBottomTabs;
