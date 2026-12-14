CREATE TABLE \`auditLogs\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int,
	\`actorUserId\` int,
	\`action\` varchar(100) NOT NULL,
	\`entityType\` varchar(80) NOT NULL,
	\`entityId\` varchar(80),
	\`metadata\` json,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT \`auditLogs_id\` PRIMARY KEY(\`id\`)
);
--> statement-breakpoint
CREATE TABLE \`bookings\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`customerId\` int,
	\`serviceId\` int,
	\`bookingNumber\` varchar(48) NOT NULL,
	\`status\` enum('requested','confirmed','completed','cancelled','no_show') NOT NULL DEFAULT 'requested',
	\`startsAt\` timestamp NOT NULL,
	\`endsAt\` timestamp NOT NULL,
	\`notes\` text,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`bookings_id\` PRIMARY KEY(\`id\`),
	CONSTRAINT \`bookings_business_number_unique\` UNIQUE(\`businessId\`,\`bookingNumber\`)
);
--> statement-breakpoint
CREATE TABLE \`businessMembers\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`userId\` int NOT NULL,
	\`role\` enum('admin','manager','staff','viewer') NOT NULL DEFAULT 'staff',
	\`status\` enum('invited','active','disabled') NOT NULL DEFAULT 'active',
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT \`businessMembers_id\` PRIMARY KEY(\`id\`),
	CONSTRAINT \`business_members_unique\` UNIQUE(\`businessId\`,\`userId\`)
);
--> statement-breakpoint
CREATE TABLE \`businesses\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`ownerUserId\` int NOT NULL,
	\`name\` varchar(160) NOT NULL,
	\`slug\` varchar(96) NOT NULL,
	\`industryId\` varchar(80) NOT NULL,
	\`businessType\` varchar(120),
	\`status\` enum('active','suspended','archived') NOT NULL DEFAULT 'active',
	\`currency\` varchar(3) NOT NULL DEFAULT 'NGN',
	\`timezone\` varchar(64) NOT NULL DEFAULT 'Africa/Lagos',
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`businesses_id\` PRIMARY KEY(\`id\`),
	CONSTRAINT \`businesses_slug_unique\` UNIQUE(\`slug\`)
);
--> statement-breakpoint
CREATE TABLE \`customers\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`name\` varchar(160) NOT NULL,
	\`email\` varchar(320),
	\`phone\` varchar(32),
	\`notes\` text,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`customers_id\` PRIMARY KEY(\`id\`)
);
--> statement-breakpoint
CREATE TABLE \`onboardingRequests\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`userId\` int NOT NULL,
	\`businessName\` varchar(160) NOT NULL,
	\`industryId\` varchar(80) NOT NULL,
	\`businessType\` varchar(120),
	\`contactEmail\` varchar(320),
	\`setupMode\` enum('self_service','assisted') NOT NULL,
	\`status\` enum('new','reviewing','approved','rejected') NOT NULL DEFAULT 'new',
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT \`onboardingRequests_id\` PRIMARY KEY(\`id\`)
);
--> statement-breakpoint
CREATE TABLE \`orders\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`customerId\` int,
	\`orderNumber\` varchar(48) NOT NULL,
	\`status\` enum('pending','confirmed','processing','fulfilled','cancelled') NOT NULL DEFAULT 'pending',
	\`paymentStatus\` enum('unpaid','pending','paid','refunded') NOT NULL DEFAULT 'unpaid',
	\`channel\` varchar(32) NOT NULL DEFAULT 'dashboard',
	\`subtotal\` decimal(12,2) NOT NULL,
	\`deliveryFee\` decimal(12,2) NOT NULL DEFAULT '0.00',
	\`total\` decimal(12,2) NOT NULL,
	\`currency\` varchar(3) NOT NULL DEFAULT 'NGN',
	\`notes\` text,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`orders_id\` PRIMARY KEY(\`id\`),
	CONSTRAINT \`orders_business_number_unique\` UNIQUE(\`businessId\`,\`orderNumber\`)
);
--> statement-breakpoint
CREATE TABLE \`products\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`name\` varchar(180) NOT NULL,
	\`sku\` varchar(80),
	\`category\` varchar(120),
	\`description\` text,
	\`price\` decimal(12,2) NOT NULL,
	\`stockQuantity\` int NOT NULL DEFAULT 0,
	\`status\` enum('draft','active','archived') NOT NULL DEFAULT 'active',
	\`images\` json NOT NULL,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`products_id\` PRIMARY KEY(\`id\`),
	CONSTRAINT \`products_business_sku_unique\` UNIQUE(\`businessId\`,\`sku\`)
);
--> statement-breakpoint
CREATE TABLE \`services\` (
	\`id\` int AUTO_INCREMENT NOT NULL,
	\`businessId\` int NOT NULL,
	\`name\` varchar(180) NOT NULL,
	\`description\` text,
	\`durationMinutes\` int NOT NULL DEFAULT 60,
	\`price\` decimal(12,2) NOT NULL,
	\`active\` boolean NOT NULL DEFAULT true,
	\`createdAt\` timestamp NOT NULL DEFAULT (now()),
	\`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT \`services_id\` PRIMARY KEY(\`id\`)
);
--> statement-breakpoint
ALTER TABLE \`auditLogs\` ADD CONSTRAINT \`auditLogs_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`auditLogs\` ADD CONSTRAINT \`auditLogs_actorUserId_users_id_fk\` FOREIGN KEY (\`actorUserId\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`bookings\` ADD CONSTRAINT \`bookings_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`bookings\` ADD CONSTRAINT \`bookings_customerId_customers_id_fk\` FOREIGN KEY (\`customerId\`) REFERENCES \`customers\`(\`id\`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`bookings\` ADD CONSTRAINT \`bookings_serviceId_services_id_fk\` FOREIGN KEY (\`serviceId\`) REFERENCES \`services\`(\`id\`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`businessMembers\` ADD CONSTRAINT \`businessMembers_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`businessMembers\` ADD CONSTRAINT \`businessMembers_userId_users_id_fk\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`businesses\` ADD CONSTRAINT \`businesses_ownerUserId_users_id_fk\` FOREIGN KEY (\`ownerUserId\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`customers\` ADD CONSTRAINT \`customers_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`onboardingRequests\` ADD CONSTRAINT \`onboardingRequests_userId_users_id_fk\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`orders\` ADD CONSTRAINT \`orders_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`orders\` ADD CONSTRAINT \`orders_customerId_customers_id_fk\` FOREIGN KEY (\`customerId\`) REFERENCES \`customers\`(\`id\`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`products\` ADD CONSTRAINT \`products_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE \`services\` ADD CONSTRAINT \`services_businessId_businesses_id_fk\` FOREIGN KEY (\`businessId\`) REFERENCES \`businesses\`(\`id\`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX \`audit_business_created_idx\` ON \`auditLogs\` (\`businessId\`,\`createdAt\`);--> statement-breakpoint
CREATE INDEX \`bookings_business_idx\` ON \`bookings\` (\`businessId\`);--> statement-breakpoint
CREATE INDEX \`bookings_business_schedule_idx\` ON \`bookings\` (\`businessId\`,\`startsAt\`);--> statement-breakpoint
CREATE INDEX \`business_members_user_idx\` ON \`businessMembers\` (\`userId\`);--> statement-breakpoint
CREATE INDEX \`businesses_owner_idx\` ON \`businesses\` (\`ownerUserId\`);--> statement-breakpoint
CREATE INDEX \`customers_business_idx\` ON \`customers\` (\`businessId\`);--> statement-breakpoint
CREATE INDEX \`onboarding_requests_user_idx\` ON \`onboardingRequests\` (\`userId\`);--> statement-breakpoint
CREATE INDEX \`onboarding_requests_status_idx\` ON \`onboardingRequests\` (\`status\`);--> statement-breakpoint
CREATE INDEX \`orders_business_idx\` ON \`orders\` (\`businessId\`);--> statement-breakpoint
CREATE INDEX \`products_business_idx\` ON \`products\` (\`businessId\`);--> statement-breakpoint
CREATE INDEX \`services_business_idx\` ON \`services\` (\`businessId\`);