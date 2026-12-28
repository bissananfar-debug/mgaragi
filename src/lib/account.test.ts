import { describe, expect, it } from 'vitest';
import { acceptedCharter, orderStage, wantsToSell } from './account';
import { vehicleBody } from './vehicle-body';

const items = (...s: string[]) => s.map((vendor_status) => ({ vendor_status }));

describe('buyer account', () => {
  it('follows the slowest part of an order', () => {
    expect(orderStage(items('delivered', 'accepted'))).toBe('confirmed');
    expect(orderStage(items('shipped', 'delivered'))).toBe('shipping');
    expect(orderStage(items('rejected', 'delivered'))).toBe('delivered');
    expect(orderStage(items('rejected'))).toBe('cancelled');
    expect(orderStage([])).toBe('pending');
  });

  it('treats a new account as a buyer unless it chose to sell', () => {
    expect(wantsToSell({ email: 'a@b.ma', user_metadata: {} })).toBe(false);
    expect(wantsToSell({ user_metadata: { account_type: 'seller' } })).toBe(true);
    expect(wantsToSell({ email: '0600000000@stores.garagi.local' })).toBe(true);
    expect(acceptedCharter({ user_metadata: { charter_accepted_at: '2026-01-01' } })).toBe(true);
    expect(acceptedCharter(null)).toBe(false);
  });

  it('draws each kind of vehicle differently', () => {
    expect([vehicleBody('Dacia', 'Logan'), vehicleBody('Dacia', 'Duster'), vehicleBody('Renault', 'Kangoo'), vehicleBody('Renault', 'Clio')]).toEqual(['sedan', 'suv', 'van', 'hatchback']);
    expect([vehicleBody('Yamaha', 'MT-07'), vehicleBody('Honda', 'PCX 125')]).toEqual(['moto', 'scooter']);
  });
});
