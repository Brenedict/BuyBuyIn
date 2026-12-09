// General Imports
import { Form, useLoaderData } from "react-router";

// Components
import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import { Text } from "../../Text";
import GeneralInput from "../../inputs/GeneralInput";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// BuyBuyIn Shared Imports
import type { CategoryEntry } from "@buybuyin/shared/schema/category";

// Routes & Utils
import { ROUTES } from "../../../routes/Routes";

// Material UI Icons
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";

export function CategoryFormPopup({ mode }: { mode: "add" | "edit" }) {
    const navigate = useNavigatePage();

    const category = useLoaderData<CategoryEntry | null>();

    const handleClose = () => navigate(ROUTES.HQ_ADMIN.catalogue, true);

    if (mode === "edit" && !category) {
        return (
            <PopUp title="Category Not Found" size="md" handleCloseProp={handleClose}>
                <Text>The category you are looking for no longer exists in the catalogue.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    const formId = "categoryForm";

    return (
        <PopUp
            title={mode === "add" ? "Add category" : "Edit category"}
            subtitle={
                mode === "add"
                    ? "Fill in the details to add a category"
                    : "Update the category details below"
            }
            size="md"
            handleCloseProp={handleClose}
        >
            <Form id={formId} method="post" className="flex flex-col gap-4">
                <GeneralInput
                    name="categoryName"
                    type="text"
                    label="Category Name"
                    labelVariant="small"
                    defaultValue={category?.categoryName}
                    required
                />
            </Form>
            <div className="flex w-full gap-2 pt-12">
                <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                    Cancel
                </Button>
                <Button type="submit" variant="main" size="normal" className="flex-1" form={formId}>
                    {mode === "add" ? "Save category" : "Save changes"}
                </Button>
            </div>
        </PopUp>
    );
}

export function CategoryDeletePopup() {
    const navigate = useNavigatePage();

    const category = useLoaderData<CategoryEntry | null>();

    const handleClose = () => navigate(ROUTES.HQ_ADMIN.catalogue, true);

    if (!category) {
        return (
            <PopUp title="Category Not Found" size="md" handleCloseProp={handleClose}>
                <Text>The category you are looking for no longer exists in the catalogue.</Text>
                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    const formId = "categoryDeleteForm";

    return (
        <PopUp title="Delete category" subtitle="This action cannot be undone" size="md" handleCloseProp={handleClose}>
            <section className="flex flex-col gap-4">
                <div className="flex justify-center">
                    <div className="w-fit rounded-full bg-cream px-4 py-1.5">
                        <Text size="normal" weight="bold" variant="brown">
                            {category.categoryName}
                        </Text>
                    </div>
                </div>

                <Text>
                    Are you sure you want to delete <span className="font-bold">{category.categoryName}</span>?
                    Categories that are still linked to products cannot be deleted. This action cannot be undone.
                </Text>

                <div className="flex items-start gap-3 rounded-2xl bg-crimson-muted p-3">
                    <WarningAmberOutlinedIcon className="text-crimson" fontSize="small" />
                    <Text size="description" weight="medium" variant="crimson">
                        This is permanent. Once deleted, this category and its data cannot be recovered.
                    </Text>
                </div>

                <Form id={formId} method="post" />

                <div className="flex w-full gap-2 pt-4">
                    <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="main" size="normal" className="flex-1" form={formId}>
                        Yes, delete
                    </Button>
                </div>
            </section>
        </PopUp>
    );
}
