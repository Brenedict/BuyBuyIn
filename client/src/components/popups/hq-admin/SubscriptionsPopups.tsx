// General Imports
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { useSearchParams } from "react-router";

// Components
import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import { Text } from "../../Text";
import GeneralInput from "../../inputs/GeneralInput";
import ChoiceInput from "../../inputs/ChoiceInput";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../../routes/Routes";

// Test Data
import { HQ_SUBSCRIPTION } from "../../../TESTINGDATA/subscriptionsData";

const PLAN_OPTIONS = [
    { value: "Enterprise", label: "Enterprise" },
    { value: "Pro", label: "Pro" },
    { value: "Basic", label: "Basic" },
];

export function ManageBillingPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptions, true);

    const [autoRenewal, setAutoRenewal] = useState(true);

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        handleClose();
    };

    return (
        <PopUp title="Manage Billings" size="lg" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div className="grid grid-cols-2">
                    <section className="flex flex-col gap-8 border-r border-crimson pr-6">
                        <div className="flex flex-col gap-3">
                            <Text size="big" weight="bold" variant="crimson">
                                Payment Method
                            </Text>
                            <Text size="description" variant="slate-light">
                                {HQ_SUBSCRIPTION.paymentMethod}
                            </Text>
                            <Button
                                type="button"
                                variant="main"
                                size="normal"
                                className="w-fit"
                                onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsNewPaymentMethod, true)}
                            >
                                Add New Payment Method
                            </Button>
                        </div>

                        <div className="flex flex-col gap-4">
                            <Text size="bigger" weight="bold" variant="crimson">
                                Subscription Dates
                            </Text>

                            <div className="flex flex-col gap-1">
                                <Text size="normal" weight="medium" variant="crimson">
                                    Start Date
                                </Text>
                                <Text size="description" variant="slate-light">
                                    January 1, 2024
                                </Text>
                            </div>

                            <div className="flex flex-col gap-1">
                                <Text size="normal" weight="medium" variant="crimson">
                                    Next Renewal Date
                                </Text>
                                <Text size="description" variant="slate-light">
                                    January 1, 2028
                                </Text>
                            </div>

                            <div className="flex flex-col gap-1">
                                <Text size="normal" weight="medium" variant="crimson">
                                    Auto Renewal
                                </Text>
                                <ChoiceInput
                                    id="autoRenewal"
                                    name="autoRenewal"
                                    checked={autoRenewal}
                                    onChange={(e: ChangeEvent<HTMLInputElement>) => setAutoRenewal(e.target.checked)}
                                >
                                    Enable Auto Renewal
                                </ChoiceInput>
                            </div>
                        </div>
                    </section>

                    <section className="flex flex-col gap-5 pl-6">
                        <Text size="big" weight="bold" variant="crimson">
                            Billing Summary Card
                        </Text>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Current Plan Price
                            </Text>
                            <Text size="description" variant="slate-light">
                                8,999 Php
                            </Text>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Additional Branches
                            </Text>
                            <Text size="description" variant="slate-light">
                                999 Php
                            </Text>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Tax
                            </Text>
                            <Text size="description" variant="slate-light">
                                1,000 Php
                            </Text>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Total
                            </Text>
                            <Text size="description" variant="slate-light">
                                10,998 Php
                            </Text>
                        </div>

                        <Button
                            type="button"
                            variant="main"
                            size="normal"
                            className="w-fit"
                            onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsChangePlan, true)}
                        >
                            Change Subscription
                        </Button>
                    </section>
                </div>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="main" size="normal">
                        Save details
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}

interface PaymentMethodForm {
    cardHolderName: string;
    cardNumber: string;
    expirationDate: string;
    cvv: string;
    billingEmail: string;
}

export function NewPaymentMethodPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptionsManageBilling, true);

    const [form, setForm] = useState<PaymentMethodForm>({
        cardHolderName: "",
        cardNumber: "",
        expirationDate: "",
        cvv: "",
        billingEmail: "",
    });
    const [isDefault, setIsDefault] = useState(true);

    const setField = (key: keyof PaymentMethodForm) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        handleClose();
    };

    return (
        <PopUp title="New Payment Method" size="md" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <GeneralInput
                    id="cardHolderName"
                    name="cardHolderName"
                    type="text"
                    label="Card Holder Name"
                    labelVariant="small"
                    placeholder="Bennymer Gabfiel Yap"
                    className="rounded-lg!"
                    required
                    value={form.cardHolderName}
                    onChange={setField("cardHolderName")}
                />
                <GeneralInput
                    id="cardNumber"
                    name="cardNumber"
                    type="text"
                    label="Card Number"
                    labelVariant="small"
                    placeholder="4532 ••••• •••• 8821"
                    className="rounded-lg!"
                    required
                    value={form.cardNumber}
                    onChange={setField("cardNumber")}
                />
                <GeneralInput
                    id="expirationDate"
                    name="expirationDate"
                    type="text"
                    label="Expiration Date"
                    labelVariant="small"
                    placeholder="08/30"
                    className="rounded-lg!"
                    required
                    value={form.expirationDate}
                    onChange={setField("expirationDate")}
                />
                <GeneralInput
                    id="cvv"
                    name="cvv"
                    type="text"
                    label="CVV"
                    labelVariant="small"
                    placeholder="•••"
                    className="rounded-lg!"
                    required
                    value={form.cvv}
                    onChange={setField("cvv")}
                />
                <GeneralInput
                    id="billingEmail"
                    name="billingEmail"
                    type="email"
                    label="Billing Email"
                    labelVariant="small"
                    placeholder="bennymer@gmail.com"
                    className="rounded-lg!"
                    required
                    value={form.billingEmail}
                    onChange={setField("billingEmail")}
                />

                <div>
                    <Text size="small" variant="crimson">
                        Default
                    </Text>
                    <ChoiceInput
                        id="isDefault"
                        name="isDefault"
                        checked={isDefault}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setIsDefault(e.target.checked)}
                    >
                        Set as default payment method
                    </ChoiceInput>
                </div>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal">
                        Save Details
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}

export function ChangeSubscriptionPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptionsManageBilling, true);

    const [selectedPlan, setSelectedPlan] = useState("Enterprise");
    const [effectiveDate, setEffectiveDate] = useState("applyOnNextRenewal");

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        handleClose();
    };

    return (
        <PopUp title="Change Subscription" size="md" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                    <Text size="normal" weight="medium" variant="crimson">
                        Select a subscription plan for your organization.
                    </Text>

                    {PLAN_OPTIONS.map((option) => (
                        <ChoiceInput
                            key={option.value}
                            id={option.value}
                            name="subscriptionPlan"
                            inputVariant="radio"
                            value={option.value}
                            checked={selectedPlan === option.value}
                            onChange={() => setSelectedPlan(option.value)}
                        >
                            {option.label}
                        </ChoiceInput>
                    ))}
                </div>

                <div className="flex flex-col gap-3">
                    <Text size="normal" weight="bold" variant="crimson">
                        Billing Impact
                    </Text>
                    <Text size="description" variant="slate-light">
                        Current Cost: ₱4,999/month
                    </Text>
                    <Text size="description" variant="slate-light">
                        New Cost: ₱9,999/month
                    </Text>
                    <Text size="description" variant="slate-light">
                        Difference: +₱5,000/month
                    </Text>
                </div>

                <div className="flex flex-col gap-3">
                    <Text size="normal" weight="bold" variant="crimson">
                        Effective Date
                    </Text>
                    <ChoiceInput
                        id="applyImmediately"
                        name="effectiveDate"
                        value="applyImmediately"
                        checked={effectiveDate === "applyImmediately"}
                        onChange={() => setEffectiveDate("applyImmediately")}
                    >
                        Apply Immediately
                    </ChoiceInput>
                    <ChoiceInput
                        id="applyOnNextRenewal"
                        name="effectiveDate"
                        value="applyOnNextRenewal"
                        checked={effectiveDate === "applyOnNextRenewal"}
                        onChange={() => setEffectiveDate("applyOnNextRenewal")}
                    >
                        Apply on next renewal date
                    </ChoiceInput>
                </div>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal">
                        Submit
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}

interface BranchForm {
    completeAddress: string;
    branchEmail: string;
    region: string;
    branchManager: string;
    cityMunicipality: string;
    branchCode: string;
    zipCode: string;
}

export function AddBranchPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptions, true);

    const [form, setForm] = useState<BranchForm>({
        completeAddress: "",
        branchEmail: "",
        region: "",
        branchManager: "",
        cityMunicipality: "",
        branchCode: "",
        zipCode: "",
    });

    const setField = (key: keyof BranchForm) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        handleClose();
    };

    const inputProps = {
        labelVariant: "small" as const,
        className: "rounded-lg!",
        required: true,
    };

    return (
        <PopUp title="ADD BRANCH" size="lg" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <GeneralInput
                    {...inputProps}
                    id="completeAddress"
                    name="completeAddress"
                    type="text"
                    label="Complete Address"
                    placeholder="Level 2, Greenbelt 5, Legazpi Street, Ayala Center, Makati City"
                    value={form.completeAddress}
                    onChange={setField("completeAddress")}
                />

                <div className="grid grid-cols-2 gap-3">
                    <GeneralInput
                        {...inputProps}
                        id="branchEmail"
                        name="branchEmail"
                        type="email"
                        label="Branch Email"
                        placeholder="makati.branch@gmail.com"
                        value={form.branchEmail}
                        onChange={setField("branchEmail")}
                    />
                    <GeneralInput
                        {...inputProps}
                        id="region"
                        name="region"
                        type="text"
                        label="Region"
                        placeholder="National Capital Region"
                        value={form.region}
                        onChange={setField("region")}
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <GeneralInput
                        {...inputProps}
                        id="branchManager"
                        name="branchManager"
                        type="text"
                        label="Branch Manager"
                        placeholder="Maria Osiana Buenas Dabocol"
                        value={form.branchManager}
                        onChange={setField("branchManager")}
                    />
                    <GeneralInput
                        {...inputProps}
                        id="cityMunicipality"
                        name="cityMunicipality"
                        type="text"
                        label="City/Municipality"
                        placeholder="Makati City"
                        value={form.cityMunicipality}
                        onChange={setField("cityMunicipality")}
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <GeneralInput
                        {...inputProps}
                        id="branchCode"
                        name="branchCode"
                        type="text"
                        label="Branch Code"
                        placeholder="a1b2c3d4e5f6-7a8b-9c0d-e1f2a3b4c5d6"
                        value={form.branchCode}
                        onChange={setField("branchCode")}
                    />
                    <GeneralInput
                        {...inputProps}
                        id="zipCode"
                        name="zipCode"
                        type="text"
                        label="Zip Code"
                        placeholder="1228"
                        value={form.zipCode}
                        onChange={setField("zipCode")}
                    />
                </div>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal">
                        Register
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}

const STATUS_OPTIONS = [
    { value: "all", label: "All Branches" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
];

export function FilterStatusPopup() {
    const navigate = useNavigatePage();
    const [searchParams] = useSearchParams();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptions, true);

    const [selectedStatus, setSelectedStatus] = useState(searchParams.get("status") ?? "all");

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();

        const params = new URLSearchParams(searchParams);
        if (selectedStatus === "all") {
            params.delete("status");
        } else {
            params.set("status", selectedStatus);
        }

        const query = params.toString();
        navigate(query ? `${ROUTES.HQ_ADMIN.subscriptions}?${query}` : ROUTES.HQ_ADMIN.subscriptions);
    };

    return (
        <PopUp title="Filter Status" size="md" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                {STATUS_OPTIONS.map((option) => (
                    <ChoiceInput
                        key={option.value}
                        id={option.value}
                        name="branchStatus"
                        inputVariant="radio"
                        value={option.value}
                        checked={selectedStatus === option.value}
                        onChange={() => setSelectedStatus(option.value)}
                    >
                        {option.label}
                    </ChoiceInput>
                ))}

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="main" size="normal">
                        Apply Filter
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}
