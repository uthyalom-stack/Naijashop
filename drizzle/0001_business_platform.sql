CREATE TABLE IF NOT EXISTS `businesses` (
 `id` int AUTO_INCREMENT NOT NULL, `ownerUserId` int NOT NULL, `name` varchar(160) NOT NULL,
 `slug` varchar(96) NOT NULL, `industryId` varchar(80) NOT NULL, `businessType` varchar(120),
 `status` enum('active','suspended','archived') NOT NULL DEFAULT 'active', `currency` varchar(3) NOT NULL DEFAULT 'NGN',
 `timezone` varchar(64) NOT NULL DEFAULT 'Africa/Lagos', `createdAt` timestamp NOT NULL DEFAULT (now()),
 `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `businesses_id` PRIMARY KEY(`id`), CONSTRAINT `businesses_slug_unique` UNIQUE(`slug`),
 CONSTRAINT `businesses_owner_fk` FOREIGN KEY (`ownerUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE INDEX `businesses_owner_idx` ON `businesses` (`ownerUserId`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `businessMembers` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `userId` int NOT NULL,
 `role` enum('admin','manager','staff','viewer') NOT NULL DEFAULT 'staff',
 `status` enum('invited','active','disabled') NOT NULL DEFAULT 'active', `createdAt` timestamp NOT NULL DEFAULT (now()),
 CONSTRAINT `businessMembers_id` PRIMARY KEY(`id`), CONSTRAINT `business_members_unique` UNIQUE(`businessId`,`userId`),
 CONSTRAINT `business_members_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
 CONSTRAINT `business_members_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `business_members_user_idx` ON `businessMembers` (`userId`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `products` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `name` varchar(180) NOT NULL,
 `sku` varchar(80), `category` varchar(120), `description` text, `price` decimal(12,2) NOT NULL,
 `stockQuantity` int NOT NULL DEFAULT 0, `status` enum('draft','active','archived') NOT NULL DEFAULT 'active',
 `images` json NOT NULL, `createdAt` timestamp NOT NULL DEFAULT (now()),
 `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `products_id` PRIMARY KEY(`id`),
 CONSTRAINT `products_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `products_business_idx` ON `products` (`businessId`);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_business_sku_unique` ON `products` (`businessId`,`sku`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `customers` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `name` varchar(160) NOT NULL,
 `email` varchar(320), `phone` varchar(32), `notes` text,
 `createdAt` timestamp NOT NULL DEFAULT (now()), `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `customers_id` PRIMARY KEY(`id`),
 CONSTRAINT `customers_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `customers_business_idx` ON `customers` (`businessId`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `services` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `name` varchar(180) NOT NULL,
 `description` text, `durationMinutes` int NOT NULL DEFAULT 60, `price` decimal(12,2) NOT NULL,
 `active` boolean NOT NULL DEFAULT true, `createdAt` timestamp NOT NULL DEFAULT (now()),
 `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `services_id` PRIMARY KEY(`id`),
 CONSTRAINT `services_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `services_business_idx` ON `services` (`businessId`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `orders` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `customerId` int,
 `orderNumber` varchar(48) NOT NULL, `status` enum('pending','confirmed','processing','fulfilled','cancelled') NOT NULL DEFAULT 'pending',
 `paymentStatus` enum('unpaid','pending','paid','refunded') NOT NULL DEFAULT 'unpaid',
 `channel` varchar(32) NOT NULL DEFAULT 'dashboard', `subtotal` decimal(12,2) NOT NULL,
 `deliveryFee` decimal(12,2) NOT NULL DEFAULT '0.00', `total` decimal(12,2) NOT NULL,
 `currency` varchar(3) NOT NULL DEFAULT 'NGN', `notes` text,
 `createdAt` timestamp NOT NULL DEFAULT (now()), `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `orders_id` PRIMARY KEY(`id`), CONSTRAINT `orders_business_number_unique` UNIQUE(`businessId`,`orderNumber`),
 CONSTRAINT `orders_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
 CONSTRAINT `orders_customer_fk` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX `orders_business_idx` ON `orders` (`businessId`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `bookings` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int NOT NULL, `customerId` int, `serviceId` int,
 `bookingNumber` varchar(48) NOT NULL, `status` enum('requested','confirmed','completed','cancelled','no_show') NOT NULL DEFAULT 'requested',
 `startsAt` timestamp NOT NULL, `endsAt` timestamp NOT NULL, `notes` text,
 `createdAt` timestamp NOT NULL DEFAULT (now()), `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT `bookings_id` PRIMARY KEY(`id`), CONSTRAINT `bookings_business_number_unique` UNIQUE(`businessId`,`bookingNumber`),
 CONSTRAINT `bookings_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
 CONSTRAINT `bookings_customer_fk` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE SET NULL,
 CONSTRAINT `bookings_service_fk` FOREIGN KEY (`serviceId`) REFERENCES `services`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX `bookings_business_idx` ON `bookings` (`businessId`);
--> statement-breakpoint
CREATE INDEX `bookings_business_schedule_idx` ON `bookings` (`businessId`,`startsAt`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `auditLogs` (
 `id` int AUTO_INCREMENT NOT NULL, `businessId` int, `actorUserId` int, `action` varchar(100) NOT NULL,
 `entityType` varchar(80) NOT NULL, `entityId` varchar(80), `metadata` json,
 `createdAt` timestamp NOT NULL DEFAULT (now()), CONSTRAINT `auditLogs_id` PRIMARY KEY(`id`),
 CONSTRAINT `audit_logs_business_fk` FOREIGN KEY (`businessId`) REFERENCES `businesses`(`id`) ON DELETE CASCADE,
 CONSTRAINT `audit_logs_actor_fk` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX `audit_business_created_idx` ON `auditLogs` (`businessId`,`createdAt`);
--> statement-breakpoint
