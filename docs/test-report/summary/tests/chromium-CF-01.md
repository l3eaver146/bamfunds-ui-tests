# Contact form: validation by the page › CF-01 An empty form shows "required" under every field with a star

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.8 s. Retries: 0.

- **ID:** CF-01
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** smoke
- **Severity:** critical
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 2829573970

## Steps

### 1. Open the home page

Status: passed. Duration: 2.5 s.

![The page after step 1](chromium-CF-01/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 982 ms.

![The page after step 2](chromium-CF-01/02.jpg)

### 3. Fill the contact form. empty: First Name, Last Name, E-mail Address, Company/School Name, Phone Number, Topic, Your Message

Status: passed. Duration: 43 ms.

![The page after step 3](chromium-CF-01/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 938 ms.

![The page after step 4](chromium-CF-01/04.jpg)

### 5. Check the errors of the form. First Name: "This field is required"; Last Name: "This field is required"; E-mail Address: "This field is required"; Your Message: "This field is required"; no error under the other fields

Status: passed. Duration: 112 ms.

![The page after step 5](chromium-CF-01/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 81 ms.

![The page after step 6](chromium-CF-01/06.jpg)

## Log

[test-log.txt](chromium-CF-01/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
