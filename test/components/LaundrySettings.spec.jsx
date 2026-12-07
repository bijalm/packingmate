import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useState } from 'react';
import LaundrySettings from '../../src/components/LaundrySettings.jsx';
test('laundry is a controlled settings draft and retains raw invalid input without checklist mutation', () => {
  function Harness() {
    const [value, setValue] = useState({ enabled: false, interval: '' });
    return <><LaundrySettings value={value} onChange={setValue} error={value.enabled && value.interval === '0' ? 'Use a positive whole number.' : ''} /><p>Saved checklist: 10 shirts</p></>;
  }
  render(<Harness />);
  expect(screen.queryByLabelText('Days between washes')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.change(screen.getByLabelText('Days between washes'), { target: { value: '0' } });
  expect(screen.getByLabelText('Days between washes')).toHaveAccessibleDescription(/positive whole number/);
  expect(screen.getByText('Saved checklist: 10 shirts')).toBeVisible();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.queryByLabelText('Days between washes')).toBeNull();
});
