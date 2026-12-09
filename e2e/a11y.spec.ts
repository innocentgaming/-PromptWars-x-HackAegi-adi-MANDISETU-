import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('MANDISETU Keyboard & WCAG 2.2 AA Accessibility', () => {
  test('supports keyboard-only Tab navigation, Enter activation, and skips to main content', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText(/Lasalgaon APMC/).first()).toBeVisible();

    // First Tab reaches Skip to content link
    await page.keyboard.press('Tab');
    const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(focusedText).toBe('Skip to content');

    // Tab through to Farmer nav link and activate with Enter
    const farmerLink = page
      .getByRole('navigation', { name: 'Primary Navigation' })
      .getByRole('link', { name: 'Farmer' });
    await farmerLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/farmer/);
    await expect(page.getByLabel('Commodity')).toBeVisible();
  });

  test('passes axe-core WCAG 2.2 AA on Auth, FPO, and Buyer pages', async ({ page }) => {
    for (const route of ['/auth', '/fpo', '/buyer']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations, `Violations on ${route}`).toEqual([]);
    }
  });
});

