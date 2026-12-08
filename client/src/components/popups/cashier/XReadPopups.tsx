import { useParams } from "react-router";

// Components
import { Button } from "../../Button";
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { PrintSequencePopup } from "../PrintSequencePopup";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../../routes/Routes";

// Mock data
import { TABLE_XREAD } from "../../../TESTINGDATA/xreadData";

function useCloseXReadPopup() {
    const navigate = useNavigatePage();
    return () => navigate(ROUTES.CASHIER.xRead);
}

export function XReadViewPopup() {
    const { receiptNo } = useParams();
    const handleClose = useCloseXReadPopup();
    const transaction = TABLE_XREAD.find((entry) => entry.receiptNo === receiptNo);

    return (
        <PopUp title="X-READ TRANSACTION" handleCloseProp={handleClose} className="!w-[560px]">
            {transaction ? (
                <section className="flex flex-col gap-4">
                    {[
                        ["Date", transaction.date],
                        ["Time", transaction.time],
                        ["Receipt No.", transaction.receiptNo],
                        ["Reference No.", transaction.refNo],
                        ["Payment Method", transaction.paymentMethod],
                        [
                            "Amount",
                            `₱ ${transaction.amount.toLocaleString("en-PH", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}`,
                        ],
                    ].map(([label, value]) => (
                        <div key={label} className="flex items-start justify-between gap-4 border-b border-cream pb-2">
                            <Text size="description" weight="bold" variant="crimson">
                                {label}
                            </Text>
                            <Text size="description" weight="medium" variant="brown" align="right">
                                {value}
                            </Text>
                        </div>
                    ))}
                    <Button type="button" onClick={handleClose} className="self-end" size="normal">
                        CLOSE
                    </Button>
                </section>
            ) : (
                <section className="flex flex-col items-center gap-4 py-2">
                    <Text size="medium" weight="bold" variant="crimson" align="center">
                        X-Read transaction not found.
                    </Text>
                    <Button type="button" onClick={handleClose} size="normal">
                        CLOSE
                    </Button>
                </section>
            )}
        </PopUp>
    );
}

export function XReadEndShiftPopup() {
    const handleClose = useCloseXReadPopup();

    const handleConfirm = () => {
        // UI only; ending a shift is not connected to a backend action yet.
        handleClose();
    };

    return (
        <PopUp title="END SHIFT" handleCloseProp={handleClose} className="!w-[420px]">
            <section className="flex flex-col items-center gap-6 py-2">
                <Text size="big" weight="extraBold" variant="crimson" align="center">
                    END YOUR SHIFT?
                </Text>

                <div className="flex w-full gap-2">
                    <Button onClick={handleConfirm} className="flex-1" size="normal">
                        YES
                    </Button>
                    <Button onClick={handleClose} className="flex-1" size="normal">
                        CANCEL
                    </Button>
                </div>
            </section>
        </PopUp>
    );
}

export function XReadPrintPopup() {
    const handleClose = useCloseXReadPopup();

    return (
        <PrintSequencePopup
            confirmationTitle="PRINT X-READ REPORT?"
            printedTitle="X-READ REPORT PRINTED"
            onCancel={handleClose}
            onDone={handleClose}
        />
    );
}
