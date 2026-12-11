// Components
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { Button } from "../../Button";
import GeneralInput from "../../inputs/GeneralInput";
import SelectInput from "../../inputs/SelectInput";
import ChoiceInput from "../../inputs/ChoiceInput";

// Icons
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import SubscriptionsOutlinedIcon from "@mui/icons-material/SubscriptionsOutlined";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// General Imports
import { useState } from "react";
import { Form, useLoaderData } from "react-router";
import { ROUTES } from "../../../routes/Routes";

// API Services
import type { BusinessSubscriptionEntry } from "@buybuyin/shared/schema/subscription";
import type { SubscriptionAddPageData } from "../../../api/subscriptionService";

export function SubscriptionFormPopup({ mode }: { mode: "add" | "edit" }) {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.SUPER_ADMIN.subscriptions, true);

    const loadData = useLoaderData();
    const isEdit = mode === "edit";

    const addData = !isEdit ? (loadData as SubscriptionAddPageData) : null;
    const subscription = isEdit ? (loadData as BusinessSubscriptionEntry | null) : null;

    if (isEdit && !subscription) {
        return (
            <PopUp title="Subscription Not Found" handleCloseProp={handleClose}>
                <Text>The business has no subscription to renew.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    const businessOptions = Object.fromEntries(
        (addData?.businesses ?? []).map((business) => [business.name, String(business.id)])
    );
    const planOptions = Object.fromEntries(
        (addData?.plans ?? []).map((plan) => [`${plan.packageName} (₱${plan.baseCost})`, String(plan.id)])
    );

    const defaultBusinessId = businessOptions[0] ? Object.values(businessOptions)[0] : "";
    const defaultPlan = planOptions[0] ? Object.values(planOptions)[0] : "";
    const currentAdditionalBranches = subscription ? String(subscription.additionalBranches) : "0";

    return (
        <PopUp
            title={mode === "add" ? "Add Business Subscription" : "Renew Business Subscription"}
            subtitle={
                mode === "add"
                    ? "Choose a business and a plan to grant it POS access"
                    : "Renew this business's subscription for another period"
            }
            handleCloseProp={handleClose}
        >
            <Form method="post" className="flex flex-col gap-4">
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <StorefrontOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />
                        <Text size="small" weight="bold" variant="crimson">
                            Business Details
                        </Text>
                        <span aria-hidden className="h-px flex-1 bg-crimson/20" />
                    </div>

                    {isEdit ? (
                        <div className="flex flex-col gap-1 rounded-2xl bg-off-white p-3">
                            <Text size="description" weight="medium" variant="brown">
                                Current Plan
                            </Text>
                            <Text size="normal" weight="bold" variant="crimson">
                                {subscription?.packageName}
                            </Text>
                        </div>
                    ) : (
                        <div
                            className="flex flex-col gap-1 cursor-pointer [&_*]:cursor-pointer [&_*]:font-normal"
                            onMouseDown={(e) => e.stopPropagation()}
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <SelectInput
                                id="business"
                                name="businessId"
                                label="Business"
                                labelVariant="small"
                                options={businessOptions}
                                defaultValue={defaultBusinessId}
                                className="rounded-2xl border border-black-400 overflow-hidden"
                            />
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <SubscriptionsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />
                        <Text size="small" weight="bold" variant="crimson">
                            Subscription Details
                        </Text>
                        <span aria-hidden className="h-px flex-1 bg-crimson/20" />
                    </div>

                    <div className="flex flex-col gap-4">
                        {!isEdit && (
                            <div
                                className="flex flex-col gap-1 cursor-pointer [&_*]:cursor-pointer [&_*]:font-normal"
                                onMouseDown={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                            >
                                <SelectInput
                                    id="package"
                                    name="subscriptionId"
                                    label="Subscription Plan"
                                    labelVariant="small"
                                    options={planOptions}
                                    defaultValue={defaultPlan}
                                    className="rounded-2xl border border-black-400 overflow-hidden"
                                />
                            </div>
                        )}

                        <GeneralInput
                            name="additionalBranches"
                            type="number"
                            label="Additional Branches"
                            labelVariant="small"
                            placeholder="0"
                            min={0}
                            defaultValue={isEdit ? currentAdditionalBranches : "0"}
                            required
                        />
                    </div>
                </div>

                <div className="flex gap-2 pt-2">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="main" size="normal" className="flex-1">
                        {mode === "add" ? "Subscribe" : "Renew"}
                    </Button>
                </div>
            </Form>
        </PopUp>
    );
}

export function ManageSubscriptionPopup() {
    const navigate = useNavigatePage();
    const handleClose = () => navigate(ROUTES.SUPER_ADMIN.subscriptions, true);

    const subscription = useLoaderData<BusinessSubscriptionEntry | null>();

    const isDisabled = subscription?.isDisabled ?? false;
    const [selected, setSelected] = useState<string>(isDisabled ? "enable" : "disable");

    if (!subscription) {
        return (
            <PopUp title="Subscription Not Found" handleCloseProp={handleClose}>
                <Text>The business has no subscription to manage.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    const expiresAt = new Date(subscription.expiresAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });

    return (
        <PopUp
            title="Manage Subscription"
            subtitle="Disable or re-enable this business's subscription"
            handleCloseProp={handleClose}
        >
            <div className="flex flex-col gap-1 rounded-2xl bg-off-white p-3">
                <Text size="description" weight="medium" variant="brown">
                    {subscription.packageName} — {subscription.packageType}
                </Text>
                <Text size="description" weight="medium" variant="brown">
                    Expires on {expiresAt}
                </Text>
                <Text size="description" weight="bold" variant={isDisabled ? "crimson" : "brown"}>
                    Currently {isDisabled ? "disabled" : "active"}
                </Text>
            </div>

            <Form id="manageSubscriptionForm" method="post" className="flex flex-col gap-3 pt-4">
                <input type="hidden" name="action" value={selected} />

                <ChoiceInput
                    id="disable"
                    name="manageSubscriptionAction"
                    inputVariant="radio"
                    value="disable"
                    checked={selected === "disable"}
                    onChange={() => setSelected("disable")}
                >
                    Disable Subscription
                </ChoiceInput>

                <ChoiceInput
                    id="enable"
                    name="manageSubscriptionAction"
                    inputVariant="radio"
                    value="enable"
                    checked={selected === "enable"}
                    onChange={() => setSelected("enable")}
                >
                    Enable Subscription
                </ChoiceInput>
            </Form>

            <div className="flex w-full gap-2 pt-6">
                <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                    Cancel
                </Button>
                <Button
                    type="button"
                    variant="main"
                    size="normal"
                    className="flex-1"
                    onClick={() =>
                        (document.getElementById("manageSubscriptionForm") as HTMLFormElement | null)?.requestSubmit()
                    }
                >
                    Confirm
                </Button>
            </div>
        </PopUp>
    );
}

