import { expect, test } from '@playwright/test';
import { RowReader } from '@framework';

const ROLES = ['admin', 'guest'] as const;

test.describe('RowReader', () => {
  test('text gives the text of a column', () => {
    const reader = new RowReader({ name: 'Ann' }, 'users');

    expect(reader.text('name')).toBe('Ann');
  });

  test('text refuses a number, and the error names the origin, the column and the value', () => {
    const reader = new RowReader({ age: 42 }, 'users');

    expect(() => reader.text('age')).toThrow('users: column "age" must be a text, but it is 42');
  });

  test('text refuses a column that the row does not have', () => {
    const reader = new RowReader({ name: 'Ann' }, 'users');

    expect(() => reader.text('email')).toThrow('users: column "email" must be a text, but it is undefined');
  });

  test('text refuses an empty database value (null)', () => {
    const reader = new RowReader({ name: null }, 'users');

    expect(() => reader.text('name')).toThrow('users: column "name" must be a text, but it is null');
  });

  test('oneOf gives the text when it is one of the allowed values', () => {
    const reader = new RowReader({ role: 'guest' }, 'users');

    expect(reader.oneOf('role', ROLES)).toBe('guest');
  });

  test('oneOf refuses another text, and the error shows the allowed values and the real one', () => {
    const reader = new RowReader({ role: 'owner' }, 'users');

    expect(() => reader.oneOf('role', ROLES)).toThrow('users: column "role" must be one of ["admin","guest"], but it is "owner"');
  });

  test('oneOf compares the whole text with its letter case', () => {
    const reader = new RowReader({ role: 'Admin' }, 'users');

    expect(() => reader.oneOf('role', ROLES)).toThrow('but it is "Admin"');
  });

  test('oneOf refuses a value that is not a text with the error of text', () => {
    const reader = new RowReader({ role: 1 }, 'users');

    expect(() => reader.oneOf('role', ROLES)).toThrow('users: column "role" must be a text, but it is 1');
  });

  // A database driver can give a 64-bit number as a `bigint`, and `JSON.stringify` throws its own TypeError for it.
  test('text refuses a 64-bit number (bigint) with the same clear error', () => {
    const reader = new RowReader({ id: 10n }, 'users');

    expect(() => reader.text('id')).toThrow('users: column "id" must be a text, but it is 10');
  });
});
