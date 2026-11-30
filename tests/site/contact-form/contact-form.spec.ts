import { scenario } from '@framework';
import { FIELD_REQUIRED } from '@site/data/error-texts';
import { test } from '@site/fixtures';
import { Area, Owner } from '@site/site-info';
import { BROWSER_EMAIL_CASES, REQUIRED_FIELDS, SITE_VALIDATION_CASES } from './contact-form.cases';

const sameForAllCases = { area: Area.contactForm, owner: Owner.vladislavPraskov };

test.describe('Contact form: validation by the page', () => {
  for (const formCase of SITE_VALIDATION_CASES) {
    const { title, details } = scenario({ ...formCase.card, ...sameForAllCases });

    test(title, details, async ({ navigation, contactForm, contactRequests, contactRequestBuilder }) => {
      // Arrange
      const valid = await contactRequests.getByDataSet(formCase.baseline);
      const request = formCase.change(contactRequestBuilder.from(valid)).build();
      await navigation.openHomePage();
      await navigation.openContactUsFromFooter();

      // Act
      await contactForm.fill(request);
      await contactForm.submit();

      // Assert
      await contactForm.expectErrors(formCase.expected);
      await contactForm.expectNotSent(request);
    });
  }
});

test.describe('Contact form: validation of the e-mail format by the browser', () => {
  for (const emailCase of BROWSER_EMAIL_CASES) {
    const { title, details } = scenario({ ...emailCase.card, ...sameForAllCases });

    test(title, details, async ({ navigation, contactForm, contactRequests, contactRequestBuilder }) => {
      // Arrange
      const valid = await contactRequests.getByDataSet('all-fields');
      const request = contactRequestBuilder.from(valid).with('email', emailCase.email).build();
      await navigation.openHomePage();
      await navigation.openContactUsFromFooter();

      // Act
      await contactForm.fill(request);
      await contactForm.submit();

      // Assert
      await contactForm.expectBrowserRejectedEmail();
      await contactForm.expectNotSent(request);
    });
  }
});

test.describe('Contact form: correction of a wrong field', () => {
  const correction = scenario({
    id: 'CF-15',
    title: 'The error of a field goes away when the visitor corrects the field, and the other error stays',
    suite: 'regression',
    severity: 'medium',
    requirement: REQUIRED_FIELDS,
    ...sameForAllCases,
  });

  /** Two fields are wrong, and only one is corrected: the form is never valid, so it can never be sent. */
  test(correction.title, correction.details, async ({ navigation, contactForm, contactRequests, contactRequestBuilder }) => {
    // Arrange
    const valid = await contactRequests.getByDataSet('all-fields');
    const request = contactRequestBuilder.from(valid).withEmpty('firstName').withEmpty('lastName').build();
    const corrected = contactRequestBuilder.from(request).with('firstName', valid.firstName).build();
    await navigation.openHomePage();
    await navigation.openContactUsFromFooter();

    // Act
    await contactForm.fill(request);
    await contactForm.submit();

    // Assert
    await contactForm.expectErrors([
      { field: 'firstName', message: FIELD_REQUIRED },
      { field: 'lastName', message: FIELD_REQUIRED },
    ]);

    // Act
    await contactForm.typeInto('firstName', corrected.firstName);

    // Assert
    await contactForm.expectErrors([{ field: 'lastName', message: FIELD_REQUIRED }]);
    await contactForm.expectNotSent(corrected);
  });
});
