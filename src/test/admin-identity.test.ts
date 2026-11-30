import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';

function allowed(email: string, confirmed: boolean): boolean {
  const result = execFileSync('lovable', ['supabase', 'query', `select public.aporia_admin_identity('${email}', ${confirmed}) as allowed`, '--json'], { encoding: 'utf8' });
  const data = JSON.parse(result);
  const find = (value: unknown): boolean | undefined => {
    if (Array.isArray(value)) return value.map(find).find(v => v !== undefined);
    if (value && typeof value === 'object') {
      if ('allowed' in value && typeof value.allowed === 'boolean') return value.allowed;
      return Object.values(value).map(find).find(v => v !== undefined);
    }
    return undefined;
  };
  const decision = find(data);
  if (decision === undefined) throw new Error('No authorization result returned');
  return decision;
}

describe('sole administrator identity (Cloud integration)', () => {
  it('accepts only the specified confirmed email', () => {
    expect(allowed('alippn3@gmail.com', true)).toBe(true);
    expect(allowed('another@example.com', true)).toBe(false);
  }, 30000);
  it('rejects the specified email until confirmed', () => {
    expect(allowed('alippn3@gmail.com', false)).toBe(false);
  }, 30000);
});