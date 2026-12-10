import { createPortal } from "react-dom";

type LoadingOverlayProps = {
    open: boolean;
    onExited?: () => void;
};

export function LoadingOverlay({ open, onExited }: LoadingOverlayProps) {
    return createPortal(
        <div
            className={`fixed inset-0 z-[10050] flex items-center justify-center bg-slate-dark/40 backdrop-blur-[2px] ${
                open ? "bbi-loading-overlay-enter" : "bbi-loading-overlay-exit"
            }`}
            onAnimationEnd={(event) => {
                if (!open && event.target === event.currentTarget) {
                    onExited?.();
                }
            }}
        >
            <div
                role="status"
                aria-label="Loading"
                aria-busy={open}
                className={`flex flex-col items-center gap-3 px-8 py-6 rounded-xl bg-off-white card-drop-shadow border border-brown/10 ${
                    open ? "bbi-loading-card-enter" : "bbi-loading-card-exit"
                }`}
            >
                <svg
                    className="bbi-loading-tag-svg"
                    width="56"
                    height="64"
                    viewBox="0 0 48 64"
                    fill="none"
                    aria-hidden="true"
                >
                    <g className="bbi-loading-tag">
                        <path
                            className="bbi-loading-cord"
                            d="M24 2 C24 8 20 12 24 18"
                            stroke="var(--color-maroon)"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                        />
                        <path
                            d="M15 18 H33 Q34 18 34 19 V42 L24 54 L14 42 V19 Q14 18 15 18 Z"
                            fill="var(--color-crimson)"
                        />
                        <path
                            d="M15 18 H33 Q34 18 34 19 V42 L24 54 L14 42 V19 Q14 18 15 18 Z"
                            stroke="var(--color-maroon)"
                            strokeOpacity="0.2"
                            strokeWidth="1"
                        />
                        <circle
                            cx="24"
                            cy="24"
                            r="2.5"
                            fill="var(--color-off-white)"
                            stroke="var(--color-maroon)"
                            strokeOpacity="0.35"
                            strokeWidth="1"
                        />
                        <path
                            d="M20 34 H28 M20 39 H26"
                            stroke="var(--color-off-white)"
                            strokeOpacity="0.55"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                        />
                    </g>
                </svg>
                <span className="text-normal text-brown font-sans-flex font-bold tracking-wide">Ringing it up...</span>
            </div>
        </div>,
        document.body
    );
}
