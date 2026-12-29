import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import InfoPage from '../src/pages/InfoPage';

describe('InfoPage', () => {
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
