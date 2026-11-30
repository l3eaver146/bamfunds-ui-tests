import type { StepOptions, StepRunner } from './report';

/** A class whose methods can be marked with `@step`. It keeps its step runner in the public `report` field. */
export interface StepHost {
  readonly report: StepRunner;
}

/** A fixed step title, or a function that makes the title from the arguments of the method. */
export type StepTitle<Args extends unknown[]> = string | ((...args: Args) => string);

type AsyncMethod<This, Args extends unknown[], Result> = (this: This, ...args: Args) => Promise<Result>;

type StepDecorator<Args extends unknown[]> = <This extends StepHost, Result>(
  method: AsyncMethod<This, Args, Result>,
  context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, Result>>,
) => AsyncMethod<This, Args, Result>;

/**
 * Marks an async method of a step class as one step of the report.
 *
 *   @step('Open the home page')
 *   @step((name: string) => `Click "${name}" in the footer`)
 *   @step('Check the errors of the form', { picture: 'full-page' })
 *
 * It is a standard decorator: a function that gets the method and returns a new method.
 * The new method runs the old one inside `this.report.step(title, …)`.
 * A decorator is plain code outside the class, so it can read only public members. This is why `report` is public.
 * The new method is not `async` on purpose, for the same reason as `TestReport.step`.
 */
export function step<Args extends unknown[]>(title: StepTitle<Args>, options?: StepOptions): StepDecorator<Args> {
  return (method) =>
    function (...args) {
      const stepTitle = typeof title === 'function' ? title(...args) : title;
      return this.report.step(stepTitle, () => method.call(this, ...args), options);
    };
}
