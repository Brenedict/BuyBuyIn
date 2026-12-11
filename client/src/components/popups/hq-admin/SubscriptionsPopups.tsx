// General Imports
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Form, useLoaderData, useSearchParams } from "react-router";

// Components
import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import { Text } from "../../Text";
import GeneralInput from "../../inputs/GeneralInput";
import ChoiceInput from "../../inputs/ChoiceInput";
import { PopupSection } from "../../partials/PopUpPartials";

// Icons
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import SubscriptionsOutlinedIcon from "@mui/icons-material/SubscriptionsOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../../routes/Routes";

// Utils
import { formatFullDate } from "../../../utils/dateUtils";

// Shared
import { computeSubscriptionCost } from "@buybuyin/shared/subscription/plans";
import type { HQSubscriptionPageData } from "@buybuyin/shared/schema/subscription";

type PopupLoaderData = HQSubscriptionPageData;

function formatPhp(amount: number): string {
    return `${amount.toLocaleString("en-PH")} Php`;
}

export function ManageBillingPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptions, true);
    const data = useLoaderData() as PopupLoaderData;
    const subscription = data.subscription;

    const [autoRenew, setAutoRenew] = useState(subscription?.autoRenew ?? true);

    const total = subscription
        ? computeSubscriptionCost(
              { baseCost: subscription.baseCost, additionalBranchCost: subscription.additionalBranchCost },
              subscription.additionalBranches
          )
        : 0;
    const additionalBranchesCost = subscription
        ? subscription.additionalBranches * subscription.additionalBranchCost
        : 0;

    return (
        <PopUp title="Manage Billings" size="lg" handleCloseProp={handleClose}>
            <Form method="post" className="flex flex-col gap-6">
                <div className="grid grid-cols-2">
                    <section className="flex flex-col gap-8 border-r border-crimson pr-6">
                        <div className="flex flex-col gap-3">
                            <Text size="big" weight="bold" variant="crimson">
                                Payment Method
                            </Text>
                            {data.paymentMethod ? (
                                <div className="flex flex-col gap-1">
                                    <Text size="description" variant="slate-light">
                                        {data.paymentMethod.cardHolderName}
                                    </Text>
                                    <Text size="description" variant="slate-light">
                                        •••• •••• •••• {data.paymentMethod.cardLast4}
                                    </Text>
                                    <Text size="small" variant="slate-light">
                                        Expires {data.paymentMethod.expirationDate}
                                    </Text>
                                    <Text size="small" variant="slate-light">
                                        {data.paymentMethod.billingEmail}
                                    </Text>
                                </div>
                            ) : (
                                <Text size="description" variant="slate-light">
                                    Not configured
                                </Text>
                            )}
                            <Button
                                type="button"
                                variant="main"
                                size="normal"
                                className="w-fit"
                                onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsNewPaymentMethod, true)}
                            >
                                {data.paymentMethod ? "Update Payment Method" : "Add New Payment Method"}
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
                                    {subscription?.dateApplied
                                        ? formatFullDate(new Date(subscription.dateApplied))
                                        : "—"}
                                </Text>
                            </div>

                            <div className="flex flex-col gap-1">
                                <Text size="normal" weight="medium" variant="crimson">
                                    Next Renewal Date
                                </Text>
                                <Text size="description" variant="slate-light">
                                    {subscription?.expiresAt ? formatFullDate(new Date(subscription.expiresAt)) : "—"}
                                </Text>
                            </div>

                            <div className="flex flex-col gap-1">
                                <Text size="normal" weight="medium" variant="crimson">
                                    Auto Renewal
                                </Text>
                                <ChoiceInput
                                    id="autoRenew"
                                    name="autoRenew"
                                    value="true"
                                    checked={autoRenew}
                                    onChange={(e: ChangeEvent<HTMLInputElement>) => setAutoRenew(e.target.checked)}
                                >
                                    Enable Auto Renewal
                                </ChoiceInput>
                                {!autoRenew && <input type="hidden" name="autoRenew" value="false" />}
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
                                {subscription ? formatPhp(subscription.baseCost) : "—"}
                            </Text>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Additional Branches
                            </Text>
                            <Text size="description" variant="slate-light">
                                {subscription
                                    ? `${formatPhp(additionalBranchesCost)} (${subscription.additionalBranches} x ${formatPhp(subscription.additionalBranchCost)})`
                                    : "—"}
                            </Text>
                        </div>

                        <div className="flex flex-col gap-1">
                            <Text size="normal" weight="medium" variant="brown">
                                Total
                            </Text>
                            <Text size="description" variant="slate-light">
                                {subscription ? formatPhp(total) : "—"}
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
            </Form>
        </PopUp>
    );
}

interface PaymentMethodForm {
    cardHolderName: string;
    cardNumber: string;
    expirationDate: string;
    billingEmail: string;
}

export function NewPaymentMethodPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptionsManageBilling, true);
    const data = useLoaderData() as PopupLoaderData;
    const existing = data.paymentMethod;

    const [form, setForm] = useState<PaymentMethodForm>({
        cardHolderName: existing?.cardHolderName ?? "",
        cardNumber: "",
        expirationDate: existing?.expirationDate ?? "",
        billingEmail: existing?.billingEmail ?? "",
    });
    const [isDefault, setIsDefault] = useState(existing?.isDefault ?? true);

    const setField = (key: keyof PaymentMethodForm) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [key]: e.target.value }));

    return (
        <PopUp title="New Payment Method" size="md" handleCloseProp={handleClose}>
            <Form method="post" className="flex flex-col gap-4">
                <PopupSection
                    title="Card Details"
                    icon={<CreditCardOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-4">
                        <GeneralInput
                            id="cardHolderName"
                            name="cardHolderName"
                            type="text"
                            label="Card Holder Name"
                            labelVariant="small"
                            placeholder="Juan Dela Cruz"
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
                            placeholder="•••• •••• •••• ••••"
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
                            placeholder="MM/YY"
                            className="rounded-lg!"
                            required
                            value={form.expirationDate}
                            onChange={setField("expirationDate")}
                        />
                    </div>
                </PopupSection>

                <PopupSection
                    title="Billing"
                    icon={<PaymentsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-4">
                        <GeneralInput
                            id="billingEmail"
                            name="billingEmail"
                            type="email"
                            label="Billing Email"
                            labelVariant="small"
                            placeholder="billing@example.com"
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
                                value="true"
                                checked={isDefault}
                                onChange={(e: ChangeEvent<HTMLInputElement>) => setIsDefault(e.target.checked)}
                            >
                                Set as default payment method
                            </ChoiceInput>
                            {!isDefault && <input type="hidden" name="isDefault" value="false" />}
                        </div>
                    </div>
                </PopupSection>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal">
                        Save Details
                    </Button>
                </div>
            </Form>
        </PopUp>
    );
}

export function ChangeSubscriptionPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptionsManageBilling, true);
    const data = useLoaderData() as PopupLoaderData;
    const subscription = data.subscription;
    const plans = data.plans;

    const currentPlanId = plans.find((plan) => plan.packageType === subscription?.packageType)?.id;
    const [selectedPlanId, setSelectedPlanId] = useState(String(currentPlanId ?? plans[0]?.id ?? ""));

    const selectedPlan = plans.find((plan) => String(plan.id) === selectedPlanId);
    const additionalBranches = subscription?.additionalBranches ?? 0;

    const currentCost = subscription
        ? computeSubscriptionCost(
              { baseCost: subscription.baseCost, additionalBranchCost: subscription.additionalBranchCost },
              additionalBranches
          )
        : 0;
    const newCost = selectedPlan
        ? computeSubscriptionCost(
              { baseCost: selectedPlan.baseCost, additionalBranchCost: selectedPlan.additionalBranchCost },
              additionalBranches
          )
        : 0;
    const difference = newCost - currentCost;
    const differenceLabel =
        difference === 0
            ? "No change"
            : `${difference > 0 ? "+" : "-"}₱${Math.abs(difference).toLocaleString("en-PH")}/period`;

    return (
        <PopUp title="Change Subscription" size="md" handleCloseProp={handleClose}>
            <Form method="post" className="flex flex-col gap-6">
                <PopupSection
                    title="Subscription Plan"
                    icon={<SubscriptionsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-3">
                        <Text size="normal" weight="medium" variant="crimson">
                            Select a subscription plan for your organization.
                        </Text>

                        {plans.map((plan) => (
                            <ChoiceInput
                                key={plan.id}
                                id={`plan-${plan.id}`}
                                name="subscriptionId"
                                inputVariant="radio"
                                value={String(plan.id)}
                                checked={selectedPlanId === String(plan.id)}
                                onChange={() => setSelectedPlanId(String(plan.id))}
                            >
                                {plan.packageName} ({formatPhp(plan.baseCost)}/{plan.duration} mo)
                            </ChoiceInput>
                        ))}
                    </div>
                </PopupSection>

                <input type="hidden" name="additionalBranches" value={String(additionalBranches)} />

                <PopupSection
                    title="Billing Impact"
                    icon={<PaymentsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-3">
                        <Text size="description" variant="slate-light">
                            Current Cost: ₱{currentCost.toLocaleString("en-PH")}/period
                        </Text>
                        <Text size="description" variant="slate-light">
                            New Cost: ₱{newCost.toLocaleString("en-PH")}/period
                        </Text>
                        <Text size="description" variant="slate-light">
                            Difference: {differenceLabel}
                        </Text>
                        <Text size="small" variant="slate-light">
                            Additional branches are kept the same ({additionalBranches}).
                        </Text>
                    </div>
                </PopupSection>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal" disabled={!selectedPlanId}>
                        Submit
                    </Button>
                </div>
            </Form>
        </PopUp>
    );
}

interface BranchForm {
    location: string;
    accountLimit: string;
    branchEmail: string;
    branchManager: string;
    cityMunicipality: string;
    branchCode: string;
}

export function AddBranchPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.HQ_ADMIN.subscriptions, true);

    const [form, setForm] = useState<BranchForm>({
        location: "",
        accountLimit: "10",
        branchEmail: "",
        branchManager: "",
        cityMunicipality: "",
        branchCode: "",
    });

    const setField = (key: keyof BranchForm) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const inputProps = {
        labelVariant: "small" as const,
        className: "rounded-lg!",
    };

    return (
        <PopUp title="ADD BRANCH" size="lg" handleCloseProp={handleClose}>
            <Form method="post" className="flex flex-col gap-4">
                <PopupSection
                    title="Branch Details"
                    icon={<StorefrontOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <GeneralInput
                        {...inputProps}
                        id="location"
                        name="location"
                        type="text"
                        label="Complete Address / Branch Location"
                        placeholder="Level 2, Greenbelt 5, Legazpi Street, Ayala Center, Makati City"
                        required
                        value={form.location}
                        onChange={setField("location")}
                    />
                </PopupSection>

                <PopupSection
                    title="Branch Information"
                    icon={<BusinessOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-3">
                            <GeneralInput
                                {...inputProps}
                                id="accountLimit"
                                name="accountLimit"
                                type="number"
                                min={1}
                                label="Account Limit"
                                placeholder="10"
                                required
                                value={form.accountLimit}
                                onChange={setField("accountLimit")}
                            />
                            <GeneralInput
                                {...inputProps}
                                id="branchEmail"
                                type="email"
                                label="Branch Email (optional)"
                                placeholder="makati.branch@gmail.com"
                                value={form.branchEmail}
                                onChange={setField("branchEmail")}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <GeneralInput
                                {...inputProps}
                                id="branchManager"
                                type="text"
                                label="Branch Manager (optional)"
                                placeholder="Maria Osiana Buenas Dabocol"
                                value={form.branchManager}
                                onChange={setField("branchManager")}
                            />
                            <GeneralInput
                                {...inputProps}
                                id="cityMunicipality"
                                type="text"
                                label="City/Municipality (optional)"
                                placeholder="Makati City"
                                value={form.cityMunicipality}
                                onChange={setField("cityMunicipality")}
                            />
                        </div>

                        <GeneralInput
                            {...inputProps}
                            id="branchCode"
                            type="text"
                            label="Branch Code (optional)"
                            placeholder="Internal reference"
                            value={form.branchCode}
                            onChange={setField("branchCode")}
                        />

                        <Text size="small" variant="slate-light">
                            Only branch location and account limit are saved. Other fields are for reference.
                        </Text>
                    </div>
                </PopupSection>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="submit" variant="main" size="normal">
                        Register
                    </Button>
                </div>
            </Form>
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

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const params = new URLSearchParams(searchParams);
        if (selectedStatus === "all") {
            params.delete("status");
        } else {
            params.set("status", selectedStatus);
        }

        const query = params.toString();
        navigate(query ? `${ROUTES.HQ_ADMIN.subscriptions}?${query}` : ROUTES.HQ_ADMIN.subscriptions, false);
    };

    return (
        <PopUp title="Filter Status" size="sm" handleCloseProp={handleClose}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-3">
                    {STATUS_OPTIONS.map((option) => (
                        <ChoiceInput
                            key={option.value}
                            id={`status-${option.value}`}
                            name="status"
                            inputVariant="radio"
                            value={option.value}
                            checked={selectedStatus === option.value}
                            onChange={() => setSelectedStatus(option.value)}
                        >
                            {option.label}
                        </ChoiceInput>
                    ))}
                </div>

                <div className="flex w-full justify-end gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="main" size="normal">
                        Apply
                    </Button>
                </div>
            </form>
        </PopUp>
    );
}
