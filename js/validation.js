/* Form Validation Engine */

const FormValidator = {
    rules: {
        required: value => value !== undefined && value !== null && value.trim() !== '',
        email: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        username: value => /^[a-zA-Z0-9_]{4,20}$/.test(value),
        password: value => value.length >= 3 && value.length <= 5,
        phone: value => /^\d{10}$/.test(value),
        isbn: value => {
            const clean = value.replace(/[-\s]/g, '');
            return /^(?:\d{10}|\d{13})$/.test(clean);
        },
        min: (value, minVal) => Number(value) >= Number(minVal),
        minLength: (value, minLen) => value.trim().length >= minLen
    },

    errorMessages: {
        required: 'This field is required',
        email: 'Please enter a valid email address',
        username: 'Username must be 4-20 characters (letters, numbers, underscore)',
        password: 'Password must be between 3 and 5 characters long',
        phone: 'Contact number must be exactly 10 digits',
        isbn: 'ISBN must be exactly 10 or 13 digits',
        min: minVal => `Value must be at least ${minVal}`,
        minLength: minLen => `Must be at least ${minLen} characters long`
    },

    /**
     * Attach real-time validation to a form.
     * @param {HTMLFormElement} form - The form element
     * @param {object} fieldRules - Mapping of input names to rule definitions
     * @param {function} onSubmitSuccess - Callback triggered when validation succeeds
     */
    setup(form, fieldRules, onSubmitSuccess) {
        if (!form) return;

        const inputs = form.querySelectorAll('input, select, textarea');
        
        // Remove existing listeners by cloning form or storing listeners (we will just bind cleanly)
        const validateField = (input) => {
            const name = input.name;
            const rules = fieldRules[name];
            if (!rules) return true;

            const value = input.value;
            let isValid = true;
            let errorMessage = '';

            for (const rule of rules) {
                let ruleName = typeof rule === 'string' ? rule : rule.type;
                let arg = typeof rule === 'object' ? rule.arg : null;

                if (ruleName === 'required' && !this.rules.required(value)) {
                    isValid = false;
                    errorMessage = this.errorMessages.required;
                    break;
                } else if (value.trim() !== '') { // only check other rules if value is not empty
                    if (ruleName === 'email' && !this.rules.email(value)) {
                        isValid = false;
                        errorMessage = this.errorMessages.email;
                        break;
                    } else if (ruleName === 'username' && !this.rules.username(value)) {
                        isValid = false;
                        errorMessage = this.errorMessages.username;
                        break;
                    } else if (ruleName === 'password' && !this.rules.password(value)) {
                        isValid = false;
                        errorMessage = this.errorMessages.password;
                        break;
                    } else if (ruleName === 'phone' && !this.rules.phone(value)) {
                        isValid = false;
                        errorMessage = this.errorMessages.phone;
                        break;
                    } else if (ruleName === 'isbn' && !this.rules.isbn(value)) {
                        isValid = false;
                        errorMessage = this.errorMessages.isbn;
                        break;
                    } else if (ruleName === 'min' && !this.rules.min(value, arg)) {
                        isValid = false;
                        errorMessage = this.errorMessages.min(arg);
                        break;
                    } else if (ruleName === 'minLength' && !this.rules.minLength(value, arg)) {
                        isValid = false;
                        errorMessage = this.errorMessages.minLength(arg);
                        break;
                    }
                }
            }

            this.toggleErrorState(input, isValid, errorMessage);
            return isValid;
        };

        // Real-time events
        inputs.forEach(input => {
            input.addEventListener('input', () => validateField(input));
            input.addEventListener('blur', () => validateField(input));
        });

        // Submit event
        form.onsubmit = (e) => {
            e.preventDefault();
            let isFormValid = true;
            
            inputs.forEach(input => {
                const isValid = validateField(input);
                if (!isValid) isFormValid = false;
            });

            if (isFormValid) {
                const data = {};
                const formData = new FormData(form);
                formData.forEach((value, key) => {
                    data[key] = value;
                });
                onSubmitSuccess(data, form);
            } else {
                Toasts.error('Please correct the validation errors in the form.');
            }
        };
    },

    toggleErrorState(input, isValid, message) {
        let errorContainer = input.parentElement.querySelector('.error-message');
        
        if (!isValid) {
            input.classList.add('is-invalid');
            input.classList.remove('is-valid');
            
            if (!errorContainer) {
                errorContainer = document.createElement('span');
                errorContainer.className = 'error-message';
                input.parentElement.appendChild(errorContainer);
            }
            errorContainer.textContent = message;
        } else {
            input.classList.remove('is-invalid');
            if (input.value.trim() !== '') {
                input.classList.add('is-valid');
            } else {
                input.classList.remove('is-valid');
            }
            if (errorContainer) {
                errorContainer.remove();
            }
        }
    },

    resetForm(form) {
        if (!form) return;
        form.reset();
        form.querySelectorAll('input, select, textarea').forEach(input => {
            input.classList.remove('is-invalid', 'is-valid');
            const err = input.parentElement.querySelector('.error-message');
            if (err) err.remove();
        });
    }
};

window.FormValidator = FormValidator;
