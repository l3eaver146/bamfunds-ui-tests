# Contact form: validation by the page › CF-10 Unusual but valid values get no error

[Back to the summary](../summary.md)

**Status: passed.** Duration: 3.8 s. Retries: 0.

- **ID:** CF-10
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 429021914

## Steps

### 1. Open the home page

Status: passed. Duration: 2.1 s.

![The page after step 1](chromium-CF-10/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 988 ms.

![The page after step 2](chromium-CF-10/02.jpg)

### 3. Fill the contact form. First Name "Anne-Marie"; Last Name "O'Malley-Smith"; E-mail Address "first.last+tag@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0100"; Topic "General"; empty: Your Message

Status: passed. Duration: 86 ms.

![The page after step 3](chromium-CF-10/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 407 ms.

![The page after step 4](chromium-CF-10/04.jpg)

### 5. Check the errors of the form. Your Message: "This field is required"; no error under the other fields

Status: passed. Duration: 57 ms.

![The page after step 5](chromium-CF-10/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 67 ms.

![The page after step 6](chromium-CF-10/06.jpg)

## Log

[test-log.txt](chromium-CF-10/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
