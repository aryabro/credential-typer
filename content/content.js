chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fillCredentials') {
        sendResponse(fillCredentials(request.username, request.password));
    }
});

function fillCredentials(username, password) {
    const usernameFields = findUsernameFields();
    const passwordFields = findPasswordFields();

    if (usernameFields.length === 0 && passwordFields.length === 0) {
        return {
            success: false,
            message: 'No form fields found on this page'
        };
    }

    let filledCount = 0;

    usernameFields.forEach(field => {
        typeIntoField(field, username);
        filledCount++;
    });

    passwordFields.forEach(field => {
        typeIntoField(field, password);
        filledCount++;
    });

    if (filledCount === 0) {
        return {
            success: false,
            message: 'Could not fill any fields'
        };
    }

    return {
        success: true,
        message: `Filled ${filledCount} field(s)`
    };
}

// Match email/username inputs, including confirm/retype variants
function findUsernameFields() {
    const found = new Set();

    const selectors = [
        'input[autocomplete="username"]',
        'input[autocomplete="email"]',
        'input[type="email"]',
        'input[name="email"]',
        'input[name="username"]',
        'input[name="user"]',
        'input[name="login"]',
        'input[name="user_email"]',
        'input[name="user_login"]',
        'input[name="emailAddress"]',
        'input[name="userEmail"]',
        'input[name="confirm_email"]',
        'input[name="confirmEmail"]',
        'input[name="email_confirm"]',
        'input[name="emailConfirm"]',
        'input[name="email_confirmation"]',
        'input[name="emailConfirmation"]',
        'input[name="retype_email"]',
        'input[name="retypeEmail"]',
        'input[name="verify_email"]',
        'input[name="verifyEmail"]',
        'input[name="email2"]',
        'input[name="email_2"]',
        'input[id="email"]',
        'input[id="username"]',
        'input[id="user"]',
        'input[id="login"]',
        'input[id="user_email"]',
        'input[id="emailAddress"]',
        'input[id="confirm_email"]',
        'input[id="confirmEmail"]',
        'input[id="email_confirm"]',
        'input[id="emailConfirm"]',
        'input[id="email_confirmation"]',
        'input[id="retype_email"]',
        'input[id="retypeEmail"]',
        'input[id="verify_email"]',
        'input[id="verifyEmail"]',
        'input[id="email2"]',
        'input[placeholder*="email" i]',
        'input[placeholder*="username" i]',
        'input[placeholder*="user name" i]',
        'input[aria-label*="email" i]',
        'input[aria-label*="username" i]',
    ];

    for (const selector of selectors) {
        document.querySelectorAll(selector).forEach(field => {
            if (isFillableTextField(field)) {
                found.add(field);
            }
        });
    }

    // Catch fields identified by nearby label text rather than name/id
    const textInputs = document.querySelectorAll(
        'input[type="text"], input[type="email"], input:not([type])'
    );
    for (const input of textInputs) {
        if (!isFillableTextField(input) || found.has(input)) {
            continue;
        }

        if (isUsernameOrEmailContext(getFieldContext(input))) {
            found.add(input);
        }
    }

    if (found.size === 0) {
        for (const input of textInputs) {
            if (isFillableTextField(input)) {
                found.add(input);
                break;
            }
        }
    }

    return Array.from(found);
}

function isUsernameOrEmailContext(context) {
    if (context.includes('email') || context.includes('username') || context.includes('user name')) {
        return true;
    }

    const confirmWords = ['confirm', 'retype', 're-enter', 'reenter', 'verify', 'repeat'];
    const hasConfirmWord = confirmWords.some(word => context.includes(word));
    if (hasConfirmWord && (context.includes('mail') || context.includes('user'))) {
        return true;
    }

    return context.includes('user') || context.includes('login');
}

function isFillableTextField(field) {
    return (
        field &&
        field.type !== 'password' &&
        field.type !== 'hidden' &&
        field.type !== 'submit' &&
        field.type !== 'button' &&
        field.type !== 'checkbox' &&
        field.type !== 'radio' &&
        isVisible(field) &&
        !isDisabled(field) &&
        !isSearchField(field)
    );
}

function findPasswordFields() {
    const visibleFields = [];

    document.querySelectorAll('input[type="password"]').forEach(input => {
        if (isVisible(input) && !isDisabled(input)) {
            visibleFields.push(input);
        }
    });

    return visibleFields;
}

function typeIntoField(field, value) {
    field.focus();
    field.value = '';
    field.dispatchEvent(new Event('focus', { bubbles: true }));

    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));

    // Native setter so React-controlled inputs update
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
    ).set;

    if (nativeInputValueSetter) {
        nativeInputValueSetter.call(field, value);
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }

    field.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    field.dispatchEvent(new Event('blur', { bubbles: true }));
}

function isVisible(element) {
    if (!element) return false;

    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0' &&
        rect.width > 0 &&
        rect.height > 0
    );
}

function isDisabled(element) {
    return element.disabled || element.readOnly || element.getAttribute('aria-disabled') === 'true';
}

function isSearchField(input) {
    const context = getFieldContext(input);
    return (
        input.type === 'search' ||
        context.includes('search') ||
        context.includes('query')
    );
}

function getFieldContext(input) {
    const parts = [
        input.name,
        input.id,
        input.placeholder,
        input.getAttribute('aria-label'),
        input.className
    ];

    if (input.id) {
        const labelFor = document.querySelector(`label[for="${input.id}"]`);
        if (labelFor) {
            parts.push(labelFor.textContent);
        }
    }

    const parentLabel = input.closest('label');
    if (parentLabel) {
        parts.push(parentLabel.textContent);
    }

    return parts.filter(Boolean).join(' ').toLowerCase();
}
