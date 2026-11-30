# Contact form: validation by the page › CF-05 Only Your Message is empty: "required" under Your Message

[Back to the summary](../summary.md)

**Status: passed.** Duration: 3.9 s. Retries: 0.

- **ID:** CF-05
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 3104987689

## Steps

### 1. Open the home page

Status: passed. Duration: 1.7 s.

![The page after step 1](chromium-CF-05/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 899 ms.

![The page after step 2](chromium-CF-05/02.jpg)

### 3. Fill the contact form. First Name "Flora"; Last Name "O'Reilly-Deckow"; E-mail Address "flora\_oreilly-deckow@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0176"; Topic "General"; empty: Your Message

Status: passed. Duration: 83 ms.

![The page after step 3](chromium-CF-05/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 920 ms.

![The page after step 4](chromium-CF-05/04.jpg)

### 5. Check the errors of the form. Your Message: "This field is required"; no error under the other fields

Status: passed. Duration: 72 ms.

![The page after step 5](chromium-CF-05/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 82 ms.

![The page after step 6](chromium-CF-05/06.jpg)

## Log

[test-log.txt](chromium-CF-05/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
