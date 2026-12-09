// General Imports
import { Form, useLoaderData } from "react-router";
import type { ChangeEvent } from "react";

// Components
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { Card } from "../../Card";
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
        >
            <section className="flex flex-col gap-4">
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
            </section>
        </PopUp>
    );
}
