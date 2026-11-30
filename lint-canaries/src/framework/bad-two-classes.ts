// Two classes in one file. ESLint puts the message on the first statement of the file.
export class FirstClass { // expect-lint: max-classes-per-file
  readonly name = 'first';
}

export class SecondClass {
  readonly name = 'second';
}
