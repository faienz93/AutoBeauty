import { afterEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import InfoPage from '../src/pages/InfoPage';

describe('InfoPage', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('says that data stays on the phone when the cloud backup is off', () => {
    vi.stubEnv('VITE_ENABLE_CLOUD_SYNC', 'false');
    render(<InfoPage />);
    expect(
      screen.getByText(/I tuoi dati restano sul telefono:/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Google Drive/)).not.toBeInTheDocument();
  });

  it('mentions the optional copy in Google Drive when the cloud backup is on', () => {
    vi.stubEnv('VITE_ENABLE_CLOUD_SYNC', 'true');
    render(<InfoPage />);
    expect(
      screen.getByText(/se salvi un backup, una copia va nel tuo Google Drive/)
    ).toBeInTheDocument();
  });

  it('shows the donation buttons by default', () => {
    render(<InfoPage />);
    expect(screen.getByText('Offrimi un caffè')).toBeInTheDocument();
    expect(screen.getByText('Dona con PayPal')).toBeInTheDocument();
  });

  it('hides the donation section when showDonations is false', () => {
    render(<InfoPage showDonations={false} />);
    expect(screen.queryByText("Supporta l'App")).not.toBeInTheDocument();
    expect(screen.queryByText('Offrimi un caffè')).not.toBeInTheDocument();
    expect(screen.queryByText('Dona con PayPal')).not.toBeInTheDocument();
  });

  it.each([true, false])(
    'opens the privacy policy (showDonations: %s)',
    (showDonations) => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      render(<InfoPage showDonations={showDonations} />);
      fireEvent.click(screen.getByText('Leggi la privacy policy'));
      expect(open).toHaveBeenCalledWith(
        'https://faienz93.github.io/autobeauty/privacy-policy',
        '_blank'
      );
      open.mockRestore();
    }
  );
});
