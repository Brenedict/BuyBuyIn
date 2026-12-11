// General Imports
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Components
import { Card } from "./Card";
import { Text } from "./Text";
import { Button } from "./Button";

// Hooks
import useNavigatePage from "../hooks/useNavigatePage";
import { useIsLoading } from "../context/LoadingContext";

type PopUpSize = "sm" | "md" | "lg";

type PopUpProps = {
    className?: string;
    bodyClassName?: string;
    title?: string;
    subtitle?: ReactNode;
    children?: ReactNode;
    size?: PopUpSize;
    handleCloseProp?: () => void;
    fill?: boolean;
    disableBackdropBlur?: boolean;
};

const PopUpWidthClasses: Record<PopUpSize, string> = {
    sm: "max-w-[400px]",
    md: "max-w-[560px]",
    lg: "max-w-[720px]",
};

const CLOSE_DURATION_MS = 260;

export function PopUp({
    className,
    bodyClassName,
    title = "Add a title",
    subtitle,
    children = "Insert Body",
    size = "md",
    handleCloseProp,
    fill = false,
    disableBackdropBlur = false,
}: PopUpProps) {
    // Used for redirecting
    const navigate = useNavigatePage();
    const isLoading = useIsLoading();
    const [isClosing, setIsClosing] = useState(false);
    const closingRef = useRef(false);
    const closeTimeoutRef = useRef<number | null>(null);

    // Default close: go up one level, exiting the popup.
    // handleCloseProp is only really necessary when it is provided (meaning you want to navigate somewhere specific or trigger a state)
    const doClose = () => (handleCloseProp ? handleCloseProp() : navigate());

    // Keep latest close action without retriggering listeners.
    const doCloseRef = useRef(doClose);

    useEffect(() => {
        doCloseRef.current = doClose;
    });

    const requestClose = () => {
        if (closingRef.current) return;
        closingRef.current = true;

        const prefersReducedMotion =
            typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

        if (prefersReducedMotion) {
            doCloseRef.current();
            return;
        }

        setIsClosing(true);
        closeTimeoutRef.current = window.setTimeout(() => {
            doCloseRef.current();
        }, CLOSE_DURATION_MS);
    };

    const requestCloseRef = useRef(requestClose);

    useEffect(() => {
        requestCloseRef.current = requestClose;
    });

    useEffect(() => {
        return () => {
            if (closeTimeoutRef.current !== null) {
                window.clearTimeout(closeTimeoutRef.current);
            }
        };
    }, []);

    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const modal = modalRef.current;
        if (!modal || (document.activeElement && modal.contains(document.activeElement))) return;

        const initialFocusTarget = modal.querySelector<HTMLElement>(
            "[autofocus], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]):not([aria-label='Close'])"
        );
        initialFocusTarget?.focus();
    }, []);

    const [position, setPosition] = useState({
        x: 0,
        y: 0,
    });

    const [dragging, setDragging] = useState(false);

    const [offset, setOffset] = useState({
        x: 0,
        y: 0,
    });

    useEffect(() => {
        const handleEscapeKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                requestCloseRef.current();
                return;
            }

            if (e.key === "Backspace") {
                const target = e.target;
                const isEditable =
                    target instanceof HTMLElement &&
                    (target.isContentEditable ||
                        target instanceof HTMLTextAreaElement ||
                        target instanceof HTMLSelectElement ||
                        (target instanceof HTMLInputElement &&
                            !["button", "checkbox", "radio", "submit", "reset"].includes(target.type)));

                if (!isEditable) {
                    e.preventDefault();
                    requestCloseRef.current();
                }
            }
        };

        document.addEventListener("keydown", handleEscapeKey);

        return () => {
            document.removeEventListener("keydown", handleEscapeKey);
        };
    }, []);

    const handleOnPress = (e: React.PointerEvent) => {
        const target = e.target as HTMLElement;

        if (
            target.closest("button") ||
            target.closest("input") ||
            target.closest("textarea") ||
            target.closest("select") ||
            target.closest("[data-no-drag]")
        ) {
            return;
        }

        setDragging(true);

        setOffset({
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        });

        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!dragging || !modalRef.current) return;

        const nextX = e.clientX - offset.x;
        const nextY = e.clientY - offset.y;

        const { width, height } = modalRef.current.getBoundingClientRect();

        // Calculate max distance from center before hitting edges
        const maxX = Math.max(0, (window.innerWidth - width) / 2);
        const maxY = Math.max(0, (window.innerHeight - height) / 2);

        // Clamp coordinates
        const clampedX = Math.max(-maxX, Math.min(nextX, maxX));
        const clampedY = Math.max(-maxY, Math.min(nextY, maxY));

        setPosition({
            x: clampedX,
            y: clampedY,
        });
    };

    const handleOnRelease = () => {
        setDragging(false);
    };

    return createPortal(
        <div
            className={`fixed inset-0 z-9999 bg-slate-dark/50 ${disableBackdropBlur ? "" : "backdrop-blur-[2px] "}${
                isClosing ? "ui-animate-fade-out" : "ui-animate-fade-in"
            } ${isLoading ? "hidden" : ""}`}
            onPointerMove={handlePointerMove}
            onPointerUp={handleOnRelease}
            onClick={requestClose}
        >
            <div
                ref={modalRef}
                className={`
                    ${className ?? ""}
                    absolute left-1/2 top-1/2
                    ${dragging ? "cursor-grabbing" : "cursor-grab"}
                    w-full ${PopUpWidthClasses[size]}
                `}
                style={{
                    transform: `
                        translate(
                            calc(-50% + ${position.x}px),
                            calc(-50% + ${position.y}px)
                        )
                    `,
                }}
                onPointerDown={handleOnPress}
                onClick={(e) => e.stopPropagation()}
            >
                <Card
                    className={`bg-off-white shadow-2xl ${fill ? "flex h-full flex-col" : ""} ${
                        isClosing ? "ui-animate-scale-out" : "ui-animate-scale-in"
                    }`}
                >
                    <Card.Header
                        className={`bg-crimson ${fill ? "shrink-0" : ""}`}
                        toggleRightButton
                        rightButton={
                            <div className="flex justify-center items-center">
                                <Button
                                    type="button"
                                    aria-label="Close"
                                    variant="popup"
                                    size="medium"
                                    className="aspect-square! p-0! w-10! h-10!"
                                    onClick={requestClose}
                                >
                                    <span className="font-bold">✕</span>
                                </Button>
                            </div>
                        }
                    >
                        <div className="flex flex-col gap-1">
                            <Text size="big" weight="bold" variant="off-white">
                                {title}
                            </Text>
                            {subtitle && (
                                <Text size="description" weight="medium" variant="off-white">
                                    {subtitle}
                                </Text>
                            )}
                        </div>
                    </Card.Header>
                    <Card.Body
                        className={`${bodyClassName ?? "bg-gradient-to-b from-off-white to-cream/40"} ${fill ? "min-h-0 flex-1" : ""}`}
                    >
                        {children}
                    </Card.Body>
                </Card>
            </div>
        </div>,
        document.body
    );
}
