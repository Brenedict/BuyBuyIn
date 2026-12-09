-- AlterTable: add businessId as nullable for backfill
ALTER TABLE "Category" ADD COLUMN "businessId" INTEGER;

-- Backfill category businessId from linked products.
-- Categories linked to a single business get that businessId.
WITH category_business AS (
    SELECT pc."categoryId", MIN(p."businessId") AS "businessId"
    FROM "ProductCategory" pc
    JOIN "Product" p ON p."id" = pc."productId"
    WHERE p."businessId" IS NOT NULL
    GROUP BY pc."categoryId"
)
UPDATE "Category" c
SET "businessId" = cb."businessId"
FROM category_business cb
WHERE c."id" = cb."categoryId";

-- For categories linked to multiple businesses, duplicate the category per extra business
-- and point that business's ProductCategory rows at the duplicated category.
DO $$
DECLARE
    rec RECORD;
    new_category_id INTEGER;
BEGIN
    FOR rec IN
        SELECT pc."categoryId", p."businessId"
        FROM "ProductCategory" pc
        JOIN "Product" p ON p."id" = pc."productId"
        WHERE p."businessId" IS NOT NULL
        GROUP BY pc."categoryId", p."businessId"
        HAVING p."businessId" <> (
            SELECT MIN(p2."businessId")
            FROM "ProductCategory" pc2
            JOIN "Product" p2 ON p2."id" = pc2."productId"
            WHERE pc2."categoryId" = pc."categoryId" AND p2."businessId" IS NOT NULL
        )
    LOOP
        SELECT c2."id" INTO new_category_id
        FROM "Category" c2
        WHERE c2."categoryName" = (SELECT "categoryName" FROM "Category" WHERE "id" = rec."categoryId")
          AND c2."businessId" = rec."businessId"
        LIMIT 1;

        IF new_category_id IS NULL THEN
            INSERT INTO "Category" ("categoryName", "businessId")
            SELECT "categoryName", rec."businessId"
            FROM "Category"
            WHERE "id" = rec."categoryId"
            RETURNING "id" INTO new_category_id;
        END IF;

        UPDATE "ProductCategory" pc
        SET "categoryId" = new_category_id
        FROM "Product" p
        WHERE pc."productId" = p."id"
          AND pc."categoryId" = rec."categoryId"
          AND p."businessId" = rec."businessId";
    END LOOP;
END $$;

-- Delete orphan categories that have no product links (cannot infer business scope).
DELETE FROM "Category" c
WHERE c."businessId" IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM "ProductCategory" pc WHERE pc."categoryId" = c."id"
  );

-- Any remaining null businessId means linked products with null businessId; fail loudly.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "Category" WHERE "businessId" IS NULL) THEN
        RAISE EXCEPTION 'Cannot scope Category rows: some categories are linked only to products with NULL businessId';
    END IF;
END $$;

-- Enforce non-null and constraints
ALTER TABLE "Category" ALTER COLUMN "businessId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Category_businessId_idx" ON "Category"("businessId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_businessId_categoryName_key" ON "Category"("businessId", "categoryName");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
