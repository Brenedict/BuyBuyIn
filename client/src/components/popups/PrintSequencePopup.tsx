// General Imports
import { useEffect, useState } from "react";

// Components
import { Button } from "../Button";
import { PopUp } from "../PopUp";

type PrintStatus = "confirm" | "printing" | "printed";

interface PrintSequencePopupProps {
    confirmationTitle?: string;
    printedTitle?: string;
    showConfirmation?: boolean;
    onCancel: () => void;
    onDone: () => void;
}

export function PrintSequencePopup({
    confirmationTitle = "PRINT TRANSACTION?",
    printedTitle = "TRANSACTION PRINTED",
    showConfirmation = true,
    onCancel,
    onDone,
}: PrintSequencePopupProps) {
    const [status, setStatus] = useState<PrintStatus>(showConfirmation ? "confirm" : "printing");

    useEffect(() => {
        if (status !== "printing") return;

        const timer = window.setTimeout(() => setStatus("printed"), 900);
        return () => window.clearTimeout(timer);
    }, [status]);

    const title = {
        confirm: confirmationTitle,
        printing: "PRINTING...",
        printed: printedTitle,
    }[status];

    return (
        <PopUp
            title={title}
            size="sm"
            className="h-[250px] overflow-hidden"
            bodyClassName="card-glass-effect"
            fill
            handleCloseProp={onCancel}
        >
            {status === "confirm" && (
                <div className="flex h-full flex-col justify-center gap-6 rounded-xl border border-crimson p-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Button
                            type="button"
                            variant="transparent"
                            size="normal"
                            className="font-sans-flex"
                            onClick={onCancel}
                        >
                            CANCEL
                        </Button>
                        <Button
                            type="button"
                            variant="main"
                            size="normal"
                            className="font-sans-flex"
                            onClick={() => setStatus("printing")}
                        >
                            PRINT
                        </Button>
                        <Button
                            type="button"
                            variant="main"
                            size="normal"
                            className="font-sans-flex"
                            onClick={() => setStatus("printing")}
                        >
                            PRINT A COPY
                        </Button>
                    </div>
                </div>
            )}

            {status === "printing" && (
                <div
                    role="status"
                    aria-live="polite"
                    className="flex h-full flex-col items-center justify-center gap-6 rounded-xl border border-crimson p-5"
                >
                    <span className="h-2 w-2 animate-pulse rounded-full bg-crimson" />
                </div>
            )}

            {status === "printed" && (
                <div className="flex h-full flex-col justify-center gap-6 rounded-xl border border-crimson p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <Button
                            type="button"
                            variant="main"
                            size="normal"
                            className="font-sans-flex"
                            onClick={() => setStatus("printing")}
                        >
                            PRINT A COPY
                        </Button>
                        <Button
                            type="button"
                            variant="main"
                            size="normal"
                            className="font-sans-flex"
                            onClick={onDone}
                        >
                            DONE
                        </Button>
                    </div>
                </div>
            )}
        </PopUp>
    );
}
