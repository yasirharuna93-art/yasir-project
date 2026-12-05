const form = document.querySelector('#auth-form');
const tabs = document.querySelectorAll('.tab');
const modeButtons = document.querySelectorAll('[data-mode]');
const nameField = document.querySelector('#name-field');
const confirmField = document.querySelector('#confirm-field');
const signinOptions = document.querySelector('#signin-options');
const formTitle = document.querySelector('#form-title');
const formDescription = document.querySelector('#form-description');
const submitButton = document.querySelector('#submit-button');
const switchPrompt = document.querySelector('#switch-prompt');
const passwordToggle = document.querySelector('.password-toggle');
const passwordInput = document.querySelector('#password');
const balanceToggle = document.querySelector('#balance-toggle');
const balanceValue = document.querySelector('.balance-row strong');
const apiRequest = async (endpoint, options = {}) => {
	const response = await fetch(`/api${endpoint}`, { headers: { 'Content-Type': 'application/json' }, ...options });
	const result = await response.json();
	if (!response.ok) throw new Error(result.error || 'Request failed.');
	return result;
};

if (balanceToggle && balanceValue) {
	balanceToggle.addEventListener('click', () => {
		const isHidden = balanceValue.textContent === '••••';
		balanceValue.textContent = isHidden ? '₦20.6' : '••••';
		balanceToggle.textContent = isHidden ? '◉' : '○';
		balanceToggle.setAttribute('aria-label', isHidden ? 'Hide balance' : 'Show balance');
	});
}

const dashboardMessage = (message) => {
	const existing = document.querySelector('.dashboard-message');
	if (existing) existing.remove();
	const notice = document.createElement('p');
	notice.className = 'dashboard-message';
	notice.textContent = message;
	document.querySelector('.dashboard, .home-shell')?.prepend(notice);
	window.setTimeout(() => notice.remove(), 3500);
};

document.querySelector('#fund-button')?.addEventListener('click', async () => {
	const amount = window.prompt('Enter the amount to add to your demo wallet:');
	const numericAmount = Number(amount);
	if (Number.isFinite(numericAmount) && numericAmount > 0) {
		try {
			const result = await apiRequest('/payments/paystack/initialize', { method: 'POST', body: JSON.stringify({ email: 'yaseerharuna2020@gmail.com', amount: numericAmount }) });
			if (result.authorization_url) { window.location.href = result.authorization_url; return; }
		} catch { /* Directly opened pages use the local demo wallet. */ }
		const current = Number(localStorage.getItem('moonhubBalance') || 20.6);
		const updated = current + numericAmount;
		localStorage.setItem('moonhubBalance', updated.toFixed(2));
		if (balanceValue) balanceValue.textContent = `N${updated.toFixed(2)}`;
		dashboardMessage(`Demo wallet funded with N${numericAmount.toFixed(2)}.`);
	} else if (amount !== null) dashboardMessage('Enter a valid amount greater than zero.');
});

const storedBalance = localStorage.getItem('moonhubBalance');
if (storedBalance && balanceValue) balanceValue.textContent = `N${Number(storedBalance).toFixed(2)}`;

document.querySelectorAll('.copy-account').forEach((button) => button.addEventListener('click', async () => {
	const account = button.closest('.account-row')?.querySelector('strong')?.textContent;
	if (!account) return;
	try { await navigator.clipboard.writeText(account); } catch { /* Clipboard may be unavailable on local files. */ }
	button.textContent = 'OK';
	dashboardMessage(`${account} copied to clipboard.`);
	window.setTimeout(() => { button.textContent = '▣'; }, 1500);
}));

document.querySelector('#copy-quick-account')?.addEventListener('click', async () => {
	const account = '6612258094';
	try { await navigator.clipboard.writeText(account); } catch { /* Clipboard may be unavailable on local files. */ }
	dashboardMessage(`${account} copied to clipboard.`);
});

const activityList = document.querySelector('#activity-list');
if (activityList) {
	const records = JSON.parse(localStorage.getItem('moonhubRecords') || '[]');
	if (records.length) {
		activityList.innerHTML = records.slice(0, 3).map((record) => {
			const title = record.service || `${record.network || 'MoonHub'} service`;
			const detail = record.phone || record.meter || record.reference || record.plan || 'Request saved';
			return `<div class="activity-item"><span><strong>${title}</strong><br><small>${detail}</small></span><small>${record.date || 'Recently'}</small></div>`;
		}).join('');
	}
}

document.querySelectorAll('.coming-soon').forEach((link) => link.addEventListener('click', (event) => {
	event.preventDefault();
	dashboardMessage(`${link.querySelector('strong')?.textContent || 'This service'} is coming soon.`);
}));

document.querySelector('#notifications-button')?.addEventListener('click', () => dashboardMessage('You have no new notifications.'));
document.querySelector('#settings-button')?.addEventListener('click', () => dashboardMessage('Wallet settings are ready for your backend connection.'));
document.querySelector('.records-link')?.addEventListener('click', (event) => {
	event.preventDefault();
	const records = JSON.parse(localStorage.getItem('moonhubRecords') || '[]');
	dashboardMessage(records.length ? `${records.length} transaction record(s) found.` : 'No transaction records yet.');
});
document.querySelector('.history-link')?.addEventListener('click', (event) => {
	event.preventDefault();
	const records = JSON.parse(localStorage.getItem('moonhubRecords') || '[]');
	dashboardMessage(records.length ? records.map((record) => `${record.service || record.network || 'MoonHub'}: ${record.phone || record.meter || record.reference || record.plan || 'Request'}`).join(' | ') : 'Wallet history is empty.');
});

document.querySelector('#refresh-button')?.addEventListener('click', () => window.location.reload());
document.querySelector('#view-services')?.addEventListener('click', () => document.querySelector('#services-section')?.scrollIntoView({ behavior: 'smooth' }));

const dataForm = document.querySelector('#data-form');
if (dataForm) dataForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	const network = document.querySelector('#network').value;
	const phone = document.querySelector('#phone').value.trim();
	const plan = document.querySelector('#dataType').value;
	const error = document.querySelector('#data-error');
	const success = document.querySelector('#data-success');
	error.textContent = '';
	success.textContent = '';
	if (!network || !plan || !/^0\d{10}$/.test(phone)) {
		error.textContent = 'Select a network and plan, then enter a valid 11-digit phone number.';
		return;
	}
	try {
		const result = await apiRequest('/services/request', { method: 'POST', body: JSON.stringify({ service: 'Data', network, phone, plan }) });
		if (result.message) success.textContent = result.message;
	} catch { /* Local history remains available when the HTML is opened directly. */ }
	const records = JSON.parse(localStorage.getItem('moonhubRecords') || '[]');
	records.unshift({ network, phone, plan, date: new Date().toLocaleString() });
	localStorage.setItem('moonhubRecords', JSON.stringify(records));
	success.textContent = `Demo order saved for ${network}. Connect a payment API to complete delivery.`;
	dataForm.reset();
});

document.querySelectorAll('.service-form').forEach((serviceForm) => serviceForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	const error = serviceForm.querySelector('[data-error]');
	const success = serviceForm.querySelector('[data-success]');
	const values = Object.fromEntries(new FormData(serviceForm).entries());
	error.textContent = '';
	success.textContent = '';
	const requiredValues = [...serviceForm.querySelectorAll('[required]')].every((input) => input.value.trim());
	const phoneValid = !values.phone || /^0\d{10}$/.test(values.phone);
	const emailValid = !values.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
	const amountValid = !values.amount || Number(values.amount) > 0;
	if (!requiredValues || !phoneValid || !emailValid || !amountValid) {
		error.textContent = 'Please complete the form with valid details.';
		return;
	}
	try {
		const result = await apiRequest('/services/request', { method: 'POST', body: JSON.stringify({ service: serviceForm.dataset.service, ...values }) });
		if (result.message) success.textContent = result.message;
	} catch { /* Local history remains available when the HTML is opened directly. */ }
	const records = JSON.parse(localStorage.getItem('moonhubRecords') || '[]');
	records.unshift({ service: serviceForm.dataset.service, ...values, date: new Date().toLocaleString() });
	localStorage.setItem('moonhubRecords', JSON.stringify(records));
	success.textContent = `Demo ${serviceForm.dataset.service} request saved. Connect your provider API to complete it.`;
	serviceForm.reset();
}));

document.querySelectorAll('.more-service-item').forEach((button) => button.addEventListener('click', () => {
	const success = document.querySelector('#more-success');
	if (success) success.textContent = `${button.dataset.service} selected. Connect its provider API to continue.`;
}));

if (form) {
let mode = 'signin';

function setMode(nextMode) {
	mode = nextMode;
	const isSignUp = mode === 'signup';

	tabs.forEach((tab) => {
		const isActive = tab.dataset.mode === mode;
		tab.classList.toggle('is-active', isActive);
		tab.setAttribute('aria-selected', isActive);
	});

	nameField.hidden = !isSignUp;
	confirmField.hidden = !isSignUp;
	signinOptions.hidden = isSignUp;
	formTitle.textContent = isSignUp ? 'Create your MoonHub account' : 'Sign in to MoonHub';
	formDescription.textContent = isSignUp ? 'Join MoonHub and manage your connection with ease.' : 'Use your details to continue.';
	submitButton.textContent = isSignUp ? 'Create account' : 'Sign in';
	switchPrompt.innerHTML = isSignUp
		? 'Already have an account? <button type="button" data-mode="signin">Sign in</button>'
		: 'New to MoonHub? <button type="button" data-mode="signup">Create an account</button>';
	switchPrompt.querySelector('button').addEventListener('click', () => setMode(isSignUp ? 'signin' : 'signup'));
	clearErrors();
}

function clearErrors() {
	document.querySelectorAll('.error').forEach((error) => { error.textContent = ''; });
	document.querySelectorAll('input').forEach((input) => { input.removeAttribute('aria-invalid'); });
	document.querySelector('#form-status').textContent = '';
}

function showError(inputId, errorId, message) {
	document.querySelector(`#${inputId}`).setAttribute('aria-invalid', 'true');
	document.querySelector(`#${errorId}`).textContent = message;
}

modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));

passwordToggle.addEventListener('click', () => {
	const isVisible = passwordInput.type === 'text';
	passwordInput.type = isVisible ? 'password' : 'text';
	passwordToggle.textContent = isVisible ? 'Show' : 'Hide';
	passwordToggle.setAttribute('aria-label', `${isVisible ? 'Show' : 'Hide'} password`);
});

form.addEventListener('submit', async (event) => {
	event.preventDefault();
	clearErrors();
	const email = document.querySelector('#email').value.trim();
	const password = passwordInput.value;
	let isValid = true;

	if (mode === 'signup' && document.querySelector('#name').value.trim().length < 2) {
		showError('name', 'name-error', 'Please enter your full name.');
		isValid = false;
	}
	if (!email || !email.includes('@')) {
		showError('email', 'email-error', 'Enter a valid email address.');
		isValid = false;
	}
	if (password.length < 6) {
		showError('password', 'password-error', 'Password must be at least 6 characters.');
		isValid = false;
	}
	if (mode === 'signup' && password !== document.querySelector('#confirm-password').value) {
		showError('confirm-password', 'confirm-error', 'Passwords do not match.');
		isValid = false;
	}

	if (isValid) {
		const status = document.querySelector('#form-status');
		try {
			const endpoint = mode === 'signup' ? '/auth/signup' : '/auth/login';
			const payload = { email, password };
			if (mode === 'signup') payload.name = document.querySelector('#name').value.trim();
			const result = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
			status.textContent = result.message || (mode === 'signup' ? 'Account created successfully.' : 'Signed in successfully.');
		} catch {
			status.textContent = mode === 'signup'
				? 'Account details look good. Start the API for real registration.'
				: 'Sign-in details look good. Start the API for real authentication.';
		}
		status.className = 'status success';
	}
});

document.querySelector('#forgot-link').addEventListener('click', (event) => {
	event.preventDefault();
	document.querySelector('#form-status').textContent = 'Password reset is ready to connect to your email service.';
	document.querySelector('#form-status').className = 'status';
});
}
