import { expect, test } from '@playwright/test';
import { step, type StepHost, type StepRunner } from '@framework';
import { StepRecorder } from '../support/step-recorder';

/** A step class as the site layer writes them. `prefix` is private state: it shows that `this` works inside a step. */
class GreetingSteps implements StepHost {
  constructor(
    readonly report: StepRunner,
    private readonly prefix: string,
  ) {}

  @step('Say hello')
  sayHello(): Promise<string> {
    return Promise.resolve(`${this.prefix} hello`);
  }

  @step((name: string, times: number) => `Greet "${name}" ${String(times)} time(s)`)
  greet(name: string, times: number): Promise<string[]> {
    return Promise.resolve(Array.from({ length: times }, () => `${this.prefix} ${name}`));
  }

  @step('Break')
  fail(): Promise<void> {
    return Promise.reject(new Error(`${this.prefix} cannot do it`));
  }

  @step('Look at the whole page', { picture: 'full-page' })
  lookAtTheWholePage(): Promise<void> {
    return Promise.resolve();
  }
}

// The title has no "@": Playwright would read `@step` in a title as a tag of every test of the group.
test.describe('The step decorator', () => {
  test('runs the method as a step with the fixed title', async () => {
    const recorder = new StepRecorder();

    await new GreetingSteps(recorder, 'Oh,').sayHello();

    expect(recorder.titles()).toEqual(['Say hello']);
  });

  test('makes the title from the arguments of the method when the title is a function', async () => {
    const recorder = new StepRecorder();

    await new GreetingSteps(recorder, 'Oh,').greet('Ann', 2);

    expect(recorder.titles()).toEqual(['Greet "Ann" 2 time(s)']);
  });

  test('returns the value of the method, and the method sees its own object as "this"', async () => {
    const steps = new GreetingSteps(new StepRecorder(), 'Oh,');

    expect(await steps.sayHello()).toBe('Oh, hello');
    expect(await steps.greet('Ann', 2)).toEqual(['Oh, Ann', 'Oh, Ann']);
  });

  test('passes the error of the method to the caller as it is', async () => {
    const recorder = new StepRecorder();

    await expect(new GreetingSteps(recorder, 'Sorry, I').fail()).rejects.toThrow('Sorry, I cannot do it');
    expect(recorder.titles()).toEqual(['Break']);
  });

  test('hands the options of the step to the step runner, and no options when the step has none', async () => {
    const recorder = new StepRecorder();
    const steps = new GreetingSteps(recorder, 'Oh,');

    await steps.lookAtTheWholePage();
    await steps.sayHello();

    expect(recorder.steps()).toEqual([
      { title: 'Look at the whole page', options: { picture: 'full-page' } },
      { title: 'Say hello', options: undefined },
    ]);
  });

  test('uses the step runner of its own object, so two objects never share a report', async () => {
    const first = new StepRecorder();
    const second = new StepRecorder();

    await new GreetingSteps(first, 'A').sayHello();
    await new GreetingSteps(second, 'B').greet('Ann', 1);

    expect(first.titles()).toEqual(['Say hello']);
    expect(second.titles()).toEqual(['Greet "Ann" 1 time(s)']);
  });
});
