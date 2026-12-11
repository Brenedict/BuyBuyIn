// Components
import { Text } from "../Text";

// Types
import type { ReactNode } from "react";

// Presentational section wrapper for popup form bodies: crimson section label
// with an optional decorative icon and a fading divider above grouped fields.
export function PopupSection({
    title,
    icon,
    children,
    className,
}: {
    title: string;
    icon?: ReactNode;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <div className={`flex flex-col gap-3 ${className ?? ""}`}>
            <div className="flex items-center gap-2">
                {icon}
                <Text size="small" weight="bold" variant="crimson">
                    {title}
                </Text>
                <span aria-hidden className="h-px flex-1 bg-crimson/20" />
            </div>
            {children}
        </div>
    );
}
