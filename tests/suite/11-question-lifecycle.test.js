"use strict";
// Deva Core Test Suite: step 11, the question lifecycle
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.
// Owner Signature Required For Lawful Use.
// Distributed under VLA:44290378548322292883 LICENSE.md

import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build, client, agent} from './_deva.js';

const TIERS = ['md5', 'sha256', 'sha512'];
const CHAIN = ['ingress', 'intake', 'ingest', 'question', 'finish', 'complete', 'egress'];
const STEPS = ['ingress', 'intake', 'ingest'];
const fresh = () => structuredClone(client);
const wait = ms => new Promise(res => setTimeout(res, ms));
const status = (p, ms) => Promise.race([
	p.then(() => 'resolved', () => 'rejected'),
	wait(ms).then(() => 'pending'),
]);

// independent hash, so the test does not trust deva.hash() to check itself
const digest = (data, algo) => createHash(algo).update(JSON.stringify(data)).digest('base64');

// each tier hashes the data plus every tier before it
function verifyTiers(stamped, label) {
	const base = {...stamped};
	for (const t of TIERS) delete base[t];
	const walk = {...base};
	for (const t of TIERS) {
		assert.equal(typeof stamped[t], 'string', `${label} has ${t}`);
		assert.equal(stamped[t], digest(walk, t), `${label} ${t} covers the data and the tiers before it`);
		walk[t] = stamped[t];
	}
}

// record devacore packets, then take the listeners off so the next test starts clean
function listen(deva, keys) {
	const heard = [];
	const packets = {};
	const ons = {};
	for (const key of keys) {
		ons[key] = packet => {
			heard.push(key);
			packets[key] = packet;
		};
		deva.events.on(deva._events[key], ons[key]);
	}
	return {
		heard,
		packets,
		stop() {
			for (const key of keys) deva.events.removeListener(deva._events[key], ons[key]);
		},
	};
}

// a child Deva that answers #helper shout
const helper = (shout) => build({
	agent: {...agent, id: 'helper', key: 'helper', profile: {...agent.profile, name: 'Helper'}},
	methods: {
		shout: shout || (packet => Promise.resolve({text: packet.q.text.toUpperCase()})),
	},
});

// the parent Deva under test. hooks override nothing in the shared case.
function parent(extra = {}) {
	return build({
		devas: {helper: helper(extra.shout)},
		methods: {
			greet: packet => Promise.resolve({text: `hello ${packet.q.text}`, data: packet.q.data}),
			question: packet => Promise.resolve({text: `echo ${packet.q.text}`, data: packet.q.data}),
			...extra.methods,
		},
		...extra.hooks,
	});
}

const deva = parent();

test.describe('after init', () => {
	test.before(async () => { await deva.init(fresh()); });
	test.after(async () => { await deva.stop(); });

	test('a question announces ingress, intake, ingest, question, finish, complete, and egress in order', async () => {
		for (const key of CHAIN) assert.equal(deva._events[key], `devacore:${key}`, key);
		const bus = listen(deva, CHAIN);
		try {
			const packet = await deva.question('/greet world');
			assert.deepEqual(bus.heard, CHAIN);
			assert.equal(packet.a.text, 'hello world');
			assert.equal(bus.packets.question.a, false, 'question is announced before the answer');
			assert.equal(bus.packets.question.md5, bus.packets.ingest.md5, 'question carries the ingest stamp');
		}
		finally { bus.stop(); }
	});

	test('ingress, intake and ingest stamp their time and re-hash the packet', async () => {
		const bus = listen(deva, CHAIN);
		const marks = {zone: [], action: [], state: []};
		const onMark = {};
		for (const key of ['zone', 'action', 'state']) {
			onMark[key] = packet => { if (packet.value === 'ingest') marks[key].push(packet); };
			deva.events.on(deva._events[key], onMark[key]);
		}
		try {
			const packet = await deva.question('/greet world');
			const ingress = bus.packets.ingress;
			const intake = bus.packets.intake;
			const ingest = bus.packets.ingest;

			assert.equal(typeof ingress.ingress, 'number', 'ingress time');
			assert.equal(ingress.intake, undefined, 'intake has not run at ingress');
			assert.equal(ingress.ingest, undefined, 'ingest has not run at ingress');
			verifyTiers(ingress, 'ingress');
			verifyTiers(ingress.q, 'ingress q');

			assert.equal(intake.ingress, ingress.ingress, 'ingress time stays put');
			assert.equal(typeof intake.intake, 'number', 'intake time');
			assert.ok(intake.intake >= intake.ingress, 'intake after ingress');
			assert.equal(intake.ingest, undefined, 'ingest has not run at intake');
			verifyTiers(intake, 'intake');
			assert.notEqual(intake.md5, ingress.md5, 'intake re-hashes after its timestamp');

			assert.equal(ingest.ingress, ingress.ingress);
			assert.equal(ingest.intake, intake.intake);
			assert.equal(typeof ingest.ingest, 'number', 'ingest time');
			assert.ok(ingest.ingest >= ingest.intake, 'ingest after intake');
			verifyTiers(ingest, 'ingest');
			assert.notEqual(ingest.md5, intake.md5, 'ingest re-hashes after its timestamp');

			assert.equal(packet.ingress, ingress.ingress);
			assert.equal(packet.intake, intake.intake);
			assert.equal(packet.ingest, ingest.ingest);
			assert.equal(typeof packet.finish, 'number', 'finish time');
			assert.equal(typeof packet.complete, 'number', 'complete time');
			assert.ok(packet.finish >= packet.ingest && packet.complete >= packet.finish, 'finish and complete follow ingest');
			verifyTiers(packet, 'complete');
			verifyTiers(packet.q, 'q');
			verifyTiers(packet.a, 'a');
			assert.equal(packet.q.md5, ingress.q.md5, 'the question hash is the one question() stamped');
			assert.notEqual(packet.md5, ingest.md5, 'finish and complete re-hash the packet');

			for (const key of ['zone', 'action', 'state']) {
				assert.equal(marks[key].length, 1, `ingest records one ${key}`);
				assert.equal(marks[key][0].value, 'ingest');
				assert.ok(marks[key][0].text.includes(packet.id.uid), `${key} text carries the packet id`);
			}
		}
		finally {
			bus.stop();
			for (const key of ['zone', 'action', 'state']) deva.events.removeListener(deva._events[key], onMark[key]);
		}
	});

	test('a plain question sets isAsk and isCmd to false', async () => {
		let asks = 0;
		const onAsk = () => { asks++; };
		deva.events.on('helper:ask', onAsk);
		try {
			const packet = await deva.question('hello there');
			assert.equal(packet.q.meta.isAsk, false);
			assert.equal(packet.q.meta.isCmd, false);
			assert.equal(packet.q.meta.method, 'question');
			assert.equal(packet.q.meta.key, deva.agent().key);
			assert.equal(packet.q.meta.params, false);
			assert.equal(packet.q.text, 'hello there');
			assert.equal(packet.a.text, 'echo hello there');
			assert.equal(asks, 0, 'a plain question does not ask another Deva');
		}
		finally { deva.events.removeListener('helper:ask', onAsk); }
	});

	test('a local /command sets isCmd and leaves isAsk false', async () => {
		let announced;
		const onQuestion = packet => { announced = packet.q.meta; };
		deva.events.once(deva._events.question, onQuestion);
		const packet = await deva.question('/greet world');
		assert.equal(packet.q.meta.isAsk, false);
		assert.equal(packet.q.meta.isCmd, true);
		assert.equal(packet.q.meta.method, 'greet');
		assert.equal(packet.q.meta.key, deva.agent().key);
		assert.deepEqual(packet.q.meta.params, ['/greet']); // params keeps the command character; method strips it
		assert.equal(packet.q.text, 'world');
		assert.equal(announced.isAsk, false, 'the question event carries isAsk');
		assert.equal(announced.isCmd, true, 'the question event carries isCmd');
		assert.equal(announced.method, 'greet');
	});

	test('a cross-Deva #ask sets isAsk and leaves isCmd false', async () => {
		const packet = await deva.question('#helper shout hi there');
		assert.equal(packet.q.meta.isAsk, true);
		assert.equal(packet.q.meta.isCmd, false);
		assert.equal(packet.q.meta.key, 'helper');
		assert.equal(packet.q.meta.method, 'shout');
		assert.deepEqual(packet.q.meta.params, ['shout']);
		assert.equal(packet.q.text, 'hi there');
		assert.equal(packet.a.text, 'HI THERE');
		assert.equal(packet.a.meta.key, 'helper');
	});
});

test('onIngress and onIntake pass the question on, and an async check holds it', async () => {
	const order = [];
	let release;
	let seenReject;
	const deva = parent({
		hooks: {
			async onIngress(data, resolve, reject) {
				order.push('onIngress');
				seenReject = typeof reject;
				assert.equal(typeof data.ingress, 'number', 'ingress already stamped its time');
				await new Promise(res => { release = res; });
				data.q.data = {cleared: 'ingress'};
				order.push('ingress-go');
				return this.intake(data, resolve, reject);
			},
			async onIntake(data, resolve, reject) {
				order.push('onIntake');
				assert.equal(typeof data.intake, 'number', 'intake already stamped its time');
				assert.equal(data.q.data.cleared, 'ingress', 'onIngress changes reach intake');
				await Promise.resolve();
				data.q.data = {...data.q.data, intake: true};
				order.push('intake-go');
				return this.ingest(data, resolve, reject);
			},
		},
	});
	await deva.init(fresh());
	const bus = listen(deva, CHAIN);
	const p = deva.question('/greet world').then(packet => { order.push('await'); return packet; });

	await wait(50);
	assert.equal(await status(p, 20), 'pending', 'the question waits inside onIngress');
	assert.deepEqual(order, ['onIngress']);
	assert.deepEqual(bus.heard, ['ingress'], 'intake does not run until onIngress says so');
	assert.equal(seenReject, 'function', 'onIngress receives reject');

	release();
	const packet = await p;
	assert.equal(packet.a.text, 'hello world');
	assert.deepEqual(packet.a.data, {cleared: 'ingress', intake: true}, 'both hooks run before the answer');
	assert.deepEqual(order, ['onIngress', 'ingress-go', 'onIntake', 'intake-go', 'await']);
	assert.deepEqual(bus.heard, CHAIN);
	bus.stop();
	await deva.stop();
});

// stop the chain by resolving. later stages, the ask bus, and answer() must stay quiet.
async function denies(hookName, next, heard) {
	let asks = 0;
	let answers = 0;
	const deva = parent({
		shout() { asks++; return Promise.resolve({text: 'should not run'}); },
		methods: {
			greet() { answers++; return Promise.resolve({text: 'should not run'}); },
			question() { answers++; return Promise.resolve({text: 'should not run'}); },
		},
		hooks: {
			[hookName](data, resolve, reject) {
				assert.equal(typeof reject, 'function');
				return resolve({text: 'denied', blocked: data.q.meta.method});
			},
		},
	});
	await deva.init(fresh());
	const bus = listen(deva, ['ingress', 'intake', 'ingest', 'question', 'answer', 'finish', 'complete', 'egress']);
	const onAsk = () => { asks++; };
	deva.events.on('helper:ask', onAsk);
	try {
		const cmd = await deva.question('/greet world');
		const ask = await deva.question('#helper shout hi');
		assert.deepEqual(cmd, {text: 'denied', blocked: 'greet'});
		assert.deepEqual(ask, {text: 'denied', blocked: 'shout'});
		assert.deepEqual(bus.heard, heard, `${next} never runs`);
		assert.equal(asks, 0, 'isAsk never runs');
		assert.equal(answers, 0, 'answer() never runs');
	}
	finally {
		bus.stop();
		deva.events.removeListener('helper:ask', onAsk);
		await deva.stop();
	}
}

test('onIngress can deny a question before intake, ingest, isAsk or answer', async () => {
	await denies('onIngress', 'intake', ['ingress', 'ingress']);
});

test('onIntake can deny a question before ingest, isAsk or answer', async () => {
	await denies('onIntake', 'ingest', ['ingress', 'intake', 'ingress', 'intake']);
});

// the hook owns the outcome: calling reject fails question(), and the chain stops there.
async function rejectsAt(hookName, message, heard) {
	let answers = 0;
	const deva = parent({
		methods: {
			greet() { answers++; return Promise.resolve({text: 'should not run'}); },
		},
		hooks: {
			[hookName](data, resolve, reject) {
				return reject(new Error(message));
			},
		},
	});
	await deva.init(fresh());
	const bus = listen(deva, ['ingress', 'intake', 'ingest', 'question', 'answer', 'finish', 'complete', 'egress']);
	try {
		const raced = await Promise.race([
			deva.question('/greet world').then(
				value => ({settled: 'resolved', value}),
				err => ({settled: 'rejected', err}),
			),
			wait(500).then(() => ({settled: 'pending'})),
		]);
		assert.equal(raced.settled, 'rejected', 'reject settled the question');
		assert.equal(raced.err.message, message);
		assert.deepEqual(bus.heard, heard);
		assert.equal(answers, 0, 'answer() never runs');
	}
	finally {
		bus.stop();
		await deva.stop();
	}
}

test('reject in onIngress fails the question and skips intake', async () => {
	await rejectsAt('onIngress', 'ingress rejected', ['ingress']);
});

test('reject in onIntake fails the question and skips ingest', async () => {
	await rejectsAt('onIntake', 'intake rejected', ['ingress', 'intake']);
});

test('a throw inside ingest rejects the question and skips the answer', async () => {
	let answers = 0;
	const deva = parent({
		methods: {
			greet() { answers++; return Promise.resolve({text: 'should not run'}); },
		},
	});
	await deva.init(fresh());
	const bus = listen(deva, ['ingress', 'intake', 'ingest', 'question', 'answer', 'finish', 'complete', 'egress']);
	const errors = [];
	const onError = packet => errors.push(packet);
	const boom = () => { throw new Error('ingest rejected'); };
	deva.events.on(deva._events.error, onError);
	deva.events.on(deva._events.question, boom);
	try {
		const raced = await Promise.race([
			deva.question('/greet world').then(
				value => ({settled: 'resolved', value}),
				err => ({settled: 'rejected', err}),
			),
			wait(500).then(() => ({settled: 'pending'})),
		]);
		assert.equal(raced.settled, 'rejected', 'ingest forwards the error to reject');
		assert.equal(raced.err.message, 'ingest rejected');
		assert.deepEqual(bus.heard, ['ingress', 'intake', 'ingest', 'question']);
		assert.equal(answers, 0, 'answer() never runs');
		assert.equal(errors.length, 1, 'one error packet');
		assert.equal(errors[0].error.message, 'ingest rejected');
		assert.equal(errors[0].packet.q.meta.method, 'greet', 'the error carries the question packet');
		assert.equal(deva._pending.size, 0);
	}
	finally {
		bus.stop();
		deva.events.removeListener(deva._events.error, onError);
		deva.events.removeListener(deva._events.question, boom);
		await deva.stop();
	}
});

test('ingress, intake and ingest answer offline before init and after stop', async () => {
	const deva = build();
	const heard = [];
	for (const key of ['ingress', 'intake', 'ingest', 'question']) {
		deva.events.on(deva._events[key], () => heard.push(key));
	}
	const offline = step => {
		let got;
		const ret = deva[step]({id: {uid: 'offline'}}, value => { got = value; return value; });
		assert.equal(got, deva._messages.offline, `${step} resolves offline`);
		assert.equal(ret, deva._messages.offline, `${step} returns the offline message`);
	};

	assert.equal(await deva.question('/greet world'), deva._messages.offline);
	for (const step of STEPS) offline(step);
	assert.deepEqual(heard, [], 'an offline Deva does not announce the question chain');

	await deva.init(fresh());
	await deva.stop();
	for (const step of STEPS) offline(step);
});
