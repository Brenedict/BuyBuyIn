// General Imports
import { Form, useLoaderData } from "react-router";
import type { ChangeEvent } from "react";

// Components
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { Card } from "../../Card";
import Table from "../../Table";
import GeneralInput from "../../inputs/GeneralInput";
import TextAreaInput from "../../inputs/TextAreaInput";
import ChoiceInput from "../../inputs/ChoiceInput";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// BuyBuyIn Shared Imports
import type { BranchWideOfferEntry, BranchWideOfferStatusType } from "@buybuyin/shared/schema/branchWideOffer";

// Routes & Utils
import { ROUTES } from "../../../routes/Routes";
import { formatFullDate } from "../../../utils/dateUtils";

// Status options shown in the popup. Values follow the offer status enum (ENABLED / DRAFT / DISABLED).
const STATUS_OPTIONS: { value: BranchWideOfferStatusType; label: string }[] = [
    { value: "ENABLED", label: "Enabled" },
    { value: "DRAFT", label: "Draft" },
    { value: "DISABLED", label: "Disabled" },
];

// Branch status options (ENABLED / DISABLED only for branch-level toggling)
const BRANCH_STATUS_OPTIONS: { value: "ENABLED" | "DISABLED"; label: string }[] = [
    { value: "ENABLED", label: "Enabled" },
    { value: "DISABLED", label: "Disabled" },
];

const formatPeso = (value: number): string => `₱${value.toFixed(2)}`;

const computePromoPrice = (
    shelfPrice: number,
    discountType: "PERCENTAGE" | "FIXED_VALUE",
    unitDiscountValue: number
): number => {
    const discounted =
        discountType === "FIXED_VALUE" ? shelfPrice - unitDiscountValue : shelfPrice * (1 - unitDiscountValue / 100);
    return Math.max(0, Math.round(discounted * 100) / 100);
};

const formatDiscount = (discountType: "PERCENTAGE" | "FIXED_VALUE", value: number): string =>
    discountType === "PERCENTAGE" ? `${value}%` : formatPeso(value);

// Popup showing the details of a single branch-wide offer
export function ViewOfferPopup() {
    const navigate = useNavigatePage();
    const offer = useLoaderData<BranchWideOfferEntry | null>();

    // Closing the popup returns to the offers page
    const handleClose = () => navigate(ROUTES.BRANCH_MANAGER.branchOffers, true);

    // Branch choices are display-only, so changes are ignored
    // (using `disabled` would grey them out and the design keeps them crimson)
    const handleReadOnly = () => {};

    // Submits the form as soon as a different status is picked
    const handleStatusChange = (event: ChangeEvent<HTMLInputElement>) => {
        event.currentTarget.form?.requestSubmit();
    };

    // Covers opening the URL directly with an id that does not exist
    if (!offer) {
        return (
            <PopUp title="View Offer" handleCloseProp={handleClose}>
                <Text variant="brown">This offer could not be found.</Text>
            </PopUp>
        );
    }

    // Global offer status (DRAFT/ENABLED/DISABLED) - HQ-global only;
    // branches can toggle their own branch status below.
    const canChangeGlobalStatus = offer.isExclusive && offer.branches.length === 1;

    // An offer that is not exclusive applies to every branch
    const isForAllBranches = !offer.isExclusive;

    // The offer's status specifically for this branch.
    // Falls back to "ENABLED" if no branch-level row exists yet (default opt-in).
    const myBranchStatus: "ENABLED" | "DISABLED" = offer.myBranchStatus
        ? (offer.myBranchStatus as "ENABLED" | "DISABLED")
        : "ENABLED";

    // Choices for the global offer status radio buttons
    const statusChoices = (
        <div className="flex gap-6">
            {STATUS_OPTIONS.map((status) => (
                <ChoiceInput
                    key={status.value}
                    id={`status-${status.value}`}
                    name={canChangeGlobalStatus ? "offerStatus" : undefined}
                    value={canChangeGlobalStatus ? status.value : undefined}
                    inputVariant="radio"
                    className="w-fit!"
                    checked={offer.offerStatus === status.value}
                    onChange={canChangeGlobalStatus ? handleStatusChange : () => {}}
                >
                    {status.label}
                </ChoiceInput>
            ))}
        </div>
    );

    // Choices for the branch-level status toggle
    const branchStatusChoices = (
        <div className="flex gap-6">
            {BRANCH_STATUS_OPTIONS.map((opt) => (
                <ChoiceInput
                    key={opt.value}
                    id={`branch-status-${opt.value}`}
                    name="branchOfferStatus"
                    value={opt.value}
                    inputVariant="radio"
                    className="w-fit!"
                    checked={myBranchStatus === opt.value}
                    onChange={handleStatusChange}
                >
                    {opt.label}
                </ChoiceInput>
            ))}
        </div>
    );

    return (
        <PopUp
            title="View Offer"
            subtitle={canChangeGlobalStatus ? "Only the global status can be edited" : "Global status read-only"}
            handleCloseProp={handleClose}
            size="lg"
            className="lg:max-w-[1100px]"
        >
            <section className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-col gap-4 lg:w-[360px] lg:shrink-0">
                    <GeneralInput
                        id="offerName"
                        name="offerName"
                        type="text"
                        label="Offer name"
                        disabled
                        readOnly
                        value={offer.offerName}
                    />

                    <TextAreaInput
                        id="description"
                        name="description"
                        label="Description"
                        disabled
                        readOnly
                        value={offer.description}
                    />

                    {/* Date Range */}
                    <div className="flex gap-3 items-end">
                        <GeneralInput
                            id="startDate"
                            name="startDate"
                            type="text"
                            label="Date Range"
                            disabled
                            readOnly
                            value={formatFullDate(new Date(offer.startDate))}
                        />
                        <Text variant="brown" className="pb-3">
                            to
                        </Text>
                        <GeneralInput
                            id="endDate"
                            name="endDate"
                            type="text"
                            disabled
                            readOnly
                            value={formatFullDate(new Date(offer.endDate))}
                        />
                    </div>

                    {/* Branches: "All Branches" is checked when the offer is not exclusive */}
                    <Card dropShadow={false}>
                        <Card.Body className="flex flex-col gap-2">
                            <ChoiceInput
                                id="allBranches"
                                className="w-full"
                                checked={isForAllBranches}
                                onChange={handleReadOnly}
                            >
                                All Branches
                            </ChoiceInput>
                            {offer.branches.map((branch) => (
                                <ChoiceInput
                                    key={branch.branchId}
                                    id={`branch-${branch.branchId}`}
                                    className="w-full"
                                    checked
                                    onChange={handleReadOnly}
                                >
                                    {branch.location}
                                </ChoiceInput>
                            ))}
                        </Card.Body>
                    </Card>

                    {/* Global Status: editable only for offers exclusive to the manager's own branch */}
                    <div>
                        <Text size="big" weight="bold" variant="brown">
                            Offer Status (Global)
                        </Text>
                        {canChangeGlobalStatus ? <Form method="post">{statusChoices}</Form> : statusChoices}
                    </div>

                    {/* Branch Status: enable/disable the offer for this branch specifically */}
                    <div>
                        <Text size="big" weight="bold" variant="brown">
                            Status for Your Branch
                        </Text>
                        <Text size="smaller" variant="slate-medium" className="mb-2">
                            This only affects your branch.
                        </Text>
                        <Form method="post">{branchStatusChoices}</Form>
                    </div>
                </div>

                {/* Discount Details */}
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Text size="big" weight="bold" variant="brown">
                        Discount Details
                    </Text>
                    {offer.offerType === "INDIVIDUAL" ? (
                        <Table pageKey={`offer_products_${offer.id}`} pagination={{ maxItems: 3 }}>
                            <Table.Row borderedBottom>
                                <Table.Header text="Product" textVariant="crimson" bgVariant="off-white" />
                                <Table.Header text="Discount" textVariant="crimson" bgVariant="off-white" />
                                <Table.Header text="Req. Qty" textVariant="crimson" bgVariant="off-white" />
                                <Table.Header text="Orig. Price" textVariant="crimson" bgVariant="off-white" />
                                <Table.Header text="Promo Price" textVariant="crimson" bgVariant="off-white" />
                            </Table.Row>
                            {offer.products.map((product) => (
                                <Table.Row key={product.productId} borderedBottom>
                                    <Table.Data text={product.productName} />
                                    <Table.Data text={formatDiscount(product.discountType, product.unitDiscountValue)} />
                                    <Table.Data text={String(product.requiredQuantity)} />
                                    <Table.Data text={formatPeso(product.shelfPrice)} />
                                    <Table.Data
                                        text={formatPeso(
                                            computePromoPrice(
                                                product.shelfPrice,
                                                product.discountType,
                                                product.unitDiscountValue
                                            )
                                        )}
                                    />
                                </Table.Row>
                            ))}
                            {offer.products.length === 0 && (
                                <Table.Row>
                                    <Table.Data colSpan={5} text="No products in this offer" />
                                </Table.Row>
                            )}
                        </Table>
                    ) : (
                        <Table pageKey={`offer_overall_${offer.id}`}>
                            <Table.Row borderedBottom>
                                <Table.Header text="Discount Type" textVariant="crimson" bgVariant="off-white" />
                                <Table.Header text="Discount Value" textVariant="crimson" bgVariant="off-white" />
                            </Table.Row>
                            <Table.Row borderedBottom>
                                <Table.Data
                                    text={offer.discountType === "PERCENTAGE" ? "Percentage" : "Fixed Value"}
                                />
                                <Table.Data
                                    text={
                                        offer.discountType && offer.overallDiscountValue !== null
                                            ? formatDiscount(offer.discountType, offer.overallDiscountValue)
                                            : "—"
                                    }
                                />
                            </Table.Row>
                        </Table>
                    )}
                </div>
            </section>
        </PopUp>
    );
}
