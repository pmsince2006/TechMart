/**
 * TechMart — Authentication Client Controller
 * 
 * Demonstrates Web Development Syllabus Objectives:
 * - JavaScript Fundamentals & DOM Manipulation: Event listeners, form handling, DOM updates
 * - ES6 Features: const/let, arrow functions, destructuring, template literals, async/await
 * - Asynchronous JavaScript: Fetch API, Promises, try/catch/finally
 * - HTTP Status Handling: 200, 201, 400, 401, 409, 500
 * - Accessible UI: Inline form alerts, ARIA attributes, password visibility toggles
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initPasswordToggles();
  initLoginForm();
  initRegisterForm();
  checkUrlParams();
});

/**
 * Initialize password show/hide toggles.
 * Accessible with dynamic aria-label and SVG icon toggling.
 */
function initPasswordToggles() {
  const toggleButtons = document.querySelectorAll('.password-toggle-btn');

  toggleButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;

      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';

      button.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');

      // Update SVG Icon
      if (isPassword) {
        // Eye-slash icon (Password visible)
        button.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
          </svg>
        `;
      } else {
        // Eye icon (Password hidden)
        button.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        `;
      }
    });
  });
}

/**
 * Helper to display inline alert messages (accessible, non-intrusive alternative to alert()).
 * @param {'error' | 'success'} type 
 * @param {string} title 
 * @param {string|string[]} [details]
 */
function showAlert(type, title, details = null) {
  const alertEl = document.getElementById('authAlert');
  if (!alertEl) return;

  const contentEl = alertEl.querySelector('.auth-alert-content');
  alertEl.className = `auth-alert ${type}`;

  let html = `<p><strong>${title}</strong></p>`;
  if (Array.isArray(details) && details.length > 0) {
    html += '<ul>';
    details.forEach(err => {
      html += `<li>${err}</li>`;
    });
    html += '</ul>';
  } else if (typeof details === 'string' && details) {
    html += `<p style="margin-top: 4px;">${details}</p>`;
  }

  contentEl.innerHTML = html;
  alertEl.removeAttribute('hidden');
  alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Helper to clear and hide the alert container.
 */
function clearAlert() {
  const alertEl = document.getElementById('authAlert');
  if (!alertEl) return;
  alertEl.setAttribute('hidden', '');
  const contentEl = alertEl.querySelector('.auth-alert-content');
  if (contentEl) contentEl.innerHTML = '';
}

/**
 * Sets visual validation error for a specific form field.
 */
function setFieldError(fieldId, errorText) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}Error`);
  if (input) input.classList.add('is-invalid');
  if (errorEl) {
    errorEl.textContent = errorText;
    errorEl.classList.add('visible');
  }
}

/**
 * Clears field-level error state on input.
 */
function clearFieldError(fieldId) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}Error`);
  if (input) input.classList.remove('is-invalid');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
  }
}

/**
 * Email syntax regex validator.
 */
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

/**
 * Check URL query parameters for registration notices or logout redirects.
 */
function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('registered') === 'true') {
    showAlert('success', 'Account created successfully!', 'Please sign in with your email and password.');
  } else if (params.get('logged_out') === 'true') {
    showAlert('success', 'Signed Out', 'You have been safely signed out of your account.');
  }
}

/**
 * Initialize Login Form logic
 */
function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  const submitBtn = document.getElementById('loginSubmitBtn');

  // Clear errors when the user types
  emailInput.addEventListener('input', () => {
    clearFieldError('loginEmail');
    clearAlert();
  });
  passwordInput.addEventListener('input', () => {
    clearFieldError('loginPassword');
    clearAlert();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasClientErrors = false;

    // Client-side validation
    if (!email) {
      setFieldError('loginEmail', 'Email address is required.');
      hasClientErrors = true;
    } else if (!isValidEmail(email)) {
      setFieldError('loginEmail', 'Please enter a valid email address.');
      hasClientErrors = true;
    }

    if (!password) {
      setFieldError('loginPassword', 'Password is required.');
      hasClientErrors = true;
    }

    if (hasClientErrors) return;

    // Set UI loading state
    submitBtn.disabled = true;
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = `
      <span class="spinner-icon"></span>
      <span>Signing In...</span>
    `;

    try {
      // Syllabus: Asynchronous JavaScript, Fetch API, Promises, async/await
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Ensures HTTP-only session cookie is set
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Store user details for client header greeting
        if (data.user) {
          localStorage.setItem('techmart_user', JSON.stringify(data.user));
        }

        showAlert('success', 'Sign In Successful', `Welcome back, ${data.user ? data.user.name : ''}! Redirecting...`);

        setTimeout(() => {
          // Check if there is a redirect parameter, else return to store
          const params = new URLSearchParams(window.location.search);
          const redirectUrl = params.get('redirect') || 'index.html';
          window.location.href = redirectUrl;
        }, 800);

      } else {
        // Handle 400 Bad Request or 401 Unauthorized
        const message = data.message || 'Unable to sign in. Please verify your email and password.';
        showAlert('error', 'Sign In Failed', message);
      }

    } catch (networkErr) {
      console.error('Login request failed:', networkErr);
      showAlert('error', 'Connection Error', 'Could not reach the authentication server. Please check your network connection.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

/**
 * Initialize Registration Form logic
 */
function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const nameInput = document.getElementById('regName');
  const emailInput = document.getElementById('regEmail');
  const passwordInput = document.getElementById('regPassword');
  const confirmPasswordInput = document.getElementById('regConfirmPassword');
  const submitBtn = document.getElementById('registerSubmitBtn');

  // Input event listeners to clear error states
  [nameInput, emailInput, passwordInput, confirmPasswordInput].forEach(input => {
    if (!input) return;
    input.addEventListener('input', () => {
      clearFieldError(input.id);
      clearAlert();
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    let hasClientErrors = false;

    // Client-side validation
    if (!name) {
      setFieldError('regName', 'Full name is required.');
      hasClientErrors = true;
    } else if (name.length < 2) {
      setFieldError('regName', 'Name must be at least 2 characters.');
      hasClientErrors = true;
    }

    if (!email) {
      setFieldError('regEmail', 'Email address is required.');
      hasClientErrors = true;
    } else if (!isValidEmail(email)) {
      setFieldError('regEmail', 'Please enter a valid email address.');
      hasClientErrors = true;
    }

    if (!password) {
      setFieldError('regPassword', 'Password is required.');
      hasClientErrors = true;
    } else if (password.length < 8) {
      setFieldError('regPassword', 'Password must be at least 8 characters.');
      hasClientErrors = true;
    }

    if (!confirmPassword) {
      setFieldError('regConfirmPassword', 'Please confirm your password.');
      hasClientErrors = true;
    } else if (password !== confirmPassword) {
      setFieldError('regConfirmPassword', 'Passwords do not match.');
      hasClientErrors = true;
    }

    if (hasClientErrors) return;

    // Set UI loading state
    submitBtn.disabled = true;
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = `
      <span class="spinner-icon"></span>
      <span>Creating Account...</span>
    `;

    try {
      // Syllabus: Asynchronous JavaScript, Fetch API, Promises, async/await
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Ensure session cookie is accepted
        body: JSON.stringify({ name, email, password, confirmPassword })
      });

      const data = await response.json();

      if (response.status === 201 && data.success) {
        if (data.user) {
          localStorage.setItem('techmart_user', JSON.stringify(data.user));
        }
        showAlert('success', 'Account Created & Signed In!', `Welcome to TechMart, ${data.user ? data.user.name : ''}! Redirecting to store...`);
        setTimeout(() => {
          const params = new URLSearchParams(window.location.search);
          const redirectUrl = params.get('redirect') || 'index.html';
          window.location.href = redirectUrl;
        }, 900);
      } else if (response.status === 409) {
        // Email conflict
        showAlert('error', 'Registration Failed', data.message || 'An account with this email already exists.');
        setFieldError('regEmail', 'This email is already in use.');
      } else if (response.status === 400 && data.errors) {
        showAlert('error', 'Validation Error', data.errors);
      } else {
        showAlert('error', 'Registration Error', data.message || 'Failed to create account. Please try again.');
      }

    } catch (networkErr) {
      console.error('Registration request failed:', networkErr);
      showAlert('error', 'Connection Error', 'Could not reach the server. Please check your network connection.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}
