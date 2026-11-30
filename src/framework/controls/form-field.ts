import type { Control } from './control';
import type { TextBlock } from './text-block';

/** A field of a form: the control a user fills, and the place where the form shows an error for it. */
export class FormField<Input extends Control> {
  constructor(
    readonly input: Input,
    readonly error: TextBlock,
  ) {}
}
