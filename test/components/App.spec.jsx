import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import App from '../../src/App.jsx';

beforeEach(() => window.history.replaceState(null, '', '/'));

function fillTrip() {
  fireEvent.change(screen.getByLabelText('How many days?'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('What’s the occasion?'), { target: { value: 'Beach' } });
  fireEvent.change(screen.getByLabelText('What’s the expected weather?'), { target: { value: 'Hot' } });
  fireEvent.click(screen.getByRole('button', { name: /Generate my list/ }));
}

test('React mounts without cloud credentials', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
  expect(screen.getByText(/Temporary guest list/)).toBeVisible();
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0');
});

test('invalid submission associates errors and focuses the first invalid field', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /Generate my list/ }));
  const duration = screen.getByLabelText('How many days?');
  expect(duration).toHaveFocus();
  expect(duration).toHaveAttribute('aria-invalid', 'true');
  expect(duration).toHaveAccessibleDescription(/whole number from 1 to 30/);
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
});

test('guest generates, toggles, adds literal text and rejects normalized duplicates', () => {
  render(<App />);
  fillTrip();
  expect(screen.getAllByRole('checkbox')).toHaveLength(9);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Lightweight shirts' }));
  expect(screen.getByRole('checkbox', { name: 'Lightweight shirts' })).toHaveFocus();
  expect(screen.getByTestId('percentage')).toHaveTextContent('11%');
  const custom = screen.getByLabelText('Item name');
  const literal = '<img src=x onerror=alert(1)>';
  fireEvent.change(custom, { target: { value: literal } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Accessories' } });
  fireEvent.click(screen.getByRole('button', { name: '+ Add item' }));
  expect(screen.getByText(literal, { exact: true })).toBeVisible();
  expect(screen.getByRole('checkbox', { name: literal })).not.toBeChecked();
  expect(screen.getByTestId('percentage')).toHaveTextContent('10%');
  expect(custom).toHaveFocus();
  expect(screen.getByLabelText('Quantity')).toHaveValue('1');
  fireEvent.change(custom, { target: { value: ' LIGHTWEIGHT SHIRTS ' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Documents' } });
  fireEvent.click(screen.getByRole('button', { name: '+ Add item' }));
  expect(custom).toHaveAccessibleDescription(/already on your list/);
  expect(screen.getAllByRole('checkbox')).toHaveLength(10);
  expect(document.querySelector('img[onerror]')).toBeNull();
});

test('removal keeps keyboard focus and an empty generated list can still add items', () => {
  render(<App />);
  fillTrip();
  const buttons = screen.getAllByRole('button', { name: /^Remove / });
  fireEvent.click(buttons[0]);
  expect(screen.getAllByRole('button', { name: /^Remove / })[0]).toHaveFocus();
  while (screen.queryAllByRole('checkbox').length) fireEvent.click(screen.getAllByRole('button', { name: /^Remove / })[0]);
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0');
  expect(screen.getByLabelText('Item name')).toHaveFocus();
  expect(screen.getByRole('button', { name: '+ Add item' })).toBeVisible();
});

test('input drafts stay separate from generated summary and packing never reads/writes storage', () => {
  const get = vi.spyOn(Storage.prototype, 'getItem');
  const set = vi.spyOn(Storage.prototype, 'setItem');
  try {
    render(<App />);
    fillTrip();
    fireEvent.change(screen.getByLabelText('How many days?'), { target: { value: '7' } });
    expect(screen.getByText('3 days · Beach trip · Hot weather')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Lightweight shirts' })).toHaveAccessibleDescription('×3');
    expect(get).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  } finally { get.mockRestore(); set.mockRestore(); }
});

test('new mount resets guest state rather than restoring it', () => {
  const mounted = render(<App />);
  fillTrip();
  expect(within(mounted.container).getAllByRole('checkbox')).toHaveLength(9);
  mounted.unmount();
  render(<App />);
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  expect(screen.getByLabelText('How many days?')).toHaveValue('');
});
