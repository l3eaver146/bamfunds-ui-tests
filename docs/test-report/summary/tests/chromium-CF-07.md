# Contact form: validation by the page › CF-07 Letters in Phone Number: "Invalid phone number"

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.2 s. Retries: 0.

- **ID:** CF-07
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 1830050460

## Steps

### 1. Open the home page

Status: passed. Duration: 2.0 s.

![The page after step 1](chromium-CF-07/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 933 ms.

![The page after step 2](chromium-CF-07/02.jpg)

### 3. Fill the contact form. First Name "Penny"; Last Name "Muller"; E-mail Address "penny.muller10@example.com"; Company/School Name "QA automation test"; Phone Number "abc"; Topic "Media Requests"; Your Message "Automated UI test. This message must never be sent. Please ignore it."

Status: passed. Duration: 130 ms.

![The page after step 3](chromium-CF-07/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 902 ms.

![The page after step 4](chromium-CF-07/04.jpg)

### 5. Check the errors of the form. Phone Number: "Invalid phone number"; no error under the other fields

Status: passed. Duration: 74 ms.

![The page after step 5](chromium-CF-07/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 67 ms.

![The page after step 6](chromium-CF-07/06.jpg)

## Log

[test-log.txt](chromium-CF-07/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
