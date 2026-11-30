# Contact form: validation by the page › CF-08 A phone number of two digits is too short: "Invalid phone number"

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.1 s. Retries: 0.

- **ID:** CF-08
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 4198643701

## Steps

### 1. Open the home page

Status: passed. Duration: 1.9 s.

![The page after step 1](chromium-CF-08/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 917 ms.

![The page after step 2](chromium-CF-08/02.jpg)

### 3. Fill the contact form. First Name "Ed"; Last Name "Bauch"; E-mail Address "ed.bauch@example.com"; Company/School Name "QA automation test"; Phone Number "12"; Topic "General"; Your Message "Automated UI test. This message must never be sent. Please ignore it."

Status: passed. Duration: 124 ms.

![The page after step 3](chromium-CF-08/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 926 ms.

![The page after step 4](chromium-CF-08/04.jpg)

### 5. Check the errors of the form. Phone Number: "Invalid phone number"; no error under the other fields

Status: passed. Duration: 75 ms.

![The page after step 5](chromium-CF-08/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 65 ms.

![The page after step 6](chromium-CF-08/06.jpg)

## Log

[test-log.txt](chromium-CF-08/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
