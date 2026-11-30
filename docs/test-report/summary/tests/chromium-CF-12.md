# Contact form: validation of the e-mail format by the browser › CF-12 The browser stops an e-mail without the at sign

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.2 s. Retries: 0.

- **ID:** CF-12
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:35
- **Suite:** smoke
- **Severity:** critical
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 4262259231

## Steps

### 1. Open the home page

Status: passed. Duration: 2.5 s.

![The page after step 1](chromium-CF-12/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 914 ms.

![The page after step 2](chromium-CF-12/02.jpg)

### 3. Fill the contact form. First Name "Samson"; Last Name "Feil"; E-mail Address "not-an-email"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0118"; Topic "Request a Campus Visit"; Your Message "Automated UI test. This message must never be sent. Please ignore it."

Status: passed. Duration: 177 ms.

![The page after step 3](chromium-CF-12/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 406 ms.

![The page after step 4](chromium-CF-12/04.jpg)

### 5. Check that the browser stopped the form at the e-mail field, and the page shows no error of its own

Status: passed. Duration: 74 ms.

![The page after step 5](chromium-CF-12/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 65 ms.

![The page after step 6](chromium-CF-12/06.jpg)

## Log

[test-log.txt](chromium-CF-12/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
