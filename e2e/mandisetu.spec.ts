import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('MANDISETU Live Browser E2E & Accessibility', () => {
  test('landing page loads live mandi snapshot and switches EN -> HI -> MR -> KN', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'MANDISETU', exact: true })).toBeVisible();
    await expect(page.getByText(/Lasalgaon APMC/).first()).toBeVisible();

    const langSelect = page.getByLabel('Select Language');
    await langSelect.selectOption('hi');
    await expect(page.getByRole('heading', { level: 1, name: /मंडीसेतु/ })).toBeVisible();

    await langSelect.selectOption('mr');
    await expect(page.getByRole('heading', { level: 1, name: /मंडीसेतू/ })).toBeVisible();

    await langSelect.selectOption('kn');
    await expect(page.getByRole('heading', { level: 1, name: /ಮಂಡಿಸೇತು/ })).toBeVisible();
  });

  test('farmer compares Tomato markets and generates AI selling recommendation', async ({
    page,
  }) => {
    await page.goto('/farmer');
    const commoditySelect = page.getByLabel('Commodity');
    await expect(commoditySelect).toBeVisible();

    // Select Tomato option by label
    await commoditySelect.selectOption({ label: 'Tomato' });
    await expect(page.getByText(/Lasalgaon APMC/).first()).toBeVisible();
    await expect(page.getByText(/Historical Price Trends/)).toBeVisible();

    await page.getByRole('button', { name: 'Generate AI Market Insight' }).click();
    await expect(page.getByText(/Suggested Next Step:/)).toBeVisible({ timeout: 30_000 });
  });

  test('demo farmer login, sign out, and admin console access work end-to-end', async ({
    page,
  }) => {
    await page.goto('/auth');
    await page.getByRole('button', { name: /Demo Farmer/ }).click();
    await expect(page).toHaveURL(/\/farmer/);
    await expect(page.getByText(/Suresh Patil \(FARMER\)/)).toBeVisible();

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.goto('/auth');
    await page.getByRole('button', { name: /Demo Platform Admin/ }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Total Users')).toBeVisible();
    await expect(page.getByText('Recent Audit Logs')).toBeVisible();
  });

  test('passes live browser axe-core WCAG 2.2 AA scan (with color-contrast) and mobile responsiveness', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByText(/Lasalgaon APMC/).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    const landingAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(landingAxe.violations).toEqual([]);

    await page.goto('/farmer');
    await expect(page.getByLabel('Commodity')).toBeVisible();
    const farmerAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(farmerAxe.violations).toEqual([]);
  });
});
