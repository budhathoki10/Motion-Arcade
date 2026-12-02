import type { Page } from '@playwright/test';
export function installSyntheticCamera(page: Page): Promise<void>;
export function startCamera(page: Page, pauseImmediately?: boolean): Promise<void>;
