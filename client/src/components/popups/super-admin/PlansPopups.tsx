// Components
import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import GeneralInput from "../../inputs/GeneralInput";
import TextAreaInput from "../../inputs/TextAreaInput";
import { PopupSection } from "../../partials/PopUpPartials";

// Icons
import SubscriptionsOutlinedIcon from "@mui/icons-material/SubscriptionsOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";
import { Form, useLoaderData } from "react-router";
import { Text } from "../../Text";
import { ROUTES } from "../../../routes/Routes";

// BuyBuyin Shared Imports
import type { SubscriptionPlanEntry } from "@buybuyin/shared/schema/subscription";

export function PlansAddEditPopup({ mode }: { mode: "add" | "edit" }) {
    // Used for redirecting
    const navigate = useNavigatePage();

    const loadData = useLoaderData();
    const plan = mode === "edit" ? (loadData as SubscriptionPlanEntry | null) : null;

    // When triggered, returns the page to the root (exiting the popup)
    const handleClose = () => navigate(ROUTES.SUPER_ADMIN.plans);

    if (mode === "edit" && !plan) {
        return (
            <PopUp title="Plan Not Found" handleCloseProp={handleClose}>
                <Text>The subscription plan you are looking for no longer exists.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    return (
        <PopUp
            title={`${mode === "add" ? "Add New" : "Edit"} Plan`}
            subtitle={
                mode === "add"
                    ? "Fill in the plan details below"
                    : `Editing ${plan?.packageName}. Base plans can be edited but never deleted.`
            }
            handleCloseProp={handleClose}
        >
            <Form method="post" className="flex flex-col gap-4">
                <PopupSection
                    title="Plan Details"
                    icon={<SubscriptionsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-4">
                        <GeneralInput
                            name="packageName"
                            type="text"
                            label="Package Name"
                            labelVariant="small"
                            placeholder="Enter Plan Name"
                            defaultValue={plan?.packageName}
                            required
                        />
                        <TextAreaInput
                            name="description"
                            label="Description"
                            labelVariant="small"
                            placeholder="Short description about the plan"
                            defaultValue={plan?.description ?? ""}
                        />
                    </div>
                </PopupSection>

                <PopupSection
                    title="Pricing"
                    icon={<PaymentsOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-3">
                            <GeneralInput
                                name="baseCost"
                                label="Price"
                                labelVariant="small"
                                type="number"
                                min={0}
                                step="any"
                                placeholder="₱0.00"
                                defaultValue={plan?.baseCost}
                                required
                            />
                            <GeneralInput
                                name="duration"
                                label="Duration (months)"
                                labelVariant="small"
                                type="number"
                                min={1}
                                placeholder="1"
                                defaultValue={plan?.duration}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <GeneralInput
                                name="numberBranches"
                                label="Number of Branches"
                                labelVariant="small"
                                type="number"
                                min={1}
                                placeholder="1"
                                defaultValue={plan?.numberBranches}
                                required
                            />
                            <GeneralInput
                                name="additionalBranchCost"
                                label="Additional Branch Cost"
                                labelVariant="small"
                                type="number"
                                min={0}
                                step="any"
                                placeholder="₱999.00"
                                defaultValue={plan?.additionalBranchCost}
                                required
                            />
                        </div>
                    </div>
                </PopupSection>

                <PopupSection
                    title="Account Limits"
                    icon={<GroupOutlinedIcon aria-hidden className="text-crimson" fontSize="small" />}
                >
                    <div className="grid grid-cols-3 gap-3">
                        <GeneralInput
                            name="hqAdminAccountLimit"
                            label="HQ Admins"
                            labelVariant="small"
                            type="number"
                            min={0}
                            placeholder="10"
                            defaultValue={plan?.hqAdminAccountLimit}
                            required
                        />
                        <GeneralInput
                            name="branchManagerAccountLimit"
                            label="Branch Managers"
                            labelVariant="small"
                            type="number"
                            min={0}
                            placeholder="10"
                            defaultValue={plan?.branchManagerAccountLimit}
                            required
                        />
                        <GeneralInput
                            name="cashierAccountLimit"
                            label="Cashiers"
                            labelVariant="small"
                            type="number"
                            min={0}
                            placeholder="10"
                            defaultValue={plan?.cashierAccountLimit}
                            required
                        />
                    </div>
                </PopupSection>

                <div className="flex gap-2">
                    <Button onClick={handleClose} className="flex-1" variant="secondary" size="normal">
                        Cancel
                    </Button>
                    <Button type="submit" className="flex-1" size="normal">
                        {mode === "add" ? "Add" : "Save"}
                    </Button>
                </div>
            </Form>
        </PopUp>
    );
}

export function PlansDeletePopup() {
    // Used for redirecting
    const navigate = useNavigatePage();

    // When triggered, returns the page to the root (exiting the popup)
    const handleClose = () => navigate(ROUTES.SUPER_ADMIN.plans);

    const plan = useLoaderData<SubscriptionPlanEntry | null>();

    if (!plan) {
        return (
            <PopUp title="Plan Not Found" handleCloseProp={handleClose}>
                <Text>The subscription plan you are looking for no longer exists.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    if (plan.isBase) {
        return (
            <PopUp title="Delete Plan" handleCloseProp={handleClose}>
                <section className="flex flex-col gap-4">
                    <Text>
                        <span className="font-bold">{plan.packageName}</span> is a permanent base plan and cannot be
                        deleted.
                    </Text>
                    <div className="flex gap-2">
                        <Button onClick={handleClose} className="flex-1" variant="secondary" size="normal">
                            Close
                        </Button>
                    </div>
                </section>
            </PopUp>
        );
    }

    const formId = "deletePlanForm";

    return (
        <PopUp title="Delete Plan" subtitle="This action cannot be undone" handleCloseProp={handleClose}>
            <section className="flex flex-col gap-4">
                <Text>
                    Are you sure you want to delete the <span className="font-bold">{plan.packageName}</span> plan?
                </Text>

                <Form id={formId} method="post" />
                <div className="flex gap-2">
                    <Button onClick={handleClose} className="flex-1" variant="secondary" size="normal">
                        Cancel
                    </Button>
                    <Button type="submit" className="flex-1" size="normal" form={formId}>
                        Delete
                    </Button>
                </div>
            </section>
        </PopUp>
    );
}