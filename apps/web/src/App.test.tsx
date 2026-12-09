import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from './i18n';
import { App } from './App';

describe('MANDISETU Complete Frontend', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.restoreAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders landing page, loads verified mandi snapshot, and supports language switching', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              {
                id: 'p1',
                grade: 'A',
                unit: 'QUINTAL',
                minPrice: 1850,
                maxPrice: 2350,
                modalPrice: 2150,
                observationDate: '2026-12-09T00:00:00.000Z',
                sourceName: 'AGMARKNET',
                market: { name: 'Lasalgaon APMC', district: 'Nashik', state: 'Maharashtra' },
                commodity: { name: 'Onion' },
              },
            ],
          },
        }),
        { status: 200 },
      ),
    );

    render(<App />);

    expect(screen.getByText('MANDISETU')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary Navigation' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Lasalgaon APMC/)).toBeInTheDocument();
    });

    const langSelect = screen.getByLabelText('Select Language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    await waitFor(() => {
      expect(screen.getByText('मंडीसेतु (MANDISETU)')).toBeInTheDocument();
    });
  });

  it('shows error state with Retry button when API fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network offline'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Network offline');
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });
  });

  it('navigates across Farmer, FPO, Buyer, and Admin dashboards', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { items: [] },
        }),
        { status: 200 },
      ),
    );

    render(<App />);
    const nav = within(screen.getByRole('navigation', { name: 'Primary Navigation' }));

    fireEvent.click(nav.getByRole('link', { name: 'Farmer' }));
    await waitFor(() => {
      expect(screen.getByText(/AI Selling Recommendations/i)).toBeInTheDocument();
    });

    fireEvent.click(nav.getByRole('link', { name: 'FPO' }));
    await waitFor(() => {
      expect(screen.getByText(/FPO Collective Selling/i)).toBeInTheDocument();
    });

    fireEvent.click(nav.getByRole('link', { name: 'Buyer' }));
    await waitFor(() => {
      expect(screen.getByText(/Verified Buyers Directory/i)).toBeInTheDocument();
    });

    fireEvent.click(nav.getByRole('link', { name: 'Admin' }));
    await waitFor(() => {
      expect(screen.getByText(/Administration & Analytics/i)).toBeInTheDocument();
    });
  });

  it('passes automated axe-core WCAG accessibility checks on Landing Page', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { items: [] } }), { status: 200 }),
    );

    const { container } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText('MANDISETU')).toBeInTheDocument();
    });

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } }, // jsdom has no layout CSS engine
    });
    expect(results.violations).toEqual([]);
  });
});
