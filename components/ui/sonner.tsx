"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"
import { Icon } from "@/components/ui/icon"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <Icon icon="mingcute:check-circle-fill" className="h-4 w-4" />,
        info: <Icon icon="mingcute:information-fill" className="h-4 w-4" />,
        warning: <Icon icon="mingcute:warning-fill" className="h-4 w-4" />,
        error: <Icon icon="mingcute:close-circle-fill" className="h-4 w-4" />,
        loading: <Icon icon="mingcute:loading-fill" className="h-4 w-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
