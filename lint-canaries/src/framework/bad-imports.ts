// The framework must not know the site, the tests or the library that makes test data.
import '@site/steps/lint-canary'; // expect-lint: no-restricted-imports
import '../site/fixtures'; // expect-lint: no-restricted-imports
import '../../tests/framework/clean-helper'; // expect-lint: no-restricted-imports
import '@faker-js/faker'; // expect-lint: no-restricted-imports
