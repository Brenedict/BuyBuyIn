// General Imports
import React, { type ReactNode } from "react";

// Types
import { AlignFlexClasses } from "../types/common";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
    bordered?: true | false;
    className?: string;
    removePadding?: boolean;
}

function CardContainer({
    children,
    className,
    isGlass = true,
    dropShadow = true,
    interactive = false,
    onClick,
    ...props
}: {
    children?: ReactNode;
    className?: string;
    isGlass?: boolean;
    dropShadow?: boolean;
    interactive?: boolean;
    onClick?: React.MouseEventHandler<HTMLDivElement>;
}) {
    return (
        <div
            onClick={onClick}
            className={`border border-slate-dark rounded-2xl ${isGlass ? "card-glass-effect" : "bg-off-white"} ${dropShadow ? "card-drop-shadow" : ""} ${interactive ? "ui-surface-transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:hover:translate-y-0" : "ui-surface-transition"} ${className ?? ""} overflow-hidden min-w-0`}
            {...props}
        >
            {children}
        </div>
    );
}

function Header({
    children,
    bordered = false,
    className,
    centerContent = false,
    toggleRightButton = false,
    rightButton,
    ...props
}: CardProps & {
    centerContent?: boolean;
    toggleRightButton?: boolean;
    rightButton?: ReactNode;
}) {
    const defaultClass = `${bordered == true ? "border-b-[0.3px] border-black" : ""} `;

    // Basically, if you provide toggleRightButton (meaning a button), automatically the the button will be on the right side
    // But if you want to center the content, you can set centerContent to true. But this will not work if toggleRightButton is true, because the button will always be on the right side
    const contentAlignmentClass = toggleRightButton
        ? "justify-between"
        : centerContent
          ? AlignFlexClasses.center
          : AlignFlexClasses.left;

    return (
        <div
            className={`${defaultClass} w-full lg:px-6 lg:py-4 px-5 py-3 flex ${contentAlignmentClass} ${className} `}
            {...props}
        >
            {children}
            {toggleRightButton && rightButton}
        </div>
    );
}

function Body({ children, bordered = false, className, removePadding, ...props }: CardProps) {
    const defaultClass = `${bordered == true ? "border-b-[0.3px] border-t-[0.3px] border-black" : ""}`;
    return (
        <div
            className={`${defaultClass} w-full ${removePadding ? "" : "lg:px-6 lg:py-4 px-5 py-3"} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

function Footer({ children, bordered = false, className, ...props }: CardProps) {
    const defaultClass = `${bordered == true ? "border-t-[0.3px] border-black" : ""}`;
    return (
        <div className={`${defaultClass} w-full lg:px-6 lg:py-4 px-5 py-3 ${className}`} {...props}>
            {children}
        </div>
    );
}

export const Card = Object.assign(CardContainer, {
    Header,
    Body,
    Footer,
});
