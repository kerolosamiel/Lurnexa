BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Roles] (
    [RoleId] INT NOT NULL IDENTITY(1,1),
    [RoleName] NVARCHAR(100) NOT NULL,
    CONSTRAINT [Roles_pkey] PRIMARY KEY CLUSTERED ([RoleId])
);

-- CreateTable
CREATE TABLE [dbo].[Users] (
    [UserId] INT NOT NULL IDENTITY(1,1),
    [RoleId] INT NOT NULL,
    [FirstName] NVARCHAR(100) NOT NULL,
    [LastName] NVARCHAR(100),
    [Email] NVARCHAR(255) NOT NULL,
    [Password] NVARCHAR(255) NOT NULL,
    [IsActive] BIT NOT NULL CONSTRAINT [Users_IsActive_df] DEFAULT 1,
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Users_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [LastLoginAt] DATETIME2,
    CONSTRAINT [Users_pkey] PRIMARY KEY CLUSTERED ([UserId]),
    CONSTRAINT [Users_Email_key] UNIQUE NONCLUSTERED ([Email])
);

-- CreateTable
CREATE TABLE [dbo].[Brands] (
    [BrandId] INT NOT NULL IDENTITY(1,1),
    [BrandName] NVARCHAR(150) NOT NULL,
    [LogoUrl] NVARCHAR(500),
    [IsActive] BIT NOT NULL CONSTRAINT [Brands_IsActive_df] DEFAULT 1,
    CONSTRAINT [Brands_pkey] PRIMARY KEY CLUSTERED ([BrandId]),
    CONSTRAINT [Brands_BrandName_key] UNIQUE NONCLUSTERED ([BrandName])
);

-- CreateTable
CREATE TABLE [dbo].[Categories] (
    [CategoryId] INT NOT NULL IDENTITY(1,1),
    [CategoryName] NVARCHAR(150) NOT NULL,
    [Description] NVARCHAR(1000),
    [ImageUrl] NVARCHAR(500),
    [IsActive] BIT NOT NULL CONSTRAINT [Categories_IsActive_df] DEFAULT 1,
    CONSTRAINT [Categories_pkey] PRIMARY KEY CLUSTERED ([CategoryId]),
    CONSTRAINT [Categories_CategoryName_key] UNIQUE NONCLUSTERED ([CategoryName])
);

-- CreateTable
CREATE TABLE [dbo].[Products] (
    [ProductId] INT NOT NULL IDENTITY(1,1),
    [ProductName] NVARCHAR(255) NOT NULL,
    [Description] NVARCHAR(max),
    [SKU] NVARCHAR(100) NOT NULL,
    [Price] DECIMAL(10,2) NOT NULL,
    [IsActive] BIT NOT NULL CONSTRAINT [Products_IsActive_df] DEFAULT 1,
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Products_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [UpdatedAt] DATETIME2,
    [CreatedBy] INT,
    [UpdatedBy] INT,
    [BrandId] INT NOT NULL,
    [CategoryId] INT NOT NULL,
    CONSTRAINT [Products_pkey] PRIMARY KEY CLUSTERED ([ProductId]),
    CONSTRAINT [Products_SKU_key] UNIQUE NONCLUSTERED ([SKU])
);

-- CreateTable
CREATE TABLE [dbo].[ProductImages] (
    [ImageId] INT NOT NULL IDENTITY(1,1),
    [ProductId] INT NOT NULL,
    [ImageUrl] NVARCHAR(500) NOT NULL,
    [IsPrimary] BIT NOT NULL CONSTRAINT [ProductImages_IsPrimary_df] DEFAULT 0,
    [DisplayOrder] INT NOT NULL CONSTRAINT [ProductImages_DisplayOrder_df] DEFAULT 0,
    CONSTRAINT [ProductImages_pkey] PRIMARY KEY CLUSTERED ([ImageId])
);

-- CreateTable
CREATE TABLE [dbo].[Inventories] (
    [InventoryId] INT NOT NULL IDENTITY(1,1),
    [InventoryName] NVARCHAR(150) NOT NULL,
    [Address] NVARCHAR(500),
    CONSTRAINT [Inventories_pkey] PRIMARY KEY CLUSTERED ([InventoryId])
);

-- CreateTable
CREATE TABLE [dbo].[ItemsInventory] (
    [ProductId] INT NOT NULL,
    [InventoryId] INT NOT NULL,
    [QuantityInStock] INT NOT NULL CONSTRAINT [ItemsInventory_QuantityInStock_df] DEFAULT 0,
    [ReorderLevel] INT NOT NULL CONSTRAINT [ItemsInventory_ReorderLevel_df] DEFAULT 0,
    [LastUpdated] DATETIME2 NOT NULL CONSTRAINT [ItemsInventory_LastUpdated_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [ItemsInventory_pkey] PRIMARY KEY CLUSTERED ([ProductId],[InventoryId])
);

-- CreateTable
CREATE TABLE [dbo].[InventoryTransactions] (
    [TransactionId] INT NOT NULL IDENTITY(1,1),
    [Type] NVARCHAR(50) NOT NULL,
    [Quantity] INT NOT NULL,
    [Note] NVARCHAR(500),
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [InventoryTransactions_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [ProductId] INT NOT NULL,
    [OrderId] INT,
    [CreatedBy] INT,
    CONSTRAINT [InventoryTransactions_pkey] PRIMARY KEY CLUSTERED ([TransactionId])
);

-- CreateTable
CREATE TABLE [dbo].[WishListItems] (
    [WishListItemId] INT NOT NULL IDENTITY(1,1),
    [AddedAt] DATETIME2 NOT NULL CONSTRAINT [WishListItems_AddedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [ProductId] INT NOT NULL,
    [UserId] INT NOT NULL,
    CONSTRAINT [WishListItems_pkey] PRIMARY KEY CLUSTERED ([WishListItemId])
);

-- CreateTable
CREATE TABLE [dbo].[Reviews] (
    [ReviewId] INT NOT NULL IDENTITY(1,1),
    [Rating] INT NOT NULL,
    [Comment] NVARCHAR(1000),
    [IsApproved] BIT NOT NULL CONSTRAINT [Reviews_IsApproved_df] DEFAULT 0,
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Reviews_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [ProductId] INT NOT NULL,
    [UserId] INT NOT NULL,
    CONSTRAINT [Reviews_pkey] PRIMARY KEY CLUSTERED ([ReviewId])
);

-- CreateTable
CREATE TABLE [dbo].[Carts] (
    [CartId] INT NOT NULL IDENTITY(1,1),
    [SessionToke] NVARCHAR(255),
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Carts_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [UpdatedAt] DATETIME2,
    [CartItemId] INT,
    [UserId] INT,
    CONSTRAINT [Carts_pkey] PRIMARY KEY CLUSTERED ([CartId]),
    CONSTRAINT [Carts_SessionToke_key] UNIQUE NONCLUSTERED ([SessionToke])
);

-- CreateTable
CREATE TABLE [dbo].[CartItems] (
    [CartItemId] INT NOT NULL IDENTITY(1,1),
    [Quantity] INT NOT NULL,
    [ProductId] INT NOT NULL,
    [CartId] INT NOT NULL,
    CONSTRAINT [CartItems_pkey] PRIMARY KEY CLUSTERED ([CartItemId])
);

-- CreateTable
CREATE TABLE [dbo].[ShippingZones] (
    [ShippingZoneId] INT NOT NULL IDENTITY(1,1),
    [CityName] NVARCHAR(150) NOT NULL,
    [ShippingPrice] DECIMAL(10,2) NOT NULL,
    [IsActive] BIT NOT NULL CONSTRAINT [ShippingZones_IsActive_df] DEFAULT 1,
    CONSTRAINT [ShippingZones_pkey] PRIMARY KEY CLUSTERED ([ShippingZoneId]),
    CONSTRAINT [ShippingZones_CityName_key] UNIQUE NONCLUSTERED ([CityName])
);

-- CreateTable
CREATE TABLE [dbo].[Addresses] (
    [AddressId] INT NOT NULL IDENTITY(1,1),
    [RecipientName] NVARCHAR(150) NOT NULL,
    [Phone] NVARCHAR(30) NOT NULL,
    [AddressLine] NVARCHAR(500) NOT NULL,
    [IsDefault] BIT NOT NULL CONSTRAINT [Addresses_IsDefault_df] DEFAULT 0,
    [UserId] INT NOT NULL,
    [ShippingZoneId] INT NOT NULL,
    CONSTRAINT [Addresses_pkey] PRIMARY KEY CLUSTERED ([AddressId])
);

-- CreateTable
CREATE TABLE [dbo].[OrderStatuses] (
    [StatusId] INT NOT NULL IDENTITY(1,1),
    [StatusName] NVARCHAR(100) NOT NULL,
    [SortOrder] INT NOT NULL,
    CONSTRAINT [OrderStatuses_pkey] PRIMARY KEY CLUSTERED ([StatusId])
);

-- CreateTable
CREATE TABLE [dbo].[Orders] (
    [OrderId] INT NOT NULL IDENTITY(1,1),
    [OrderNumber ] INT NOT NULL,
    [Notes] NVARCHAR(1000),
    [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [Orders_CreatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [UpdatedAt] DATETIME2,
    [UserId] INT NOT NULL,
    [AddressId] INT NOT NULL,
    [StatusId] INT NOT NULL,
    CONSTRAINT [Orders_pkey] PRIMARY KEY CLUSTERED ([OrderId])
);

-- CreateTable
CREATE TABLE [dbo].[OrderItems] (
    [OrderItemId] INT NOT NULL IDENTITY(1,1),
    [ProductNameSnapshot] NVARCHAR(255) NOT NULL,
    [UnitPrice] DECIMAL(10,2) NOT NULL,
    [Quantity] INT NOT NULL,
    [OrderId] INT NOT NULL,
    [ProductId] INT NOT NULL,
    CONSTRAINT [OrderItems_pkey] PRIMARY KEY CLUSTERED ([OrderItemId])
);

-- CreateTable
CREATE TABLE [dbo].[OrderStatusHistories] (
    [HistoryId] INT NOT NULL IDENTITY(1,1),
    [Note] NVARCHAR(500),
    [ChangedAt] DATETIME2 NOT NULL CONSTRAINT [OrderStatusHistories_ChangedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [OrderId] INT NOT NULL,
    [StatusId] INT NOT NULL,
    [ChangedBy] INT,
    CONSTRAINT [OrderStatusHistories_pkey] PRIMARY KEY CLUSTERED ([HistoryId])
);

-- CreateTable
CREATE TABLE [dbo].[Coupons] (
    [CouponId] INT NOT NULL IDENTITY(1,1),
    [Code] NVARCHAR(100) NOT NULL,
    [DiscountType] NVARCHAR(50) NOT NULL,
    [DiscountValue] DECIMAL(10,2) NOT NULL,
    [MinOrderAmount] DECIMAL(10,2),
    [StartDate] DATETIME2,
    [EndDate] DATETIME2,
    [UsageLimit] INT,
    [IsActive] BIT NOT NULL CONSTRAINT [Coupons_IsActive_df] DEFAULT 1,
    CONSTRAINT [Coupons_pkey] PRIMARY KEY CLUSTERED ([CouponId]),
    CONSTRAINT [Coupons_Code_key] UNIQUE NONCLUSTERED ([Code])
);

-- CreateTable
CREATE TABLE [dbo].[Invoices] (
    [InvoiceId] INT NOT NULL IDENTITY(1,1),
    [InvoiceNumber] INT NOT NULL,
    [Subtotal] DECIMAL(10,2) NOT NULL,
    [DiscountAmount] DECIMAL(10,2) NOT NULL CONSTRAINT [Invoices_DiscountAmount_df] DEFAULT 0,
    [ShippingCost] DECIMAL(10,2) NOT NULL CONSTRAINT [Invoices_ShippingCost_df] DEFAULT 0,
    [TaxRate] DECIMAL(5,2) NOT NULL CONSTRAINT [Invoices_TaxRate_df] DEFAULT 0,
    [TaxAmount] DECIMAL(10,2) NOT NULL CONSTRAINT [Invoices_TaxAmount_df] DEFAULT 0,
    [TotalAmount] DECIMAL(10,2) NOT NULL,
    [InvoiceStatus] NVARCHAR(50) NOT NULL,
    [IssuedAt] DATETIME2 NOT NULL CONSTRAINT [Invoices_IssuedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [DueDate] DATETIME2,
    [PaidAt] DATETIME2,
    [OrderId] INT NOT NULL,
    [CouponId] INT,
    CONSTRAINT [Invoices_pkey] PRIMARY KEY CLUSTERED ([InvoiceId])
);

-- CreateTable
CREATE TABLE [dbo].[PaymentsMethod] (
    [PaymentMethodId] INT NOT NULL IDENTITY(1,1),
    [MethodName] NVARCHAR(100) NOT NULL,
    [IsActive] BIT NOT NULL CONSTRAINT [PaymentsMethod_IsActive_df] DEFAULT 1,
    CONSTRAINT [PaymentsMethod_pkey] PRIMARY KEY CLUSTERED ([PaymentMethodId]),
    CONSTRAINT [PaymentsMethod_MethodName_key] UNIQUE NONCLUSTERED ([MethodName])
);

-- CreateTable
CREATE TABLE [dbo].[Payments] (
    [PaymentId] INT NOT NULL IDENTITY(1,1),
    [Amount] DECIMAL(10,2) NOT NULL,
    [PaymentStatus] NVARCHAR(50) NOT NULL,
    [TransactionRef] NVARCHAR(255),
    [PaidAt] DATETIME2,
    [InvoiceId] INT NOT NULL,
    [PaymentMethodId] INT NOT NULL,
    CONSTRAINT [Payments_pkey] PRIMARY KEY CLUSTERED ([PaymentId])
);

-- CreateTable
CREATE TABLE [dbo].[Refunds] (
    [RefundId] INT NOT NULL IDENTITY(1,1),
    [Amount] DECIMAL(10,2) NOT NULL,
    [Reason] NVARCHAR(500),
    [RefundedAt] DATETIME2 NOT NULL CONSTRAINT [Refunds_RefundedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [PaymentId] INT NOT NULL,
    [ProcessedBy] INT,
    CONSTRAINT [Refunds_pkey] PRIMARY KEY CLUSTERED ([RefundId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Users_RoleId_idx] ON [dbo].[Users]([RoleId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Products_BrandId_idx] ON [dbo].[Products]([BrandId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Products_CategoryId_idx] ON [dbo].[Products]([CategoryId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ProductImages_ProductId_idx] ON [dbo].[ProductImages]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [InventoryTransactions_ProductId_idx] ON [dbo].[InventoryTransactions]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [InventoryTransactions_OrderId_idx] ON [dbo].[InventoryTransactions]([OrderId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [InventoryTransactions_CreatedBy_idx] ON [dbo].[InventoryTransactions]([CreatedBy]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [WishListItems_ProductId_idx] ON [dbo].[WishListItems]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [WishListItems_UserId_idx] ON [dbo].[WishListItems]([UserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Reviews_ProductId_idx] ON [dbo].[Reviews]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Reviews_UserId_idx] ON [dbo].[Reviews]([UserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Carts_UserId_idx] ON [dbo].[Carts]([UserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [CartItems_ProductId_idx] ON [dbo].[CartItems]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [CartItems_CartId_idx] ON [dbo].[CartItems]([CartId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Addresses_UserId_idx] ON [dbo].[Addresses]([UserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Addresses_ShippingZoneId_idx] ON [dbo].[Addresses]([ShippingZoneId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Orders_UserId_idx] ON [dbo].[Orders]([UserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Orders_AddressId_idx] ON [dbo].[Orders]([AddressId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Orders_StatusId_idx] ON [dbo].[Orders]([StatusId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OrderItems_OrderId_idx] ON [dbo].[OrderItems]([OrderId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OrderItems_ProductId_idx] ON [dbo].[OrderItems]([ProductId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OrderStatusHistories_OrderId_idx] ON [dbo].[OrderStatusHistories]([OrderId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OrderStatusHistories_StatusId_idx] ON [dbo].[OrderStatusHistories]([StatusId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OrderStatusHistories_ChangedBy_idx] ON [dbo].[OrderStatusHistories]([ChangedBy]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Invoices_OrderId_idx] ON [dbo].[Invoices]([OrderId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Invoices_CouponId_idx] ON [dbo].[Invoices]([CouponId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Payments_InvoiceId_idx] ON [dbo].[Payments]([InvoiceId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Payments_PaymentMethodId_idx] ON [dbo].[Payments]([PaymentMethodId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Refunds_PaymentId_idx] ON [dbo].[Refunds]([PaymentId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Refunds_ProcessedBy_idx] ON [dbo].[Refunds]([ProcessedBy]);

-- AddForeignKey
ALTER TABLE [dbo].[Users] ADD CONSTRAINT [Users_RoleId_fkey] FOREIGN KEY ([RoleId]) REFERENCES [dbo].[Roles]([RoleId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [Products_CreatedBy_fkey] FOREIGN KEY ([CreatedBy]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [Products_UpdatedBy_fkey] FOREIGN KEY ([UpdatedBy]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [Products_BrandId_fkey] FOREIGN KEY ([BrandId]) REFERENCES [dbo].[Brands]([BrandId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [Products_CategoryId_fkey] FOREIGN KEY ([CategoryId]) REFERENCES [dbo].[Categories]([CategoryId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ProductImages] ADD CONSTRAINT [ProductImages_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ItemsInventory] ADD CONSTRAINT [ItemsInventory_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ItemsInventory] ADD CONSTRAINT [ItemsInventory_InventoryId_fkey] FOREIGN KEY ([InventoryId]) REFERENCES [dbo].[Inventories]([InventoryId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[InventoryTransactions] ADD CONSTRAINT [InventoryTransactions_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[InventoryTransactions] ADD CONSTRAINT [InventoryTransactions_OrderId_fkey] FOREIGN KEY ([OrderId]) REFERENCES [dbo].[Orders]([OrderId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[InventoryTransactions] ADD CONSTRAINT [InventoryTransactions_CreatedBy_fkey] FOREIGN KEY ([CreatedBy]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WishListItems] ADD CONSTRAINT [WishListItems_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WishListItems] ADD CONSTRAINT [WishListItems_UserId_fkey] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users]([UserId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Reviews] ADD CONSTRAINT [Reviews_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Reviews] ADD CONSTRAINT [Reviews_UserId_fkey] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Carts] ADD CONSTRAINT [Carts_UserId_fkey] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CartItems] ADD CONSTRAINT [CartItems_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CartItems] ADD CONSTRAINT [CartItems_CartId_fkey] FOREIGN KEY ([CartId]) REFERENCES [dbo].[Carts]([CartId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Addresses] ADD CONSTRAINT [Addresses_UserId_fkey] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Addresses] ADD CONSTRAINT [Addresses_ShippingZoneId_fkey] FOREIGN KEY ([ShippingZoneId]) REFERENCES [dbo].[ShippingZones]([ShippingZoneId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Orders] ADD CONSTRAINT [Orders_UserId_fkey] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Orders] ADD CONSTRAINT [Orders_AddressId_fkey] FOREIGN KEY ([AddressId]) REFERENCES [dbo].[Addresses]([AddressId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Orders] ADD CONSTRAINT [Orders_StatusId_fkey] FOREIGN KEY ([StatusId]) REFERENCES [dbo].[OrderStatuses]([StatusId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OrderItems] ADD CONSTRAINT [OrderItems_OrderId_fkey] FOREIGN KEY ([OrderId]) REFERENCES [dbo].[Orders]([OrderId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OrderItems] ADD CONSTRAINT [OrderItems_ProductId_fkey] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OrderStatusHistories] ADD CONSTRAINT [OrderStatusHistories_OrderId_fkey] FOREIGN KEY ([OrderId]) REFERENCES [dbo].[Orders]([OrderId]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OrderStatusHistories] ADD CONSTRAINT [OrderStatusHistories_StatusId_fkey] FOREIGN KEY ([StatusId]) REFERENCES [dbo].[OrderStatuses]([StatusId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OrderStatusHistories] ADD CONSTRAINT [OrderStatusHistories_ChangedBy_fkey] FOREIGN KEY ([ChangedBy]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Invoices] ADD CONSTRAINT [Invoices_OrderId_fkey] FOREIGN KEY ([OrderId]) REFERENCES [dbo].[Orders]([OrderId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Invoices] ADD CONSTRAINT [Invoices_CouponId_fkey] FOREIGN KEY ([CouponId]) REFERENCES [dbo].[Coupons]([CouponId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_InvoiceId_fkey] FOREIGN KEY ([InvoiceId]) REFERENCES [dbo].[Invoices]([InvoiceId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_PaymentMethodId_fkey] FOREIGN KEY ([PaymentMethodId]) REFERENCES [dbo].[PaymentsMethod]([PaymentMethodId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Refunds] ADD CONSTRAINT [Refunds_PaymentId_fkey] FOREIGN KEY ([PaymentId]) REFERENCES [dbo].[Payments]([PaymentId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Refunds] ADD CONSTRAINT [Refunds_ProcessedBy_fkey] FOREIGN KEY ([ProcessedBy]) REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
