CREATE TABLE IF NOT EXISTS `onboardingRequests` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `businessName` varchar(160) NOT NULL,
  `industryId` varchar(80) NOT NULL,
  `businessType` varchar(120),
  `contactEmail` varchar(320),
  `setupMode` enum('self_service','assisted') NOT NULL,
  `status` enum('new','reviewing','approved','rejected') NOT NULL DEFAULT 'new',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `onboardingRequests_id` PRIMARY KEY(`id`),
  CONSTRAINT `onboarding_requests_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `onboarding_requests_user_idx` ON `onboardingRequests` (`userId`);
--> statement-breakpoint
CREATE INDEX `onboarding_requests_status_idx` ON `onboardingRequests` (`status`);
--> statement-breakpoint
