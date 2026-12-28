"use strict";
// Deva Core
// Copyright ©2000-2026 Quinn Michaels; All rights reserved. 
// Owner Signature Required For Lawful Use.
// Distributed under VLA:44290378548322292883 LICENSE.md  
// Tuesday, December 1, 2026 - 9:57:30 PM PST

import {EventEmitter} from 'node:events';
import {createHash,randomUUID} from 'crypto';
import lib from './lib/index.js';
import config from './_data/index.js';
import pkg from './package.json' with {type:'json'};

class Deva {
	constructor(opts) {
		opts = opts || {}; // set opts to provided opts or an empty object.
		this._core = pkg; // set the core from the package data.
		this._id = opts.id || randomUUID(); // the unique id assigned to the agent at load
		this._info = opts.info || false; // the deva information from the package file.
		this._config = opts.config || {}; // local Config Object
		this._config.hashes = [...config.hashes]; // set hashes array from config for stamping.
		this._config.ready_hash = [...config.ready_hash]; // items to hash at ready
		this._config.timeout = {...config.timeout, ...this._config.timeout}; // add timeout values to _config.
		this._config.hash = this._config.hash || {}; // set the default config hash
		
		this._agent = opts.agent || false; // Agent profile object
		this._client = {}; // this will be set on init.
		this._active = false; // the active/birth date.
		this._license = false; // inherited License features.
		this._error = false; // inherited Error features.
		this._log = false; // inherited Log features.
		this._data = false; // inherited Data features.
		this._report = false; // inherited Report features.
		this._legal = false; // inherited Legal features.
		this._security = false; // inherited Security features.
		this._support = false; // inherited Support features.
		this._services = false; // inherited Service features.
		this._systems = false; // inherited Systems features.

		this.events = opts.events || new EventEmitter({}); // Event Bus
		this.lib = new lib({pkg}); // used for loading library functions    
		this.utils = opts.utils || {}; // parse functions inside the deva
		this.devas = opts.devas || {}; // Devas which are loaded
		this._vars = opts.vars || {}; // local start Variables object
		this.vars = this.lib.copy(this._vars); // Variables object
		this.listeners = opts.listeners || {}; // local Listeners
		this.modules = opts.modules || {}; // 3rd Party Modules
		this.func = opts.func || {}; // local Functions
		this.methods = opts.methods || {}; // local Methods
		this.maxListeners = opts.maxListeners || 0; // set the local maxListeners

		for (const opt in opts) {
			if (opts[opt] === undefined) continue; // an undefined option keeps its default
			if (!this[opt] || !this[`_${opt}`]) this[opt] = opts[opt];
		}

		this.cmdChr = config.cmdChr; // the trigger for local commands
		this.askChr = config.askChr; // the trigger for ask other DEva features
		this.container = config.container // set the container object
		this.box = config.box // set the box object

		this._inherit = config.inherit; // set inherit from config data.
		this._bind = config.bind; // set the bind from the config data.
		this._binding = new Map(); // set the binding map

		this._uid = config.uid; // set the uid options

		this._events = config.events; // set the core system events
		this._bound = new Map(); // evt -> wrapper registered on the shared bus
		this._pending = new Set(); // pending asks: {evt, handler, timer}
		this._stateBound = []; // [event, handler] pairs for the state listeners
		
		this._feature = config.feature; // set the feature from config data.
		this._features = config.features; // set the features from config data.

		this._zone = config.zone; // set the current zone from config data.
		this._zones = {...config.zones}; // set the zones from config data.
		// load any custom zones from the agent file
		if (this._agent.zones) {
			for (let item in this._agent.zones) {
				if (!this._zones[item]) this._zones[item] = this._agent.zones[item];
			}
			delete this._agent.zones;
		}

		this._action = config.action; // set the action from config data.
		this._actions = {...config.actions}; // set the actions from config data.
		// load any custom actions from the agent file
		if (this._agent.actions) {
			for (let item in this._agent.actions) {
				if (!this._actions[item]) this._actions[item] = this._agent.actions[item];
			}
			delete this._agent.actions;
		}

		this._state = config.state; // set the current state from config data.
		this._states = {...config.states}; // set the states from options
		// load any custom states from the agent file
		if (this._agent.states) {
			for (let item in this._agent.states) {
				if (!this._states[item]) this._states[item] = this._agent.states[item];
			}
			delete this._agent.states;
		}

		this._intent = config.intent; // set the current intent from config data.
		this._intents = {...config.intents}; // set the states from options
		// load any custom actions from the agent file
		if (this._agent.intents) {
			for (let item in this._agent.intents) {
				if (!this._intents[item]) this._intents[item] = this._agent.intents[item];
			}
			delete this._agent.intents;
		}

		this._belief = config.belief; // set the current belief from config data.
		this._beliefs = {...config.beliefs}; // set the states from options
		// load any custom actions from the agent file
		if (this._agent.beliefs) {
			for (let item in this._agent.beliefs) {
				if (!this._beliefs[item]) this._beliefs[item] = this._agent.beliefs[item];
			}
			delete this._agent.beliefs;
		}

		this._context = config.context || false; // set the local context

		this._messages = {...config.messages}; // set the messages from config data.
		// load any custom actions from the agent file
		if (this._agent.messages) {
			for (let item in this._agent.messages) {
				if (!this._messages[item]) this._messages[item] = this._agent.messages[item];
			}
			delete this._agent.messages;
		}

	}

	/**************
	func: _assignBind
	params: none
	describe:
		The assign bind function will bind the translate functions and parse functions
		of the agent and bind their functionality to the state machine.
	
	***************/
	_assignBind() {
		return new Promise((resolve, reject) => {
			try {
				this._bind.forEach(bind => { // loop over the bind items func, method, listener...
					if (this[bind]) for (let x in this[bind]) { // if the root has a bind func, method, listener
						// check to make sure the binding is a function.
						if (typeof this[bind][x] === 'function') {
							// check to make sure object is a function
							if (!this._binding.has(bind)) this._binding.set(bind, {});
							this._binding.get(bind)[x] = this[bind][x].toString();
							this[bind][x] = this[bind][x].bind(this);
						}
					}
				});
				return resolve(); // when the configuration is complete then return an empty resolve.
			}
			catch (e) {
				return this.err(e, false, reject); // trigger the this.err for errors
			}
		});
	}

	/**************
	func: _assignListeners
	params: none
	describe:
		Assign listeners will take the this.lisners objects and assign the appropriate
		lisnter values for the event bus.
	***************/
	_assignListeners() {
		return new Promise((resolve, reject) => {
			try {

				// set the default listeners for the states of the agent.
				for (let state in this._states) {
					if (typeof this[state] === 'function') {
						const evt = `${this._agent.key}:${state}`;
						const handler = packet => this[state](packet);
						this._stateBound.push([evt, handler]); // keep it so shutdown can remove it
						this.events.on(evt, handler);
					}
				}

				// set the assigned listeners for the agent.
				for (let listener in this.listeners) { // loop over the listeners
					const existing = this._bound.get(listener); // already on the bus from an earlier listen
					if (existing) this.events.removeListener(listener, existing); // take the old wrapper off first
					const handler = packet => this.listeners[listener](packet);
					this._bound.set(listener, handler);
					this.events.on(listener, handler);
				}
				return resolve(); // resolve the function after everything is done.
			}
			catch (e) {
				return this.err(e, false, reject); // pass errors to this.err
			}
		});
	}

	/**************
	func: _removeListeners
	params: none
	describe:
		Remove listeners will take the this.lisners objects and remove the appropriate
		listener values for the event bus.
	***************/
	_removeListeners() {
		if (!this.events || !this.listeners) return;
		for (const evt in this.listeners) {
			const handler = this._bound.get(evt);
			if (handler) this.ignore(evt, handler); // ignore() already calls events.removeListener
		}
		this._bound.clear();
		for (const [evt, handler] of this._stateBound) this.ignore(evt, handler); // state listeners from _assignListeners
		this._stateBound = [];
		return this._clearPending(); // pending asks go in the same pass
	}

	/**************
	func: _clearPending
	params: none
	describe:
		Clears the timer and removes the listener for every pending ask so a
		shutdown leaves nothing behind on the shared event bus.
	***************/
	_clearPending() {
		if (!this._pending) return;
		for (const pending of this._pending) {
			clearTimeout(pending.timer);
			if (this.events) this.ignore(pending.evt, pending.handler);
			pending.resolve(this._messages.offline); // the Deva is going offline so answer the waiting caller.
		}
		this._pending.clear();
	}
	
	// Some elements will inherit the data of the parent. this object will loop over
	// any children data that this deva has and assign the inherited information.
	/**************
	func: _assignInherit
	params: none
	describe:
		The assign inherit will make sure the Devas in the current Deva have all the
		inherited properties all setup to collaborate efficiently.
	***************/
	_assignInherit() {
		return new Promise((resolve, reject) => {
			try {
				for (let d in this.devas) {
					this._inherit.forEach(inherit => {
						this.devas[d][inherit] = this[inherit];
					});
				}
				return resolve();
			}
			catch (e) {
				return this.err(e, false, reject);
			}
		});
	}

	// General handler for when a method is NOT found from a user command.
	/**************
	func: _methodNotFound
	params:
		- packet: The packet to relay when a method is not found.
	describe:
		The _methodNotFound function allows for additional security by firing
		a specfici program functon every single time a interaction happens wehre a
		method is not located. This assits in security and support by identifying
		troubls or users who may be attemptng to explit features.

		Then we talk a security event that watches all methods and return the packet.

		This will return a not found text string preventing any furhter processing.
	***************/
	_methodNotFound(packet) {
		if (!this._active) return this._messages.offline; // check the active status
		const id = this.uid();
		const agent = this.agent() || false;
		const client = this.client() || false;
		const {meta, params} = packet.q;
		const text = `${this._messages.method_not_found} ${agent.key} ${meta.method}`
		const packet_answer = {
			id,
			agent,
			client,
			text,
			meta: {
				key: agent.key,
				method: meta.method,
			},
			created: Date.now(),
		};
		// set packet into packet.a after stamping it.
		packet.a = this._stamp(packet_answer); 
		
		// stamp the packet before return
		const packet_stamped = this._stamp(this._unstamp(packet), `methodNotFound:${meta.method}`, packet.id.uid);    
		this.state('invalid', `${meta.method}:${packet.id.uid}`);
		return packet;
	}

	/**************
	func: _getFeature
	params: 
		- key: the feature key parameter.
		- value: the value being passed into the data.
	describe: 
	***************/  
	_getFeature(key) {
		if (!this._active) return this._messages.offline; // check the active status
		if (!this._features[key]) return this._messages.invalidfeature; // return no key if doesn't match.
		
		this.feature(key); // set the security state
		this.zone(key); // set the zone to the key.
		this.state('try', key); // set the state to try.
		try {
			const data = this.lib.copy(this[`_${key}`]);
			this.action('return', `_getFeature:${key}`); // set the return action
			this.state('valid', `_getFeature:${key}`); // set the valid state
			this.intent('good', `_getFeature:${key}`); // set the intent good
			return data; // return the data
		} catch (err) {
			this.state('catch', `_getFeature:${key}`);
			this.intent('bad', `_getFeature:${key}`);
			return this.err(err);
		}    
	}

	/**************
	func: _invoke
	params:
	- opts: {key, data, resolve, reject}
	describe: The _invoke function is used for the recursion over 
						init, start, enter, done, ready, ingress, intake, ingest, finish, complete, egress
	usage: this._invoke(opts)
	***************/
	_invoke(opts) {
		const {key, data, resolve, reject} = opts;
		if (!this._active) return resolve(this._messages.offline);
		if (!key) return resolve (this._messages.nokey);
		if (!config.invoke[key]) return resolve (this._messages.invalidkey);
		if (!data) return resolve (this._messages.nodata);
		
		const {next_key, onfunc, clear} = config.invoke[key];
		this.action('invoke', `${key}:${data.id.uid}`);    
		this.zone(key, data.id.uid);
		this.action(key, data.id.uid);
		this.state(key, data.id.uid);

		this.state('data', `${key}:date:${data.id.uid}`);
		data[key] = Date.now();// set the complete date on the whole data.
	
		const data_stamped = this._stamp(this._unstamp(data), key, data.id.uid);  
	
		// setup the complete talk veent
		this.action('talk', `${this._events[key]}:${data.id.uid}`); // action talk for the event.
		this.talk(this._events[key], this.lib.copy(data)); // talk the complete event

		// Clear the variables based on the config invoke key value. 
		if (clear) {
			this.state('loop', `${key}:clear:${data.id.uid}`);
			for (let item in clear) {
				if (item === 'listeners') { 
					this._removeListeners(); 
					continue; // keep the listener definitions for a restart
				} 
				
				// set to this item and copy the value into the item.
				this[item] = this.lib.copy(clear[item]);
				
				// if item is _config then rebuild the _config data.
				if (item === '_config') {
					this._config.hashes = [...config.hashes]; // restore the hashes array for stamping.
					this._config.ready_hash = [...config.ready_hash]; // restore the items to hash at ready.
					this._config.timeout = {...config.timeout}; // restore the timeout defaults.
					this._config.hash = {}; // restore the empty config hash.
				}
				
				// if item is vars then restore the original start variables.
				if (item === 'vars') this.vars = this.lib.copy(this._vars);
			}      
		}

		// determine if there is an onComplete function for the entity.
		const hasOnFunc = this[onfunc] && typeof this[onfunc] === 'function'; 
		if (hasOnFunc) {
			this.action('return', `onfunc:${onfunc}:${data.id.uid}`); // action return
			this.state('valid', `onfunc:${onfunc}:${data.id.uid}`); // state valid
			this.intent('good', `onfunc:${onfunc}:${data.id.uid}`); // intent good
			return this[onfunc](data, resolve, reject);
		}
	
		this.action('return', `${key}:${data.id.uid}`); // return action complete
		this.state('valid', `${key}:${data.id.uid}`); // return state valid
		this.intent('good', `${key}:${data.id.uid}`); // return intent good
		return next_key ? this[next_key](data, resolve, reject) : resolve(data);
	}
	
	/**************
	func: _stamp
	params:
	- data: the data to stamp
	- label: the label for the hash action.
	describe: the stamp function will take a data object and apply the hashes from the this._config.hashes array.
	usage: this._stamp(data, 'value')
	***************/
	_stamp(data, label='', uid='') {
		for (const algo of this._config.hashes) {
			if (label) this.action('hash', `${label}:${algo}:${uid}`);
			data[algo] = this.hash(data, algo);
		}
		return data;
	}
	
	/**************
	func: _unstamp
	params:
	- data: the data to unstamp
	describe: the unstamp function will take a data object and remove the hashes over the this._hashes array.
	usage: this._unstamp(data)
	***************/
	_unstamp(data) {
		const id = data.id?.uid || this._messages.noid; // check for proper id in the data.
		for (const algo of this._config.hashes) {
			this.action('delete', `${algo}:${id}`);
			delete data[algo]
		};
		return data;
	}  

	/**************
	func: Client
	params: client - client provided data.
	describe:
		The Client feature sets up the client variables and removes any unnecessary
		keys from the client object that are used in other features.

	usage:
		this.Client = {data}
	***************/
	Client(client, resolve, reject) {
		this.feature('client', `client:${client.id}`);
		this.zone('client', `client:${client.id}`);
		this.action('client', `client:${client.id}`);
		// setup any custom methods for the features
		this.state('try', `client:${client.id}`);
		try {
			this.state('set', `client:methods:${client.id}`);
			for (const x in client.features) {
				const methods = client.features[x].methods || false;
				if (methods) for (const y in methods) {
					const isFunc = typeof methods[y] === 'function';
					if (isFunc) {
						this.methods[y] = methods[y].bind(this);
					}
				}
			}
			const _client = this.lib.copy(client); // copy the client parameter
			this.state('data', `client:${client.id}`); // set the state to data for client.
			this._client = _client; // set local _client to this scope

			this.action('return', `client:${client.id}`); // set the action 
			this.intent('good', `client:${client.id}`); // set the intent
			return resolve(_client); // resolve the client .
		} catch (e) {
			this.state('catch', `client:${client.id}`);
			this.intent('bad', `client:${client.id}`);
			return this.err(e, false, reject);
		}
	}

	/**************
	func: Feature
	params: client: false
	describe:
		The Security feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Feature(feature, resolve, reject) {
		if (!this._features[feature]) return reject(this._messages.invalidfeature); // reject if there is no feature match.
		const _id = this.uid();
		this.feature(feature, _id.uid);
		this.zone(feature, _id.uid);
		try {
			if (!this._features[feature]) return resolve(this._messages.invalidfeature); // if no feature resolve invalid feature
			else {
				const call_str = `Feature:${feature}:${_id.uid}` // call string for action state intent.
				this.action('feature', call_str); // set action to feature
				this.state('data', call_str); // set state to data

				const {id, profile = {}, features = {}} = this.client();
				const data = features[feature] || {};
				
				this.state('set', `Feature:this._${feature}:${_id.uid}`); // set the feature state value
				this[`_${feature}`] = { // set this feature with data
					id: _id, // uid of the feature
					client_id: id, // client id for reference
					client_name: profile.name || this._messages.noname,
					concerns: data.concerns || this._messages.noconcerns,
					global: data.global || this._messages.noglobal,
					personal: data.devas ? data.devas[this._agent.key] : this._messages.nodevas,
					created: Date.now(),
				};
				if (this._client.features) {
					this.state('delete', `Feature:client:${feature}:${_id.uid}`); // set the state to delete
					delete this._client.features[feature]; // delete the feature
				}

				this.action('return', call_str); // set the action to return
				this.state('resolve', call_str); // set the state to resolve
				this.intent('good', call_str); // set the intent to good.
				return resolve(feature); // resolve when done
			}
		} catch (e) {
			this.state('catch', `${feature}:${_id.uid}`); // set the state to catch.
			this.intent('bad', `${feature}:catch:${_id.uid}`); // set the intent to bad.
			return this.err(e, feature, reject); // run error handling if an error is caught
		}
	}

	/**************
	func: License
	params: resolve, reject
	describe:
		The License feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	License(resolve, reject) {
		return this.Feature('license', resolve, reject);
	}
	
	/**************
	func: Error
	params: resolve, reject
	describe:
		The Error feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Error(resolve, reject) {
		return this.Feature('error', resolve, reject);
	}
	
	/**************
	func: Log
	params: resolve, reject
	describe:
		The Log feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Log(resolve, reject) {
		return this.Feature('log', resolve, reject);
	}
	
	/**************
	func: Data
	params: resolve, reject
	describe:
		The Data feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Data(resolve, reject) {
		return this.Feature('data', resolve, reject);
	}

	/**************
	func: Report
	params: resolve, reject
	describe:
		The Report feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Report(resolve, reject) {
		return this.Feature('report', resolve, reject);
	}
	
	/**************
	func: Legal
	params: resolve, reject
	describe:
		The Legal feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Legal(resolve, reject) {
		return this.Feature('legal', resolve, reject);
	}
		
	/**************
	func: Security
	params: resolve, reject
	describe:
		The Security feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Security(resolve, reject) {
		return this.Feature('security', resolve, reject);
	}

	/**************
	func: Support
	params: resolve, reject
	describe:
		The Support feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Support(resolve, reject) {
		return this.Feature('support', resolve, reject);
	}

	/**************
	func: Services
	params: resolve, reject
	describe:
		The Services feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Services(resolve, reject) {
		return this.Feature('services', resolve, reject);
	}

	/**************
	func: Systems
	params: client: false
	describe:
		The Systems feature sets the correct variables and necessary rules for the
		client presented data.
	***************/
	Systems(resolve, reject) {
		return this.Feature('systems', resolve, reject);
	}

	/**************
	func: Done
	params: none
	describe: The end of the workflow Client Feature Workflow
	***************/
	Done(resolve, reject) {
		try {
			delete this._client.features; // delete the features key when done.
			this.state('Done', 'Done'); // set the done state.
			return resolve(this._client); // resolve an empty pr
		} catch (e) {
			this.state('catch', 'Done');
			return this.err(e, false, reject);
		}
	}

	/**************
	func: talk
	params:
		- evt: The event the Deva is speaking to listen back for on a once event.
		- resource: The payload resource to send with the talk event.
	describe:
		The talk event allows agents to broadcast events that other Deva can listen
		to and make a response. talk events can be then returned with a talk even id
		to create seamless collaboration between Devas.
	***************/
	talk(evt, packet=false) {
		if (!this.events) return this._messages.offline; // return offline if no events.
		return this.events.emit(evt, packet);
	}

	/**************
	func: listen
	params:
		- evt: The vent label to listen for
		- callback: The callback function to run when the event fires.
	describe: setup a new event listener in the system.
	***************/
	listen(evt, callback) {
		if (!this.events) return this._messages.offline; // return offline if no events.
		this.action('listen', evt);
		this.intent('good', `listen:${evt}`);

		const existing = this._bound.get(evt); // already on the bus from init or an earlier listen
		if (existing) this.events.removeListener(evt, existing); // take the old wrapper off first
				
		this.listeners[evt] = callback.bind(this); // set the event into this.listeners.
		const handler = packet => this.listeners[evt](packet); // build the handler
		this._bound.set(evt, handler); // set the vent into _bound events.
		return this.events.on(evt, handler); // return the event
	}

	/**************
	func: once
	params:
		- evt: The event to listen to for a once call.
		- callback: The callback functoin to run when the event fires.
	describe:
	***************/
	once(evt, callback) {
		if (!this.events) return this._messages.offline; // return offline if no events.
		this.action('once', evt);
		this.intent('good', `once:${evt}`);
		return this.events.once(evt, callback);
	}

	/**************
	func: ignore
	params:
		- evt: The event you'd like to ignore.
		- callback: a callback function to execute after removing the event from listerns.
	describe: The ignore function allow the removal of events in the listener group.
	***************/
	ignore(evt, callback) {
		if (!this.events) return this._messages.offline; // return offline if no events.
		this.action('ignore', evt);
		this.intent('bad', `ignore:${evt}`);
		return this.events.removeListener(evt, callback);
	}

	/**************
	func: question
	example: this.question('#*agent.key *method* *text*')
	example: this.question('#*agent.key* *method* *properties*', {*data*})
	params:
		= TEXT: The text string is the question to process in the current state.
		- DATA: The data is a data array or object that also can be passed to the question.
	describe:
	***************/
	question(TEXT=false, DATA=false) {
		if (!this._active) return Promise.resolve(this._messages.offline); // resolve with offline message when not active.
		if (!TEXT || typeof TEXT !== 'string') return Promise.resolve(this._messages.notext); // resolve with the no text message if the client says nothing.

		const id = this.uid(); // generate a unique id for transport.
		this.zone('question', id.uid);
		this.action('question', id.uid);
		const t_split = TEXT.split(' '); // split the text on spaces to get words.
		const data = DATA; // set the DATA to data

		// check to see if the string is an #ask string to talk to the other Deva.
		const isAsk = t_split[0].startsWith(this.askChr);

		// check to see if the string is a command string to run a local method.
		const isCmd = t_split[0].startsWith(this.cmdChr);

		// Format the packet for return on the request.
		const packet = { // create the base q/a packet
			id, // set the id into packet
			q: false, // create empty q object in packet
			a: false, // create empty a object in packet
			created: Date.now(), // timestamp the packet
		};

		let text = TEXT, // let TEXT is text for a manipulation variable
				params = false, // params as false to build params string
				method = 'question', // set the default method to question
				key = this.agent().key; // set a temporary key from the agent key.

		return new Promise((resolve, reject) => {
		
			if (isAsk) { // determine if hte question isAsk
				// if:isAsk split the agent key and remove first command character
				key = t_split[0].substring(1);
				//if:isAsk use text split index 1 as the parameter block
				params = t_split[1] ? t_split[1].split(':') : false;
				method = params[0]; // the method to check is then params index 0
				text = t_split.slice(2).join(' ').trim(); // rejoin the text with space
				this.state('ask', `${key}:${method}:${id.uid}`);
			}
			else if (isCmd) { // determine if the question is a command
				//if:isCmd use text split index 1 as the parameter block
				params = t_split[0] ? t_split[0].split(':') : false;
				method = t_split[0].split(':')[0].substring(1); // if:isCmd use the 0 index as the command
				text = t_split.slice(1).join(' ').trim(); // if:isCmd rejoin the string on the space after removing first index
				this.state('cmd', `${method}:${id.uid}`); // set the state to cmd.
			}

			const agent = this.agent(); // set the agent for the packet.
			const client = this.client(); // set the client for the packet.
			
			this.state('set', `${method}:q:${id.uid}`);
			packet.q = { // build packet.q container
				id: this.uid(), // set the transport id for the question.
				agent, // set the agent
				client, // set the client
				meta: { // build the meta container
					key, // set the key variable
					method, // set method to track function use
					params, // set any params that are associated
					isAsk, // set if is an ask type
					isCmd, // set if is a cmd type
				},
				text, // set the text for the packet.
				data, // set the data object
				created: Date.now(), // timestamp the question
			}

			// stamp the question
			packet.q = this._stamp(packet.q, method, id.uid);
			
			// insert the start and ingress lifecycle events here in the question.
			return this.ingress(packet,resolve,reject);				
		});
	}

	/**************
	func: answer
	params:
		- packet
		- resolve
		- reject
	describe:
		The answer function is called from the question function to return an answer
		from the agent from the pre-determined method.
	***************/
	answer(packet, resolve, reject) {
		if (!this._active) return Promise.resolve(this._messages.offline);
		const id = this.uid();
		const key = 'answer';
		const subkey = 'packet_answer';

		const agent = this.agent();
		const client = this.client();
		const {method,params} = packet.q.meta;

		this.zone(key, `${method}:${id.uid}`); // set zone to answer
		this.action(key, `${method}:${id.uid}`);
		this.state(key, `${method}:${id.uid}`);

		// check if method exists and is of type function
				
		this.state('try', `${key}:${method}:${id.uid}`);
		try {
			const isMethod = this.methods[method] && typeof this.methods[method] == 'function';
			if (!isMethod) {
				this.action('resolve', `${key}:${method}:not_found:${packet.id.uid}`);
				this.state('invalid', `${key}:${method}:${packet.id.uid}`);
				this.intent('bad', `${key}:${method}:not_found:${packet.id.uid}`);
				return resolve(this._methodNotFound(packet)); // resolve method not found if check if} check fails
			}

			this.action('method', `${key}:${method}:${id.uid}`);
			this.methods[method](packet).then(result => {
				// check the result for the text, html, and data object.          // this is for when answers are returned from nested Devas.
				this.state('set', `${key}:${method}:text:${id.uid}`);
				const text = typeof result === 'object' ? result.text : result;

				this.state('set', `${key}:${method}:html:${id.uid}`);
				const html = typeof result === 'object' ? result.html : result;

				// if the data passed is NOT an object it will FALSE
				this.state('set', `${key}:${method}:data:${id.uid}`);
				const data = typeof result === 'object' ? result.data : false;
				
				this.state('data', `${key}:${method}:${subkey}:${id.uid}`);
				const packet_answer = { // setup the packet.a container
					id,
					agent, // set the agent who answered the question
					client, // set the client asking the question
					meta: { // setup the answer meta container
						key: agent.key, // set the agent key inot the meta
						method, // set the method into the meta
						params, // set the params into the meta
					},
					text, // set answer text
					html, // set the answer html
					data, // set the answer data
					created: Date.now(), // set the created date for the answer
				};
				// stamp the packet_answer into packet.a
				packet.a = this._stamp(packet_answer, `${key}:${method}:${subkey}`, id.uid); // set the packet.a to the packet_answer

				this.action('talk', `${this._events.answer}:${id.uid}`);
				this.talk(this._events.answer, this.lib.copy(packet)); // global talk event
			
				this.action('return', `${key}:${method}:finish:${id.uid}`); // set the state resolve answer
				this.state('valid', `${key}:${method}:finish:${id.uid}`);
				this.intent('good', `${key}:${method}:finish:${id.uid}`);
				return this.finish(packet, resolve, reject); // resolve the packet to the caller.
			}).catch(err => { // catch any errors in the method
				this.state('catch', `${key}:${method}:${id.uid}`); // set the state reject answer
				this.intent('bad', `${key}:${method}:${id.uid}`);
				return this.err(err, packet, reject); // return this.err with err, packet, reject
			});
		} catch (e) {
			this.state('catch', `${key}:${method}:${id.uid}`);
			this.intent('bad', `${key}:${method}:${id.uid}`);
			return this.err(e, packet, reject);
		}
	}

	/**************
	func: ask
	params: packet
	describe:
		The ask function gives each agent the ability to ask question to other agents
		in the system. When a question is asked the Agent with the question if it
		detect an ask event it will trigger. Then if an Agent with the matching ask
		event is listening they will respond. The question function uses this to
		create integrated communication between itself and other Deva in it's library.

		It can also be used in a custom manner to broadcast ask events inside other coe aswell.

		When the talk has an answer it will respond with a talk event that has the packet id
		so the event is specific to the talk.
	***************/
	ask(packet) {
		if (!this._active) return Promise.resolve(this._messages.offline);
		const id = this.uid();
		const key = 'ask';
		const sub_key = 'packet_answer';
		const agent = this.agent();
		const client = this.client();
		const {method, params} = packet.q.meta;
		this.zone(key, `${method}:${packet.id.uid}`);
		this.action(key, `${method}:${packet.id.uid}`);
		// build the answer packet from this model
		this.state('try', `${key}:${method}:${packet.id.uid}`);
		try {
			if (typeof this.methods[method] !== 'function') {
				return setImmediate(() => {
					this.action('talk', `${key}:${method}:${packet.id.uid}`);
					this.state('invalid', `${key}:${method}:${packet.id.uid}`);
					this.intent('bad', `${key}:${method}:${packet.id.uid}`);
					return this.talk(`${this._agent.key}:ask:${packet.id.uid}`, this._methodNotFound(packet));
				});
			}

			this.state('data', `ask:${method}:${sub_key}:${packet.id.uid}`);
			const packet_answer = {
				id,
				agent,
				client,
				meta: {
					key: agent.key,
					method,
					params,
				},
				text: false,
				html: false,
				data: false,
				created: Date.now(),
			};
			// The method is parsed and depending on what method is asked for it returns
			// the response based on the passed through packet.
			this.methods[method](packet).then(result => {
				if (typeof result === 'object') {
					this.state('set', `${key}:${method}:${sub_key}:text:${packet.id.uid}`);
					packet_answer.text = result.text || false;
					this.state('set', `${key}:${method}:${sub_key}:text:${packet.id.uid}`);
					packet_answer.html = result.html || false;
					this.state('set', `${key}:${method}:${sub_key}:data:${packet.id.uid}`);
					packet_answer.data = result.data || false;
				}
				else {
					this.state('set', `${key}:${method}:${sub_key}:result:${packet.id.uid}`);
					packet_answer.text = result;
				}
				
				// stamp the packet_answer and set it into packet.a.
				this.state('set', `${key}:${method}:packet:a:${packet.id.uid}`);
				packet.a = this._stamp(packet_answer, `${key}:${method}:packet:a`, packet.id.uid); // set the packet answer.

				this.state('set', `${key}:${method}:packet:q:agent:${packet.id.uid}`);
				packet.q.agent = agent; // set the question agent as the ask agent.
								
				// create new hashes for the packet before return.
				const packet_stamped = this._stamp(this._unstamp(packet), `${key}:${method}:packet`, packet.id.uid);
								
				this.action('talk', `${this._events.answer}:${key}:${method}:${packet.id.uid}`);
				this.state('valid', `${this._events.answer}:${key}:${method}:${packet.id.uid}`);
				this.intent('good', `${this._events.answer}:${key}:${method}:${packet.id.uid}`);
				this.talk(this._events.answer, this.lib.copy(packet_stamped)); // global talk event

				this.action('talk', `${agent.key}:${key}:${method}:${packet.id.uid}`);
				this.state('valid', `${agent.key}:${key}:${method}:${packet.id.uid}`);
				this.intent('good', `${agent.key}:${key}:${method}:${packet.id.uid}`);
				this.talk(`${agent.key}:ask:${packet.id.uid}`, packet_stamped);

			}).catch(err => {
				this.action('talk', `${agent.key}:${key}:${method}:err:${packet.id.uid}`);
				this.state('catch', `${agent.key}:${key}:${method}:${packet.id.uid}`);
				this.intent('bad', `${agent.key}:${key}:${method}:${packet.id.uid}`);
				// reply on the asker's event so the asker hears the error right away.
				this.talk(`${agent.key}:${key}:${packet.id.uid}`, {error:err});
				// log the error here; the asker owns the reject.
				return this.err(err, packet, () => {});
			})
		}
		catch (e) {
			this.action('talk', `${agent.key}:${key}:${method}:err:${packet.id.uid}`);
			this.state('catch', `${agent.key}:${key}:${method}:${packet.id.uid}`);
			this.intent('bad', `${agent.key}:${key}:${method}:${packet.id.uid}`);
			this.talk(`${agent.key}:${key}:${packet.id.uid}`, {error:e});
			return this.err(e, packet, () => {});
		}
		// now when we ask the meta params[0] should be the method
	}


	/**************
	func: init
	params: client - the client data to use that is provided by the clients.
	describe:
		The main init interface where the chain begins. Where the states fire for
		each process of setting:
		1. Set the Max listeners to control event memory buffer.
		2. Assign the Inherited Properties
		3. Assign binding functions and methods to 'this' scope.
		4. Assign any listeners for additional functionality.
		5. run the onInit custom function if preset or the start function.
		6. The start function will create a chain reaction of states that load.
		7. If there is an error the init function rejects the call.
	usage: this.init(client_object)
	***************/
	init(client) {
		// set client
		return new Promise((resolve, reject) => {
			this.vars = this.lib.copy(this._vars);

			// a stopped Deva restarts: shutdown resets events, listeners and _config, so put the defaults back.
			if (!this.events) this.events = new EventEmitter({}); // a child gets its parent's bus in _assignInherit
			this._config.hashes = this._config.hashes || [...config.hashes];
			this._config.ready_hash = this._config.ready_hash || [...config.ready_hash];
			this._config.timeout = Object.assign({}, {...config.timeout}, this._config.timeout);
			this._config.hash = this._config.hash || {};			
	
			// manually set the core hashes to avoid stack overflow from calls
			// this is for the early core hashing needed for uid generation.
			this._core.md5 = this.hash(this._core, 'md5'); // md5 the core and created. 
			this._core.sha256 = this.hash(this._core, 'sha256'); // sha256 the core, created, md5
			this._core.sha512 = this.hash(this._core, 'sha512'); // sha512 the core, created, md5, sha256.
			
			// do the core license check on init. 
			const license_check = this.license_check(client.VLA, this._core.VLA);
			if (!license_check?.id) {
				this.prompt(license_check); // set license invalid prompt
				return resolve(license_check); // return if} license check fails
			}
 
			this._active = Date.now(); // after passes license check set _active date.
			const id = this.uid();
			const agent = this.agent();
			
			this.state('data', `init:${id.uid}`);
			const data = {
				id,
				key: agent.key,
				value: 'init',
				agent,
				client,
				text: this._messages.init,
				created: Date.now(),
			}

			// stamp the init data
			const data_stamped = this._stamp(data, 'init', data.id.uid); 

			const step = (name, ...args) => new Promise((res, rej) => {
				this[name](...args, res, rej);
			});
			
			this.events.setMaxListeners(this.maxListeners);
			this._assignInherit().then(() => {
				return this._assignBind();
			}).then(() => {
				return this._assignListeners();
			}).then(() => {
				if (!this._beliefs[this._belief]) this.prompt(this._messages.no_belief);
				this.belief(this._belief, `init:${data.id.uid}`);
				
				this.feature('init', data.id.uid);
				this.zone('init', data.id.uid);
				this.action('init', data.id.uid);
				this.state('init', data.id.uid);

				return step('Client', client);
			}).then(() => {
				return step('License');
			}).then(() => {
				return step('Error');
			}).then(() => {
				return step('Log');
			}).then(() => {
				return step('Data');
			}).then(() => {
				return step('Report');
			}).then(() => {
				return step('Legal');
			}).then(() => {
				return step('Security');
			}).then(() => {
				return step('Support');
			}).then(() => {
				return step('Services');
			}).then(() => {
				return step('Systems');
			}).then(() => {
				return step('Done');
			}).then(() => {
			
				// do the agent license check after the features load.
				const agent_check = this.license_check(this._license.personal, this._info.VLA);
				if (!agent_check?.id) {
					this.prompt(agent_check); // set license invalid prompt
					return this.stop().then(() => resolve(agent_check)); // stop then return the license check
				}
				
				const hasOnInit = this.onInit && typeof this.onInit === 'function';
				if (hasOnInit) {
					this.action('func', `onInit:${data.id.uid}`); // action set to onfunc
					this.state('valid', `onInit:${data.id.uid}`); // state set to onfunc
					this.intent('good', `onInit:${data.id.uid}`); // intent set to good
					return this.onInit(data_stamped, resolve, reject); // return stamped data
				}
				this.action('return', `init:${data.id.uid}`); // action set to return
				this.state('valid', `init:${data.id.uid}`); // state set to valid
				this.intent('good', `init:${data.id.uid}`); // intent set to good
				return this.start(data_stamped, resolve, reject);
			}).catch(err => {
				this.state('catch', `init:${data.id.uid}`); // state set to catch
				this.intent('bad', `init:${data.id.uid}`); // intent set to bad
				return this.err(err, client, reject);
			});
		});
	}

	/**************
	func: start
	usage: this.start(data, resolve, reject);
	params: data, resolve
		- data: The data packet that is passed through the invoke chain.
		- resolve: The Promise resolver following the data through recursion.
		- reject: The Promise reject for error handling.
	describe: 
		The start() function initiates the Invoke Recursion Framework phase for the
		current Deva context. It first checks for active runtime status, retrieves
		invocation parameters (key-chain mapping, lifecycle handlers) from 
		config.invoke.start, declares the invoke action, and then delegates control 
		to _invoke(), ensuring consistent recursion through the start-enter-done 
		sequence. This design preserves language-agnostic interoperability and 
		deterministic state transitions across Deva systems.
	***************/
	start(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'start', data, resolve, reject});                
	}

	/**************
	func: enter
	params:
		- data: The data packet that is passed through to enter.
		- resolve: The Promise resolve.
		- reject: The Promise reject for error handling.
	describe:
		The enter function will check the active status of the Deva and set it to
		offline or enter. If the Deva is offline it will return the offline message.
	usage: this.enter(data, resolve, reject);
	***************/
	enter(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'enter', data, resolve, reject});                
	}

	/**************
	func: done
	params:
		- data: The data packet that is passed through to done.
		- resolve: The Promise resolve.
		- reject: The Promise reject for error handling.
	describe:
		When the done function is triggered the system will also set the state
		of the Deva to done. If the deva is offline it will return the offline message.
	usage: this.done(data, resolve, reject)
	***************/
	done(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'done', data, resolve, reject});    
	}

	/**************
	func: ready
	params:
		- data: The data packet that is passed through to done.
		- resolve: The Promise resolve.
		- reject: The Promise reject for error handling.
	describe: This function is use to relay the to the ready state.
	usage: this.ready(data, resolve, reject)
	***************/
	async ready(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const key = 'ready';
		
		this.state('set', `${key}:agent:${data.id.uid}`);
		const agent = this.agent();    
		const {VLA} = this.info();

		this.state('set', `${key}:config:hash:${data.id.uid}`); // state set to watch OnFinish
		this._config.hash[agent.key] = {};

		this.state('loop', `${key}:config:ready:hash:${data.id.uid}`);
		for (let item of this._config.ready_hash) {
			if (this[item]) {
				this.action('hash', `${agent.key}:config:${item}:${data.id.uid}`);
				// manually build hash for the config hash object for each agent key.
				const this_item = this._binding.get(item) || this[item];
				this._config.hash[agent.key][item] = this.hash(this_item, 'sha256');
			}
		}
		
		const key_len = Object.keys(this.devas).length // check the key length for looping
		let x = 1; // let x equal one for iteration.
		if (this.devas && key_len) {
			this.state('loop', `${key}:devas:${data.id.uid}`); // set the state to loop
			for (let deva in this.devas) {
					// load the deva with client data
					await this.load(deva, data.client).then(async entity => {
						const id = this.uid(); // generate a new uid
						const {dir} = this.devas[deva].info(); // get the base directory for the Deva from the info()
						const deva_agent = this.devas[deva].agent(); // get the agent data from the deva.
						this.talk(`deva:dir`, {id, key:deva_agent.key, dir}); // talk the deva dir event to setup tracking the Deva directories
						if (x === key_len) {
							setImmediate(() => {
								return this._invoke({key,data,resolve}); // invoke the deva with the proper key, data, and resolve.
							});
						}
						x = x + 1; // increment the iterator for key_len matching
				});
			}
		}
		else return this._invoke({key, data, resolve, reject}); // else run the key invoke.
	}
	
	/**************
	func: ingress
	params:
	- data: the data to pass to the resolve
	- resolve: the ingress resolve to pass back
	- reject: the ingress reject to trap errors
	describe: This function is used to relay into the ingress state before the question or data.
	usage: this.ingress(data, resolve, reject)
	***************/
	ingress(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'ingress', data, resolve, reject});                
	}

	/**************
	func: intake
	params:
		- data: the data to pass to the resolve
		- resolve: the intake resolve to pass back
		- reject: the intake reject to trap errors
	describe: This function is used to relay into the intake state before the question or data.
	usage: this.intake(data, resolve, reject)
	***************/
	intake(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'intake',data,resolve, reject});                
	}

	/**************
	func: ingest
	params:
		- data: the data to pass to the resolve
		- resolve: the ingest resolve to pass back
		- reject: the ingest reject to trap errors
	describe: This function is used to relay into the ingest state to process the question or data.
	usage: this.ingest(data, resolve, reject)
	***************/
	ingest(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const {id, q} = data;
		const {key, method, isAsk, isCmd} = q.meta;
		
		this.zone('ingest', id.uid);
		this.action('ingest', id.uid);
		this.state('ingest', id.uid);
		data.ingest = Date.now(); // set the ingest time.
		data = this._stamp(this._unstamp(data), 'ingest', id.uid); // re-stamp the data after ingest.
		this.action('talk', `${this._events.ingest}:${id.uid}`);
		this.talk(this._events.ingest, this.lib.copy(data));
		
		this.state('try', `${method}:${id.uid}`); // set state to try for process. 
		try { // try to answer the question
			this.action('talk', `${this._events.question}:${id.uid}`);
			this.intent('good', `${this._events.question}:${id.uid}`);
			this.talk(this._events.question, this.lib.copy(data)); // global question event make sure to copy data.
			
			if (isAsk) { // isAsk check if the question isAsk and talk
				// if: isAsk wait for the once event which is key'd to the data ID for specified responses
				this.action('ask', `${key}:${id.uid}`);
				this.intent('good', `ask:${key}:${id.uid}`);
				const evt = `${key}:ask:${id.uid}`; // the once event keyed to this data.
				const pending = {evt, handler: false, timer: false, resolve}; // tracked so shutdown can clean up.
				
				// single place to release the listener, the timer, and the pending record.
				const release = () => {
					clearTimeout(pending.timer);
					this._pending.delete(pending);
					if (this.events) {
						data.a = false;
						this.ignore(evt, pending.handler);
						this.talk(evt, this.lib.copy(data));
					}
				};
				
				pending.handler = answer => {
					clearTimeout(pending.timer); // an answer arrived so cancel the timeout.
					this._pending.delete(pending);
			
					// the asked Deva failed so the asker handles the error like a local method error.
					if (answer.error) {
						this.state('catch', `${key}:${method}:${id.uid}`);
						this.intent('bad', `ask:${key}:${id.uid}`);
						return this.err(answer.error, data, reject);
					}
					
					this.action('talk', `${this._events.ask}:${id.uid}`);
					this.intent('good', `${this._events.ask}:${id.uid}`);
					this.talk(this._events.ask, this.lib.copy(answer));
					this.action('return', `finish:${key}:ask:${id.uid}`);
					this.intent('good', `finish:${method}:${id.uid}`);
					return this.finish(answer, resolve, reject); // if:isAsk resolve the answer from the call
				};
			
				this._pending.add(pending);
				this.once(evt, pending.handler);
			
				// timeout so a silent Deva cannot hang the caller. 0 disables it.
				const wait = this._config.timeout.ask;
				if (wait > 0) {
					pending.timer = setTimeout(() => {
						if (!this._active) return; // shutdown already cleaned up.
						release();
						this.state('abort', `${key}:${method}:${id.uid}`);
						this.intent('bad', `ask:${key}:${id.uid}`);
						return resolve(this._messages.asktimeout);
					}, wait);
				}
					
				// talk returns false when nobody is listening so fail fast instead of waiting.
				const heard = this.talk(`${key}:ask`, this.lib.copy(data));
				if (!heard) {
					release();
					this.state('invalid', `${key}:${method}:${id.uid}`);
					this.intent('bad', `ask:${key}:${id.uid}`);
					return resolve(this._messages.noask);
				}
			}
			else { // else: answer the question locally
				this.state('answer', `${method}:${id.uid}`); //set the answer state to the method
				this.action('return', `${method}:answer:${id.uid}`); //set the answer state to the method
				this.intent('good', `${method}:answer:${id.uid}`); //set the answer state to the method
				return this.answer(data, resolve, reject);
			}
		}
		catch(e) {
			this.state('catch', `${method}:${id.uid}`);
			this.intent('bad', `${method}:${id.uid}`); //set the answer state to the method
			return this.err(e, data, reject); // if a overall error happens this witll call this.err
		}
	}
	
	/**************
	func: finish
	params:
		- data: the data to pass to the resolve
		- resolve: the finish resolve to pass back
		- reject: the finish reject to trap errors
	describe: This function is used to relay into the finish state when resolving a question or data.
	usage: this.finish(data, resolve, reject)
	***************/
	finish(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'finish', data, resolve, reject});                
	}

	/**************
	func: complete
	params:
		- data: the data to pass to the resolve
		- resolve: the complete resolve to pass back
		- reject: the complete reject to trap errors
	describe: This function is use to relay into a complete state when
						resolving a question or data.
	usage: this.complete(data, resolve, reject)
	***************/
	complete(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'complete', data, resolve, reject});                
	}
	
	/**************
	func: egress
	params:
		- data: the data to pass to the resolve
		- resolve: the egress resolve to pass back
		- reject: the egress reject to trap errors
	describe: This function is use to relay into a egress state when
						resolving a question or data.
	usage: this.egress(data, resolve, reject)
	***************/
	egress(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		return this._invoke({key:'egress', data, resolve, reject});                
	}
	
	/**************
	func: stop
	usage: this.stop();
	params: none
	describe: 
		The stop() function initiates the egress stop aspect of the Invoke 
		Recursion Framework. Unloads any children Devas in reverse load order.
	***************/
	stop() {
		if (!this._active) return Promise.resolve(this._messages.offline); // check for active status
		const key = 'stop'; // set the stop key
		const id = this.uid(); // generate the stop uid
		let data;    
		return new Promise(async (resolve, reject) => {
			try {
				// stop the child Devas in reverse load order.
				this.state('loop', `${key}:devas:${id.uid}`);
				for (const deva of Object.keys(this.devas).reverse()) {
					await this.devas[deva].stop();
				}

				this.state('set', `${key}:agent:${id.uid}`); // state stop agent
				const agentData = this.agent();
				const agent = agentData.sha256; // get the current agent
				const value = agentData.key;
				
				this.state('set', `${key}:client:${id.uid}`); // state stop agent
				const client = this.client().sha256; // set the current client
				
				this.state('data', `${key}:${id.uid}`);
				data = { // build the stop data
					id, // set the id
					key, // set the key
					value, // set the value
					agent, // set the agent
					client, // set the client
					stop: Date.now(), // set the created date
				}
					
				this.action('return', `${key}:invoke:${data.id.uid}`);
				this.state('valid', `${key}:invoke:${data.id.uid}`);
				this.intent('good', `${key}:invoke:${data.id.uid}`);
				return this._invoke({
					key,
					data,
					resolve,
				});
			} 
			catch (err) {
				return this.err(err, data, reject);
			}
		});
	}

	/**************
	func: close
	usage: this.close(data, resolve, reject);
	params: data, resolve
		- data: The data packet that is passed through the closing invoke chain.
		- resolve: The Promise resolver following the data through recursion.
		- reject: The Project reject for error handling.
	describe: 
		The close() function initiates the close aspect of the Invoke Recursion Framework.
	***************/
	close(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const key = 'close';
		data.key = key;
		return this._invoke({key, data, resolve, reject});                
	}

	/**************
	func: leave
	usage: this.leave(data, resolve, reject);
	params: data, resolve
		- data: The data packet that is passed through the closing invoke chain.
		- resolve: The Promise resolver following the data through recursion.
		- reject: The Project reject for error handling.
	describe: 
		The leave() function initiates the leave aspect of the Invoke Recursion 
		Framework.
	***************/
	leave(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const key = 'leave';
		data.key = key;
		return this._invoke({key, data, resolve, reject});                
	}

	/**************
	func: exit
	usage: this.exit(data, resolve, reject);
	params: data, resolve
		- data: The data packet that is passed through the egress invoke chain.
		- resolve: The Promise resolver following the data through recursion.
		- reject: The Project reject for error handling.
	describe: 
		The exit() function initiates the exit aspect of the Invoke Recursion 
		Framework.
	***************/
	exit(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const key = 'exit';
		data.key = key;
		return this._invoke({key, data, resolve, reject});                
	}

	/**************
	func: shutdown
	usage: this.shutdown(data, resolve, reject);
	params:
		- data: the data packet passed into shutdown.
		- resolve: the resolve function for the shutdown.
		- reject: The Project reject for error handling.
	describe:
		The shutdown state function is triggered when the Deva is shutting down.
		The return will check for a custom onShutdown function.
	***************/
	shutdown(data, resolve, reject) {
		if (!this._active) return resolve(this._messages.offline);
		const key = 'shutdown';
		data.key = key;
		return this._invoke({key, data, resolve, reject})
	}

	/**************
	func: context
	params:
		- value: The context flag to set for the Deva that matches to this._contexts
		- extra: Any extra text that is sent with the context value.
	describe: sets the context for the deva.
	***************/
	context(value=false, extra=false) {
		if (!this._active) return this._messages.offline; // check the active status
		const id = this.uid();
		try {
			if (!value) return;
			this._context = value;
			const lookup = this.vars?.context?.[value] || value;
			const text = extra ? `${lookup} ${extra}` : lookup;
	
			const data = {
				id,
				agent: this.agent(),
				client: this.client(),
				key: 'context',
				value,
				text,
				created: Date.now(),
			};
	
			const data_stamped = this._stamp(data, `context`, id.uid);
			
			this.talk(this._events.context, this.lib.copy(data_stamped));
			return data_stamped;
		} catch (e) {
			this.state('catch', `context:${value}:${id.uid}`);
			return this.err(e, value);
		}
	}
	
	/**************
	func: contexts
	params: none
	describe: returns a list of active contexts. 
	***************/
	contexts() {
		if (!this._active) return this._messages.offline; // check the active status
		const id = this.uid();
		const key = 'contexts';
		this.action(key, id.uid);
		
		this.state('data', `${key}:${id.uid}`);
		const data = {
			id,
			key,
			value: this.vars.context || false, // this loads the local agent context list.
			agent: this.agent(),
			client: this.client(),
			created: Date.now(),      
		};
	
		this.state('return', `${key}:${id.uid}`);
		return this._stamp(data, key, id.uid);
	}

	/**************
	func: feature
	params:
		- value: The feature flag to set for the Deva that matches to this._features
		- extra: Any extra text to send with the feature value.
	describe
	***************/
	feature(value=false, extra=false) {
		return this._workflow('feature', value, extra);
	}
	
	/**************
	func: features
	params: none
	describe: return a list of features that are available to the system.
	***************/
	features() {
		return this._workflowItems('features');
	}

	/**************
	func: zone
	params:
		- value: the value to pass to _workflow 
		- extra: Any extra text to send with the zone.
	***************/
	zone(value=false, extra=false) {
		return this._workflow('zone', value, extra);
	}

	/**************
	func: zones
	params: none
	describe: returns a listing of zones currently in the system.
	***************/
	zones() {
		return this._workflowItems('zones');
	}

	/**************
	func: action
	params:
		- value: The state flag to set for the Deva that matches to this._states
		- extra: Any extra text to send with the action value.
	describe
	***************/
	action(value=false, extra=false) {
		return this._workflow('action', value, extra);
	}

	/**************
	func: actions
	params: none
	describe: Returns a list of available actions in the system.
	***************/
	actions() {
		return this._workflowItems('actions');
	}

	/**************
	func: state
	params:
		- value: The state value to set for the Deva that matches to this._states
		- extra: any extra text to add to the state change.
	***************/
	state(value=false, extra=false) {
		return this._workflow('state', value, extra);
	}
	
	/**************
	func: states
	params: none
	describe: returns the available states values.
	***************/
	states() {
		return this._workflowItems('states');
	}

	/**************
	func: intent
	params:
		- value: The intent value to set for the Deva that matches to this._intents
		- extra: any extra text to add to the intent change.
	***************/
	intent(value=false, extra=false) {
		return this._workflow('intent', value, extra);
	}
	
	/**************
	func: intents
	params: none
	describe: returns the available intents values.
	***************/
	intents() {
		return this._workflowItems('intents');
	}

	/**************
	func: belief
	params:
		- value: The belief value to set for the Deva that matches to this._beliefs
		- extra: any extra text to add to the belief change.
	***************/
	belief(value=false, extra=false) {
		return this._workflow('belief', value, extra);
	}
	
	/**************
	func: beliefs
	params: none
	describe: returns the available beliefs values.
	***************/
	beliefs() {
		return this._workflowItems('beliefs');
	}

	/**************
	func: _workflow
	params:
		- value: The workflow value to set for the Deva that matches to this._states
		- extra: any extra text to add to the state change.
		stages: Feature, Zone, Action, State, Intent
	***************/
	_workflow(key, value=false, extra=false) {
		if (!this._active) return this._messages.offline;
		const id = this.uid();
		try {
			const _key = `_${key}`;
			const _keys = `_${key}s`;
			if (!value || !this[_keys][value]) return; // return if no matching value
			this[_key] = value;
			const lookup = this[_keys][value]; // set the local states lookup
			const text = extra ? `${lookup} ${extra}` : lookup; // set text from lookup with extra
			const data = { // build the data object
				id, // set the data id
				key, // set the key to state
				value, // set the value to the passed in value
				text, // set the text value of the data
				agent: this.agent(), // set the agent
				client: this.client(), // set the client
				created: Date.now(), // set the data created date.
			};

			// manual hashing to avoid _stamp conflict at load.
			data.md5 = this.hash(data, 'md5');
			data.sha256 = this.hash(data, 'sha256');
			data.sha512 = this.hash(data, 'sha512');

			this.talk(this._events[key], this.lib.copy(data)); // broadcast the state event
			return data;
		} catch (e) { // catch any errors
			return this.err(e); // return if an error happens
		}
	}
	
	/**************
	func: _workflowItems
	params: none
	describe: returns the available workflow items for a given key.
	***************/
	_workflowItems(key) {
		if (!this._active) return this._messages.offline;
		const id = this.uid(); // set the current uid
		this.action(key, id.uid); // set the action to the passed key
		const value = this[`_${key}`]; // get the _keys value 
		// set the data packet for the states
		this.state('data', `${key}:${id.uid}`);
		const data = {
			id,
			key,
			value,
			agent: this.agent(),
			client: this.client(),
			created: Date.now(),      
		}
	
		this.action('return', `${data.key}:${id.uid}`);
		return this._stamp(data, data.key, id.uid);
	}

	/**************
	func: client
	params: none
	describe: returns the current client values in the system.
	usage: this.client();
	***************/
	client() {
		if (!this._active) return this._messages.offline; // check the active status
		const data = this.lib.copy(this._client); // create a copy of the client data        
		// manual hashing here to prevent stack overflow with this._stamp.
		data.md5 = this.hash(data, 'md5');
		data.sha256 = this.hash(data, 'sha256');
		data.sha512 = this.hash(data, 'sha512');
		return data; // return the copy of the client data.
	}

	/**************
	func: agent
	params: none
	describe: returns the current agent values in the system.
	usage: this.agent()
	***************/
	agent() {
		if (!this._active) return this._messages.offline; // check the active status
		const data = this.lib.copy(this._agent); // create a copy of the agent data.
		// manual hashing here to prevent stack overflow with this._stamp.
		data.md5 = this.hash(data, 'md5');
		data.sha256 = this.hash(data, 'sha256');
		data.sha512 = this.hash(data, 'sha512');
		return data; // return the copy of the agent data.
	}

	// FEATURE FUNCTIONS
	/**************
	func: license
	params: none
	describe: basic license features available in a Deva.
	usage: this.license()
	***************/
	license() {
		return this._getFeature('license');
	}

	/**************
	func: error
	params: none
	describe: basic error features available in a Deva.
	usage: this.error()
	***************/
	error() {
		return this._getFeature('error');
	}
	
	/**************
	func: log
	params: none
	describe: basic log features available in a Deva.
	usage: this.log()
	***************/
	log() {
		return this._getFeature('log');
	}
	
	/**************
	func: data
	params: none
	describe: basic data features available in a Deva.
	usage: this.data()
	***************/
	data() {
		return this._getFeature('data');
	}

	/**************
	func: report
	params: none
	describe: basic report features available in a Deva.
	usage: this.report()
	***************/
	report() {
		return this._getFeature('report');
	}
				
	/**************
	func: security
	params: none
	describe: basic security features available in a Deva.
	usage: this.security()
	***************/
	security() {
		return this._getFeature('security');
	}
	
	/**************
	func: legal
	params: none
	describe: basic legal features available in a Deva.
	usage: this.legal()
	***************/
	legal() {
		return this._getFeature('legal');
	}
	
	/**************
	func: support
	params: none
	describe: basic support features available in a Deva.
	usage: this.support()
	***************/
	support() {
		return this._getFeature('support');
	}

	/**************
	func: services
	params: none
	describe: basic services features available in a Deva.
	usage: this.services()
	***************/
	services() {
		return this._getFeature('services');
	}

	/**************
	func: systems
	params: none
	describe: basic systems features available in a Deva.
	usage: this.systems()
	***************/
	systems() {
		return this._getFeature('systems');
	}

	/**************
	func: load
	params:
		-deva: The Deva model to load.
	describe: This function will enable fast loading of Deva into the system.
	***************/
	load(key, client) {
		this.zone('load', key);
		this.action('load', key);
		this.state('load', key);
		this.intent('good', `load:${key}`);
		return new Promise((resolve, reject) => {
			// a reloaded child gets the parent's bus back
			this._inherit.forEach(inherit => { 
				this.devas[key][inherit] = this[inherit]; 
			}); 
			
			this.devas[key].init(client).then(deva => {
				return resolve(deva)        
			}).catch(err => {
				return this.err(err, client, reject);
			})
		});
	}

	/**************
	func: unload
	params:
		- deva: The deva key to unload
	describe: Unload a currently loaded Deva.
	***************/
	unload(key) {
		return new Promise((resolve, reject) => {
			if (!this._active) return resolve(this._messages.offline); // check the active status
			this.zone('unload', key);
			this.action('unload', key);
			this.state('unload', key);
			this.state('try', `unload:${key}`);
			try {
				this.devas[key].stop().then(exit => {
					delete this.devas[key];
					this.action('talk', `${this._events.unload}:${key}`);
					this.talk(this._events.unload, key);
				});
				this.action('resolve', `unload:${key}`);
				this.intent('good', `unload:${key}`);
				return resolve(`${this._messages.unload}:${key}`);
			} catch (e) {
				this.state('catch', `unload:${key}`);
				this.intent('bad', `unload:${key}`);
				return this.err(e, key, reject)
			}
		});
	}

	/**************
	func: prompt
	params:
		- text: The text string to send to the prompt.
	describe:-
		The prompt function is used to broadcasat a global prompt event with a string. Thsi is handy when passing events between a cli and user interface for example.
	usage: this.prompt('text')
	***************/
	prompt(text) {
		if (!this._active) return this._messages.offline; // return offline message if inactive.
		const id = this.uid(); // generate the id for the prompt
		const agent = this.agent(); // set the agent for the prompt
		const client = this.client(); // set the client for the prompt
		const {key} = agent; // set the key from agent
		const value = 'prompt'; // set the value of the key.
		// create data packet to generate prompt 
		
		this.state('data', `${key}:${value}:${id.uid}`)
		const data = {
			id,
			key,
			value,
			agent,
			client,
			text,
			created: Date.now(),
		}
		
		// stamp the data
		const data_stamped = this._stamp(data, `${key}:${value}`, data.id.uid);
		
		// talk the prompt event to anyone listening
		this.action('talk', `${key}:${value}:${id.uid}`);
		this.talk(this._events.prompt, data_stamped);
		
		this.action('return', `${key}:${value}:${id.uid}`);
		return data_stamped;
	}

	/**************
	func: core
	params: none
	describe: return core data.
	usage: this.core();
	***************/
	core() {
		if (!this._active) return this._messages.offline;
		const id = this.uid();
		this.action('core', id.uid);    

		// check the active status
		const data = this.lib.copy(this._core);
		data.id = id;
		data.created = Date.now();
		
		this.action('return', `core:${id.uid}`);
		this.intent('good', `core:${id.uid}`);
		return this._stamp(this._unstamp(data), 'core', data.id.uid);
	}

	// machine returns the sha256 machine fingerprint 
	machine() {
		const {os} = this.lib;
		const data = {
			arch: os.arch(),
			hostname: os.hostname(),
			network: os.networkInterfaces(),
			platform: os.platform(),
			release: os.release(),
			type: os.type(),
			user: os.userInfo(),
			version: os.version(),
			uptime: os.uptime(),
			cpus: os.cpus(),
			created: Date.now(),
		};
		// machine has to do manual hashing to prevent stack overflow.
		data.md5 = this.hash(data, 'md5');
		data.sha256 = this.hash(data, 'sha256');
		data.sha512 = this.hash(data, 'sha512');
		return data;
	}

	/**************
	func: info
	params: none
	describe: return info data.
	usage: this.info();
	***************/
	info() {
		if (!this._active) return this._messages.offline;
		const data = this.lib.copy(this._info);
		data.created = Date.now();
		
		this.action('return', `info:${data.id}`);
		this.intent('good', `info:${data.id}`);
		return this._stamp(data, 'info', data.id);
	}

	/**************
	func: status
	describe: 
		The status function provides an easy 
		way to get the current status of a Deva and append 
		custom status messages that may pertain to any custom 
		status call. If the deva is offline it will return 
		the offline message.
	usage: this.status()
	***************/
	status() {
		if (!this._active) return this._messages.offline;
		const id = this.uid();
		this.action('status', id);    
		// check the active status

		// format the date since active for output.
		const dateFormat = this.lib.formatDate(this._active, 'long', true);
		// create the text msg string
		this.action('return', `status:${id.uid}`);
		this.intent('good', `status:${id.uid}`);
		return `${this._agent.profile.name} active since ${dateFormat}`;                           // return final text string
	}
	
	/**************
	func: help
	params:
		- msg: the help msg to search against
		- help_dir: base directory of the deva help files.
	describe:
		the help utility makes it easy to create help files for your deva. the utility
		checks the existence of a help file in the passed in directory then if
		one exists it will then present it based on the users request text input.
	***************/
	help(msg, help_dir) {
		return new Promise((resolve, reject) => {
			if (!this._active) return resolve(this._messages.offline);
			let helpDoc = false;
			const id = this.uid();
			const key = 'help';
			this.zone(key, id.uid);

			this.feature(key, id.uid);
			this.action(key, id.uid);
			this.state(key, id.uid);

			const params = msg.split(' '); // split the msg into an array by spaces.
			const splitParams = params[0].split(':'); // Split params for the template path and part.
			const part = splitParams[1] ? splitParams[1].toUpperCase() : 'MAIN';
			const helpFile = splitParams[0] ? splitParams[0] : 'main'; // set helpfile.						
			const helpPath = this.lib.path.join(help_dir, key, `${helpFile}.feecting`); // set help file path.

			this.state('try', `${key}:${id.uid}`);
			try {
				// check if help file exists first and resolve message if no file
				const helpExists = this.lib.fs.existsSync(helpPath); // check if help file exists
				if (!helpExists) {
					this.action('resolve', `${key}:not:exists:${id.uid}`);
					this.state('invalid', `${key}:not:exists:${id.uid}`);
					this.intent('bad', `${key}:not:exists:${id.uid}`);          
					return resolve(this._messages.help_not_found);
				}
				
				// get the help file and check to make sure the part we are looking for exists.
				const helpFile = this.lib.fs.readFileSync(helpPath, 'utf8');
				const helpPart = helpFile.split(`${this.container.begin}:${part}`);
				if (!helpPart[1]) {
					this.action('resolve', `${key}:not:found:${id.uid}`);
					this.state('invalid', `${key}:not:found:${id.uid}`);
					this.intent('bad', `${key}:not:found:${id.uid}`);          
					return resolve(this._messages.help_not_found);
				}
				
				// last set the help doc and split out the selected part.
				helpDoc = helpFile.split(`${this.container.begin}:${part}`)[1].split(`${this.container.end}:${part}`)[0];

				this.action('resolve', `${key}:${id.uid}`);
				this.state('valid', `${key}:${id.uid}`);
				this.intent('good', `${key}:${id.uid}`);
				return resolve(helpDoc);
			} 
			catch(e) {
				this.state('catch', `${key}:${id.uid}`);
				this.intent('bad', `${key}:${id.uid}`);
				return this.err(e, msg, reject);
			}
		});
	}
	
	/**************
	func: err
	params:
		- err: The error to process
		- packet: Any additional data associated with the error
		- reject: An associated promise reject if the caller requires.
	describe:
		The err function provides the consistent error manage of the system.
	
		If the agent defines an onError function, err hands it (err, packet, reject)
		and returns its result. In that case the agent owns the outcome: onError must
		call reject to fail the caller's promise, or the promise will stay pending.
		If there is no onError function, err calls reject(err) itself.
	
	usage: this.err(err, data, reject);
	***************/
	err(err,packet,reject=false) {
		const id = this.uid();
		const key = 'error';
		this.feature(key, id.uid);
		this.zone(key, id.uid);
		this.action(key, id.uid);
		this.state(key, id.uid);
		this.intent('bad', `${key}:${id.uid}`);
		
		const agent = this.agent();
		const client = this.client();
		
		this.state('data', `${key}:${id.uid}`);
		const data = {
			id,
			key,
			value: agent.key,
			agent,
			client,
			error: {
				name: err.name,
				message: err.message,
				stack: err.stack,        
			},
			packet,
			created: Date.now(),
		};
		// stamp the data before return
		const data_stamped = this._stamp(data, `${data.key}:${data.value}`, data.id.uid);
	
		// set the action to talk and emit the talk error.
		this.action('talk', `${this._events.error}:${data.id.uid}`);
		this.talk(this._events.error, this.lib.copy(data_stamped));
	
		const hasOnError = this.onError && typeof this.onError === 'function' ? true : false;
		// if block handles returning the onError and setting the state to hasOnError
		if (hasOnError) {
			this.action('func', `onError:${data.value}:${data.id.uid}`);
			this.state('invalid', `onError:${data.value}:${data.id.uid}`);
			this.intent('bad', `hasOnError:${data.id.uid}`);
			return this.onError(err, packet, reject);
		}
		// else block handled the reject if there is no onError function.
		else {
			this.action('reject', `${data.value}:${id.uid}`);
			this.intent('bad', `error:${data.id.uid}`);
			return reject ? reject(err) : Promise.reject(err);
		}
	}
	
	/**************
	func: uid
	params:
		- guid: This is a true false flag for generating a guid.
	describe:
		The uid function can create two types of id for you.
		1. random GUID - this is good for when you need a uinique record id returned
		2. transport uid - The transport id is a number generated to provide a
											secure numerical number used for transporting records
											across networks without collision or needing to store system uuid.
		3. the uid is then returned with a created, md5, sha256, and sha512 hash of the value
	copyright: Copyright ©2000-2026 Quinn Michaels. All rights reserved.
	***************/
	uid(guid=false) {
		const time = Date.now(); // set time to local constant
		const iso = this.lib.formatDate(time, 'iso', true); // set date to local constant
		const utc = this.lib.formatDate(time, 'utc', true); // set date to local constant
		const date = this.lib.formatDate(time, 'long', true); // set date to local constant
		const license = this._info.VLA ? this._info.VLA.uid : false;
		const client = this.client(); // get the client
		const agent = this.agent(); // get the agent
		const machine = this.machine(); // get the machine hash

		const core_hash = this._core.sha256; // get the core sha256 hash
		
		const warning = this._agent.profile.warning || this._messages.warning; // agent or default warning
		const notice = this._agent.profile.notice || this._messages.notice; // agent or default notice
		const copyright = this._agent.profile.copyright || this._messages.copyright; // agent or default copyright

		const status = this._agent.profile.status || this._messages.status;
		
		const vectors = this._agent.profile.vectors || this._messages.vectors;
		const owner = this._agent.profile.owner || this._messages.owner;
		const creator = this._agent.profile.creator || this._messages.creator;
		const salute = this._agent.profile.salute || this._messages.salute;
		
		const fingerprint_data = {
			license,
			client: client.sha256,
			agent: agent.sha256,
			machine: machine.sha256,
			core_hash,
		};
		const fingerprint = this.hash(fingerprint_data, 'sha256');

		const data = {
			uid: false,
			time,
			iso,
			utc,
			date,
			license,
			fingerprint,
			client: client.sha256,
			agent: agent.sha256,
			machine: machine.sha256,
			core_hash,
			status,
			warning,
			notice,
			vectors,
			owner,
			creator,
			salute,
			copyright,
		}
		if (guid) {
			const uid = randomUUID(); // set uid into local constant.
			data.uid = uid; // set base data object.
		}
		else {
			const min = Math.floor(time - (time / Math.PI)); // generate min time from Math.PI divisor.
			const max = Math.ceil(time + (time * Math.PI)); // generate max time form Math.PI multiplier.
			const begin_random = Math.floor(Math.random() * (max - min) + min); // generate random number between min and max.
			const {end_min, end_max} = this._uid; // set end min and max in to constant
			const end_random = Math.ceil(Math.random() * (end_max - end_min) + end_min); // generate end salt on the number for added randomness.
			
			const uid = `${begin_random}${end_random}`; // set uid to local constant
			data.uid = uid; // set base data object.
		}
		// manual hashing to prevent overflow on stack calls.
		data.md5 = this.hash(data, 'md5'); // md5 the uid and created. 
		data.sha256 = this.hash(data, 'sha256'); // sha256 the uid, created, md5
		data.sha512 = this.hash(data, 'sha512'); // sha512 the uid, created, md5, sha256.
		return data; // return the complete uid data.
	}  

	/**************
	func: sign
	params:
		- packet: The packet to sign data to.
	describe:
		The sign function can create a digital signature to a packet.
	copyright: Copyright ©2000-2026 Quinn Michaels. All rights reserved.
	***************/
	sign(packet) {
		const id = this.uid();
		const {time, date, fingerprint} = id;

		const client = this.client();
		const agent = this.agent();
		const {q} = packet;
		
		const {meta, text} = q;
		const {key, method, params} = meta;

		const opts = this.lib.copy(params); // copy the params and set as opts.
		const command = opts.shift();
		
		const {invalid_agent,invalid_client} = this._messages;

		const agent_hash = agent.sha256 === packet.q.agent.sha256 ? agent.sha256 : invalid_agent;
		const client_hash = client.sha256 === packet.q.client.sha256 ? client.sha256 : invalid_client;
		
		const container = `OM:O:${key.toUpperCase()}:${id.uid}`; // set container string.

		this.action('hash', `${key}:packet:sha256:${id.uid}`);
		const packet_hash = this.hash(packet, 'sha256');

		this.action('hash', `${key}:token:sha256:${id.uid}`);
		const token = this.hash(`${key} client:${client.profile.id} fullname:${client.profile.fullname} uid:${id.uid}`, 'sha256');
		
		const warning = agent.profile.warning || this._messages.warning;
		const copyright = agent.profile.copyright || this._core.copyright;
		
		// build the main data packet.
		this.state('data', `${key}:sign:${id.uid}`); // set state data
		const data = {
			id,
			key,
			method,
			opts: opts.join('.'),
			text,
			time,
			date,
			container,
			client: {
				key: client.key,
				name: client.profile.name,
				fullname: client.profile.fullname,
				emojis: client.profile.emojis,
				company: client.profile.company,
				expires: client.profile.expires ? time + client.profile.expires : 'none',
				caseid: client.profile.caseid || 'none',
				token,
				hash: client_hash,
			},
			agent: {
				key: agent.key,
				name: agent.profile.name,
				hash: agent_hash,
			},
			packet: packet_hash,
			warning,
			copyright,
		};
		
		this.action('return', `${data.key}:sign:${data.id.uid}`); // set the action to return
		this.intent('good', `${data.key}:sign:${data.id.uid}`); // set the intent to good
		return this._stamp(data, 'sign', data.id.uid);
	}

	/**************
	func: license_check
	params:
		- personalVLA: The Personal VLA to validate.
		- packageVLA: The Package VLA to validate against
	describe:
		The license_check function can checks VLA license validity.
	copyright: Copyright ©2000-2026 Quinn Michaels. All rights reserved.
	***************/  
	license_check(personalVLA=false, packageVLA=false) {    
		const id = this.uid();

		// check the personal VLA is passed
		if (!personalVLA) {
			const personalVLA_str = `license_check:personalVLA:${id.uid}`;
			this.action('return', personalVLA_str); // set the action to return
			this.state('invalid', personalVLA_str); // set the state to invalid
			this.intent('bad', personalVLA_str); // set the intent to bad
			return this._messages.personalVLA; // return the invalid personal VLA message
		};

		// check the package VLA is passed.
		if (!packageVLA) {
			const packageVLA_str = `license_check:packageVLA:${id.uid}`;
			this.action('return', packageVLA_str); // set the action to return
			this.state('invalid', packageVLA_str); // set the state to invalid
			this.intent('bad', packageVLA_str); // set the intent to bad
			return this._messages.packageVLA; // return the invalid package VLA message
		}
				
		// this is to ensure no additional information is being transmitted.
		this.state('check', `license_check:compare:${packageVLA.uid}`);
		const personalVLA_hash = this.hash(personalVLA, 'sha256'); // hash the entire personal VLA locally
		const packageVLA_hash = this.hash(packageVLA, 'sha256'); // hash the entire package VLA locally
		if (personalVLA_hash !== packageVLA_hash) return this._messages.checkVLA; // if invalid return the invalid message

		this.state('approved', `license_check:${packageVLA.uid}`);
		const approved = {
			id,
			time: Date.now(),
			personal: personalVLA_hash,
			package: packageVLA_hash,
		};

		this.action('return', `license_check:${packageVLA.uid}`); // set action to return
		this.state('valid', `license_check:${packageVLA.uid}`); // set the state to valid
		this.intent('good', `license_check:${packageVLA.uid}`); // set the intent to good
		return this._stamp(approved, 'license_check', packageVLA.uid);
	}

	/**************
	func: hash
	params:
		- data: The data packet to create a hash value for.
		- algo: The hashing algorithm to use for hashing. md5, sha256, or sha512
	
	describe:
		The hash algorithm will take a string of text and produce a hash.
	***************/
	hash(data, algo='md5') {
		const the_hash = createHash(algo);
		the_hash.update(JSON.stringify(data));
		return the_hash.digest('base64');
	}
	
}
export default Deva;
