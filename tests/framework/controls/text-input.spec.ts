import { expect } from '@playwright/test';
import { TextInput } from '@framework';
import { ActionRecorder } from '../support/action-recorder';
import { test } from '../support/offline-test';

const EMAIL_FORM = '<form><label>Email <input type="email"></label></form>';

test.describe('TextInput', () => {
  test('fill types the value into the field and writes the action to the log', async ({ page }) => {
    await page.setContent(EMAIL_FORM);
    const log = new ActionRecorder();
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', log);

    await email.fill('ann@example.com');

    await expect(email.locator).toHaveValue('ann@example.com');
    expect(log.messages()).toEqual(['Type "ann@example.com" into field "Email"']);
  });

  /** Every browser has its own words, so the check is only that the browser has a message for the user. */
  test('validity tells that the browser does not take a text without the at sign as an email', async ({ page }) => {
    await page.setContent(EMAIL_FORM);
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', new ActionRecorder());
    await email.fill('ann.example.com');

    const validity = await email.validity();

    expect(validity.valid).toBe(false);
    expect(validity.typeMismatch).toBe(true);
    expect(validity.message).not.toBe('');
  });

  test('validity tells that the browser takes a right email, and writes what it read to the log', async ({ page }) => {
    await page.setContent(EMAIL_FORM);
    const log = new ActionRecorder();
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', log);
    await email.fill('ann@example.com');

    const validity = await email.validity();

    expect(validity).toEqual({ valid: true, typeMismatch: false, message: '' });
    expect(log.messages().at(-1)).toBe('Read the browser validation of field "Email": {"valid":true,"typeMismatch":false,"message":""}');
  });

  test('validity tells an empty required field from a wrong format: not valid, but no type mismatch', async ({ page }) => {
    await page.setContent('<form><label>Message <textarea required></textarea></label></form>');
    const message = new TextInput(page.getByLabel('Message'), 'field "Message"', new ActionRecorder());

    const validity = await message.validity();

    expect(validity.valid).toBe(false);
    expect(validity.typeMismatch).toBe(false);
  });
});

/** A form that the browser checks at submit. It never leaves the page: the submit event is stopped. */
const SUBMIT_FORM = `
  <form onsubmit="event.preventDefault()">
    <label>Email <input type="email"></label>
    <button>Send</button>
  </form>`;

test.describe('TextInput and the "invalid" events of the browser', () => {
  test('counts one "invalid" event when the browser refuses a wrong email at submit', async ({ page }) => {
    await page.setContent(SUBMIT_FORM);
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', new ActionRecorder());
    await email.fill('ann.example.com');
    await email.startCountingInvalidEvents();

    await page.getByRole('button', { name: 'Send' }).click();

    expect(await email.invalidEventCount()).toBe(1);
  });

  test('counts no "invalid" event when the browser takes the email at submit', async ({ page }) => {
    await page.setContent(SUBMIT_FORM);
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', new ActionRecorder());
    await email.fill('ann@example.com');
    await email.startCountingInvalidEvents();

    await page.getByRole('button', { name: 'Send' }).click();

    expect(await email.invalidEventCount()).toBe(0);
  });

  test('starts again from 0 on a second start, and does not count one event twice', async ({ page }) => {
    await page.setContent(SUBMIT_FORM);
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', new ActionRecorder());
    await email.fill('ann.example.com');
    await email.startCountingInvalidEvents();
    await page.getByRole('button', { name: 'Send' }).click();

    await email.startCountingInvalidEvents();
    await page.getByRole('button', { name: 'Send' }).click();

    expect(await email.invalidEventCount()).toBe(1);
  });

  test('writes the start and the number it read to the log', async ({ page }) => {
    await page.setContent(SUBMIT_FORM);
    const log = new ActionRecorder();
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', log);
    await email.startCountingInvalidEvents();

    await email.invalidEventCount();

    expect(log.messages()).toEqual(['Start counting the "invalid" events of field "Email"', 'Read the number of "invalid" events of field "Email": 0']);
  });

  test('refuses to give a number before the counting started, and the error says what to do', async ({ page }) => {
    await page.setContent(SUBMIT_FORM);
    const email = new TextInput(page.getByLabel('Email'), 'field "Email"', new ActionRecorder());

    await expect(email.invalidEventCount()).rejects.toThrow('Call startCountingInvalidEvents() first');
  });
});
