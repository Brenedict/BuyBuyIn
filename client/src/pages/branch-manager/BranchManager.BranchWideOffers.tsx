// General Imports
import { Form, Outlet, useLoaderData, useSearchParams } from "react-router";
import type { MouseEvent } from "react";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import SearchInput from "../../components/inputs/SearchInput";
import Icon from "../../components/Icon";

// MUI Icons
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { useFormSearchParams } from "../../hooks/useFormSearchParams";

// API Services
import type { BranchWideOffersPageData } from "../../api/branchWideOfferService";

// BuyBuyIn Shared Imports
import type { BranchWideOfferEntry, BranchWideOfferStatusType } from "@buybuyin/shared/schema/branchWideOffer";

// Routes & Utils
import { ROUTES } from "../../routes/Routes";
import { formatMonthDay } from "../../utils/dateUtils";
import { formatBranchId } from "../../utils/formatId";

type StatusVariant = "enabled" | "disabled" | "draft";

const STATUS_CLASSES: Record<StatusVariant, string> = {
    enabled: "bg-crimson text-cream font-bold",
    disabled: "bg-slate-light text-cream font-bold",
    draft: "bg-slate-medium/90 text-cream font-bold",
};

const getStatusVariant = (status: BranchWideOfferStatusType): StatusVariant => status.toLowerCase() as StatusVariant;

function OfferCard({ offer }: { offer: BranchWideOfferEntry }) {
    const navigate = useNavigatePage();

    const viewPath = ROUTES.BRANCH_MANAGER.branchOffersView(String(offer.id));
    const branchStatus = offer.myBranchStatus ?? "ENABLED";
    const status = getStatusVariant(branchStatus);

    // Opens the View Offer popup for the chosen offer
    const handleView = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        navigate(viewPath, true);
    };

    return (
        <Card dropShadow={true} className="bg-off-white rounded-2xl h-full">
            <Card.Body className="flex flex-col justify-between h-full min-h-40 gap-4">
                <div className="flex justify-between items-start gap-2">
                    <Text weight="extraBold" size="big" variant="crimson" className="leading-tight">
                        {offer.offerName}
                    </Text>

                    <Text size="description" weight="medium" variant="crimson" className="shrink-0">
                        {offer.isExclusive ? "Exclusive" : "All Branches"}
                    </Text>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Text weight="bold" size="description" variant="maroon">
                        {formatMonthDay(new Date(offer.startDate))} - {formatMonthDay(new Date(offer.endDate))}
                    </Text>
                </div>

                <div className="flex flex-row justify-between items-center mt-auto pt-2">
                    <div className={`w-fit px-3 py-1 rounded-xl text-normal ${STATUS_CLASSES[status]}`}>
                        {branchStatus.toLowerCase()}
                    </div>

                    <Button
                        type="button"
                        size="small"
                        variant="main"
                        leftIcon={VisibilityOutlinedIcon}
                        className="border-0! shadow!"
                        onClick={handleView}
                    >
                        View
                    </Button>
                </div>
            </Card.Body>
        </Card>
    );
}

function PaginationFooter({
    page,
    totalPages,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}) {
    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

    return (
        <Card.Footer bordered={false} className="flex justify-end gap-2 px-8 pb-8">
            <Button
                type="button"
                variant="secondary"
                size="small"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
            >
                Previous
            </Button>

            {pages.map((pageNumber) => (
                <Button
                    key={pageNumber}
                    type="button"
                    variant={pageNumber === page ? "main" : "secondary"}
                    size="small"
                    onClick={() => onPageChange(pageNumber)}
                >
                    {pageNumber}
                </Button>
            ))}

            <Button
                type="button"
                variant="secondary"
                size="small"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
            >
                Next
            </Button>
        </Card.Footer>
    );
}

export function BranchManager_BranchWideOffers() {
    const { list, options } = useLoaderData<BranchWideOffersPageData>();

    const [searchParams, setSearchParams] = useSearchParams();
    const { values, handleChange } = useFormSearchParams({ search: "", page: "" });

    const branch = options.branches[0];
    const branchDetails = branch ? `Branch ${formatBranchId(branch.branchId)}` : "No branch assigned";

    const normalizedQuery = values.search.trim().toLowerCase();
    const filteredOffers = list.items.filter((offer) => {
        if (!normalizedQuery) return true;
        const dateRange = `${formatMonthDay(new Date(offer.startDate))} - ${formatMonthDay(new Date(offer.endDate))}`;
        return (
            offer.offerName.toLowerCase().includes(normalizedQuery) || dateRange.toLowerCase().includes(normalizedQuery)
        );
    });

    const statCards = [
        {
            label: "Total Offers In This Branch",
            value: list.summary.totalOffers,
            icon: LocalOfferOutlinedIcon,
        },
        {
            label: "Active Offers",
            value: list.summary.activeOffers,
            icon: EventAvailableOutlinedIcon,
        },
        {
            label: "Inactive / Expired",
            value: list.summary.inactiveOffers,
            icon: WarningAmberOutlinedIcon,
        },
        {
            label: "Total Branches",
            value: list.summary.totalBranches,
            icon: StorefrontOutlinedIcon,
        },
    ];

    const handlePageChange = (page: number) => {
        const nextParams = new URLSearchParams(searchParams);

        if (page <= 1) {
            nextParams.delete("page");
        } else {
            nextParams.set("page", String(page));
        }

        setSearchParams(nextParams);
    };

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-8 py-6 px-10">
                {/* --- HEADER SECTION --- */}
                <div className="flex flex-row flex-wrap items-start justify-between gap-6">
                    <div className="space-y-1">
                        <Text weight="extraBold" size="large" variant="crimson">
                            Branch-Wide Offers
                        </Text>
                        <Text size="big" variant="brown" weight="light" className="leading-snug">
                            Review offers available to your branch.
                        </Text>
                    </div>

                    <Card isGlass={false} dropShadow={true} className="rounded-2xl bg-off-white px-6 py-4">
                        <Text weight="bold" size="normal" variant="black">
                            Branch Details
                        </Text>
                        <Text weight="extraBold" size="bigger" variant="crimson">
                            {branch ? branch.location : "No branch assigned"}
                        </Text>
                        <Text size="normal" variant="black">
                            {branchDetails}
                        </Text>
                    </Card>
                </div>

                {/* --- STATS GRID SECTION --- */}
                <div className="grid grid-cols-4 gap-6">
                    {statCards.map((stat) => (
                        <Card
                            key={stat.label}
                            isGlass={false}
                            dropShadow={true}
                            className="flex-1 rounded-2xl bg-off-white py-2"
                        >
                            {" "}
                            <Card.Body className="flex flex-col gap-2 justify-center h-full">
                                <Text size="description" variant="black" className="uppercase">
                                    {stat.label}
                                </Text>
                                <div className="flex flex-row items-center gap-4 mt-2">
                                    <Icon icon={stat.icon} size="bigger" variant="crimson" />
                                    <Text size="bigger" weight="extraBold" variant="crimson" className="text-5xl">
                                        {stat.value}
                                    </Text>
                                </div>
                            </Card.Body>
                        </Card>
                    ))}
                </div>

                {/* --- OFFERS SECTION --- */}
                <Card isGlass={false} dropShadow={true} className="mt-4 flex flex-col">
                    <Card.Header
                        bordered={false}
                        className="flex flex-row flex-wrap items-center justify-between gap-4 px-8 pt-6"
                    >
                        <Text weight="extraBold" size="bigger" variant="crimson">
                            Offers
                        </Text>
                    </Card.Header>

                    <Card.Body className="px-8 pb-6">
                        <div className="rounded-2xl border border-brown/15 bg-cream/20 p-6">
                            {filteredOffers.length === 0 ? (
                                <div className="flex items-center justify-center rounded-xl border border-dashed border-brown/20 bg-off-white/60 px-6 py-10">
                                    <Text variant="slate-light" size="normal" weight="medium">
                                        {normalizedQuery
                                            ? `No offers match "${values.search}".`
                                            : "No offers found."}
                                    </Text>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
                                    {filteredOffers.map((offer) => (
                                        <OfferCard key={offer.id} offer={offer} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </Card.Body>

                    <PaginationFooter
                        page={list.pagination.page}
                        totalPages={list.pagination.totalPages}
                        onPageChange={handlePageChange}
                    />
                </Card>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default BranchManager_BranchWideOffers;
