/*! Bootstrap Native IIFE v5.2.0 | thednp © 2026 | MIT-License */
var BSN = (function(exports) {

Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
	const ariaDescribedBy = "aria-describedby";
	const ariaExpanded = "aria-expanded";
	const ariaHidden = "aria-hidden";
	const ariaModal = "aria-modal";
	const ariaPressed = "aria-pressed";
	const ariaSelected = "aria-selected";
	const dragstartEvent = "dragstart";
	const focusEvent = "focus";
	const focusableSelector = "a[href], button, input, textarea, select, details, [tabindex]:not([tabindex=\"-1\"])";
	const focusinEvent = "focusin";
	const focusoutEvent = "focusout";
	const keyArrowDown = "ArrowDown";
	const keyArrowLeft = "ArrowLeft";
	const keyArrowRight = "ArrowRight";
	const keyArrowUp = "ArrowUp";
	const keyEscape = "Escape";
	const keydownEvent = "keydown";
	const keyupEvent = "keyup";
	const mouseHoverEvents = [["mouseover", "mouseout"], ["mouseenter", "mouseleave"]][Number("onmouseleave" in document)];
	const mouseclickEvent = "click";
	const mousedownEvent = "mousedown";
	const mouseenterEvent = "mouseenter";
	const mousehoverEvent = "hover";
	const mouseleaveEvent = "mouseleave";
	const pointerdownEvent = "pointerdown";
	const pointermoveEvent = "pointermove";
	const pointerupEvent = "pointerup";
	const touchstartEvent = "touchstart";
	const transitionDelay = "transitionDelay";
	const transitionDuration = "transitionDuration";
	const transitionEndEvent = "transitionend";
	const transitionProperty = "transitionProperty";
	const { userAgent: userAgentString } = navigator;
	const userAgentData = navigator.userAgentData;
	const appleBrands = /(iPhone|iPod|iPad)/;
	const isApple = () => !!navigator?.userAgentData?.brands.some((x) => appleBrands.test(x.brand)) || appleBrands.test(navigator?.userAgent);
	const noop = () => {};
	const on = (element, eventName, listener, options) => {
		element.addEventListener(eventName, listener, options);
	};
	const off = (element, eventName, listener, options) => {
		element.removeEventListener(eventName, listener, options);
	};
	const touchSupport = ["ontouchstart" in window, "msMaxTouchPoints" in navigator];
	const getAttribute = (element, att) => element.getAttribute(att);
	const hasAttribute = (element, att) => element.hasAttribute(att);
	const removeAttribute = (element, att) => element.removeAttribute(att);
	const setAttribute = (element, att, value) => element.setAttribute(att, value);
	const addClass = (element, ...classNAME) => {
		element.classList.add(...classNAME);
	};
	const hasClass = (element, classNAME) => element.classList.contains(classNAME);
	const removeClass = (element, ...classNAME) => {
		element.classList.remove(...classNAME);
	};
	const toggleClass = (element, classNAME, force) => element.classList.toggle(classNAME, force);
	const documentBody = document.body;
	const documentElement = document.documentElement;
	const documentHead = document.head;
	const ObjectAssign = (obj, ...source) => Object.assign(obj, ...source);
	const ObjectEntries = (obj) => Object.entries(obj);
	const isObject = (obj) => obj !== null && obj !== void 0 && typeof obj === "object";
	const ObjectKeys = (obj) => Object.keys(obj);
	const camelCase = (input) => input?.trim().replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => index === 0 ? word.toLowerCase() : word.toUpperCase()).replace(/\s+/g, "");
	const createCustomEvent = (eventType, config) => {
		const OriginalCustomEvent = new CustomEvent(eventType, {
			cancelable: true,
			bubbles: true
		});
		if (isObject(config)) ObjectAssign(OriginalCustomEvent, config);
		return OriginalCustomEvent;
	};
	const isString = (str) => typeof str === "string";
	const isNode = (node) => {
		if (!isObject(node)) return false;
		const { nodeType } = node;
		return typeof nodeType === "number" && nodeType >= 1 && nodeType <= 11;
	};
	const isWindow = (obj) => isObject(obj) && obj.constructor.name === "Window";
	const isDocument = (obj) => isNode(obj) && obj.nodeType === 9;
	const getDocument = (node) => {
		if (isDocument(node)) return node;
		if (isNode(node)) return node.ownerDocument;
		if (isWindow(node)) return node.document;
		return globalThis.document;
	};
	const createElement = (param) => {
		if (!param) return void 0;
		if (isString(param)) return getDocument().createElement(param);
		const { tagName } = param;
		const newElement = createElement(tagName);
		if (!newElement) return void 0;
		const attr = { ...param };
		delete attr.tagName;
		return ObjectAssign(newElement, attr);
	};
	const isElement = (element) => isNode(element) && element.nodeType === 1;
	const componentData = /* @__PURE__ */ new Map();
	const Data = {
		data: componentData,
		set: (element, component, instance) => {
			if (!isElement(element)) return;
			let instanceMap = componentData.get(component);
			if (!instanceMap) {
				instanceMap = /* @__PURE__ */ new Map();
				componentData.set(component, instanceMap);
			}
			instanceMap.set(element, instance);
		},
		getAllFor: (component) => {
			return componentData.get(component) || null;
		},
		get: (element, component) => {
			if (!isElement(element) || !component) return null;
			const instanceMap = Data.getAllFor(component);
			return element && instanceMap && instanceMap.get(element) || null;
		},
		remove: (element, component) => {
			const instanceMap = Data.getAllFor(component);
			if (!instanceMap || !isElement(element)) return;
			instanceMap.delete(element);
			if (instanceMap.size === 0) componentData.delete(component);
		}
	};
	const dispatchEvent = (element, event) => element.dispatchEvent(event);
	const propertyCache = /* @__PURE__ */ new Map();
	const toCSSProperty = (property) => {
		const cached = propertyCache.get(property);
		if (cached !== void 0) return cached;
		const cssProperty = property.replace("webkit", "Webkit").replace(/([A-Z])/g, "-$1").toLowerCase();
		propertyCache.set(property, cssProperty);
		return cssProperty;
	};
	const getElementStyle = (element, property, pseudoElt) => getComputedStyle(element, pseudoElt).getPropertyValue(toCSSProperty(property));
	const timeScales$1 = [1e3, 1];
	const getElementTransitionDelay = (element) => {
		const propertyValue = getElementStyle(element, transitionProperty);
		const delayValue = getElementStyle(element, transitionDelay);
		const delayScale = timeScales$1[Number(delayValue.includes("ms"))];
		return (propertyValue && propertyValue !== "none" ? parseFloat(delayValue) * delayScale : 0) || 0;
	};
	const timeScales = [1e3, 1];
	const getElementTransitionDuration = (element) => {
		const propertyValue = getElementStyle(element, transitionProperty);
		const durationValue = getElementStyle(element, transitionDuration);
		const durationScale = timeScales[Number(durationValue.includes("ms"))];
		return (propertyValue && propertyValue !== "none" ? parseFloat(durationValue) * durationScale : 0) || 0;
	};
	const emulateTransitionEnd = (element, handler) => {
		let called = 0;
		const endEvent = new Event(transitionEndEvent);
		const duration = getElementTransitionDuration(element);
		const delay = getElementTransitionDelay(element);
		if (duration) {
			const transitionEndWrapper = (e) => {
				if (e.target === element) {
					handler.call(element, e);
					element.removeEventListener(transitionEndEvent, transitionEndWrapper);
					called = 1;
				}
			};
			element.addEventListener(transitionEndEvent, transitionEndWrapper);
			setTimeout(() => {
				if (!called) dispatchEvent(element, endEvent);
			}, duration + delay + 17);
		} else handler.call(element, endEvent);
	};
	const focus = (element, options) => element.focus(options);
	const querySelectorAll = (selector, parent) => {
		return (isNode(parent) ? parent : getDocument()).querySelectorAll(selector);
	};
	const getFocusableElements = (container) => [...querySelectorAll(focusableSelector, container)].filter((element) => !hasAttribute(element, "disabled") && !getAttribute(element, "aria-hidden"));
	const focusTrapMap = /* @__PURE__ */ new Map();
	function handleKeyboardNavigation(event) {
		const { shiftKey, code } = event;
		const doc = getDocument(this);
		const focusableElements = getFocusableElements(this);
		if (!focusableElements.length) return;
		const firstFocusable = focusableElements[0];
		const lastFocusable = focusableElements[focusableElements.length - 1];
		if (code === "Tab") {
			if (shiftKey && doc.activeElement === firstFocusable) {
				lastFocusable.focus();
				event.preventDefault();
			} else if (!shiftKey && doc.activeElement === lastFocusable) {
				firstFocusable.focus();
				event.preventDefault();
			}
		}
	}
	const hasFocusTrap = (target) => focusTrapMap.has(target);
	const addFocusTrap = (target) => {
		if (hasFocusTrap(target)) return;
		on(target, "keydown", handleKeyboardNavigation);
		focusTrapMap.set(target, true);
	};
	const removeFocusTrap = (target) => {
		if (!hasFocusTrap(target)) return;
		off(target, "keydown", handleKeyboardNavigation);
		focusTrapMap.delete(target);
	};
	const toggleFocusTrap = (target) => {
		if (hasFocusTrap(target)) removeFocusTrap(target);
		else addFocusTrap(target);
	};
	const getInstance = (target, component) => Data.get(target, component);
	const normalizeValue = (value) => {
		if (value === true || value === "true") return true;
		if (value === false || value === "false") return false;
		if (value === null || value === "" || value === void 0 || value === "null") return null;
		const numericValue = +value;
		if (!Number.isNaN(numericValue)) return numericValue;
		return value;
	};
	const normalizeOptions = (element, defaultOps, inputOps, ns) => {
		if (!isElement(element)) return defaultOps;
		const INPUT = { ...inputOps };
		const data = element.dataset;
		const normalOps = { ...defaultOps };
		const dataOps = {};
		const title = "title";
		ObjectEntries(data).forEach(([k, v]) => {
			const key = ns && typeof k === "string" && k.includes(ns) ? camelCase(k.replace(ns, "")) : camelCase(k);
			dataOps[key] = normalizeValue(v);
		});
		ObjectEntries(INPUT).forEach(([k, v]) => {
			INPUT[k] = normalizeValue(v);
		});
		ObjectEntries(defaultOps).forEach(([k, v]) => {
			if (k in INPUT) normalOps[k] = INPUT[k];
			else if (k in dataOps) normalOps[k] = dataOps[k];
			else normalOps[k] = k === title ? getAttribute(element, title) : v;
		});
		return normalOps;
	};
	const passiveHandler = { passive: true };
	const reflow = (element) => element.offsetHeight;
	const setElementStyle = (element, styles) => {
		ObjectEntries(styles).forEach(([key, value]) => {
			const styleKey = key;
			if (value && styleKey.includes("--")) element.style.setProperty(styleKey, value);
			else {
				const propObject = {};
				propObject[key] = value;
				ObjectAssign(element.style, propObject);
			}
		});
	};
	const isMap = (obj) => isObject(obj) && obj.constructor.name === "Map";
	const isNumber = (num) => typeof num === "number";
	const TimeCache = /* @__PURE__ */ new Map();
	const Timer = {
		set: (element, callback, delay, key) => {
			if (!isElement(element)) return;
			if (key && key.length) {
				if (!TimeCache.has(element)) TimeCache.set(element, /* @__PURE__ */ new Map());
				TimeCache.get(element).set(key, setTimeout(callback, delay));
			} else TimeCache.set(element, setTimeout(callback, delay));
		},
		get: (element, key) => {
			if (!isElement(element)) return null;
			const keyTimers = TimeCache.get(element);
			if (key && keyTimers && isMap(keyTimers)) return keyTimers.get(key) || null;
			else if (isNumber(keyTimers)) return keyTimers;
			return null;
		},
		clear: (element, key) => {
			if (!isElement(element)) return;
			const keyTimers = TimeCache.get(element);
			if (key && key.length && isMap(keyTimers)) {
				clearTimeout(keyTimers.get(key));
				keyTimers.delete(key);
				if (keyTimers.size === 0) TimeCache.delete(element);
			} else {
				clearTimeout(keyTimers);
				TimeCache.delete(element);
			}
		}
	};
	const toLowerCase = (source) => source.toLowerCase();
	const isHTMLElement = (element) => isElement(element) && "offsetWidth" in element;
	const getBoundingClientRect = (element, includeScale) => {
		const { width, height, top, right, bottom, left } = element.getBoundingClientRect();
		let scaleX = 1;
		let scaleY = 1;
		if (includeScale && isHTMLElement(element)) {
			const { offsetWidth, offsetHeight } = element;
			scaleX = offsetWidth > 0 ? Math.round(width) / offsetWidth : 1;
			scaleY = offsetHeight > 0 ? Math.round(height) / offsetHeight : 1;
		}
		return {
			width: width / scaleX,
			height: height / scaleY,
			top: top / scaleY,
			right: right / scaleX,
			bottom: bottom / scaleY,
			left: left / scaleX,
			x: left / scaleX,
			y: top / scaleY
		};
	};
	const getDocumentBody = (node) => getDocument(node).body;
	const getDocumentElement = (node) => getDocument(node).documentElement;
	const getNodeScroll = (element) => {
		const isWin = isWindow(element);
		return {
			x: isWin ? element.scrollX : element.scrollLeft,
			y: isWin ? element.scrollY : element.scrollTop
		};
	};
	const isShadowRoot = (element) => isNode(element) && element.constructor.name === "ShadowRoot";
	const getParentNode = (node) => {
		if (node.nodeName === "HTML") return node;
		return isElement(node) && node.assignedSlot || isNode(node) && node.parentNode || isShadowRoot(node) && node.host || getDocumentElement(node);
	};
	const getWindow = (node) => {
		if (!node) return window;
		if (isDocument(node)) return node.defaultView;
		if (isNode(node)) return node?.ownerDocument?.defaultView;
		return node;
	};
	const tableNodeNames = [
		"TABLE",
		"TD",
		"TH"
	];
	const isTableElement = (element) => isNode(element) && tableNodeNames.includes(element.nodeName);
	const matches = (target, selector) => target.matches(selector);
	const isScaledElement = (element) => {
		if (!isHTMLElement(element)) return false;
		const { width, height } = getBoundingClientRect(element);
		const { offsetWidth, offsetHeight } = element;
		return Math.round(width) !== offsetWidth || Math.round(height) !== offsetHeight;
	};
	const getRectRelativeToOffsetParent = (element, offsetParent, scroll) => {
		const isParentAnElement = isHTMLElement(offsetParent);
		const rect = getBoundingClientRect(element, isParentAnElement && isScaledElement(offsetParent));
		const offsets = {
			x: 0,
			y: 0
		};
		if (isParentAnElement) {
			const offsetRect = getBoundingClientRect(offsetParent, true);
			offsets.x = offsetRect.x + offsetParent.clientLeft;
			offsets.y = offsetRect.y + offsetParent.clientTop;
		}
		return {
			x: rect.left + scroll.x - offsets.x,
			y: rect.top + scroll.y - offsets.y,
			width: rect.width,
			height: rect.height
		};
	};
	let elementUID = 0;
	let elementMapUID = 0;
	const elementIDMap = /* @__PURE__ */ new Map();
	const getUID = (element, key) => {
		let result = key ? elementUID : elementMapUID;
		if (key) {
			const elID = getUID(element);
			const elMap = elementIDMap.get(elID) || /* @__PURE__ */ new Map();
			if (!elementIDMap.has(elID)) elementIDMap.set(elID, elMap);
			if (isMap(elMap) && !elMap.has(key)) {
				elMap.set(key, result);
				elementUID += 1;
			} else result = elMap.get(key);
		} else {
			const elkey = element.id || element;
			if (!elementIDMap.has(elkey)) {
				elementIDMap.set(elkey, result);
				elementMapUID += 1;
			} else result = elementIDMap.get(elkey);
		}
		return result;
	};
	const isArray = (obj) => Array.isArray(obj);
	const isElementInScrollRange = (element) => {
		if (!isNode(element)) return false;
		const { top, bottom } = getBoundingClientRect(element);
		const { clientHeight } = getDocumentElement(element);
		return top <= clientHeight && bottom >= 0;
	};
	const isFunction = (fn) => typeof fn === "function";
	const isNodeList = (obj) => isObject(obj) && obj.constructor.name === "NodeList";
	const isRTL = (node) => getDocumentElement(node).dir === "rtl";
	const isVisible = (element) => {
		if (!isElement(element) || !element.isConnected) return false;
		const { display, visibility, opacity } = getComputedStyle(element);
		return !element.hasAttribute("hidden") && display !== "none" && visibility !== "hidden" && visibility !== "collapse" && opacity !== "0";
	};
	const closest = (element, selector) => {
		if (!element || !selector) return null;
		return element.closest(selector) || closest(element.getRootNode().host, selector) || null;
	};
	const getElementsByTagName = (selector, parent) => {
		return (isNode(parent) ? parent : getDocument()).getElementsByTagName(selector);
	};
	const getElementsByClassName = (selector, parent) => {
		return (isNode(parent) ? parent : getDocument()).getElementsByClassName(selector);
	};
	const querySelector = (selector, parent) => {
		if (isElement(selector)) return selector;
		return (isNode(parent) ? parent : getDocument()).querySelector(selector);
	};

	const registry = {};
	const globalListener = (e) => {
		const { type, currentTarget } = e;
		registry[type].forEach((listenersMap, element) => {
			if (currentTarget === element) listenersMap.forEach((options, listener) => {
				listener.apply(element, [e]);
				if (typeof options === "object" && options.once) removeListener(element, type, listener, options);
			});
		});
	};
	const addListener = (element, eventType, listener, options) => {
		if (!registry[eventType]) registry[eventType] = /* @__PURE__ */ new Map();
		const oneEventMap = registry[eventType];
		if (!oneEventMap.has(element)) oneEventMap.set(element, /* @__PURE__ */ new Map());
		const oneElementMap = oneEventMap.get(element);
		const { size } = oneElementMap;
		oneElementMap.set(listener, options);
		if (!size) element.addEventListener(eventType, globalListener, options);
	};
	const removeListener = (element, eventType, listener, options) => {
		const oneEventMap = registry[eventType];
		const oneElementMap = oneEventMap && oneEventMap.get(element);
		const savedOptions = oneElementMap && oneElementMap.get(listener);
		const eventOptions = savedOptions !== void 0 ? savedOptions : options;
		if (oneElementMap && oneElementMap.has(listener)) oneElementMap.delete(listener);
		if (oneEventMap && (!oneElementMap || !oneElementMap.size)) oneEventMap.delete(element);
		if (!oneEventMap || !oneEventMap.size) delete registry[eventType];
		if (!oneElementMap || !oneElementMap.size) element.removeEventListener(eventType, globalListener, eventOptions);
	};

	const fadeClass = "fade";

	const showClass = "show";

	const dataBsDismiss = "data-bs-dismiss";

	const alertString = "alert";

	const alertComponent = "Alert";

	const isDisabled = (target) => {
		return hasClass(target, "disabled") || getAttribute(target, "disabled") === "true";
	};

	var version$1 = "5.2.0";

	const Version = version$1;

	var BaseComponent = class {
		constructor(target, config) {
			let element;
			try {
				if (isElement(target)) element = target;
				else if (isString(target)) {
					element = querySelector(target);
					                                 
					if (!element) throw Error(`"${target}" is not a valid selector.`);
				} else throw Error(`your target is not an instance of HTMLElement.`);
			} catch (e) {
				throw Error(`${this.name} Error: ${e.message}`);
			}
			const prevInstance = Data.get(element, this.name);
			                                    
			if (prevInstance) prevInstance._toggleEventListeners();
			this.element = element;
			this.options = this.defaults && ObjectKeys(this.defaults).length ? normalizeOptions(element, this.defaults, config || {}, "bs") :                                      {};
			Data.set(element, this.name, this);
		}
		                                 
		get version() {
			return Version;
		}
		                                 
		get name() {
			return "BaseComponent";
		}
		                                 
		get defaults() {
			return {};
		}
		                                                                    
		_toggleEventListeners = () => {};
		dispose() {
			Data.remove(this.element, this.name);
			ObjectKeys(this).forEach((prop) => {
				delete this[prop];
			});
		}
	};

	const alertSelector = `.${alertString}`;
	const alertDismissSelector = `[${dataBsDismiss}="${alertString}"]`;
	const getAlertInstance = (element) => getInstance(element, alertComponent);
	const alertInitCallback = (element) => new Alert(element);
	const closeAlertEvent = () => createCustomEvent(`close.bs.${alertString}`);
	const closedAlertEvent = () => createCustomEvent(`closed.bs.${alertString}`);
	const alertTransitionEnd = (self) => {
		const { element } = self;
		dispatchEvent(element, closedAlertEvent());
		self._toggleEventListeners();
		self.dispose();
		element.remove();
	};
	var Alert = class extends BaseComponent {
		static selector = alertSelector;
		static init = alertInitCallback;
		static getInstance = getAlertInstance;
		dismiss;
		constructor(target) {
			super(target);
			this.dismiss = querySelector(alertDismissSelector, this.element);
			this._toggleEventListeners(true);
		}
		get name() {
			return alertComponent;
		}
		close = (e) => {
			const { element, dismiss } = this;
			                               
			if (!element || !hasClass(element, "show")) return;
			                               
			if (e && dismiss && isDisabled(dismiss)) return;
			const closeEvent = closeAlertEvent();
			dispatchEvent(element, closeEvent);
			if (closeEvent.defaultPrevented) return;
			removeClass(element, showClass);
			if (hasClass(element, "fade")) emulateTransitionEnd(element, () => alertTransitionEnd(this));
			else alertTransitionEnd(this);
		};
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			const { dismiss, close } = this;
			                                 
			if (dismiss) action(dismiss, mouseclickEvent, close);
		};
		dispose() {
			this._toggleEventListeners();
			super.dispose();
		}
	};

	const activeClass = "active";

	const dataBsToggle = "data-bs-toggle";

	const buttonString = "button";

	const buttonComponent = "Button";

	const buttonSelector = `[${dataBsToggle}="${buttonString}"]`;
	const getButtonInstance = (element) => getInstance(element, buttonComponent);
	const buttonInitCallback = (element) => new Button(element);
	var Button = class extends BaseComponent {
		static selector = buttonSelector;
		static init = buttonInitCallback;
		static getInstance = getButtonInstance;
		constructor(target) {
			super(target);
			const { element } = this;
			this.isActive = hasClass(element, activeClass);
			setAttribute(element, ariaPressed, String(!!this.isActive));
			this._toggleEventListeners(true);
		}
		get name() {
			return buttonComponent;
		}
		toggle = (e) => {
			if (e) e.preventDefault();
			const { element, isActive } = this;
			                               
			if (isDisabled(element)) return;
			toggleClass(element, activeClass, !isActive);
			setAttribute(element, ariaPressed, isActive ? "false" : "true");
			this.isActive = !isActive;
		};
		_toggleEventListeners = (add) => {
			(add ? addListener : removeListener)(this.element, mouseclickEvent, this.toggle);
		};
		dispose() {
			this._toggleEventListeners();
			super.dispose();
		}
	};

	const dataBsTarget = "data-bs-target";

	const carouselString = "carousel";

	const carouselComponent = "Carousel";

	const dataBsParent = "data-bs-parent";

	const dataBsContainer = "data-bs-container";

	const isEmptyAnchor = (element) => {
		const parentAnchor = closest(element, "A");
		return element.tagName === "A" && hasAttribute(element, "href") && getAttribute(element, "href")?.slice(-1) === "#" || parentAnchor && hasAttribute(parentAnchor, "href") && getAttribute(parentAnchor, "href")?.slice(-1) === "#";
	};

	const resolveTarget = (element, att, doc) => {
		const attValue = getAttribute(element, att);
		if (!attValue || att === "href" && isEmptyAnchor(element)) return null;
		try {
			                                 
			return att === "data-bs-parent" ? closest(element, attValue) : querySelector(attValue, doc);
		} catch {
			return null;
		}
	};
	const getTargetElement = (element) => {
		const targetAttr = [
			dataBsTarget,
			dataBsParent,
			dataBsContainer,
			"href"
		];
		const doc = getDocument(element);
		return targetAttr.map((att) => resolveTarget(element, att, doc)).filter((x) => x)[0];
	};

	const clearTimers = (element, ...keys) => {
		keys.forEach((key) => Timer.clear(element, key));
		Timer.clear(element);
	};

	const carouselSelector = `[data-bs-ride="${carouselString}"]`;
	const carouselItem = `${carouselString}-item`;
	const dataBsSlideTo = "data-bs-slide-to";
	const dataBsSlide = "data-bs-slide";
	const pausedClass = "paused";
	const carouselDefaults = {
		pause: "hover",
		keyboard: false,
		touch: true,
		interval: 5e3
	};
	const getCarouselInstance = (element) => getInstance(element, carouselComponent);
	const carouselInitCallback = (element) => new Carousel(element);
	const carouselInstances = /* @__PURE__ */ new Set();
	const formFieldRegex = /textarea|input|select/i;
	const swipeThresholdPx = 120;
	const carouselSlideEvent = (props) => createCustomEvent(`slide.bs.${carouselString}`, props);
	const carouselSlidEvent = (props) => createCustomEvent(`slid.bs.${carouselString}`, props);
	const carouselTransitionEndHandler = (self) => {
		const { index, direction, element, slides, options } = self;
		                                 
		if (self.isAnimating) {
			const activeItem = getActiveIndex(self);
			const orientation = direction === "left" ? "next" : "prev";
			const directionClass = direction === "left" ? "start" : "end";
			addClass(slides[index], activeClass);
			removeClass(slides[index], `${carouselItem}-${orientation}`);
			removeClass(slides[index], `${carouselItem}-${directionClass}`);
			removeClass(slides[activeItem], activeClass);
			removeClass(slides[activeItem], `${carouselItem}-${directionClass}`);
			dispatchEvent(element, carouselSlidEvent({
				relatedTarget: slides[index],
				from: activeItem,
				to: index,
				direction
			}));
			Timer.clear(element, dataBsSlide);
			if (self.cycle && !getDocument(element).hidden && options.interval && !self.isPaused) self.cycle();
		}
	};
	function carouselPauseHandler() {
		const self = getCarouselInstance(this);
		                                 
		if (self && !self.isPaused && !Timer.get(this, pausedClass)) addClass(this, pausedClass);
	}
	function carouselResumeHandler() {
		const self = getCarouselInstance(this);
		                                 
		if (self && self.isPaused && !Timer.get(this, pausedClass)) self.cycle();
	}
	function carouselIndicatorHandler(e) {
		e.preventDefault();
		const element = closest(this, carouselSelector) || getTargetElement(this);
		const self = element && getCarouselInstance(element);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self || self.isAnimating) return;
		const newIndex = Number(
			                                 
			getAttribute(this, dataBsSlideTo) || 0
		);
		                                 
		if (this && !hasClass(this, "active") && !Number.isNaN(newIndex)) self.to(newIndex);
	}
	function carouselControlsHandler(e) {
		e.preventDefault();
		const element = closest(this, carouselSelector) || getTargetElement(this);
		const self = element && getCarouselInstance(element);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self || self.isAnimating) return;
		const orientation = getAttribute(this, dataBsSlide);
		                                 
		if (orientation === "next") self.next();
		else if (orientation === "prev") self.prev();
	}
	const carouselKeyHandler = ({ code, target }) => {
		const self = [...carouselInstances].find((i) => i.element.isConnected && isElementInScrollRange(i.element) && getCarouselInstance(i.element) === i);
		                                 
		if (!self || self.isAnimating || formFieldRegex.test(target.nodeName)) return;
		const { element } = self;
		const RTL = isRTL(element);
		const arrowKeyNext = !RTL ? keyArrowRight : keyArrowLeft;
		                                 
		if (code === (!RTL ? "ArrowLeft" : "ArrowRight")) self.prev();
		else if (code === arrowKeyNext) self.next();
	};
	function carouselDragHandler(e) {
		const { target } = e;
		const self = getCarouselInstance(this);
		                                 
		if (self && self.isTouch && !self.controls.includes(target) && !self.controls.includes(target?.parentElement) && (!self.indicator || !self.indicator.contains(target))) e.preventDefault();
	}
	function carouselPointerDownHandler(e) {
		const { target } = e;
		const self = getCarouselInstance(this);
		                                 
		if (!self || self.isAnimating || self.isTouch) return;
		const { controls, indicator } = self;
		                                 
		if (![...controls, indicator].every((el) => el && (el === target || el.contains(target))) && this.contains(target)) {
			e.preventDefault();
			self.dragHadSelection = !!getDocument(this).getSelection()?.toString().length;
			self.dragStartX = e.pageX;
			                                 
			self.isTouch = true;
			toggleCarouselTouchHandlers(self, true);
		}
	}
	const carouselPointerMoveHandler = (e) => {
		carouselInstances.forEach((i) => {
			                                 
			if (i.isTouch) i.dragCurrentX = e.pageX;
		});
	};
	const carouselPointerUpHandler = (e) => {
		const { target } = e;
		const doc = getDocument(target);
		const self = [...carouselInstances].find((i) => i.isTouch);
		                               
		if (!self) return;
		const { element, index, dragStartX, dragCurrentX } = self;
		const RTL = isRTL(element);
		self.dragEndX = e.pageX;
		self.isTouch = false;
		toggleCarouselTouchHandlers(self);
		if (element.contains(target) && Math.abs(dragStartX - self.dragEndX) > swipeThresholdPx && !self.dragHadSelection) {
			doc.getSelection()?.removeAllRanges();
			                                 
			if (dragCurrentX < dragStartX) self.to(index + (RTL ? -1 : 1));
			else if (dragCurrentX > dragStartX) self.to(index + (RTL ? 1 : -1));
		}
		self.dragStartX = 0;
		self.dragCurrentX = 0;
		self.dragEndX = 0;
	};
	const activateCarouselIndicator = (self, index) => {
		const { indicators } = self;
		[...indicators].forEach((x) => removeClass(x, activeClass));
		                                 
		if (self.indicators[index]) addClass(indicators[index], activeClass);
	};
	const toggleCarouselTouchHandlers = (self, add) => {
		const { element } = self;
		const action = add ? addListener : removeListener;
		action(getDocument(element), pointermoveEvent, carouselPointerMoveHandler, passiveHandler);
		action(getDocument(element), pointerupEvent, carouselPointerUpHandler, passiveHandler);
	};
	const getActiveIndex = (self) => {
		const { slides, element } = self;
		const activeItem = querySelector(`.${carouselItem}.${activeClass}`, element);
		return activeItem ? [...slides].indexOf(activeItem) : -1;
	};
	var Carousel = class extends BaseComponent {
		static selector = carouselSelector;
		static init = carouselInitCallback;
		static getInstance = getCarouselInstance;
		constructor(target, config) {
			super(target, config);
			const { element } = this;
			this.direction = isRTL(element) ? "right" : "left";
			this.isTouch = false;
			this.dragStartX = 0;
			this.dragCurrentX = 0;
			this.dragEndX = 0;
			this.dragHadSelection = false;
			carouselInstances.forEach((other) => {
				if (other !== this && other.element === element) carouselInstances.delete(other);
			});
			carouselInstances.add(this);
			this.slides = getElementsByClassName(carouselItem, element);
			const { slides } = this;
			if (slides.length < 2) return;
			const activeIndex = getActiveIndex(this);
			const transitionItem = [...slides].find((s) => matches(s, `.${carouselItem}-next`));
			this.index = activeIndex;
			const doc = getDocument(element);
			this.controls = [...querySelectorAll(`[${dataBsSlide}]`, element), ...querySelectorAll(`[${dataBsSlide}][${dataBsTarget}="#${element.id}"]`, doc)].filter((c, i, ar) => i === ar.indexOf(c));
			this.indicator = querySelector(`.${carouselString}-indicators`, element);
			this.indicators = [...this.indicator ? querySelectorAll(`[${dataBsSlideTo}]`, this.indicator) :                                      [], ...querySelectorAll(`[${dataBsSlideTo}][${dataBsTarget}="#${element.id}"]`, doc)].filter((c, i, ar) => i === ar.indexOf(c));
			const { options } = this;
			this.options.interval = options.interval === true ? carouselDefaults.interval : options.interval;
			                                                      
			if (transitionItem) this.index = [...slides].indexOf(transitionItem);
			else if (activeIndex < 0) {
				this.index = 0;
				addClass(slides[0], activeClass);
				if (this.indicators.length) activateCarouselIndicator(this, 0);
			}
			                                 
			if (this.indicators.length) activateCarouselIndicator(this, this.index);
			this._toggleEventListeners(true);
			if (options.interval) this.cycle();
		}
		get name() {
			return carouselComponent;
		}
		get defaults() {
			return carouselDefaults;
		}
		get isPaused() {
			return hasClass(this.element, pausedClass);
		}
		get isAnimating() {
			return querySelector(`.${carouselItem}-next,.${carouselItem}-prev`, this.element) !== null;
		}
		cycle() {
			const { element, options, isPaused, index } = this;
			Timer.clear(element, carouselString);
			if (isPaused) {
				Timer.clear(element, pausedClass);
				removeClass(element, pausedClass);
			}
			Timer.set(element, () => {
				                                 
				if (this.element && !this.isPaused && !this.isTouch && isElementInScrollRange(element)) this.to(index + 1);
			}, options.interval, carouselString);
		}
		pause() {
			const { element, options } = this;
			                                 
			if (this.isPaused || !options.interval) return;
			addClass(element, pausedClass);
			Timer.set(element, () => {}, 1, pausedClass);
		}
		next() {
			                                 
			if (!this.isAnimating) this.to(this.index + 1);
		}
		prev() {
			                                 
			if (!this.isAnimating) this.to(this.index - 1);
		}
		to(idx) {
			const { element, slides, options } = this;
			const activeItem = getActiveIndex(this);
			const RTL = isRTL(element);
			let next = idx;
			if (this.isAnimating || activeItem === next || Timer.get(element, dataBsSlide)) return;
			                                 
			if (activeItem < next || activeItem === 0 && next === slides.length - 1) this.direction = RTL ? "right" : "left";
			else if (activeItem > next || activeItem === slides.length - 1 && next === 0) this.direction = RTL ? "left" : "right";
			const { direction } = this;
			if (next < 0) next = slides.length - 1;
			else if (next >= slides.length) next = 0;
			const orientation = direction === "left" ? "next" : "prev";
			const directionClass = direction === "left" ? "start" : "end";
			const eventProperties = {
				relatedTarget: slides[next],
				from: activeItem,
				to: next,
				direction
			};
			const slideEvent = carouselSlideEvent(eventProperties);
			const slidEvent = carouselSlidEvent(eventProperties);
			dispatchEvent(element, slideEvent);
			if (slideEvent.defaultPrevented) return;
			this.index = next;
			activateCarouselIndicator(this, next);
			if (getElementTransitionDuration(slides[next]) && hasClass(element, "slide")) Timer.set(element, () => {
				addClass(slides[next], `${carouselItem}-${orientation}`);
				reflow(slides[next]);
				addClass(slides[next], `${carouselItem}-${directionClass}`);
				addClass(slides[activeItem], `${carouselItem}-${directionClass}`);
				emulateTransitionEnd(slides[next], () => this.slides && this.slides.length && carouselTransitionEndHandler(this));
			}, 0, dataBsSlide);
			else {
				addClass(slides[next], activeClass);
				removeClass(slides[activeItem], activeClass);
				Timer.set(element, () => {
					Timer.clear(element, dataBsSlide);
					                                 
					if (element && options.interval && !this.isPaused) this.cycle();
					dispatchEvent(element, slidEvent);
				}, 0, dataBsSlide);
			}
		}
		_toggleEventListeners = (add) => {
			const { element, options, slides, controls, indicators } = this;
			const { touch, pause, interval, keyboard } = options;
			const action = add ? addListener : removeListener;
			                               
			if (!slides) return;
			if (pause && interval) {
				action(element, mouseenterEvent, carouselPauseHandler);
				action(element, mouseleaveEvent, carouselResumeHandler);
			}
			if (touch && slides.length > 2) {
				action(element, pointerdownEvent, carouselPointerDownHandler);
				action(element, touchstartEvent, carouselDragHandler, { passive: false });
				action(element, dragstartEvent, carouselDragHandler, { passive: false });
			}
			                                 
			if (controls?.length) controls.forEach((arrow) => {
				action(arrow, mouseclickEvent, carouselControlsHandler);
			});
			                                 
			if (indicators?.length) indicators.forEach((indicator) => {
				action(indicator, mouseclickEvent, carouselIndicatorHandler);
			});
			if (keyboard) action(getDocument(element), keydownEvent, carouselKeyHandler);
		};
		dispose() {
			const { element, isAnimating } = this;
			carouselInstances.delete(this);
			clearTimers(element, carouselString, dataBsSlide, pausedClass);
			const clone = Object.assign({}, this, { isAnimating });
			this._toggleEventListeners();
			super.dispose();
			                                                                    
			if (clone.isAnimating) emulateTransitionEnd(clone.slides[clone.index], () => {
				carouselTransitionEndHandler(clone);
			});
		}
	};

	const collapsingClass = "collapsing";

	const collapseString = "collapse";

	const collapseComponent = "Collapse";

	const getTriggers = (element, selector) => [...querySelectorAll(selector, getDocument(element))].filter((btn) => getTargetElement(btn) === element);

	const safeQuerySelector = (selector, parent) => {
		try {
			return querySelector(selector, parent);
		} catch {
			return null;
		}
	};

	const collapseSelector = `.${collapseString}`;
	const collapseToggleSelector = `[${dataBsToggle}="${collapseString}"]`;
	const collapseDefaults = { parent: null };
	const getCollapseInstance = (element) => getInstance(element, collapseComponent);
	const collapseInitCallback = (element) => new Collapse(element);
	const showCollapseEvent = () => createCustomEvent(`show.bs.${collapseString}`);
	const shownCollapseEvent = () => createCustomEvent(`shown.bs.${collapseString}`);
	const hideCollapseEvent = () => createCustomEvent(`hide.bs.${collapseString}`);
	const hiddenCollapseEvent = () => createCustomEvent(`hidden.bs.${collapseString}`);
	const expandCollapse = (self) => {
		const { element, parent, triggers } = self;
		const showEvent = showCollapseEvent();
		dispatchEvent(element, showEvent);
		if (!showEvent.defaultPrevented) {
			Timer.set(element, noop, 17);
			if (parent) Timer.set(parent, noop, 17);
			addClass(element, collapsingClass);
			removeClass(element, collapseString);
			setElementStyle(element, { height: `${element.scrollHeight}px` });
			emulateTransitionEnd(element, () => {
				Timer.clear(element);
				if (parent) Timer.clear(parent);
				triggers.forEach((btn) => setAttribute(btn, ariaExpanded, "true"));
				removeClass(element, collapsingClass);
				addClass(element, collapseString);
				addClass(element, showClass);
				setElementStyle(element, { height: "" });
				dispatchEvent(element, shownCollapseEvent());
			});
		}
	};
	const collapseContent = (self) => {
		const { element, parent, triggers } = self;
		const hideEvent = hideCollapseEvent();
		dispatchEvent(element, hideEvent);
		if (!hideEvent.defaultPrevented) {
			Timer.set(element, noop, 17);
			if (parent) Timer.set(parent, noop, 17);
			setElementStyle(element, { height: `${element.scrollHeight}px` });
			removeClass(element, collapseString);
			removeClass(element, showClass);
			addClass(element, collapsingClass);
			reflow(element);
			setElementStyle(element, { height: "0px" });
			emulateTransitionEnd(element, () => {
				Timer.clear(element);
				                                 
				if (parent) Timer.clear(parent);
				triggers.forEach((btn) => setAttribute(btn, ariaExpanded, "false"));
				removeClass(element, collapsingClass);
				addClass(element, collapseString);
				setElementStyle(element, { height: "" });
				dispatchEvent(element, hiddenCollapseEvent());
			});
		}
	};
	const collapseClickHandler = (e) => {
		const { target } = e;
		const trigger = target && closest(target, collapseToggleSelector);
		const element = trigger && getTargetElement(trigger);
		const self = element && getCollapseInstance(element);
		                               
		if (trigger && isDisabled(trigger)) return;
		                               
		if (!self) return;
		self.toggle();
		if (trigger?.tagName === "A") e.preventDefault();
	};
	var Collapse = class extends BaseComponent {
		static selector = collapseSelector;
		static init = collapseInitCallback;
		static getInstance = getCollapseInstance;
		constructor(target, config) {
			super(target, config);
			const { element, options } = this;
			const doc = getDocument(element);
			this.triggers = getTriggers(element, collapseToggleSelector);
			this.parent = isHTMLElement(options.parent) ? options.parent : isString(options.parent) ? getTargetElement(element) || safeQuerySelector(options.parent, doc) : null;
			this._toggleEventListeners(true);
		}
		get name() {
			return collapseComponent;
		}
		get defaults() {
			return collapseDefaults;
		}
		hide() {
			const { triggers, element } = this;
			                                 
			if (!Timer.get(element)) {
				collapseContent(this);
				                                 
				if (triggers.length) triggers.forEach((btn) => addClass(btn, `${collapseString}d`));
			}
		}
		show() {
			const { element, parent, triggers } = this;
			let activeCollapse;
			let activeCollapseInstance;
			if (parent) {
				activeCollapse = [...querySelectorAll(`.${collapseString}.${showClass}`, parent)].find((i) => getCollapseInstance(i));
				activeCollapseInstance = activeCollapse && getCollapseInstance(activeCollapse);
			}
			if ((!parent || !Timer.get(parent)) && !Timer.get(element)) {
				if (activeCollapseInstance && activeCollapse !== element) {
					collapseContent(activeCollapseInstance);
					activeCollapseInstance.triggers.forEach((btn) => {
						addClass(btn, `${collapseString}d`);
					});
				}
				expandCollapse(this);
				                                 
				if (triggers.length) triggers.forEach((btn) => removeClass(btn, `${collapseString}d`));
			}
		}
		toggle() {
			if (!hasClass(this.element, "show")) this.show();
			else this.hide();
		}
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			const { triggers } = this;
			                                 
			if (triggers.length) triggers.forEach((btn) => {
				action(btn, mouseclickEvent, collapseClickHandler);
			});
		};
		dispose() {
			const { element, parent } = this;
			this._toggleEventListeners();
			clearTimers(element);
			                                 
			if (parent) clearTimers(parent);
			super.dispose();
		}
	};

	var version = "1.2.1";
	const errorString = "PositionObserver Error";
	const pkgVersion = version;
	var PositionObserver = class {
		entries;
		static version = pkgVersion;
		_t;
		_r;
		_w;
		_h;
		_rm;
		_th;
		_c;
		constructor(callback, options) {
			if (typeof callback !== "function") throw new Error(`${errorString}: ${String(callback)} is not a function.`);
			this.entries = /* @__PURE__ */ new Map();
			this._c = callback;
			this._t = 0;
			const root = options?.root instanceof Element ? options.root : document.documentElement;
			this._r = root;
			this._rm = options?.rootMargin;
			this._th = options?.threshold;
			this._w = root.clientWidth;
			this._h = root.clientHeight;
		}
		observe = (target) => {
			if (!(target instanceof Element)) throw new Error(`${errorString}: ${String(target)} is not an instance of Element.`);
			if (!this._r.contains(target)) return;
			this._n(target).then((ioEntry) => {
				if (ioEntry.boundingClientRect && !this.getEntry(target)) this.entries.set(target, ioEntry);
				if (!this._t) this._t = requestAnimationFrame(this._rc);
			});
		};
		unobserve = (target) => {
			if (this.entries.has(target)) this.entries.delete(target);
		};
		_rc = () => {
			if (!this.entries.size) {
				this._t = 0;
				return;
			}
			const { clientWidth, clientHeight } = this._r;
			const queue = new Promise((resolve) => {
				const updates = [];
				this.entries.forEach(({ target, boundingClientRect: oldBoundingBox }) => {
					if (!(target instanceof Element) || !target.isConnected) return;
					this._n(target).then((ioEntry) => {
						if (!ioEntry.isIntersecting) return;
						const { left, top } = ioEntry.boundingClientRect;
						if (oldBoundingBox.top !== top || oldBoundingBox.left !== left || this._w !== clientWidth || this._h !== clientHeight) {
							this.entries.set(target, ioEntry);
							updates.push(ioEntry);
						}
					});
				});
				this._w = clientWidth;
				this._h = clientHeight;
				resolve(updates);
			});
			this._t = requestAnimationFrame(async () => {
				const updates = await queue;
				if (updates.length) this._c(updates, this);
				this._rc();
			});
		};
		_n = (target) => {
			return new Promise((resolve) => {
				new IntersectionObserver(([ioEntry], ob) => {
					ob.disconnect();
					resolve(ioEntry);
				}, {
					threshold: this._th,
					rootMargin: this._rm
				}).observe(target);
			});
		};
		getEntry = (target) => this.entries.get(target);
		disconnect = () => {
			cancelAnimationFrame(this._t);
			this.entries.clear();
			this._t = 0;
		};
	};

	const dropdownMenuClasses = [
		"dropdown",
		"dropup",
		"dropstart",
		"dropend"
	];

	const dropdownComponent = "Dropdown";

	const dropdownMenuClass = "dropdown-menu";

	const [dropdownString, dropupString, dropstartString, dropendString] = dropdownMenuClasses;
	const dropdownSelector = `[${dataBsToggle}="${dropdownString}"]`;
	const getDropdownInstance = (element) => getInstance(element, dropdownComponent);
	const dropdownInitCallback = (element) => new Dropdown(element);
	const dropdownMenuEndClass = `${dropdownMenuClass}-end`;
	const verticalClass = [dropdownString, dropupString];
	const horizontalClass = [dropstartString, dropendString];
	const menuFocusTags = ["A", "BUTTON"];
	const dropdownDefaults = {
		offset: 5,
		display: "dynamic"
	};
	const showDropdownEvent = (props) => createCustomEvent(`show.bs.${dropdownString}`, props);
	const shownDropdownEvent = (props) => createCustomEvent(`shown.bs.${dropdownString}`, props);
	const hideDropdownEvent = (props) => createCustomEvent(`hide.bs.${dropdownString}`, props);
	const hiddenDropdownEvent = (props) => createCustomEvent(`hidden.bs.${dropdownString}`, props);
	const updatedDropdownEvent = (props) => createCustomEvent(`updated.bs.${dropdownString}`, props);
	const styleDropdown = (self) => {
		const { element, menu, parentElement, options } = self;
		const { offset } = options;
		                                                            
		if (getElementStyle(menu, "position") === "static") return;
		const RTL = isRTL(element);
		const menuEnd = hasClass(menu, dropdownMenuEndClass);
		setElementStyle(menu, {
			margin: "",
			top: "",
			bottom: "",
			left: "",
			right: ""
		});
		                                                     
		let positionClass = dropdownMenuClasses.find((c) => hasClass(parentElement, c)) || dropdownString;
		const dropdownMargin = {
			dropdown: [
				offset,
				0,
				0
			],
			dropup: [
				0,
				0,
				offset
			],
			dropstart: RTL ? [
				-1,
				0,
				0,
				offset
			] : [
				-1,
				offset,
				0
			],
			dropend: RTL ? [
				-1,
				offset,
				0
			] : [
				-1,
				0,
				0,
				offset
			]
		};
		const dropdownPosition = {
			dropdown: { top: "100%" },
			dropup: {
				top: "auto",
				bottom: "100%"
			},
			dropstart: RTL ? {
				left: "100%",
				right: "auto"
			} : {
				left: "auto",
				right: "100%"
			},
			dropend: RTL ? {
				left: "auto",
				right: "100%"
			} : {
				left: "100%",
				right: "auto"
			},
			menuStart: RTL ? {
				right: "0",
				left: "auto"
			} : {
				right: "auto",
				left: "0"
			},
			menuEnd: RTL ? {
				right: "auto",
				left: "0"
			} : {
				right: "0",
				left: "auto"
			}
		};
		const { offsetWidth: menuWidth, offsetHeight: menuHeight } = menu;
		const { clientWidth, clientHeight } = getDocumentElement(element);
		const { left: targetLeft, top: targetTop, width: targetWidth, height: targetHeight } = getBoundingClientRect(element);
		const leftFullExceed = targetLeft - menuWidth - offset < 0;
		const rightFullExceed = targetLeft + menuWidth + targetWidth + offset >= clientWidth;
		const bottomExceed = targetTop + menuHeight + offset >= clientHeight;
		const bottomFullExceed = targetTop + menuHeight + targetHeight + offset >= clientHeight;
		const topExceed = targetTop - menuHeight - offset < 0;
		const leftExceed = (!RTL && menuEnd || RTL && !menuEnd) && targetLeft + targetWidth - menuWidth < 0;
		const rightExceed = (RTL && menuEnd || !RTL && !menuEnd) && targetLeft + menuWidth >= clientWidth;
		if (horizontalClass.includes(positionClass) && leftFullExceed && rightFullExceed) positionClass = dropdownString;
		if (positionClass === dropstartString && (!RTL ? leftFullExceed : rightFullExceed)) positionClass = dropendString;
		if (positionClass === dropendString && (RTL ? leftFullExceed : rightFullExceed)) positionClass = dropstartString;
		if (positionClass === dropupString && topExceed && !bottomFullExceed) positionClass = dropdownString;
		if (positionClass === dropdownString && bottomFullExceed && !topExceed) positionClass = dropupString;
		if (horizontalClass.includes(positionClass) && bottomExceed) ObjectAssign(dropdownPosition[positionClass], {
			top: "auto",
			bottom: 0
		});
		if (verticalClass.includes(positionClass) && (leftExceed || rightExceed)) {
			let posAjust = {
				left: "auto",
				right: "auto"
			};
			                                    
			if (!leftExceed && rightExceed && !RTL) posAjust = {
				left: "auto",
				right: 0
			};
			                                    
			if (leftExceed && !rightExceed && RTL) posAjust = {
				left: 0,
				right: "auto"
			};
			                                    
			if (posAjust) ObjectAssign(dropdownPosition[positionClass], posAjust);
		}
		const margins = dropdownMargin[positionClass];
		setElementStyle(menu, {
			...dropdownPosition[positionClass],
			margin: `${margins.map((x) => x ? `${x}px` : x).join(" ")}`
		});
		if (verticalClass.includes(positionClass) && menuEnd) {
			                                 
			if (menuEnd) setElementStyle(menu, dropdownPosition[!RTL && leftExceed || RTL && rightExceed ? "menuStart" : "menuEnd"]);
		}
		dispatchEvent(parentElement, updatedDropdownEvent({ relatedTarget: element }));
	};
	const menuItemsCache = /* @__PURE__ */ new WeakMap();
	const getMenuItems = (menu) => {
		const cached = menuItemsCache.get(menu);
		                                 
		if (cached) return cached;
		const items = Array.from(menu.children).map((c) => {
			if (c && menuFocusTags.includes(c.tagName)) return c;
			const { firstElementChild } = c;
			if (firstElementChild && menuFocusTags.includes(firstElementChild.tagName)) return firstElementChild;
			return null;
		}).filter((c) => c);
		menuItemsCache.set(menu, items);
		return items;
	};
	const toggleDropdownDismiss = (self) => {
		const { element, options, menu } = self;
		const action = self.open ? addListener : removeListener;
		const doc = getDocument(element);
		action(doc, mouseclickEvent, dropdownDismissHandler);
		action(doc, focusEvent, dropdownDismissHandler);
		action(doc, keydownEvent, dropdownPreventScroll);
		action(doc, keyupEvent, dropdownKeyHandler);
		                                 
		if (options.display === "dynamic") {
			if (self.open) self._observer.observe(menu);
			else self._observer.disconnect();
		}
	};
	let openDropdown;
	const getCurrentOpenDropdown = (_element) => openDropdown?.element;
	const dropdownDismissHandler = (e) => {
		const { target, type } = e;
		                               
		if (!isHTMLElement(target)) return;
		const element = getCurrentOpenDropdown(target);
		const self = element && getDropdownInstance(element);
		                               
		if (!self) return;
		const { parentElement, menu } = self;
		const isForm = parentElement && parentElement.contains(target) && (target.tagName === "form" || closest(target, "form") !== null);
		if (["click", "mousedown"].includes(type) && isEmptyAnchor(target)) e.preventDefault();
		                                 
		if (!isForm && type !== "focus" && target !== element && target !== menu) self.hide();
	};
	function dropdownClickHandler(e) {
		const self = getDropdownInstance(this);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self) return;
		e.stopPropagation();
		self.toggle();
		                                 
		if (isEmptyAnchor(this)) e.preventDefault();
	}
	const dropdownPreventScroll = (e) => {
		                                 
		if (["ArrowDown", "ArrowUp"].includes(e.code)) e.preventDefault();
	};
	function dropdownKeyHandler(e) {
		const { code } = e;
		const element = getCurrentOpenDropdown(this);
		                                  
		if (!element) return;
		const self = getDropdownInstance(element);
		const { activeElement } = getDocument(element);
		                               
		if (!self || !activeElement) return;
		const { menu, open } = self;
		const menuItems = getMenuItems(menu);
		if (menuItems && menuItems.length && ["ArrowDown", "ArrowUp"].includes(code)) {
			let idx = menuItems.indexOf(activeElement);
			                                 
			if (activeElement === element) idx = 0;
			else if (code === "ArrowUp") idx = idx > 1 ? idx - 1 : 0;
			else if (code === "ArrowDown") idx = idx < menuItems.length - 1 ? idx + 1 : idx;
			                                 
			if (menuItems[idx]) focus(menuItems[idx]);
		}
		if ("Escape" === code && open) {
			self.toggle();
			focus(element);
		}
	}
	var Dropdown = class extends BaseComponent {
		static selector = dropdownSelector;
		static init = dropdownInitCallback;
		static getInstance = getDropdownInstance;
		constructor(target, config) {
			super(target, config);
			const { parentElement } = this.element;
			const [menu] = getElementsByClassName(dropdownMenuClass, parentElement);
			                               
			if (!menu) return;
			this.parentElement = parentElement;
			this.menu = menu;
			this._observer = new PositionObserver(() => styleDropdown(this));
			this._toggleEventListeners(true);
		}
		get name() {
			return dropdownComponent;
		}
		get defaults() {
			return dropdownDefaults;
		}
		toggle() {
			if (this.open) this.hide();
			else this.show();
		}
		show() {
			const { element, open, menu, parentElement } = this;
			                               
			if (open) return;
			const currentElement = getCurrentOpenDropdown(element);
			const currentInstance = currentElement && getDropdownInstance(currentElement);
			if (currentInstance) currentInstance.hide();
			const showEvent = showDropdownEvent({ relatedTarget: element });
			dispatchEvent(parentElement, showEvent);
			                               
			if (showEvent.defaultPrevented) return;
			addClass(menu, showClass);
			addClass(parentElement, showClass);
			setAttribute(element, ariaExpanded, "true");
			styleDropdown(this);
			this.open = !open;
			openDropdown = this;
			menuItemsCache.delete(menu);
			focus(element);
			toggleDropdownDismiss(this);
			dispatchEvent(parentElement, shownDropdownEvent({ relatedTarget: element }));
		}
		hide() {
			const { element, open, menu, parentElement } = this;
			                               
			if (!open) return;
			const hideEvent = hideDropdownEvent({ relatedTarget: element });
			dispatchEvent(parentElement, hideEvent);
			                               
			if (hideEvent.defaultPrevented) return;
			removeClass(menu, showClass);
			removeClass(parentElement, showClass);
			setAttribute(element, ariaExpanded, "false");
			this.open = !open;
			                                 
			if (openDropdown === this) openDropdown = void 0;
			toggleDropdownDismiss(this);
			dispatchEvent(parentElement, hiddenDropdownEvent({ relatedTarget: element }));
		}
		_toggleEventListeners = (add) => {
			(add ? addListener : removeListener)(this.element, mouseclickEvent, dropdownClickHandler);
		};
		dispose() {
			if (this.open) this.hide();
			this._toggleEventListeners();
			super.dispose();
		}
	};

	const modalString = "modal";

	const modalComponent = "Modal";

	const offcanvasComponent = "Offcanvas";

	const fixedTopClass = "fixed-top";

	const fixedBottomClass = "fixed-bottom";

	const stickyTopClass = "sticky-top";

	const positionStickyClass = "position-sticky";

	const fixedItemsSelector = [
		fixedTopClass,
		fixedBottomClass,
		stickyTopClass,
		positionStickyClass,
		"is-fixed"
	].map((c) => `.${c}`).join(",");
	const stickyClasses = [stickyTopClass, positionStickyClass];
	const getFixedItems = (parent) => [...querySelectorAll(fixedItemsSelector, parent)];
	const resetScrollbar = (element) => {
		const bd = getDocumentBody(element);
		setElementStyle(bd, {
			paddingRight: "",
			overflow: ""
		});
		const fixedItems = getFixedItems(bd);
		                                 
		if (fixedItems.length) fixedItems.forEach((fixed) => {
			setElementStyle(fixed, {
				paddingRight: "",
				marginRight: ""
			});
		});
	};
	const measureScrollbar = (element) => {
		const { clientWidth } = getDocumentElement(element);
		const { innerWidth } = getWindow(element);
		return Math.abs(innerWidth - clientWidth);
	};
	const setScrollbar = (element, overflow, scrollbarWidth) => {
		const bd = getDocumentBody(element);
		const bodyPad = parseInt(getElementStyle(bd, "paddingRight"), 10);
		                                 
		const sbWidth = getElementStyle(bd, "overflow") === "hidden" && bodyPad ? 0 : scrollbarWidth ?? measureScrollbar(element);
		const fixedItems = getFixedItems(bd);
		                               
		if (!overflow) return;
		setElementStyle(bd, {
			overflow: "hidden",
			paddingRight: `${bodyPad + sbWidth}px`
		});
		                               
		if (!fixedItems.length) return;
		fixedItems.map((fixed) => {
			const isSticky = stickyClasses.some((c) => hasClass(fixed, c));
			return {
				fixed,
				pad: parseInt(getElementStyle(fixed, "paddingRight"), 10) + sbWidth,
				                                 
				margin: isSticky ? parseInt(getElementStyle(fixed, "marginRight"), 10) - sbWidth : null
			};
		}).forEach(({ fixed, pad, margin }) => {
			fixed.style.paddingRight = `${pad}px`;
			                                 
			if (margin !== null) fixed.style.marginRight = `${margin}px`;
		});
	};

	const offcanvasString = "offcanvas";

	const createHTMLElement = (param) => createElement(param);

	const popupContainer = createHTMLElement({
		tagName: "div",
		className: "popup-container"
	});
	const appendPopup = (target, customContainer) => {
		const containerIsBody = isNode(customContainer) && customContainer.nodeName === "BODY";
		const lookup = isNode(customContainer) && !containerIsBody ? customContainer : popupContainer;
		const BODY = containerIsBody ? customContainer : getDocumentBody(target);
		                                 
		if (isNode(target)) {
			if (lookup === popupContainer) BODY.append(popupContainer);
			lookup.append(target);
		}
	};
	const removePopup = (target, customContainer) => {
		const containerIsBody = isNode(customContainer) && customContainer.nodeName === "BODY";
		const lookup = isNode(customContainer) && !containerIsBody ? customContainer : popupContainer;
		                                 
		if (isNode(target)) {
			target.remove();
			if (lookup === popupContainer && !popupContainer.children.length) popupContainer.remove();
		}
	};
	const hasPopup = (target, customContainer) => {
		const lookup = isNode(customContainer) && customContainer.nodeName !== "BODY" ? customContainer : popupContainer;
		return isNode(target) && lookup.contains(target);
	};

	const backdropString = "backdrop";
	const modalBackdropClass = `${modalString}-${backdropString}`;
	const offcanvasBackdropClass = `${offcanvasString}-${backdropString}`;
	const modalActiveSelector = `.${modalString}.${showClass}`;
	const offcanvasActiveSelector = `.${offcanvasString}.${showClass}`;
	const overlay = createHTMLElement("div");
	let currentOpenElement = null;
	const getCurrentOpen = (element) => {
		if (currentOpenElement?.isConnected && hasClass(currentOpenElement, "show")) return currentOpenElement;
		return querySelector(`${modalActiveSelector},${offcanvasActiveSelector}`, getDocument(element));
	};
	const toggleOverlayType = (isModal) => {
		const targetClass = isModal ? modalBackdropClass : offcanvasBackdropClass;
		[modalBackdropClass, offcanvasBackdropClass].forEach((c) => {
			removeClass(overlay, c);
		});
		addClass(overlay, targetClass);
	};
	const appendOverlay = (element, hasFade, isModal) => {
		toggleOverlayType(isModal);
		appendPopup(overlay, getDocumentBody(element));
		currentOpenElement = element;
		if (hasFade) addClass(overlay, fadeClass);
	};
	const showOverlay = () => {
		if (!hasClass(overlay, "show")) {
			addClass(overlay, showClass);
			reflow(overlay);
		}
	};
	const hideOverlay = () => {
		removeClass(overlay, showClass);
	};
	const removeOverlay = (element) => {
		if (!getCurrentOpen(element)) {
			removeClass(overlay, fadeClass);
			removePopup(overlay, getDocumentBody(element));
			resetScrollbar(element);
		}
	};

	var isVisible_default = isVisible;

	const modalSelector = `.${modalString}`;
	const modalToggleSelector = `[${dataBsToggle}="${modalString}"]`;
	const modalDismissSelector = `[${dataBsDismiss}="${modalString}"]`;
	const modalStaticClass = `${modalString}-static`;
	const modalDefaults = {
		backdrop: true,
		keyboard: true
	};
	const getModalInstance = (element) => getInstance(element, modalComponent);
	const modalInitCallback = (element) => new Modal(element);
	const showModalEvent = (props) => createCustomEvent(`show.bs.${modalString}`, props);
	const shownModalEvent = (props) => createCustomEvent(`shown.bs.${modalString}`, props);
	const hideModalEvent = (props) => createCustomEvent(`hide.bs.${modalString}`, props);
	const hiddenModalEvent = (props) => createCustomEvent(`hidden.bs.${modalString}`, props);
	const showRelatedTargets$1 = /* @__PURE__ */ new WeakMap();
	const modalShowKey = "modalShow";
	const setModalScrollbar = (self) => {
		const { element } = self;
		const scrollbarWidth = measureScrollbar(element);
		const { clientHeight, scrollHeight } = getDocumentElement(element);
		const { clientHeight: modalHeight, scrollHeight: modalScrollHeight } = element;
		const modalOverflow = modalHeight !== modalScrollHeight;
		                                                      
		if (!modalOverflow && scrollbarWidth) {
			const padStyle = { [!isRTL(element) ? "paddingRight" : 
			                                 
			"paddingLeft"]: `${scrollbarWidth}px` };
			setElementStyle(element, padStyle);
		}
		setScrollbar(element, modalOverflow || clientHeight !== scrollHeight, scrollbarWidth);
	};
	const toggleModalDismiss = (self, add) => {
		const action = add ? addListener : removeListener;
		const { element } = self;
		action(element, mouseclickEvent, modalDismissHandler);
		action(getDocument(element), keydownEvent, modalKeyHandler);
		if (add) self._observer.observe(element);
		else self._observer.disconnect();
	};
	const afterModalHide = (self) => {
		const { triggers, element, relatedTarget } = self;
		removeOverlay(element);
		setElementStyle(element, {
			paddingRight: "",
			display: ""
		});
		toggleModalDismiss(self);
		const focusElement = showRelatedTargets$1.get(self) || triggers.find(isVisible_default);
		                                 
		if (focusElement) focus(focusElement);
		dispatchEvent(element, hiddenModalEvent({ relatedTarget: relatedTarget || void 0 }));
		toggleFocusTrap(element);
	};
	const afterModalShow = (self) => {
		const { element, relatedTarget } = self;
		focus(element);
		toggleModalDismiss(self, true);
		dispatchEvent(element, shownModalEvent({ relatedTarget: relatedTarget || void 0 }));
		toggleFocusTrap(element);
	};
	const beforeModalShow = (self) => {
		const { element, hasFade } = self;
		setElementStyle(element, { display: "block" });
		setModalScrollbar(self);
		                                 
		if (!getCurrentOpen(element)) setElementStyle(getDocumentBody(element), { overflow: "hidden" });
		addClass(element, showClass);
		removeAttribute(element, ariaHidden);
		setAttribute(element, ariaModal, "true");
		if (hasFade) emulateTransitionEnd(element, () => afterModalShow(self));
		else afterModalShow(self);
	};
	const beforeModalHide = (self) => {
		const { element, options, hasFade } = self;
		if (options.backdrop && hasFade && hasClass(overlay, "show") && !getCurrentOpen(element)) {
			hideOverlay();
			emulateTransitionEnd(overlay, () => afterModalHide(self));
		} else afterModalHide(self);
	};
	function modalClickHandler(e) {
		const element = getTargetElement(this);
		const self = element && getModalInstance(element);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self) return;
		                                 
		if (this.tagName === "A") e.preventDefault();
		self.relatedTarget = this;
		self.toggle();
	}
	const modalKeyHandler = ({ code, target }) => {
		const element = querySelector(modalActiveSelector, getDocument(target));
		const self = element && getModalInstance(element);
		                               
		if (!self) return;
		const { options } = self;
		                                 
		if (options.keyboard && code === "Escape" && hasClass(element, "show")) {
			self.relatedTarget = null;
			self.hide();
		}
	};
	const modalDismissHandler = (e) => {
		const { currentTarget } = e;
		const self = currentTarget && getModalInstance(currentTarget);
		                               
		if (!self || !currentTarget || Timer.get(currentTarget)) return;
		const { options, isStatic, modalDialog } = self;
		const { backdrop } = options;
		const { target } = e;
		const selectedText = getDocument(currentTarget)?.getSelection()?.toString().length;
		const targetInsideDialog = modalDialog.contains(target);
		const dismiss = target && closest(target, modalDismissSelector);
		                                 
		if (isStatic && !targetInsideDialog) Timer.set(currentTarget, () => {
			addClass(currentTarget, modalStaticClass);
			emulateTransitionEnd(modalDialog, () => staticTransitionEnd(self));
		}, 17);
		else if (dismiss || !selectedText && !isStatic && !targetInsideDialog && backdrop) {
			self.relatedTarget = dismiss || null;
			self.hide();
			e.preventDefault();
		}
	};
	const staticTransitionEnd = (self) => {
		const { element, modalDialog } = self;
		const duration = (getElementTransitionDuration(modalDialog) || 0) + 17;
		removeClass(element, modalStaticClass);
		Timer.set(element, () => Timer.clear(element), duration);
	};
	var Modal = class extends BaseComponent {
		static selector = modalSelector;
		static init = modalInitCallback;
		static getInstance = getModalInstance;
		constructor(target, config) {
			super(target, config);
			const { element } = this;
			const modalDialog = querySelector(`.${modalString}-dialog`, element);
			                               
			if (!modalDialog) return;
			this.modalDialog = modalDialog;
			this.triggers = getTriggers(element, modalToggleSelector);
			this.isStatic = this.options.backdrop === "static";
			this.hasFade = hasClass(element, fadeClass);
			this.relatedTarget = null;
			this._observer = new ResizeObserver(() => this.update());
			this._toggleEventListeners(true);
		}
		get name() {
			return modalComponent;
		}
		get defaults() {
			return modalDefaults;
		}
		toggle() {
			if (hasClass(this.element, "show")) this.hide();
			else this.show();
		}
		show() {
			const { element, options, hasFade, relatedTarget } = this;
			const { backdrop } = options;
			let overlayDelay = 0;
			                               
			if (hasClass(element, "show")) return;
			const showEvent = showModalEvent({ relatedTarget: relatedTarget || void 0 });
			showRelatedTargets$1.set(this, relatedTarget || void 0);
			dispatchEvent(element, showEvent);
			                                 
			if (showEvent.defaultPrevented) return;
			const currentOpen = getCurrentOpen(element);
			                                 
			if (currentOpen && currentOpen !== element) {
				                                 
				const that = getModalInstance(currentOpen) || getInstance(currentOpen, "Offcanvas");
				                                 
				if (that) that.hide();
			}
			if (backdrop) {
				if (!hasPopup(overlay)) appendOverlay(element, hasFade, true);
				else toggleOverlayType(true);
				overlayDelay = getElementTransitionDuration(overlay);
				showOverlay();
				Timer.set(element, () => beforeModalShow(this), overlayDelay, modalShowKey);
			} else {
				beforeModalShow(this);
				                                 
				if (currentOpen && hasClass(overlay, "show")) hideOverlay();
			}
		}
		hide() {
			const { element, hasFade, relatedTarget } = this;
			Timer.clear(element, modalShowKey);
			                               
			if (!hasClass(element, "show")) return;
			const hideEvent = hideModalEvent({ relatedTarget: relatedTarget || void 0 });
			dispatchEvent(element, hideEvent);
			                               
			if (hideEvent.defaultPrevented) return;
			removeClass(element, showClass);
			setAttribute(element, ariaHidden, "true");
			removeAttribute(element, ariaModal);
			if (hasFade) emulateTransitionEnd(element, () => beforeModalHide(this));
			else beforeModalHide(this);
		}
		update = () => {
			                                 
			if (hasClass(this.element, "show")) setModalScrollbar(this);
		};
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			const { triggers } = this;
			                               
			if (!triggers?.length) return;
			triggers.forEach((btn) => {
				                                 
				action(btn, mouseclickEvent, modalClickHandler);
			});
		};
		dispose() {
			const { element, modalDialog, hasFade } = this;
			showRelatedTargets$1.delete(this);
			Timer.clear(element, modalShowKey);
			const callback = () => Timer.set(element, () => {
				Timer.clear(element, modalShowKey);
				super.dispose();
			}, 17, modalShowKey);
			this.hide();
			this._toggleEventListeners();
			if (hasFade) emulateTransitionEnd(modalDialog, callback);
			else callback();
		}
	};

	const offcanvasSelector = `.${offcanvasString}`;
	const offcanvasToggleSelector = `[${dataBsToggle}="${offcanvasString}"]`;
	const offcanvasDismissSelector = `[${dataBsDismiss}="${offcanvasString}"]`;
	const offcanvasTogglingClass = `${offcanvasString}-toggling`;
	const offcanvasDefaults = {
		backdrop: true,
		keyboard: true,
		scroll: false
	};
	const getOffcanvasInstance = (element) => getInstance(element, offcanvasComponent);
	const offcanvasInitCallback = (element) => new Offcanvas(element);
	const showOffcanvasEvent = (props) => createCustomEvent(`show.bs.${offcanvasString}`, props);
	const shownOffcanvasEvent = (props) => createCustomEvent(`shown.bs.${offcanvasString}`, props);
	const hideOffcanvasEvent = (props) => createCustomEvent(`hide.bs.${offcanvasString}`, props);
	const hiddenOffcanvasEvent = (props) => createCustomEvent(`hidden.bs.${offcanvasString}`, props);
	const showRelatedTargets = /* @__PURE__ */ new WeakMap();
	const offcanvasShowKey = "offcanvasShow";
	const setOffCanvasScrollbar = (self) => {
		const { element } = self;
		const { clientHeight, scrollHeight } = getDocumentElement(element);
		setScrollbar(element, clientHeight !== scrollHeight, measureScrollbar(element));
	};
	const toggleOffCanvasDismiss = (self, add) => {
		const action = add ? addListener : removeListener;
		const doc = getDocument(self.element);
		action(doc, keydownEvent, offcanvasKeyDismissHandler);
		action(doc, mouseclickEvent, offcanvasDismissHandler);
	};
	const beforeOffcanvasShow = (self) => {
		const { element, options } = self;
		                                 
		if (!options.scroll) {
			setOffCanvasScrollbar(self);
			setElementStyle(getDocumentBody(element), { overflow: "hidden" });
		}
		addClass(element, offcanvasTogglingClass);
		addClass(element, showClass);
		setElementStyle(element, { visibility: "visible" });
		emulateTransitionEnd(element, () => showOffcanvasComplete(self));
	};
	const beforeOffcanvasHide = (self) => {
		const { element, options } = self;
		const currentOpen = getCurrentOpen(element);
		element.blur();
		if (!currentOpen && options.backdrop && hasClass(overlay, "show")) hideOverlay();
		emulateTransitionEnd(element, () => hideOffcanvasComplete(self));
	};
	function offcanvasTriggerHandler(e) {
		const element = getTargetElement(this);
		const self = element && getOffcanvasInstance(element);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self) return;
		self.relatedTarget = this;
		self.toggle();
		                                 
		if (this.tagName === "A") e.preventDefault();
	}
	const offcanvasDismissHandler = (e) => {
		const { target } = e;
		const element = querySelector(offcanvasActiveSelector, getDocument(target));
		                                 
		if (!element) return;
		const offCanvasDismiss = querySelector(offcanvasDismissSelector, element);
		const self = getOffcanvasInstance(element);
		                               
		if (!self) return;
		const { options } = self;
		const { backdrop } = options;
		const trigger = closest(target, offcanvasToggleSelector);
		const selection = getDocument(element).getSelection();
		                                                           
		if (overlay.contains(target) && backdrop === "static") return;
		const isOwnTarget = offCanvasDismiss?.contains(target) || false;
		if (!(selection && selection.toString().length) && (!element.contains(target) && backdrop && !trigger || isOwnTarget)) {
			self.relatedTarget = offCanvasDismiss && isOwnTarget ? offCanvasDismiss : void 0;
			self.hide();
		}
		                                                                              
		if (trigger && trigger.tagName === "A") e.preventDefault();
	};
	const offcanvasKeyDismissHandler = ({ code, target }) => {
		const element = querySelector(offcanvasActiveSelector, getDocument(target));
		const self = element && getOffcanvasInstance(element);
		                               
		if (!self) return;
		                                 
		if (self.options.keyboard && code === "Escape") {
			self.relatedTarget = void 0;
			self.hide();
		}
	};
	const showOffcanvasComplete = (self) => {
		const { element } = self;
		removeClass(element, offcanvasTogglingClass);
		removeAttribute(element, ariaHidden);
		setAttribute(element, ariaModal, "true");
		setAttribute(element, "role", "dialog");
		dispatchEvent(element, shownOffcanvasEvent({ relatedTarget: self.relatedTarget }));
		toggleOffCanvasDismiss(self, true);
		focus(element);
		toggleFocusTrap(element);
	};
	const hideOffcanvasComplete = (self) => {
		const { element, triggers } = self;
		setAttribute(element, ariaHidden, "true");
		removeAttribute(element, ariaModal);
		removeAttribute(element, "role");
		setElementStyle(element, { visibility: "" });
		const visibleTrigger = showRelatedTargets.get(self) || triggers.find(isVisible_default);
		                                 
		if (visibleTrigger) focus(visibleTrigger);
		removeOverlay(element);
		dispatchEvent(element, hiddenOffcanvasEvent({ relatedTarget: self.relatedTarget }));
		removeClass(element, offcanvasTogglingClass);
		toggleFocusTrap(element);
		if (!getCurrentOpen(element)) toggleOffCanvasDismiss(self);
	};
	var Offcanvas = class extends BaseComponent {
		static selector = offcanvasSelector;
		static init = offcanvasInitCallback;
		static getInstance = getOffcanvasInstance;
		constructor(target, config) {
			super(target, config);
			const { element } = this;
			this.triggers = getTriggers(element, offcanvasToggleSelector);
			this.relatedTarget = void 0;
			this._toggleEventListeners(true);
		}
		get name() {
			return offcanvasComponent;
		}
		get defaults() {
			return offcanvasDefaults;
		}
		toggle() {
			if (hasClass(this.element, "show")) this.hide();
			else this.show();
		}
		show() {
			const { element, options, relatedTarget } = this;
			let overlayDelay = 0;
			                                 
			if (hasClass(element, "show")) return;
			const showEvent = showOffcanvasEvent({ relatedTarget: relatedTarget || void 0 });
			showRelatedTargets.set(this, relatedTarget || void 0);
			dispatchEvent(element, showEvent);
			                                 
			if (showEvent.defaultPrevented) return;
			const currentOpen = getCurrentOpen(element);
			if (currentOpen && currentOpen !== element) {
				                                 
				const that = getOffcanvasInstance(currentOpen) || getInstance(currentOpen, "Modal");
				                                 
				if (that) that.hide();
			}
			if (options.backdrop) {
				if (!hasPopup(overlay)) appendOverlay(element, true);
				else toggleOverlayType();
				overlayDelay = getElementTransitionDuration(overlay);
				showOverlay();
				Timer.set(element, () => beforeOffcanvasShow(this), overlayDelay, offcanvasShowKey);
			} else {
				beforeOffcanvasShow(this);
				                                                               
				if (currentOpen && hasClass(overlay, "show")) hideOverlay();
			}
		}
		hide() {
			const { element, relatedTarget } = this;
			Timer.clear(element, offcanvasShowKey);
			                                 
			if (!hasClass(element, "show")) return;
			const hideEvent = hideOffcanvasEvent({ relatedTarget: relatedTarget || void 0 });
			dispatchEvent(element, hideEvent);
			                                 
			if (hideEvent.defaultPrevented) return;
			addClass(element, offcanvasTogglingClass);
			removeClass(element, showClass);
			beforeOffcanvasHide(this);
		}
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			this.triggers.forEach((btn) => {
				action(btn, mouseclickEvent, offcanvasTriggerHandler);
			});
		};
		dispose() {
			const { element } = this;
			const isOpen = hasClass(element, showClass);
			showRelatedTargets.delete(this);
			Timer.clear(element, offcanvasShowKey);
			const callback = () => Timer.set(element, () => {
				Timer.clear(element, offcanvasShowKey);
				super.dispose();
			}, 1, offcanvasShowKey);
			this.hide();
			this._toggleEventListeners();
			if (isOpen) emulateTransitionEnd(element, callback);
			else callback();
		}
	};

	const popoverString = "popover";

	const popoverComponent = "Popover";

	const tooltipString = "tooltip";

	const getTipTemplate = (tipType) => {
		const isTooltip = tipType === tooltipString;
		const bodyClass = isTooltip ? `${tipType}-inner` : `${tipType}-body`;
		const header = !isTooltip ? `<h3 class="${tipType}-header"></h3>` : "";
		const arrow = `<div class="${tipType}-arrow"></div>`;
		const body = `<div class="${bodyClass}"></div>`;
		return `<div class="${tipType}" role="${tooltipString}">${header + arrow + body}</div>`;
	};

	const tipClassPositions = {
		top: "top",
		bottom: "bottom",
		left: "start",
		right: "end"
	};

	const tipClassesRegex = /\b(top|bottom|start|end)+/;
	const horizontals = ["left", "right"];
	const verticals = ["top", "bottom"];
	const lastApplied = /* @__PURE__ */ new WeakMap();
	const styleTip = (self) => {
		requestAnimationFrame(() => {
			const { element, tooltip, container, offsetParent, options, arrow } = self;
			                               
			if (!tooltip) return;
			const RTL = isRTL(element);
			const { x: scrollLeft, y: scrollTop } = getNodeScroll(offsetParent);
			setElementStyle(tooltip, {
				top: "",
				left: "",
				right: "",
				bottom: ""
			});
			setElementStyle(arrow, {
				top: "",
				left: "",
				right: "",
				bottom: ""
			});
			const { offsetWidth: tipWidth, offsetHeight: tipHeight } = tooltip;
			const arrowWidth = arrow.offsetWidth || 0;
			const arrowHeight = arrow.offsetHeight || 0;
			const arrowAdjust = arrowWidth / 2;
			const { clientWidth: htmlcw, clientHeight: htmlch, offsetWidth: htmlow } = getDocumentElement(element);
			let { placement } = options;
			const { clientWidth: parentCWidth, offsetWidth: parentOWidth } = container;
			const fixedParent = getElementStyle(container, "position") === "fixed";
			const scrollbarWidth = fixedParent ? Math.abs(parentCWidth - parentOWidth) : Math.abs(htmlcw - htmlow);
			                                    
			const leftBoundry = RTL && fixedParent ? scrollbarWidth : 0;
			const rightBoundry = htmlcw - (!RTL ? scrollbarWidth : 0) - 1;
			const { width: elemWidth, height: elemHeight, left: elemRectLeft, right: elemRectRight, top: elemRectTop } = self._observer.getEntry(element)?.boundingClientRect || getBoundingClientRect(element, true);
			const { x: elemOffsetLeft, y: elemOffsetTop } = getRectRelativeToOffsetParent(element, offsetParent, {
				x: scrollLeft,
				y: scrollTop
			});
			let topPosition = 0;
			let bottomPosition = "";
			let leftPosition = 0;
			let rightPosition = "";
			let arrowTop = "";
			let arrowLeft = "";
			let arrowRight = "";
			let topExceed = elemRectTop - tipHeight - arrowHeight < 0;
			let bottomExceed = elemRectTop + tipHeight + elemHeight + arrowHeight >= htmlch;
			let leftExceed = elemRectLeft - tipWidth - arrowWidth < leftBoundry;
			let rightExceed = elemRectLeft + tipWidth + elemWidth + arrowWidth >= rightBoundry;
			topExceed = horizontals.includes(placement) ? elemRectTop + elemHeight / 2 - tipHeight / 2 - arrowHeight < 0 : topExceed;
			bottomExceed = horizontals.includes(placement) ? elemRectTop + tipHeight / 2 + elemHeight / 2 + arrowHeight >= htmlch : bottomExceed;
			leftExceed = verticals.includes(placement) ? elemRectLeft + elemWidth / 2 - tipWidth / 2 < leftBoundry : leftExceed;
			rightExceed = verticals.includes(placement) ? elemRectLeft + tipWidth / 2 + elemWidth / 2 >= rightBoundry : rightExceed;
			placement = horizontals.includes(placement) && leftExceed && rightExceed ? "top" : placement;
			placement = placement === "top" && topExceed ? "bottom" : placement;
			placement = placement === "bottom" && bottomExceed ? "top" : placement;
			placement = placement === "left" && leftExceed ? "right" : placement;
			placement = placement === "right" && rightExceed ? "left" : 
			                                 
			placement;
			                                 
			if (!tooltip.className.includes(placement)) tooltip.className = tooltip.className.replace(tipClassesRegex, tipClassPositions[placement]);
			                                 
			if (horizontals.includes(placement)) {
				if (placement === "left") leftPosition = elemOffsetLeft - tipWidth - arrowWidth;
				else leftPosition = elemOffsetLeft + elemWidth + arrowWidth;
				if (topExceed && bottomExceed) {
					topPosition = 0;
					bottomPosition = 0;
					arrowTop = elemOffsetTop + elemHeight / 2 - arrowHeight / 2;
				} else if (topExceed) {
					topPosition = elemOffsetTop;
					bottomPosition = "";
					arrowTop = elemHeight / 2 - arrowWidth;
				} else if (bottomExceed) {
					topPosition = elemOffsetTop - tipHeight + elemHeight;
					bottomPosition = "";
					arrowTop = tipHeight - elemHeight / 2 - arrowWidth;
				} else {
					topPosition = elemOffsetTop - tipHeight / 2 + elemHeight / 2;
					arrowTop = tipHeight / 2 - arrowHeight / 2;
				}
			} else if (verticals.includes(placement)) {
				if (placement === "top") topPosition = elemOffsetTop - tipHeight - arrowHeight;
				else topPosition = elemOffsetTop + elemHeight + arrowHeight;
				if (leftExceed) {
					leftPosition = 0;
					arrowLeft = elemOffsetLeft + elemWidth / 2 - arrowAdjust;
				} else if (rightExceed) {
					leftPosition = "auto";
					rightPosition = 0;
					arrowRight = elemWidth / 2 + rightBoundry - elemRectRight - arrowAdjust;
				} else {
					leftPosition = elemOffsetLeft - tipWidth / 2 + elemWidth / 2;
					arrowLeft = tipWidth / 2 - arrowAdjust;
				}
			}
			setElementStyle(tooltip, {
				top: `${topPosition}px`,
				bottom: bottomPosition === "" ? "" : `${bottomPosition}px`,
				left: leftPosition === "auto" ? leftPosition : `${leftPosition}px`,
				right: rightPosition !== "" ? `${rightPosition}px` : ""
			});
			                                 
			if (isHTMLElement(arrow)) {
				if (arrowTop !== "") arrow.style.top = `${arrowTop}px`;
				if (arrowLeft !== "") arrow.style.left = `${arrowLeft}px`;
				else if (arrowRight !== "") arrow.style.right = `${arrowRight}px`;
			}
			const appliedKey = `${placement}|${topPosition}|${bottomPosition}|${leftPosition}|${rightPosition}`;
			if (lastApplied.get(self) !== appliedKey) {
				lastApplied.set(self, appliedKey);
				const updatedTooltipEvent = createCustomEvent(`updated.bs.${toLowerCase(self.name)}`);
				dispatchEvent(element, updatedTooltipEvent);
			}
		});
	};

	const tooltipDefaults = {
		template: getTipTemplate(tooltipString),
		title: "",
		customClass: "",
		trigger: "hover focus",
		placement: "top",
		sanitizeFn: void 0,
		animation: true,
		delay: 200,
		container: document.body,
		content: "",
		dismissible: false,
		btnClose: ""
	};

	const dataOriginalTitle = "data-original-title";

	const tooltipComponent = "Tooltip";

	const dangerousTags = /* @__PURE__ */ new Set([
		"script",
		"iframe",
		"object",
		"embed",
		"form",
		"base",
		"link",
		"meta",
		"style"
	]);
	const urlAttributes = /* @__PURE__ */ new Set([
		"href",
		"src",
		"action",
		"formaction",
		"xlink:href",
		"cite",
		"background",
		"poster"
	]);
	const dangerousUrl = /^\s*(javascript|vbscript|data\s*:\s*text\/html)/i;
	const sanitizeHtml = (root) => {
		root.querySelectorAll("*").forEach((node) => {
			const tag = node.nodeName.toLowerCase();
			                                                           
			if (dangerousTags.has(tag)) {
				node.remove();
				return;
			}
			Array.from(node.attributes).forEach((attr) => {
				const name = attr.name.toLowerCase();
				const executableUrl = urlAttributes.has(name) && dangerousUrl.test(attr.value);
				                                                                        
				if (name.startsWith("on") || executableUrl) node.removeAttribute(attr.name);
			});
		});
	};

	const setHtml = (element, content, sanitizeFn) => {
		                                 
		if (isString(content) && content.length) {
			let dirty = content.trim();
			const tempDocument = new DOMParser().parseFromString(isFunction(sanitizeFn) ? sanitizeFn(dirty) : dirty, "text/html");
			if (!isFunction(sanitizeFn)) sanitizeHtml(tempDocument.body);
			element.append(...tempDocument.body.childNodes);
		} else if (isHTMLElement(content)) element.append(content);
		else if (isNodeList(content) || isArray(content) && content.every(isNode)) element.append(...Array.from(content));
	};

	const createTip = (self) => {
		const isTooltip = self.name === tooltipComponent;
		const { id, element, options } = self;
		const { title, placement, template, animation, customClass, sanitizeFn, dismissible, content, btnClose } = options;
		const tipString = isTooltip ? tooltipString : popoverString;
		const tipPositions = { ...tipClassPositions };
		let titleParts = [];
		let contentParts = [];
		if (isRTL(element)) {
			tipPositions.left = "end";
			tipPositions.right = "start";
		}
		const placementClass = `bs-${tipString}-${tipPositions[placement]}`;
		let tooltipTemplate;
		if (isHTMLElement(template)) tooltipTemplate = template;
		else {
			const htmlMarkup = createHTMLElement("div");
			setHtml(htmlMarkup, template, sanitizeFn);
			tooltipTemplate = htmlMarkup.firstChild;
		}
		                                  
		if (!isHTMLElement(tooltipTemplate)) return;
		self.tooltip = tooltipTemplate.cloneNode(true);
		const { tooltip } = self;
		setAttribute(tooltip, "id", id);
		setAttribute(tooltip, "role", tooltipString);
		const bodyClass = isTooltip ? `${tooltipString}-inner` : `${popoverString}-body`;
		const tooltipHeader = isTooltip ? null : querySelector(`.${popoverString}-header`, tooltip);
		const tooltipBody = querySelector(`.${bodyClass}`, tooltip);
		self.arrow = querySelector(`.${tipString}-arrow`, tooltip);
		const { arrow } = self;
		if (isHTMLElement(title)) titleParts = [title.cloneNode(true)];
		else {
			const tempTitle = createHTMLElement("div");
			setHtml(tempTitle, title, sanitizeFn);
			titleParts = [...tempTitle.childNodes];
		}
		if (isHTMLElement(content)) contentParts = [content.cloneNode(true)];
		else {
			const tempContent = createHTMLElement("div");
			setHtml(tempContent, content, sanitizeFn);
			contentParts = [...tempContent.childNodes];
		}
		if (dismissible) {
			if (title) {
				if (isHTMLElement(btnClose)) titleParts = [...titleParts, btnClose.cloneNode(true)];
				else {
					const tempBtn = createHTMLElement("div");
					setHtml(tempBtn, btnClose, sanitizeFn);
					titleParts = [...titleParts, tempBtn.firstChild];
				}
			} else {
				                                 
				if (tooltipHeader) tooltipHeader.remove();
				if (isHTMLElement(btnClose)) contentParts = [...contentParts, btnClose.cloneNode(true)];
				else {
					const tempBtn = createHTMLElement("div");
					setHtml(tempBtn, btnClose, sanitizeFn);
					contentParts = [...contentParts, tempBtn.firstChild];
				}
			}
		}
		                                 
		if (!isTooltip) {
			                                 
			if (title && tooltipHeader) setHtml(tooltipHeader, titleParts, sanitizeFn);
			                                 
			if (content && tooltipBody) setHtml(tooltipBody, contentParts, sanitizeFn);
			                                 
			self.btn = querySelector(".btn-close", tooltip) || void 0;
		} else if (title && tooltipBody) setHtml(tooltipBody, title, sanitizeFn);
		addClass(tooltip, "position-absolute");
		addClass(arrow, "position-absolute");
		                                 
		if (!hasClass(tooltip, tipString)) addClass(tooltip, tipString);
		                                 
		if (animation && !hasClass(tooltip, "fade")) addClass(tooltip, fadeClass);
		                                 
		if (customClass && !hasClass(tooltip, customClass)) addClass(tooltip, customClass);
		                                 
		if (!hasClass(tooltip, placementClass)) addClass(tooltip, placementClass);
	};

	const getElementContainer = (element) => {
		const majorBlockTags = ["HTML", "BODY"];
		const containers = [];
		let { parentNode } = element;
		while (parentNode && !majorBlockTags.includes(parentNode.nodeName)) {
			parentNode = getParentNode(parentNode);
			                                 
			if (!(isShadowRoot(parentNode) || isTableElement(parentNode))) containers.push(parentNode);
		}
		const positions = containers.map((c) => getElementStyle(c, "position"));
		const suffixStatic = Array.from({ length: containers.length + 1 }, () => true);
		for (let i = containers.length - 1; i >= 0; i -= 1) suffixStatic[i] = suffixStatic[i + 1] && positions[i] === "static";
		                                 
		return containers.find((c, i) => (positions[i] !== "relative" || c.offsetHeight !== c.scrollHeight) && suffixStatic[i + 1]) || getDocument(element).body;
	};

	const tooltipSelector = `[${dataBsToggle}="${tooltipString}"],[data-tip="${tooltipString}"]`;
	const titleAttr = "title";
	const getTooltipInstance = (element) => getInstance(element, tooltipComponent);
	const tooltipInitCallback = (element) => new Tooltip(element);
	const removeTooltip = (self) => {
		const { element, tooltip, container } = self;
		removeAttribute(element, ariaDescribedBy);
		removePopup(tooltip, container);
	};
	const hasTip = (self) => {
		const { tooltip, container } = self;
		return tooltip && hasPopup(tooltip, container);
	};
	const tooltipDisposeKey = "tooltipDispose";
	const disposeTooltipComplete = (self, callback) => {
		const { element } = self;
		self._toggleEventListeners();
		toggleTooltipOpenHandlers(self);
		removeTooltip(self);
		                                 
		if (hasAttribute(element, "data-original-title") && self.name === "Tooltip") toggleTooltipTitle(self);
		                                 
		if (callback) callback();
	};
	const toggleTooltipAction = (self, add) => {
		const action = add ? addListener : removeListener;
		const { element } = self;
		action(getDocument(element), touchstartEvent, self.handleTouch, passiveHandler);
	};
	const tooltipShownAction = (self) => {
		const { element } = self;
		const shownTooltipEvent = createCustomEvent(`shown.bs.${toLowerCase(self.name)}`);
		toggleTooltipAction(self, true);
		dispatchEvent(element, shownTooltipEvent);
		Timer.clear(element, "in");
	};
	const tooltipHiddenAction = (self) => {
		const { element } = self;
		const hiddenTooltipEvent = createCustomEvent(`hidden.bs.${toLowerCase(self.name)}`);
		toggleTooltipAction(self);
		removeTooltip(self);
		dispatchEvent(element, hiddenTooltipEvent);
		Timer.clear(element, "out");
	};
	const toggleTooltipOpenHandlers = (self, add) => {
		const action = add ? addListener : removeListener;
		const { element } = self;
		const parentModal = closest(element, `.${modalString}`);
		const parentOffcanvas = closest(element, `.${offcanvasString}`);
		if (add) self._observer.observe(element);
		else self._observer.disconnect();
		if (parentModal) action(parentModal, `hide.bs.${modalString}`, self.handleHide);
		if (parentOffcanvas) action(parentOffcanvas, `hide.bs.${offcanvasString}`, self.handleHide);
	};
	const toggleTooltipTitle = (self, content) => {
		const titleAtt = [dataOriginalTitle, titleAttr];
		const { element } = self;
		setAttribute(
			element,
			titleAtt[content ? 0 : 1],
			                                 
			content || getAttribute(element, titleAtt[0]) || ""
		);
		removeAttribute(element, titleAtt[content ? 1 : 0]);
	};
	var Tooltip = class extends BaseComponent {
		static selector = tooltipSelector;
		static init = tooltipInitCallback;
		static getInstance = getTooltipInstance;
		static styleTip = styleTip;
		constructor(target, config) {
			super(target, config);
			const { element } = this;
			const isTooltip = this.name === tooltipComponent;
			const tipString = isTooltip ? tooltipString : popoverString;
			this.enabled = true;
			this.id = `${tipString}-${getUID(element, tipString)}`;
			const { options } = this;
			                                 
			if (!options.title && isTooltip || !isTooltip && !options.content) return;
			                                 
			if (hasAttribute(element, titleAttr) && isTooltip && typeof options.title === "string") toggleTooltipTitle(this, options.title);
			const container = getElementContainer(element);
			const offsetParent = [
				"sticky",
				"fixed",
				"relative"
			].some((position) => getElementStyle(container, "position") === position) ? container : getWindow(element);
			this.container = container;
			this.offsetParent = offsetParent;
			createTip(this);
			                                  
			if (!this.tooltip) return;
			this._observer = new PositionObserver(() => this.update());
			this._toggleEventListeners(true);
		}
		get name() {
			return tooltipComponent;
		}
		get defaults() {
			return tooltipDefaults;
		}
		                                                                           
		handleFocus = () => focus(this.element);
		handleShow = () => this.show();
		show() {
			const { options, tooltip, element, container, id } = this;
			const { animation } = options;
			const outTimer = Timer.get(element, "out");
			Timer.clear(element, "out");
			if (tooltip && !outTimer && !hasTip(this)) Timer.set(element, () => {
				const showTooltipEvent = createCustomEvent(`show.bs.${toLowerCase(this.name)}`);
				dispatchEvent(element, showTooltipEvent);
				                                 
				if (!showTooltipEvent.defaultPrevented) {
					appendPopup(tooltip, container);
					setAttribute(element, ariaDescribedBy, `#${id}`);
					this.update();
					toggleTooltipOpenHandlers(this, true);
					                                 
					if (!hasClass(tooltip, "show")) addClass(tooltip, showClass);
					                                 
					if (animation) emulateTransitionEnd(tooltip, () => tooltipShownAction(this));
					else tooltipShownAction(this);
				}
			}, 17, "in");
		}
		handleHide = () => this.hide();
		hide() {
			const { options, tooltip, element } = this;
			const { animation, delay } = options;
			Timer.clear(element, "in");
			                                 
			if (tooltip && hasTip(this)) Timer.set(element, () => {
				const hideTooltipEvent = createCustomEvent(`hide.bs.${toLowerCase(this.name)}`);
				dispatchEvent(element, hideTooltipEvent);
				                                 
				if (!hideTooltipEvent.defaultPrevented) {
					this.update();
					removeClass(tooltip, showClass);
					toggleTooltipOpenHandlers(this);
					                                 
					if (animation) emulateTransitionEnd(tooltip, () => tooltipHiddenAction(this));
					else tooltipHiddenAction(this);
				}
			}, delay + 17, "out");
		}
		update = () => {
			styleTip(this);
		};
		toggle = () => {
			const { tooltip } = this;
			if (tooltip && !hasTip(this)) this.show();
			else this.hide();
		};
		enable() {
			const { enabled } = this;
			                                 
			if (!enabled) {
				this._toggleEventListeners(true);
				this.enabled = !enabled;
			}
		}
		disable() {
			const { tooltip, enabled } = this;
			                                 
			if (enabled) {
				if (tooltip && hasTip(this)) this.hide();
				this._toggleEventListeners();
				this.enabled = !enabled;
			}
		}
		toggleEnabled() {
			if (!this.enabled) this.enable();
			else this.disable();
		}
		handleTouch = ({ target }) => {
			const { tooltip, element } = this;
			                               
			if (tooltip && tooltip.contains(target) || target === element || target && element.contains(target)) {} else this.hide();
		};
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			const { element, options, btn } = this;
			const { trigger } = options;
			const dismissible = this.name !== "Tooltip" && options.dismissible ? true : false;
			                                 
			if (!trigger.includes("manual")) {
				this.enabled = !!add;
				trigger.split(" ").forEach((tr) => {
					                                 
					if (tr === "hover") {
						action(element, mousedownEvent, this.handleShow);
						action(element, mouseenterEvent, this.handleShow);
						                                 
						if (!dismissible) {
							action(element, mouseleaveEvent, this.handleHide);
							action(getDocument(element), touchstartEvent, this.handleTouch, passiveHandler);
						}
					} else if (tr === "click") action(element, tr, !dismissible ? this.toggle : this.handleShow);
					else if (tr === "focus") {
						action(element, focusinEvent, this.handleShow);
						                                 
						if (!dismissible) action(element, focusoutEvent, this.handleHide);
						                                 
						if (isApple()) action(element, mouseclickEvent, this.handleFocus);
					}
					                                 
					if (dismissible && btn) action(btn, mouseclickEvent, this.handleHide);
				});
			}
		};
		dispose() {
			const { element, tooltip } = this;
			const clone = Object.assign({}, this, { name: this.name });
			const callback = () => Timer.set(element, () => {
				Timer.clear(element, tooltipDisposeKey);
				disposeTooltipComplete(clone, () => super.dispose());
			}, 17, tooltipDisposeKey);
			if (hasTip(clone)) {
				this.options.delay = 0;
				this.hide();
				emulateTransitionEnd(tooltip, callback);
			} else callback();
		}
	};

	const popoverSelector = `[${dataBsToggle}="${popoverString}"],[data-tip="${popoverString}"]`;
	const popoverDefaults = ObjectAssign({}, tooltipDefaults, {
		template: getTipTemplate(popoverString),
		content: "",
		dismissible: false,
		btnClose: "<button class=\"btn-close position-absolute top-0 end-0 m-1\" aria-label=\"Close\"></button>"
	});
	const getPopoverInstance = (element) => getInstance(element, popoverComponent);
	const popoverInitCallback = (element) => new Popover(element);
	var Popover = class extends Tooltip {
		static selector = popoverSelector;
		static init = popoverInitCallback;
		static getInstance = getPopoverInstance;
		static styleTip = styleTip;
		constructor(target, config) {
			super(target, config);
		}
		get name() {
			return popoverComponent;
		}
		get defaults() {
			return popoverDefaults;
		}
		show = () => {
			super.show();
			const { options, btn } = this;
			                                 
			if (options.dismissible && btn) setTimeout(() => focus(btn), 17);
		};
	};

	const tabSelector = `[${dataBsToggle}="${"tab"}"]`;
	const getTabInstance = (element) => getInstance(element, "Tab");
	const tabInitCallback = (element) => new Tab(element);
	const showTabEvent = (props) => createCustomEvent(`show.bs.${"tab"}`, props);
	const shownTabEvent = (props) => createCustomEvent(`shown.bs.${"tab"}`, props);
	const hideTabEvent = (props) => createCustomEvent(`hide.bs.${"tab"}`, props);
	const hiddenTabEvent = (props) => createCustomEvent(`hidden.bs.${"tab"}`, props);
	const tabPrivate = /* @__PURE__ */ new WeakMap();
	const triggerTabEnd = (self) => {
		const { tabContent, nav } = self;
		                                 
		if (tabContent && hasClass(tabContent, "collapsing")) {
			tabContent.style.height = "";
			removeClass(tabContent, collapsingClass);
		}
		                                 
		if (nav) Timer.clear(nav);
	};
	const triggerTabShow = (self) => {
		const { element, tabContent, content: nextContent, nav } = self;
		const { tab } = isHTMLElement(nav) && tabPrivate.get(nav) || 
		                                 
		{ tab: null };
		                                 
		if (tabContent && nextContent && hasClass(nextContent, "fade")) {
			const { currentHeight, nextHeight } = tabPrivate.get(element) || 
			                                 
			{
				currentHeight: 0,
				nextHeight: 0
			};
			                                                                    
			if (currentHeight !== nextHeight) setTimeout(() => {
				tabContent.style.height = `${nextHeight}px`;
				reflow(tabContent);
				emulateTransitionEnd(tabContent, () => triggerTabEnd(self));
			}, 50);
			else triggerTabEnd(self);
		} else if (nav) Timer.clear(nav);
		dispatchEvent(element, shownTabEvent({ relatedTarget: tab }));
	};
	const triggerTabHide = (self) => {
		const { element, content: nextContent, tabContent, nav } = self;
		const { tab, content } = nav && tabPrivate.get(nav) || 
		                                 
		{
			tab: null,
			content: null
		};
		let currentHeight = 0;
		                                 
		if (tabContent && nextContent && hasClass(nextContent, "fade")) {
			[content, nextContent].forEach((c) => {
				                                 
				if (c) addClass(c, "overflow-hidden");
			});
			                                 
			currentHeight = content ? content.scrollHeight : 0;
		}
		const showEvent = showTabEvent({ relatedTarget: tab });
		dispatchEvent(element, showEvent);
		                               
		if (showEvent.defaultPrevented) return;
		                                 
		if (nextContent) addClass(nextContent, activeClass);
		                                 
		if (content) removeClass(content, activeClass);
		                                 
		if (tabContent && nextContent && hasClass(nextContent, "fade")) {
			const nextHeight = nextContent.scrollHeight;
			tabPrivate.set(element, {
				currentHeight,
				nextHeight,
				tab: null,
				content: null
			});
			addClass(tabContent, collapsingClass);
			tabContent.style.height = `${currentHeight}px`;
			reflow(tabContent);
			[content, nextContent].forEach((c) => {
				                                 
				if (c) removeClass(c, "overflow-hidden");
			});
		}
		if (nextContent && hasClass(nextContent, "fade")) setTimeout(() => {
			addClass(nextContent, showClass);
			emulateTransitionEnd(nextContent, () => {
				triggerTabShow(self);
			});
		}, 1);
		else {
			                                 
			if (nextContent) addClass(nextContent, showClass);
			triggerTabShow(self);
		}
		                                 
		if (tab) dispatchEvent(tab, hiddenTabEvent({ relatedTarget: element }));
	};
	const getActiveTab = (self) => {
		const { nav } = self;
		                                 
		if (!isHTMLElement(nav)) return {
			tab: null,
			content: null
		};
		const activeTabs = getElementsByClassName(activeClass, nav);
		let tab = null;
		                                 
		if (activeTabs.length === 1 && !dropdownMenuClasses.some((c) => hasClass(activeTabs[0].parentElement, c))) [tab] = activeTabs;
		else if (activeTabs.length > 1) tab = activeTabs[activeTabs.length - 1];
		const content = isHTMLElement(tab) ? getTargetElement(tab) : null;
		return {
			tab,
			content
		};
	};
	const dropdownParentSelector = `.${dropdownMenuClasses.join(",.")}`;
	const getParentDropdown = (element) => {
		                                 
		if (!isHTMLElement(element)) return null;
		const dropdown = closest(element, dropdownParentSelector);
		return dropdown ? querySelector(`.${dropdownMenuClasses[0]}-toggle`, dropdown) : null;
	};
	const tabClickHandler = (e) => {
		const element = closest(e.target, tabSelector) || e.currentTarget;
		const self = element && getTabInstance(element);
		                               
		if (!self) return;
		e.preventDefault();
		self.show();
	};
	var Tab = class extends BaseComponent {
		static selector = tabSelector;
		static init = tabInitCallback;
		static getInstance = getTabInstance;
		constructor(target) {
			super(target);
			const { element } = this;
			const content = getTargetElement(element);
			                                 
			if (!content) return;
			const nav = closest(element, ".nav");
			const container = closest(content, ".tab-content");
			this.nav = nav;
			this.content = content;
			this.tabContent = container;
			this.dropdown = getParentDropdown(element);
			const { tab } = getActiveTab(this);
			if (nav && !tab) {
				const firstTab = querySelector(tabSelector, nav);
				const firstTabContent = firstTab && getTargetElement(firstTab);
				                                 
				if (firstTabContent) {
					addClass(firstTab, activeClass);
					addClass(firstTabContent, showClass);
					addClass(firstTabContent, activeClass);
					setAttribute(element, ariaSelected, "true");
				}
			}
			this._toggleEventListeners(true);
		}
		get name() {
			return "Tab";
		}
		show() {
			const { element, content: nextContent, nav, dropdown } = this;
			                                 
			if (nav && Timer.get(nav) || hasClass(element, "active")) return;
			const { tab, content } = getActiveTab(this);
			                                 
			if (nav && tab) tabPrivate.set(nav, {
				tab,
				content,
				currentHeight: 0,
				nextHeight: 0
			});
			                               
			if (!isHTMLElement(tab)) return;
			const hideEvent = hideTabEvent({ relatedTarget: element });
			dispatchEvent(tab, hideEvent);
			                                 
			if (hideEvent.defaultPrevented) return;
			addClass(element, activeClass);
			setAttribute(element, ariaSelected, "true");
			const activeDropdown = isHTMLElement(tab) && getParentDropdown(tab);
			if (activeDropdown && hasClass(activeDropdown, "active")) removeClass(activeDropdown, activeClass);
			                                 
			if (nav) {
				const toggleTab = () => {
					                                 
					if (tab) {
						removeClass(tab, activeClass);
						setAttribute(tab, ariaSelected, "false");
					}
					if (dropdown && !hasClass(dropdown, "active")) addClass(dropdown, activeClass);
				};
				if (content && (hasClass(content, "fade") || nextContent && hasClass(nextContent, "fade"))) Timer.set(nav, toggleTab, 1);
				else toggleTab();
			}
			                                 
			if (content) {
				removeClass(content, showClass);
				if (hasClass(content, "fade")) emulateTransitionEnd(content, () => triggerTabHide(this));
				else triggerTabHide(this);
			}
		}
		_toggleEventListeners = (add) => {
			(add ? addListener : removeListener)(this.element, mouseclickEvent, tabClickHandler);
		};
		dispose() {
			const { element, nav } = this;
			tabPrivate.delete(element);
			                                 
			if (nav) tabPrivate.delete(nav);
			this._toggleEventListeners();
			super.dispose();
		}
	};

	const toastString = "toast";

	const toastComponent = "Toast";

	const toastSelector = `.${toastString}`;
	const toastDismissSelector = `[${dataBsDismiss}="${toastString}"]`;
	const toastToggleSelector = `[${dataBsToggle}="${toastString}"]`;
	const showingClass = "showing";
	const hideClass = "hide";
	const toastDefaults = {
		animation: true,
		autohide: true,
		delay: 5e3
	};
	const getToastInstance = (element) => getInstance(element, toastComponent);
	const toastInitCallback = (element) => new Toast(element);
	const showToastEvent = () => createCustomEvent(`show.bs.${toastString}`);
	const shownToastEvent = () => createCustomEvent(`shown.bs.${toastString}`);
	const hideToastEvent = () => createCustomEvent(`hide.bs.${toastString}`);
	const hiddenToastEvent = () => createCustomEvent(`hidden.bs.${toastString}`);
	const showToastComplete = (self) => {
		const { element, options } = self;
		removeClass(element, showingClass);
		Timer.clear(element, showingClass);
		dispatchEvent(element, shownToastEvent());
		                                 
		if (options.autohide) Timer.set(element, () => self.hide(), options.delay, toastString);
	};
	const hideToastComplete = (self) => {
		const { element } = self;
		removeClass(element, showingClass);
		removeClass(element, showClass);
		addClass(element, hideClass);
		Timer.clear(element, toastString);
		dispatchEvent(element, hiddenToastEvent());
	};
	const hideToast = (self) => {
		const { element, options } = self;
		addClass(element, showingClass);
		if (options.animation) {
			reflow(element);
			emulateTransitionEnd(element, () => hideToastComplete(self));
		} else hideToastComplete(self);
	};
	const showToast = (self) => {
		const { element, options } = self;
		Timer.set(element, () => {
			removeClass(element, hideClass);
			reflow(element);
			addClass(element, showClass);
			addClass(element, showingClass);
			if (options.animation) emulateTransitionEnd(element, () => showToastComplete(self));
			else showToastComplete(self);
		}, 17, showingClass);
	};
	function toastClickHandler(e) {
		const element = getTargetElement(this);
		const self = element && getToastInstance(element);
		                               
		if (isDisabled(this)) return;
		                               
		if (!self) return;
		                                 
		if (this.tagName === "A") e.preventDefault();
		self.relatedTarget = this;
		self.show();
	}
	const interactiveToastHandler = (e) => {
		const element = e.target;
		const self = getToastInstance(element);
		const { type, relatedTarget } = e;
		                                                           
		if (!self || element === relatedTarget || element.contains(relatedTarget)) return;
		if (["mouseenter", "focusin"].includes(type)) Timer.clear(element, toastString);
		else Timer.set(element, () => self.hide(), self.options.delay, toastString);
	};
	var Toast = class extends BaseComponent {
		static selector = toastSelector;
		static init = toastInitCallback;
		static getInstance = getToastInstance;
		constructor(target, config) {
			super(target, config);
			const { element, options } = this;
			if (options.animation && !hasClass(element, "fade")) addClass(element, fadeClass);
			else if (!options.animation && hasClass(element, "fade")) removeClass(element, fadeClass);
			this.dismiss = querySelector(toastDismissSelector, element);
			this.triggers = getTriggers(element, toastToggleSelector);
			this._toggleEventListeners(true);
		}
		get name() {
			return toastComponent;
		}
		get defaults() {
			return toastDefaults;
		}
		get isShown() {
			return hasClass(this.element, showClass);
		}
		show = () => {
			const { element, isShown } = this;
			                               
			if (!element || isShown) return;
			const showEvent = showToastEvent();
			dispatchEvent(element, showEvent);
			if (!showEvent.defaultPrevented) showToast(this);
		};
		hide = () => {
			const { element, isShown } = this;
			                               
			if (!element || !isShown) return;
			const hideEvent = hideToastEvent();
			dispatchEvent(element, hideEvent);
			if (!hideEvent.defaultPrevented) hideToast(this);
		};
		_toggleEventListeners = (add) => {
			const action = add ? addListener : removeListener;
			const { element, triggers, dismiss, options, hide } = this;
			                                 
			if (dismiss) action(dismiss, mouseclickEvent, hide);
			                                 
			if (options.autohide) [
				focusinEvent,
				focusoutEvent,
				mouseenterEvent,
				mouseleaveEvent
			].forEach((e) => action(element, e, interactiveToastHandler));
			                                 
			if (triggers.length) triggers.forEach((btn) => {
				action(btn, mouseclickEvent, toastClickHandler);
			});
		};
		dispose() {
			const { element, isShown } = this;
			this._toggleEventListeners();
			clearTimers(element, toastString, showingClass);
			if (isShown) removeClass(element, showClass);
			super.dispose();
		}
	};

	const componentsList = /* @__PURE__ */ new Map();
	[
		Alert,
		Button,
		Carousel,
		Collapse,
		Dropdown,
		Modal,
		Offcanvas,
		Popover,
		Tab,
		Toast
	].forEach((c) => componentsList.set(c.prototype.name, c));
	const initComponentDataAPI = (callback, collection) => {
		[...collection].forEach((x) => callback(x));
	};
	const removeComponentDataAPI = (component, context) => {
		const compData = Data.getAllFor(component);
		if (compData) [...compData].forEach(([element, instance]) => {
			if (context.contains(element)) instance.dispose();
		});
	};
	const initCallback = (context) => {
		const lookUp = context && context.nodeName ? context : document;
		const elemCollection = [...getElementsByTagName("*", lookUp)];
		componentsList.forEach((cs) => {
			const { init, selector } = cs;
			initComponentDataAPI(init, elemCollection.filter((item) => matches(item, selector)));
		});
	};
	const removeDataAPI = (context) => {
		const lookUp = context && context.nodeName ? context : document;
		componentsList.forEach((comp) => {
			removeComponentDataAPI(comp.prototype.name, lookUp);
		});
	};
	if (document.body) initCallback();
	else addListener(document, "DOMContentLoaded", () => initCallback(), { once: true });

exports.Alert = Alert;
exports.Button = Button;
exports.Carousel = Carousel;
exports.Collapse = Collapse;
exports.Dropdown = Dropdown;
exports.Modal = Modal;
exports.Offcanvas = Offcanvas;
exports.Popover = Popover;
exports.Tab = Tab;
exports.Toast = Toast;
exports.initCallback = initCallback;
exports.removeDataAPI = removeDataAPI;
return exports;
})({});
