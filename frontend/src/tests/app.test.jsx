import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import LandingPage from '../pages/LandingPage';
import AuthPage from '../pages/AuthPage';
import MarketplacePage from '../pages/MarketplacePage';
import NgoDirectoryPage from '../pages/NgoDirectoryPage';
import AssistantPage from '../pages/AssistantPage';
import AddDonationPage from '../pages/AddDonationPage';

function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('NEEDNEST Frontend UI Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn((url) => {
      if (String(url).includes('/api/public/overview')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              JSON.stringify({
                stats: {
                  totalListings: 6,
                  availableListings: 6,
                  completedHandovers: 4,
                  verifiedNgosCount: 2,
                  totalUsers: 9,
                  communitiesHelped: 3,
                },
                featuredListings: [],
                verifiedNgos: [],
                recentCompleted: [],
              })
            ),
        });
      }
      if (String(url).includes('/api/listings')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              JSON.stringify({
                listings: [
                  {
                    id: 'list-1',
                    title: 'Demo Winter Blankets',
                    description: 'Warm clean fleece blankets',
                    categorySlug: 'clothing',
                    condition: 'Good',
                    quantityTotal: 5,
                    quantityAvailable: 5,
                    unit: 'pieces',
                    locationCity: 'Bengaluru',
                    locationArea: 'Indiranagar',
                    status: 'AVAILABLE',
                    isDemo: true,
                    createdAt: new Date().toISOString(),
                    images: [],
                  },
                ],
                pagination: { page: 1, totalPages: 1, total: 1 },
              })
            ),
        });
      }
      if (String(url).includes('/api/ngos')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              JSON.stringify({
                ngos: [
                  {
                    id: 'ngo-1',
                    name: 'Community Care Collective (Demo NGO)',
                    description: 'Supporting urban shelters',
                    city: 'Bengaluru',
                    areasServed: ['Indiranagar'],
                    acceptedCategories: ['food', 'clothing'],
                    email: 'care@neednest.example',
                    phone: '+91-80-4000-0101',
                    isVerified: true,
                    isDemo: true,
                    impactStats: { completedCollections: 3 },
                  },
                ],
              })
            ),
        });
      }
      if (String(url).includes('/api/ai/status')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              JSON.stringify({
                provider: { label: 'Local Rules + Gemini Fallback' },
              })
            ),
        });
      }
      return Promise.resolve({ ok: true, text: () => Promise.resolve('{}') });
    });
  });

  it('renders LandingPage with headline, supporting text, CTAs, interactive sections, and DB stats', async () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByRole('heading', { name: /Give More\. Waste Less\./i })).toBeInTheDocument();
    expect(screen.getByText(/What you don't need could be everything to someone else\./i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Explore Donations/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Start Donating/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Give Back Calculator/i)).toBeInTheDocument();
    expect(screen.getByText(/Impact Journey/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('6').length).toBeGreaterThan(0);
    });
  });

  it('renders AuthPage with login/register controls and clearly labelled demo accounts', () => {
    renderWithProviders(<AuthPage />);
    expect(screen.getByText(/Welcome back to NEEDNEST/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo Accounts \(Clearly Labelled\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo Donor/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo Admin/i)).toBeInTheDocument();
  });

  it('renders MarketplacePage with category pills, sort options, and donation preview modal', async () => {
    renderWithProviders(<MarketplacePage mode="all" />);
    await waitFor(() => {
      expect(screen.getByText('Demo Winter Blankets')).toBeInTheDocument();
    });
    expect(screen.getByText(/Explore All Donations/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Sort listings/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('dialog', { name: /Donation Preview/i })).toBeInTheDocument();
  });

  it('renders NgoDirectoryPage with verified NGO cards', async () => {
    renderWithProviders(<NgoDirectoryPage />);
    await waitFor(() => {
      expect(screen.getByText('Community Care Collective (Demo NGO)')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /View Profile/i })).toBeInTheDocument();
  });

  it('renders AssistantPage with suggested prompts', async () => {
    renderWithProviders(<AssistantPage />);
    expect(screen.getByText(/Which NGO needs my items\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Is my food donation suitable\?/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Local Rules \+ Gemini Fallback/i)).toBeInTheDocument();
    });
  });

  it('renders AddDonationPage 5-step wizard and validates transitions', async () => {
    renderWithProviders(<AddDonationPage />);
    expect(screen.getByText(/Step 1 of 5: Category/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    await waitFor(() => {
      expect(screen.getByText(/Step 2 of 5: Item Details/i)).toBeInTheDocument();
    });
  });
});
