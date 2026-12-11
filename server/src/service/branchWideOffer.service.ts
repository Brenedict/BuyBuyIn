// General Imports
import type { Request, Response } from "express";
import type { BranchWideOfferUncheckedUpdateInput, BranchWideOfferWhereInput } from "@buybuyin/shared/prisma/models";
import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import type {
    BranchWideOfferEntry,
    BranchWideOfferFormType,
    BranchWideOfferListResponse,
    BranchWideOfferOptionsResponse,
    BranchWideOfferQueryType,
    BranchWideOfferStatusType,
    BranchWideOfferSummary,
} from "@buybuyin/shared/schema/branchWideOffer";
import type { CatalogueProduct } from "@buybuyin/shared/schema/product";

// Models
import BranchWideOfferModel from "../models/branchWideOffer.model";
import ProductModel from "../models/product.model";

// Utils
import { HttpError } from "../utils/error.util";

// ----------------------------- TYPES -----------------------------------------------------

type Requestor = Pick<User, "id" | "role" | "businessId" | "branchId">;
type OfferRow = NonNullable<Awaited<ReturnType<typeof BranchWideOfferModel.getOfferById>>>;
type SummaryRow = Awaited<ReturnType<typeof BranchWideOfferModel.getVisibleSummaryRows>>[number];
type ProductRow = NonNullable<Awaited<ReturnType<typeof ProductModel.getProductById>>>;
type OfferProductInput = BranchWideOfferFormType["products"][number];

type NormalizedOfferInput = {
    offerName: string;
    description: string;
    startDate: Date;
    endDate: Date;
    offerStatus: BranchWideOfferFormType["offerStatus"];
    offerType: BranchWideOfferFormType["offerType"];
    discountType: BranchWideOfferFormType["discountType"];
    overallDiscountValue: number | null;
    products: OfferProductInput[];
};

export type DeleteOfferResult = { message: string; deleted: boolean; archived: boolean };

// ----------------------------- PRIVATE FUNCTIONS -----------------------------------------

const isHqScope = (requestor: Requestor): boolean =>
    requestor.role === RoleType.HQADMIN || requestor.role === RoleType.SUPERADMIN;

const resolveBranchId = (requestor: Requestor): number => {
    if (requestor.branchId === null) {
        throw new HttpError(403, "User is not attached to a branch");
    }

    return requestor.branchId;
};

const resolveBusinessId = (requestor: Requestor): number => {
    if (requestor.businessId === null) {
        throw new HttpError(403, "User is not attached to a business");
    }

    return requestor.businessId;
};

const parseDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

const formatDate = (value: Date): string => value.toISOString().slice(0, 10);

const startOfToday = (): Date => {
    const now = new Date();

    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const normalizeInput = (input: BranchWideOfferFormType): NormalizedOfferInput => {
    const isOverall = input.offerType === "OVERALL";

    return {
        offerName: input.offerName,
        description: input.description,
        startDate: parseDate(input.startDate),
        endDate: parseDate(input.endDate),
        offerStatus: input.offerStatus,
        offerType: input.offerType,
        discountType: isOverall ? (input.discountType ?? null) : null,
        overallDiscountValue: isOverall ? (input.overallDiscountValue ?? null) : null,
        products: isOverall ? [] : input.products,
    };
};

const toOfferProductRows = (products: OfferProductInput[]) =>
    products.map((product) => ({
        productId: product.productId,
        unitDiscountValue: product.unitDiscountValue,
        requiredQuantity: product.requiredQuantity,
        discountType: product.discountType,
    }));

const mapProduct = (product: ProductRow): CatalogueProduct => ({
    id: product.id,
    productName: product.productName,
    basePrice: product.basePrice,
    shelfPrice: product.shelfPrice,
    category: product.productCategories[0]?.category ?? null,
    supplier: product.supplier,
});

const toBranchOfferStatus = (status: string): "ENABLED" | "DISABLED" =>
    status === "DISABLED" ? "DISABLED" : "ENABLED";

const mapEntry = (row: OfferRow, branchId?: number): BranchWideOfferEntry => {
    const branches = row.branchWideOfferBranches.map((association) => ({
        branchId: association.branchId,
        location: association.branch.location,
        branchOfferStatus: toBranchOfferStatus(association.branchOfferStatus),
    }));

    const myBranchStatus =
        branchId === undefined
            ? undefined
            : toBranchOfferStatus(
                  row.branchWideOfferBranches.find((association) => association.branchId === branchId)
                      ?.branchOfferStatus ?? "ENABLED"
              );

    return {
        id: row.id,
        offerName: row.offerName,
        description: row.description,
        startDate: formatDate(row.startDate),
        endDate: formatDate(row.endDate),
        isExclusive: row.isExclusive,
        offerStatus: row.offerStatus,
        offerType: row.offerType,
        discountType: row.discountType,
        overallDiscountValue: row.overallDiscountValue,
        branches,
        products: row.branchWideOfferProducts.map((entry) => ({
            productId: entry.productId,
            productName: entry.product.productName,
            basePrice: entry.product.basePrice,
            shelfPrice: entry.product.shelfPrice,
            unitDiscountValue: entry.unitDiscountValue,
            requiredQuantity: entry.requiredQuantity,
            discountType: entry.discountType,
        })),
        ...(myBranchStatus ? { myBranchStatus } : {}),
    };
};

const buildSummary = (rows: SummaryRow[], totalBranches: number): BranchWideOfferSummary => {
    const today = startOfToday().getTime();
    let activeOffers = 0;

    for (const row of rows) {
        const isWithinDates = row.startDate.getTime() <= today && row.endDate.getTime() >= today;

        if (row.offerStatus === "ENABLED" && isWithinDates) {
            activeOffers += 1;
        }
    }

    return {
        totalOffers: rows.length,
        activeOffers,
        inactiveOffers: rows.length - activeOffers,
        totalBranches,
    };
};

const assertProductsBelongToBusiness = async (businessId: number, products: OfferProductInput[]): Promise<void> => {
    if (products.length === 0) {
        return;
    }

    const productIds = products.map((product) => product.productId);
    const productCount = await ProductModel.count({ where: { id: { in: productIds }, businessId } });

    if (productCount !== productIds.length) {
        throw new HttpError(400, "Product not found in your business");
    }
};

const assertBranchesBelongToBusiness = async (businessId: number, branchIds: number[]): Promise<number[]> => {
    const uniqueBranchIds = [...new Set(branchIds)];

    if (uniqueBranchIds.length === 0) {
        throw new HttpError(400, "Select at least one branch");
    }

    const branchCount = await BranchWideOfferModel.countBranchesForBusiness(businessId, uniqueBranchIds);

    if (branchCount !== uniqueBranchIds.length) {
        throw new HttpError(400, "Branch not found in your business");
    }

    return uniqueBranchIds;
};

const getVisibleOfferOrThrow = async (offerId: number, businessId: number, branchId: number): Promise<OfferRow> => {
    const offer = await BranchWideOfferModel.getVisibleOffer(offerId, businessId, branchId);

    if (!offer) {
        throw new HttpError(404, "Offer not found");
    }

    return offer;
};

const getBusinessOfferOrThrow = async (offerId: number, businessId: number): Promise<OfferRow> => {
    const offer = await BranchWideOfferModel.getOfferForBusiness(offerId, businessId);

    if (!offer) {
        throw new HttpError(404, "Offer not found");
    }

    return offer;
};

const getOwnedExclusiveOfferOrThrow = async (
    offerId: number,
    businessId: number,
    branchId: number
): Promise<OfferRow> => {
    const existing = await getVisibleOfferOrThrow(offerId, businessId, branchId);
    const isBranchExclusive =
        existing.branchWideOfferBranches.length === 1 && existing.branchWideOfferBranches[0]?.branchId === branchId;

    if (!existing.isExclusive || !isBranchExclusive) {
        throw new HttpError(403, "You can only update offers exclusive to your branch");
    }

    return existing;
};

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    resolveBranchId,
    resolveBusinessId,

    async getOffers(requestor: Requestor, query: BranchWideOfferQueryType): Promise<BranchWideOfferListResponse> {
        const businessId = resolveBusinessId(requestor);
        const branchId = isHqScope(requestor) ? null : resolveBranchId(requestor);
        const { search, offerStatus, offerType, page, limit } = query;

        const filters: BranchWideOfferWhereInput[] = [
            branchId === null ? { businessId } : BranchWideOfferModel.getVisibleWhere(businessId, branchId),
        ];

        if (search) {
            filters.push({
                OR: [
                    { offerName: { contains: search, mode: "insensitive" } },
                    { description: { contains: search, mode: "insensitive" } },
                ],
            });
        }

        const effectiveOfferStatus = branchId === null ? offerStatus : "ENABLED";

        if (effectiveOfferStatus) {
            filters.push({ offerStatus: effectiveOfferStatus });
        }

        if (offerType) {
            filters.push({ offerType });
        }

        const where: BranchWideOfferWhereInput = { AND: filters };

        const [offers, total, summaryRows, totalBranches] = await Promise.all([
            BranchWideOfferModel.getOffers({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [{ startDate: "desc" }, { id: "desc" }],
            }),
            BranchWideOfferModel.count({ where }),
            branchId === null
                ? BranchWideOfferModel.getBusinessSummaryRows(businessId)
                : BranchWideOfferModel.getVisibleSummaryRows(businessId, branchId),
            BranchWideOfferModel.countBusinessBranches(businessId),
        ]);

        return {
            items: offers.map((offer) => mapEntry(offer, branchId ?? undefined)),
            summary: buildSummary(summaryRows, totalBranches),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        };
    },

    async getOffer(requestor: Requestor, offerId: number): Promise<BranchWideOfferEntry> {
        const businessId = resolveBusinessId(requestor);
        const branchId = isHqScope(requestor) ? undefined : resolveBranchId(requestor);
        const offer = isHqScope(requestor)
            ? await getBusinessOfferOrThrow(offerId, businessId)
            : await getVisibleOfferOrThrow(offerId, businessId, branchId as number);

        if (!isHqScope(requestor) && offer.offerStatus !== "ENABLED") {
            throw new HttpError(404, "Offer not found");
        }

        return mapEntry(offer, branchId);
    },

    async getOptions(requestor: Requestor): Promise<BranchWideOfferOptionsResponse> {
        const businessId = resolveBusinessId(requestor);

        const products = await ProductModel.getProducts({
            where: { businessId },
            orderBy: { productName: "asc" },
        });

        if (isHqScope(requestor)) {
            const branches = await BranchWideOfferModel.getBranchesForBusiness(businessId);

            return {
                products: products.map(mapProduct),
                branches: branches.map((branch) => ({
                    branchId: branch.id,
                    location: branch.location,
                    branchOfferStatus: "ENABLED" as const,
                })),
            };
        }

        const branch = await BranchWideOfferModel.getBranchForBusiness(resolveBranchId(requestor), businessId);

        return {
            products: products.map(mapProduct),
            branches: branch
                ? [
                      {
                          branchId: branch.id,
                          location: branch.location,
                          branchOfferStatus: "ENABLED" as const,
                      },
                  ]
                : [],
        };
    },

    async createOffer(requestor: Requestor, input: BranchWideOfferFormType): Promise<BranchWideOfferEntry> {
        const businessId = resolveBusinessId(requestor);
        const normalized = normalizeInput(input);

        await assertProductsBelongToBusiness(businessId, normalized.products);

        const isExclusive = input.isExclusive;
        const branchIds = isExclusive ? await assertBranchesBelongToBusiness(businessId, input.branchIds) : [];

        const offer = await BranchWideOfferModel.createOffer({
            offerName: normalized.offerName,
            description: normalized.description,
            startDate: normalized.startDate,
            endDate: normalized.endDate,
            offerStatus: normalized.offerStatus,
            offerType: normalized.offerType,
            discountType: normalized.discountType,
            overallDiscountValue: normalized.overallDiscountValue,
            isExclusive,
            businessId,
            branchWideOfferBranches: { create: branchIds.map((branchId) => ({ branchId })) },
            branchWideOfferProducts: { create: toOfferProductRows(normalized.products) },
        });

        return mapEntry(offer);
    },

    async updateOffer(
        requestor: Requestor,
        offerId: number,
        input: BranchWideOfferFormType
    ): Promise<BranchWideOfferEntry> {
        const businessId = resolveBusinessId(requestor);
        const normalized = normalizeInput(input);

        await assertProductsBelongToBusiness(businessId, normalized.products);

        const data: BranchWideOfferUncheckedUpdateInput = {
            offerName: normalized.offerName,
            description: normalized.description,
            startDate: normalized.startDate,
            endDate: normalized.endDate,
            offerStatus: normalized.offerStatus,
            offerType: normalized.offerType,
            discountType: normalized.discountType,
            overallDiscountValue: normalized.overallDiscountValue,
        };

        await getBusinessOfferOrThrow(offerId, businessId);

        const isExclusive = input.isExclusive;
        const branchIds = isExclusive ? await assertBranchesBelongToBusiness(businessId, input.branchIds) : [];

        const offer = await BranchWideOfferModel.updateOfferWithBranchesAndProducts(
            offerId,
            { ...data, isExclusive },
            branchIds,
            toOfferProductRows(normalized.products)
        );

        return mapEntry(offer);
    },

    async updateOfferStatus(
        requestor: Requestor,
        offerId: number,
        offerStatus: BranchWideOfferStatusType
    ): Promise<BranchWideOfferEntry> {
        const businessId = resolveBusinessId(requestor);

        if (isHqScope(requestor)) {
            await getBusinessOfferOrThrow(offerId, businessId);
        } else {
            await getOwnedExclusiveOfferOrThrow(offerId, businessId, resolveBranchId(requestor));
        }

        const offer = await BranchWideOfferModel.updateOfferStatus(offerId, offerStatus);

        return mapEntry(offer, isHqScope(requestor) ? undefined : resolveBranchId(requestor));
    },

    async updateBranchOfferStatus(
        requestor: Requestor,
        offerId: number,
        branchOfferStatus: "ENABLED" | "DISABLED"
    ): Promise<BranchWideOfferEntry> {
        const businessId = resolveBusinessId(requestor);
        const branchId = resolveBranchId(requestor);

        await getVisibleOfferOrThrow(offerId, businessId, branchId);
        await BranchWideOfferModel.upsertBranchOfferStatus(offerId, branchId, branchOfferStatus);

        const offer = await getVisibleOfferOrThrow(offerId, businessId, branchId);

        return mapEntry(offer, branchId);
    },

    async deleteOffer(requestor: Requestor, offerId: number): Promise<DeleteOfferResult> {
        const businessId = resolveBusinessId(requestor);

        await getBusinessOfferOrThrow(offerId, businessId);

        await BranchWideOfferModel.detachAllBranches(offerId);

        const transactionItems = await BranchWideOfferModel.countTransactionItems(offerId);

        if (transactionItems > 0) {
            await BranchWideOfferModel.archiveOfferById(offerId);

            return { message: "Offer archived", deleted: false, archived: true };
        }

        await BranchWideOfferModel.deleteOfferById(offerId);

        return { message: "Offer deleted", deleted: true, archived: false };
    },

    parseOfferId(req: Request, res: Response): number | null {
        const offerId = Number(req.params.offerId);

        if (!Number.isInteger(offerId) || offerId <= 0) {
            res.status(404).json({ error: "Offer not found" });
            return null;
        }

        return offerId;
    },
};
