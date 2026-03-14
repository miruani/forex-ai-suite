CREATE TABLE `executed_trades` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`signalId` int,
	`symbol` varchar(20) NOT NULL,
	`direction` enum('long','short') NOT NULL,
	`entryPrice` decimal(18,8) NOT NULL,
	`entryTime` timestamp NOT NULL,
	`exitPrice` decimal(18,8),
	`exitTime` timestamp,
	`quantity` decimal(20,8) NOT NULL,
	`riskAmount` decimal(18,8) NOT NULL,
	`profitLoss` decimal(18,8),
	`profitLossPercent` decimal(6,2),
	`status` enum('open','closed','cancelled') NOT NULL DEFAULT 'open',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `executed_trades_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `market_data` (
	`id` int AUTO_INCREMENT NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`assetType` enum('forex','crypto','commodity') NOT NULL,
	`timestamp` timestamp NOT NULL,
	`open` decimal(18,8) NOT NULL,
	`high` decimal(18,8) NOT NULL,
	`low` decimal(18,8) NOT NULL,
	`close` decimal(18,8) NOT NULL,
	`volume` decimal(20,2),
	`timeframe` varchar(10) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `market_data_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `risk_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`riskPercentPerTrade` decimal(3,2) NOT NULL DEFAULT '1.00',
	`minRiskRewardRatio` decimal(3,2) NOT NULL DEFAULT '2.00',
	`maxTradesPerDay` int NOT NULL DEFAULT 3,
	`accountBalance` decimal(18,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `risk_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `risk_settings_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `technical_indicators` (
	`id` int AUTO_INCREMENT NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`timeframe` varchar(10) NOT NULL,
	`timestamp` timestamp NOT NULL,
	`sma20` decimal(18,8),
	`sma50` decimal(18,8),
	`sma200` decimal(18,8),
	`rsi` decimal(5,2),
	`macdLine` decimal(18,8),
	`macdSignal` decimal(18,8),
	`macdHistogram` decimal(18,8),
	`atr` decimal(18,8),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `technical_indicators_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trade_journal` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tradeId` int,
	`title` varchar(255) NOT NULL,
	`entry` text NOT NULL,
	`emotion` enum('fear','greed','neutral','confident'),
	`lessonsLearned` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trade_journal_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trade_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`bias` enum('bullish','bearish','neutral') NOT NULL,
	`entryPrice` decimal(18,8) NOT NULL,
	`stopLoss` decimal(18,8) NOT NULL,
	`takeProfitTarget1` decimal(18,8) NOT NULL,
	`takeProfitTarget2` decimal(18,8),
	`riskAmount` decimal(18,8) NOT NULL,
	`rewardAmount` decimal(18,8) NOT NULL,
	`riskRewardRatio` decimal(5,2) NOT NULL,
	`confidence` enum('low','medium','high') NOT NULL,
	`reasoning` text,
	`marketStructure` text,
	`smartMoneyAnalysis` text,
	`technicalAnalysis` text,
	`status` enum('pending','active','closed','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	CONSTRAINT `trade_signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`message` text NOT NULL,
	`payload` text,
	`status` enum('received','processed','error') NOT NULL DEFAULT 'received',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `trades_userId_idx` ON `executed_trades` (`userId`);--> statement-breakpoint
CREATE INDEX `trades_symbol_idx` ON `executed_trades` (`symbol`);--> statement-breakpoint
CREATE INDEX `trades_status_idx` ON `executed_trades` (`status`);--> statement-breakpoint
CREATE INDEX `symbol_timeframe_idx` ON `market_data` (`symbol`,`timeframe`);--> statement-breakpoint
CREATE INDEX `timestamp_idx` ON `market_data` (`timestamp`);--> statement-breakpoint
CREATE INDEX `indicators_symbol_timeframe_idx` ON `technical_indicators` (`symbol`,`timeframe`);--> statement-breakpoint
CREATE INDEX `journal_userId_idx` ON `trade_journal` (`userId`);--> statement-breakpoint
CREATE INDEX `signals_userId_idx` ON `trade_signals` (`userId`);--> statement-breakpoint
CREATE INDEX `signals_symbol_idx` ON `trade_signals` (`symbol`);--> statement-breakpoint
CREATE INDEX `signals_status_idx` ON `trade_signals` (`status`);--> statement-breakpoint
CREATE INDEX `webhooks_userId_idx` ON `webhook_events` (`userId`);--> statement-breakpoint
CREATE INDEX `webhooks_status_idx` ON `webhook_events` (`status`);