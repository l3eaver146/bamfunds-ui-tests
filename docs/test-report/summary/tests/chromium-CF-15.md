# Contact form: correction of a wrong field › CF-15 The error of a field goes away when the visitor corrects the field, and the other error stays

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.1 s. Retries: 0.

- **ID:** CF-15
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:64
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 1531994823

## Steps

### 1. Open the home page

Status: passed. Duration: 1.9 s.

![The page after step 1](chromium-CF-15/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 930 ms.

![The page after step 2](chromium-CF-15/02.jpg)

### 3. Fill the contact form. E-mail Address "monroe\_kunde-schumm96@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0136"; Topic "Request a Campus Visit"; Your Message "Automated UI test. This message must never be sent. Please ignore it."; empty: First Name, Last Name

Status: passed. Duration: 75 ms.

![The page after step 3](chromium-CF-15/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 910 ms.

![The page after step 4](chromium-CF-15/04.jpg)

### 5. Check the errors of the form. First Name: "This field is required"; Last Name: "This field is required"; no error under the other fields

Status: passed. Duration: 57 ms.

![The page after step 5](chromium-CF-15/05.jpg)

### 6. Type "Monroe" into the field "First Name"

Status: passed. Duration: 26 ms.

![The page after step 6](chromium-CF-15/06.jpg)

### 7. Check the errors of the form. Last Name: "This field is required"; no error under the other fields

Status: passed. Duration: 56 ms.

![The page after step 7](chromium-CF-15/07.jpg)

### 8. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 67 ms.

![The page after step 8](chromium-CF-15/08.jpg)

## Log

[test-log.txt](chromium-CF-15/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
