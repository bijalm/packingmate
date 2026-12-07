import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useState } from 'react';
import CitySearch from '../../src/components/CitySearch.jsx';
const city = { id: 1, name: 'Tokyo', country: 'Japan', latitude: 35, longitude: 139, timezone: 'Asia/Tokyo' };
function Harness({ search }) {
  const [value, setValue] = useState(null);
  return <><CitySearch value={value} onChange={setValue} search={search} /><output>{value?.name ?? 'Unresolved'}</output></>;
}
test('city selection uses resolved results, supports arrow/Enter and invalidates typed edits', async () => {
  render(<Harness search={async () => [city]} />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: 'Tokyo' } });
  await screen.findByRole('option');
  fireEvent.keyDown(input, { key: 'ArrowDown' }); fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByText('Tokyo, Japan selected.')).toBeVisible();
  expect(input).toHaveValue('Tokyo, Japan');
  fireEvent.change(input, { target: { value: 'Toki' } });
  expect(screen.getByText('Unresolved')).toBeVisible();
});
test('a late superseded city response cannot overwrite newer results', async () => {
  let oldResponse;
  const search = term => term === 'Old' ? new Promise(resolve => { oldResponse = resolve; }) : Promise.resolve([city]);
  render(<Harness search={search} />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Old' } });
  await waitFor(() => expect(oldResponse).toBeTypeOf('function'));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Tokyo' } });
  await screen.findByRole('option', { name: 'Tokyo, Japan' });
  await act(async () => oldResponse([{ ...city, id: 2, name: 'Old place' }]));
  expect(screen.queryByRole('option', { name: /Old place/ })).toBeNull();
});

test('ArrowUp from no active result selects the last city, then wraps', async () => {
  render(<Harness search={async () => [city, { ...city, id: 2, name: 'Osaka' }, { ...city, id: 3, name: 'Kyoto' }]} />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: 'Japan' } });
  await screen.findByRole('option', { name: 'Kyoto, Japan' });
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(screen.getByRole('option', { name: 'Kyoto, Japan' })).toHaveAttribute('aria-selected', 'true');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(screen.getByRole('option', { name: 'Tokyo, Japan' })).toHaveAttribute('aria-selected', 'true');
});
