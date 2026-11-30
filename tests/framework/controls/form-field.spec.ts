import { expect } from '@playwright/test';
import { FormField, TextBlock, TextInput } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

test.describe('FormField', () => {
  test('keeps the control that a user fills and the place of the error as two parts of one field', async ({ page }) => {
    await page.setContent('<label>Email <input type="email"></label><p role="alert">Enter a valid email address.</p>');
    const log = new ActionRecorder();
    const input = new TextInput(page.getByLabel('Email'), 'field "Email"', log);
    const error = new TextBlock(page.getByRole('alert'), 'error of field "Email"', log);

    const field = new FormField(input, error);

    expect(field.input).toBe(input);
    expect(field.error).toBe(error);
  });

  /** `fill` is a method of `TextInput` only. The call in the test compiles because `FormField<TextInput>` remembers the class. */
  test('keeps the type of its control, so a text field can be filled through the form field', async ({ page }) => {
    await page.setContent('<label>Email <input type="email"></label><p role="alert">Enter a valid email address.</p>');
    const log = new ActionRecorder();
    const field = new FormField(
      new TextInput(page.getByLabel('Email'), 'field "Email"', log),
      new TextBlock(page.getByRole('alert'), 'error of field "Email"', log),
    );

    await field.input.fill('ann@example.com');

    await expect(field.input.locator).toHaveValue('ann@example.com');
    expect(await field.error.text()).toBe('Enter a valid email address.');
  });
});
