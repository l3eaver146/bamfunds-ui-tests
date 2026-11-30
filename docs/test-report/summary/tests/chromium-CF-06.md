# Contact form: validation by the page › CF-06 A required field with only spaces counts as empty

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.1 s. Retries: 0.

- **ID:** CF-06
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 1000838452

## Steps

### 1. Open the home page

Status: passed. Duration: 1.9 s.

![The page after step 1](chromium-CF-06/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 914 ms.

![The page after step 2](chromium-CF-06/02.jpg)

### 3. Fill the contact form. First Name "   "; Last Name "   "; E-mail Address "skylar.quitzon@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0114"; Topic "General"; Your Message "   "

Status: passed. Duration: 77 ms.

![The page after step 3](chromium-CF-06/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 908 ms.

![The page after step 4](chromium-CF-06/04.jpg)

### 5. Check the errors of the form. First Name: "This field is required"; Last Name: "This field is required"; Your Message: "This field is required"; no error under the other fields

Status: passed. Duration: 74 ms.

![The page after step 5](chromium-CF-06/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 66 ms.

![The page after step 6](chromium-CF-06/06.jpg)

## Log

[test-log.txt](chromium-CF-06/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
