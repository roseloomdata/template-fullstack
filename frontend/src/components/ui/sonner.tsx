import {
  CheckCircleIcon,
  InfoIcon,
  ClockIcon,
  WarningIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import type { CSSProperties } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

// The theme comes from App.tsx (light, dark or system).
const Toaster = (props: ToasterProps) => (
  <Sonner
    position="bottom-right"
    className="toaster group"
    icons={{
      success: (
        <CheckCircleIcon weight="fill" className="size-4 text-success" />
      ),
      info: <InfoIcon className="size-4 text-muted-foreground" />,
      warning: <WarningIcon weight="fill" className="size-4 text-warning" />,
      error: <XCircleIcon weight="fill" className="size-4 text-danger" />,
      loading: <ClockIcon className="size-4 text-muted-foreground" />,
    }}
    style={
      {
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--radius-xl)",
      } as CSSProperties
    }
    toastOptions={{
      classNames: {
        toast: "cn-toast shadow-card",
        actionButton:
          "bg-primary! text-primary-foreground! hover:bg-primary-hover! font-medium!",
      },
    }}
    {...props}
  />
)

export { Toaster }
