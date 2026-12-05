import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const demoTransactions = [];
const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const supabase = hasSupabase
	? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
	: null;

app.use(cors());
app.use(express.json({ limit: '20kb' }));
app.use(express.static(__dirname));

const clean = (value) => typeof value === 'string' ? value.trim() : '';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^0\d{10}$/;

app.get('/api/health', (_request, response) => response.json({ ok: true, mode: hasSupabase ? 'supabase' : 'demo' }));

app.post('/api/auth/signup', async (request, response) => {
	const email = clean(request.body.email);
	const password = request.body.password;
	const name = clean(request.body.name);
	if (!emailPattern.test(email) || typeof password !== 'string' || password.length < 6 || name.length < 2) {
		return response.status(400).json({ error: 'Enter a valid name, email, and password of at least 6 characters.' });
	}
	if (!supabase) return response.status(200).json({ demo: true, message: 'Demo account validated. Add Supabase keys to create real accounts.' });
	const { data, error } = await supabase.auth.admin.createUser({ email, password, user_metadata: { name }, email_confirm: false });
	if (error) return response.status(400).json({ error: error.message });
	return response.status(201).json({ user: { id: data.user.id, email: data.user.email } });
});

app.post('/api/auth/login', async (request, response) => {
	const email = clean(request.body.email);
	const password = request.body.password;
	if (!emailPattern.test(email) || typeof password !== 'string' || password.length < 6) return response.status(400).json({ error: 'Enter a valid email and password.' });
	if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return response.status(200).json({ demo: true, message: 'Demo sign-in validated. Add Supabase keys to authenticate real users.' });
	const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
	const { data, error } = await client.auth.signInWithPassword({ email, password });
	if (error) return response.status(401).json({ error: 'Invalid email or password.' });
	return response.json({ session: data.session, user: data.user });
});

app.post('/api/transactions', async (request, response) => {
	const transaction = { id: crypto.randomUUID(), ...request.body, created_at: new Date().toISOString() };
	if (!transaction.service) return response.status(400).json({ error: 'A service is required.' });
	if (supabase) {
		const { error } = await supabase.from('transactions').insert(transaction);
		if (error) return response.status(500).json({ error: 'Could not save transaction.' });
	} else demoTransactions.unshift(transaction);
	return response.status(201).json({ transaction, demo: !supabase });
});

app.get('/api/transactions', async (_request, response) => {
	if (!supabase) return response.json({ transactions: demoTransactions });
	const { data, error } = await supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(50);
	if (error) return response.status(500).json({ error: 'Could not load transactions.' });
	return response.json({ transactions: data });
});

app.post('/api/payments/paystack/initialize', async (request, response) => {
	const email = clean(request.body.email);
	const amount = Number(request.body.amount);
	if (!emailPattern.test(email) || !Number.isInteger(amount) || amount < 100) return response.status(400).json({ error: 'Enter a valid email and amount of at least N100.' });
	if (!process.env.PAYSTACK_SECRET_KEY) return response.json({ demo: true, message: 'Demo funding validated. Add PAYSTACK_SECRET_KEY to create a real checkout.' });
	const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', { method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, amount: amount * 100, callback_url: `${request.protocol}://${request.get('host')}/payment-callback.html` }) });
	const result = await paystackResponse.json();
	return response.status(paystackResponse.ok ? 200 : 502).json(result);
});

app.post('/api/services/request', async (request, response) => {
	const service = clean(request.body.service);
	if (!service) return response.status(400).json({ error: 'A service is required.' });
	const transaction = { ...request.body, service };
	if (service === 'Airtime' && (!phonePattern.test(clean(request.body.phone)) || Number(request.body.amount) <= 0)) return response.status(400).json({ error: 'Enter a valid phone number and amount.' });
	if (!process.env.VTPASS_API_KEY) return response.status(202).json({ demo: true, transaction, message: 'Demo request accepted. Add VTpass credentials to deliver the service.' });
	return response.status(501).json({ error: 'VTpass request mapping requires your selected provider products.' });
});

app.listen(port, () => console.log(`MoonHub running at http://localhost:${port}`));
