import { customerSearchWhere } from './customers.rules';

describe('customerSearchWhere', () => {
  it('matches every customer when the search is empty', () => {
    expect(customerSearchWhere('')).toEqual({});
  });

  it('looks for a name in any case', () => {
    expect(customerSearchWhere('smi')).toEqual({
      OR: [
        { fullName: { contains: 'smi', mode: 'insensitive' } },
        { documentKey: { contains: 'SMI' } },
      ],
    });
  });

  it('looks for the digits of a phone without the leading zero, and for a document', () => {
    expect(customerSearchWhere('0905 123')).toEqual({
      OR: [
        { fullName: { contains: '0905 123', mode: 'insensitive' } },
        { phoneKey: { contains: '905123' } },
        { documentKey: { contains: '0905123' } },
      ],
    });
  });

  it('leaves out a phone or document match too short to mean anything', () => {
    expect(customerSearchWhere('b1')).toEqual({
      OR: [{ fullName: { contains: 'b1', mode: 'insensitive' } }],
    });
  });
});
