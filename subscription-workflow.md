1. BuyBuyIn has predetermined subscription plans. Contains the following limitations:
    - Amount of branches they can make
    - HQ Admin accounts count
    - Cashier account count
    - Branch manager account count

2. A business should not be able to operate if they don't have a subcription/haven't renewed.
    - A business's subscription is defined by the model. Where in every month subscription is a new subscription row.

    ```prisma
         model BusinessSubscription {
             id                 Int      @id @default(autoincrement())
             dateApplied        DateTime
             additionalBranches Int
             totalCost          Float
             totalAccountLimit  Int

             // Many-to-one connections
             subscription   Subscription? @relation(fields: [subscriptionId], references: [id])
             subscriptionId Int?
             business       Business?     @relation(fields: [businessId], references: [id])
             businessId     Int?
         }
    ```

3. I want you to enforce this onto the system. Enforce the account limitation logic. Enforce that a business must have a subscription, if their subscription is expired prevent logins of accounts related to that business.
