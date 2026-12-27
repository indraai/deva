"use strict";
// Deva Core Config Index
// Copyright ©2000-2026 Quinn Michaels; All rights reserved. 
// Owner Signature Required For Lawful Use.
// Distributed under VLA:44290378548322292883 LICENSE.md  
// Tuesday, December 1, 2026 - 9:57:30 PM PST

import events from './events.json' with {type:'json'};
import features from './features.json' with {type:'json'};
import zones from './zones.json' with {type:'json'};
import actions from './actions.json' with {type:'json'};
import states from './states.json' with {type:'json'};
import intents from './intents.json' with {type:'json'};
import beliefs from './beliefs.json' with {type:'json'};
import msgs from './msgs.json' with {type:'json'};
import buddy from './buddy.json' with {type:'json'};

export default {
	cmdChr: '/',
	askChr: '#',
	timeout: {
		ask: 30000
	},
	hashes: ['md5', 'sha256', 'sha512'],
	container: {
		begin: '::BEGIN',
		end: '::END',
	},
	box: {
		begin: '::begin',
		end: '::end',
	},
	uid: {
		end_min: 1000000,
		end_max: 9999999
	},
	inherit: [
		'events',
		'lib',
		'config'
	],
	bind: [
		'listeners',
		'methods',
		'utils',
		'func',
		'lib'
	],
	ready_hash: [
		"vars",
		"utils",
		"listeners",
		"modules",
		"func",
		"methods"
	],
	invoke: {
		start: {
			prev_key: 'init',
			next_key: 'enter',
			onfunc: 'onStart',
			clear: false,
		},
		enter: {
			prev_key: 'start',
			next_key: 'done',
			onfunc: 'onEnter',
			clear: false,
		},
		done: {
			prev_key: 'enter',
			next_key: 'ready',
			onfunc: 'onDone',
			clear: false,
		},
		ready: {
			prev_key: 'done',
			next_key: false,
			onfunc: 'onReady',
			clear: false,
		},
		stop: {
			prev_key: false,
			next_key: 'close',
			onfunc: 'onStop',
			clear: false,
		},
		close: {
			prev_key: 'stop',
			next_key: 'leave',
			onfunc: 'onClose',
			clear: false,
		},
		leave: {
			prev_key: 'close',
			next_key: 'exit',
			onfunc: 'onLeave',
			clear: false,
		},
		exit: {
			prev_key: 'leave',
			next_key: 'shutdown',
			onfunc: 'onExit',
			clear: {
				'_license': false,
				'_error': false,
				'_log': false,
				'_data': false,
				'_report': false,
				'_legal': false,
				'_security': false,
				'_support': false,
				'_services': false,
				'_systems': false
			}
		},
		shutdown: {
			prev_key: 'exit',
			next_key: false,
			onfunc: 'onShutdown',
			clear: {
				'modules': {},
				'vars': {},
				'listeners': {},
				'events': false,
				'_config': {},
				'_active': false,
			},
		},
		ingress: {
			prev_key: false,
			next_key: 'intake',
			onfunc: 'onIngress',
			clear: false,
		},
		intake: {
			prev_key: 'ingress',
			next_key: 'ingest',
			onfunc: 'onIntake',
			clear: false,
		},
		ingest: {
			prev_key: 'intake',
			next_key: false,
			onfunc: false,
			clear: false,
		},
		finish: {
			prev_key: 'answer',
			next_key: 'complete',
			onfunc: 'onFinish',
			clear: false,
		},
		complete: {
			prev_key: 'finish',
			next_key: 'egress',
			onfunc: 'onComplete',
			clear: false,
		},
		egress: {
			prev_key: 'complete',
			next_key: false,
			onfunc: 'onEgress',
			clear: false,
		},		
	},
	context: false,
	events: events.DATA,
	feature: false,
	features: features.DATA,
	zone: false,
	zones: zones.DATA,
	action: false,
	actions: actions.DATA,
	state: 'offline',
	states: states.DATA,
	intent: 'neutral',
	intents: intents.DATA,
	belief: 'vedic',
	beliefs: beliefs.DATA,
	messages: msgs.DATA,
	buddy: buddy.DATA,
}