var MympdBootstrap = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // ../../../../../tmp/tmp.imHlhfcEuR/bootstrap-entry.js
  var bootstrap_entry_exports = {};
  __export(bootstrap_entry_exports, {
    Carousel: () => Carousel,
    Collapse: () => Collapse,
    Combobox: () => Combobox,
    Dialog: () => Dialog,
    Drawer: () => Drawer,
    Menu: () => Menu,
    Popover: () => Popover,
    Range: () => Range,
    Tab: () => Tab,
    Toast: () => Toast
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dom/data.js
  var elementMap = /* @__PURE__ */ new Map();
  var data_default = {
    set(element, key, instance) {
      if (!elementMap.has(element)) elementMap.set(element, /* @__PURE__ */ new Map());
      elementMap.get(element).set(key, instance);
    },
    get(element, key) {
      if (element && elementMap.has(element)) return elementMap.get(element).get(key) || null;
      return null;
    },
    remove(element, key) {
      if (!elementMap.has(element)) return;
      const instanceMap = elementMap.get(element);
      instanceMap.delete(key);
      if (instanceMap.size === 0) elementMap.delete(element);
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dom/event-handler.js
  var namespaceRegex = /[^.]*(?=\..*)\.|.*/;
  var stripNameRegex = /\..*/;
  var stripUidRegex = /::\d+$/;
  var eventRegistry = {};
  var uidEvent = 1;
  var customEvents = {
    mouseenter: "mouseover",
    mouseleave: "mouseout"
  };
  var nativeEvents = /* @__PURE__ */ new Set([
    "click",
    "dblclick",
    "mouseup",
    "mousedown",
    "contextmenu",
    "mousewheel",
    "DOMMouseScroll",
    "mouseover",
    "mouseout",
    "mousemove",
    "selectstart",
    "selectend",
    "keydown",
    "keypress",
    "keyup",
    "input",
    "compositionstart",
    "compositionupdate",
    "compositionend",
    "paste",
    "orientationchange",
    "touchstart",
    "touchmove",
    "touchend",
    "touchcancel",
    "pointerdown",
    "pointermove",
    "pointerover",
    "pointerup",
    "pointerleave",
    "pointercancel",
    "gesturestart",
    "gesturechange",
    "gestureend",
    "focus",
    "blur",
    "change",
    "reset",
    "select",
    "submit",
    "focusin",
    "focusout",
    "load",
    "unload",
    "beforeunload",
    "resize",
    "move",
    "DOMContentLoaded",
    "readystatechange",
    "error",
    "abort",
    "scroll",
    "scrollend",
    "hashchange"
  ]);
  function makeEventUid(element, uid) {
    return uid && `${uid}::${uidEvent++}` || element.uidEvent || uidEvent++;
  }
  function getElementEvents(element) {
    const uid = makeEventUid(element);
    element.uidEvent = uid;
    eventRegistry[uid] = eventRegistry[uid] || {};
    return eventRegistry[uid];
  }
  function isMouseEventWithinTarget(event) {
    const { delegateTarget, relatedTarget } = event;
    return Boolean(relatedTarget && delegateTarget.contains(relatedTarget));
  }
  function bootstrapHandler(element, fn, handlerTypeEvent) {
    const isCustomMouseEvent = handlerTypeEvent in customEvents;
    return function handler(event) {
      const bootstrapEvent = hydrateObj(event, { delegateTarget: element });
      if (isCustomMouseEvent && isMouseEventWithinTarget(bootstrapEvent)) return;
      if (handler.oneOff) EventHandler.off(element, handlerTypeEvent, fn);
      return fn.apply(element, [bootstrapEvent]);
    };
  }
  function bootstrapDelegationHandler(element, selector, fn, handlerTypeEvent) {
    const isCustomMouseEvent = handlerTypeEvent in customEvents;
    return function handler(event) {
      const domElements = element.querySelectorAll(selector);
      for (let { target } = event; target && target !== this; target = target.parentNode) for (const domElement of domElements) {
        if (domElement !== target) continue;
        const bootstrapEvent = hydrateObj(event, { delegateTarget: target });
        if (isCustomMouseEvent && isMouseEventWithinTarget(bootstrapEvent)) return;
        if (handler.oneOff) EventHandler.off(element, handlerTypeEvent, selector, fn);
        return fn.apply(target, [bootstrapEvent]);
      }
    };
  }
  function findHandler(events, callable, handlerTypeEvent, delegationSelector = null) {
    return Object.values(events).find((event) => event.callable === callable && event.handlerTypeEvent === handlerTypeEvent && event.delegationSelector === delegationSelector);
  }
  function normalizeParameters(originalTypeEvent, handler, delegationFunction) {
    const isDelegated = typeof handler === "string";
    const callable = isDelegated ? delegationFunction : handler || delegationFunction;
    const baseTypeEvent = originalTypeEvent.replace(stripNameRegex, "");
    let typeEvent = customEvents[baseTypeEvent] || baseTypeEvent;
    if (!nativeEvents.has(typeEvent)) typeEvent = originalTypeEvent;
    const handlerTypeEvent = baseTypeEvent in customEvents ? baseTypeEvent : typeEvent;
    return {
      isDelegated,
      callable,
      typeEvent,
      handlerTypeEvent
    };
  }
  function addHandler(element, originalTypeEvent, handler, delegationFunction, oneOff) {
    if (typeof originalTypeEvent !== "string" || !element) return;
    const { isDelegated, callable, typeEvent, handlerTypeEvent } = normalizeParameters(originalTypeEvent, handler, delegationFunction);
    const events = getElementEvents(element);
    const handlers = events[typeEvent] || (events[typeEvent] = {});
    const previousFunction = findHandler(handlers, callable, handlerTypeEvent, isDelegated ? handler : null);
    if (previousFunction) {
      previousFunction.oneOff = previousFunction.oneOff && oneOff;
      return;
    }
    const uid = makeEventUid(callable, originalTypeEvent.replace(namespaceRegex, ""));
    const fn = isDelegated ? bootstrapDelegationHandler(element, handler, callable, handlerTypeEvent) : bootstrapHandler(element, callable, handlerTypeEvent);
    fn.delegationSelector = isDelegated ? handler : null;
    fn.callable = callable;
    fn.handlerTypeEvent = handlerTypeEvent;
    fn.oneOff = oneOff;
    fn.uidEvent = uid;
    handlers[uid] = fn;
    element.addEventListener(typeEvent, fn, isDelegated);
  }
  function removeHandler(element, events, typeEvent, handler) {
    element.removeEventListener(typeEvent, handler, Boolean(handler.delegationSelector));
    delete events[typeEvent][handler.uidEvent];
  }
  function removeNamespacedHandlers(element, events, typeEvent, namespace) {
    const storeElementEvent = events[typeEvent] || {};
    for (const [handlerKey, event] of Object.entries(storeElementEvent)) if (handlerKey.includes(namespace)) removeHandler(element, events, typeEvent, event);
  }
  function trigger(element, event, args) {
    if (typeof event !== "string" || !element) return null;
    const evt = hydrateObj(new Event(event, {
      bubbles: true,
      cancelable: true
    }), args);
    element.dispatchEvent(evt);
    return evt;
  }
  var EventHandler = {
    on(element, event, handler, delegationFunction) {
      addHandler(element, event, handler, delegationFunction, false);
    },
    one(element, event, handler, delegationFunction) {
      addHandler(element, event, handler, delegationFunction, true);
    },
    off(element, originalTypeEvent, handler, delegationFunction) {
      if (typeof originalTypeEvent !== "string" || !element) return;
      const { isDelegated, callable, typeEvent, handlerTypeEvent } = normalizeParameters(originalTypeEvent, handler, delegationFunction);
      const inNamespace = typeEvent !== originalTypeEvent && handlerTypeEvent !== originalTypeEvent;
      const events = getElementEvents(element);
      const storeElementEvent = events[typeEvent] || {};
      const isNamespace = originalTypeEvent.startsWith(".");
      if (typeof callable !== "undefined") {
        if (!Object.keys(storeElementEvent).length) return;
        const fn = findHandler(storeElementEvent, callable, handlerTypeEvent, isDelegated ? handler : null);
        if (fn) removeHandler(element, events, typeEvent, fn);
        return;
      }
      if (isNamespace) for (const elementEvent of Object.keys(events)) removeNamespacedHandlers(element, events, elementEvent, originalTypeEvent.slice(1));
      for (const [keyHandlers, event] of Object.entries(storeElementEvent)) {
        const handlerKey = keyHandlers.replace(stripUidRegex, "");
        if (event.handlerTypeEvent === handlerTypeEvent && (!inNamespace || originalTypeEvent.includes(handlerKey))) removeHandler(element, events, typeEvent, event);
      }
    },
    trigger
  };
  function hydrateObj(obj, meta = {}) {
    for (const [key, value] of Object.entries(meta)) try {
      obj[key] = value;
    } catch {
      Object.defineProperty(obj, key, {
        configurable: true,
        get() {
          return value;
        }
      });
    }
    return obj;
  }

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dom/manipulator.js
  function normalizeData(value) {
    if (value === "true") return true;
    if (value === "false") return false;
    if (value === Number(value).toString()) return Number(value);
    if (value === "" || value === "null") return null;
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(decodeURIComponent(value));
    } catch {
      return value;
    }
  }
  function normalizeDataKey(key) {
    return key.replace(/[A-Z]/g, (chr) => `-${chr.toLowerCase()}`);
  }
  var Manipulator = {
    setDataAttribute(element, key, value) {
      element.setAttribute(`data-bs-${normalizeDataKey(key)}`, value);
    },
    removeDataAttribute(element, key) {
      element.removeAttribute(`data-bs-${normalizeDataKey(key)}`);
    },
    getDataAttributes(element) {
      if (!element) return {};
      const attributes = {};
      const bsKeys = Object.keys(element.dataset).filter((key) => key.startsWith("bs") && !key.startsWith("bsConfig"));
      for (const key of bsKeys) {
        let pureKey = key.replace(/^bs/, "");
        pureKey = pureKey.charAt(0).toLowerCase() + pureKey.slice(1);
        attributes[pureKey] = normalizeData(element.dataset[key]);
      }
      return attributes;
    },
    getDataAttribute(element, key) {
      return normalizeData(element.getAttribute(`data-bs-${normalizeDataKey(key)}`));
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/index.js
  var MAX_UID = 1e6;
  var MILLISECONDS_MULTIPLIER = 1e3;
  var TRANSITION_END = "transitionend";
  var parseSelector = (selector) => {
    if (selector && window.CSS && window.CSS.escape) selector = selector.replace(/#([^\s"#']+)/g, (match, id) => `#${CSS.escape(id)}`);
    return selector;
  };
  var toType = (object) => {
    if (object === null || object === void 0) return `${object}`;
    return Object.prototype.toString.call(object).match(/\s([a-z]+)/i)[1].toLowerCase();
  };
  var getUID = (prefix) => {
    do
      prefix += Math.floor(Math.random() * MAX_UID);
    while (document.getElementById(prefix));
    return prefix;
  };
  var getTransitionDurationFromElement = (element) => {
    if (!element) return 0;
    let { transitionDuration, transitionDelay } = window.getComputedStyle(element);
    if (!Number.parseFloat(transitionDuration) && !Number.parseFloat(transitionDelay)) return 0;
    transitionDuration = transitionDuration.split(",")[0];
    transitionDelay = transitionDelay.split(",")[0];
    return (Number.parseFloat(transitionDuration) + Number.parseFloat(transitionDelay)) * MILLISECONDS_MULTIPLIER;
  };
  var triggerTransitionEnd = (element) => {
    element.dispatchEvent(new Event(TRANSITION_END));
  };
  var isElement = (object) => {
    if (!object || typeof object !== "object") return false;
    return typeof object.nodeType !== "undefined";
  };
  var getElement = (object) => {
    if (isElement(object)) return object;
    if (typeof object === "string" && object.length > 0) return document.querySelector(parseSelector(object));
    return null;
  };
  var isVisible = (element) => {
    if (!isElement(element) || element.getClientRects().length === 0) return false;
    const elementIsVisible = getComputedStyle(element).getPropertyValue("visibility") === "visible";
    const closedDetails = element.closest("details:not([open])");
    if (!closedDetails) return elementIsVisible;
    if (closedDetails !== element) {
      const summary = element.closest("summary");
      if (summary && summary.parentNode !== closedDetails) return false;
      if (summary === null) return false;
    }
    return elementIsVisible;
  };
  var isDisabled = (element) => {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return true;
    if (element.classList.contains("disabled")) return true;
    const disableableElement = element;
    if (typeof disableableElement.disabled !== "undefined") return disableableElement.disabled;
    return element.hasAttribute("disabled") && element.getAttribute("disabled") !== "false";
  };
  var setAriaAttribute = (element, name, value) => {
    element.setAttribute(name, String(value));
  };
  var findShadowRoot = (element) => {
    if (!document.documentElement.attachShadow) return null;
    if (typeof element.getRootNode === "function") {
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root : null;
    }
    if (element instanceof ShadowRoot) return element;
    if (!element.parentNode) return null;
    return findShadowRoot(element.parentNode);
  };
  var noop = () => {
  };
  var isRTL = () => document.documentElement.dir === "rtl";
  var execute = (possibleCallback, args = [], defaultValue = possibleCallback) => {
    return typeof possibleCallback === "function" ? possibleCallback.call(...args) : defaultValue;
  };
  var executeAfterTransition = (callback, transitionElement, waitForTransition = true) => {
    if (!waitForTransition) {
      execute(callback);
      return;
    }
    const emulatedDuration = getTransitionDurationFromElement(transitionElement) + 5;
    const handler = ({ target }) => {
      if (target !== transitionElement) return;
      cancel();
      execute(callback);
    };
    transitionElement.addEventListener(TRANSITION_END, handler);
    const timeout = setTimeout(() => triggerTransitionEnd(transitionElement), emulatedDuration);
    const cancel = () => {
      clearTimeout(timeout);
      transitionElement.removeEventListener(TRANSITION_END, handler);
    };
    return cancel;
  };
  var getNextActiveElement = (list, activeElement, shouldGetNext, isCycleAllowed) => {
    const listLength = list.length;
    let index = list.indexOf(activeElement);
    if (index === -1) return !shouldGetNext && isCycleAllowed ? list[listLength - 1] : list[0];
    index += shouldGetNext ? 1 : -1;
    if (isCycleAllowed) index = (index + listLength) % listLength;
    return list[Math.max(0, Math.min(index, listLength - 1))];
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/config.js
  var Config = class {
    static get Default() {
      return {};
    }
    static get DefaultType() {
      return {};
    }
    static get NAME() {
      throw new Error('You have to implement the static method "NAME", for each component!');
    }
    _getConfig(config) {
      config = this._mergeConfigObj(config);
      config = this._configAfterMerge(config);
      this._typeCheckConfig(config);
      return config;
    }
    _configAfterMerge(config) {
      return config;
    }
    _mergeConfigObj(config, element) {
      const jsonConfig = isElement(element) ? Manipulator.getDataAttribute(element, "config") : {};
      return {
        ...this.constructor.Default,
        ...typeof jsonConfig === "object" ? jsonConfig : {},
        ...isElement(element) ? Manipulator.getDataAttributes(element) : {},
        ...typeof config === "object" ? config : {}
      };
    }
    _typeCheckConfig(config, configTypes = this.constructor.DefaultType) {
      for (const [property, expectedTypes] of Object.entries(configTypes)) {
        const value = config[property];
        const valueType = isElement(value) ? "element" : toType(value);
        if (!new RegExp(expectedTypes).test(valueType)) throw new TypeError(`${this.constructor.NAME.toUpperCase()}: Option "${property}" provided type "${valueType}" but expected type "${expectedTypes}".`);
      }
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/base-component.js
  var VERSION = "6.0.0-alpha.2";
  var BaseComponent = class extends Config {
    constructor(element, config) {
      super();
      element = getElement(element);
      if (!element) return;
      this._element = element;
      this._config = this._getConfig(config);
      const existingInstance = data_default.get(this._element, this.constructor.DATA_KEY);
      if (existingInstance) existingInstance.dispose();
      data_default.set(this._element, this.constructor.DATA_KEY, this);
    }
    dispose() {
      data_default.remove(this._element, this.constructor.DATA_KEY);
      EventHandler.off(this._element, this.constructor.EVENT_KEY);
      for (const propertyName of Object.getOwnPropertyNames(this)) this[propertyName] = null;
    }
    _queueCallback(callback, element, isAnimated = true) {
      return new Promise((resolve) => {
        executeAfterTransition(() => {
          if (this._element) callback();
          resolve();
        }, element, isAnimated);
      });
    }
    _getConfig(config) {
      config = this._mergeConfigObj(config, this._element);
      config = this._configAfterMerge(config);
      this._typeCheckConfig(config);
      return config;
    }
    static getInstance(element) {
      return data_default.get(getElement(element), this.DATA_KEY);
    }
    static getOrCreateInstance(element, config = {}) {
      return this.getInstance(element) || new this(element, typeof config === "object" ? config : null);
    }
    static get VERSION() {
      return VERSION;
    }
    static get DATA_KEY() {
      return `bs.${this.NAME}`;
    }
    static get EVENT_KEY() {
      return `.${this.DATA_KEY}`;
    }
    static eventName(name) {
      return `${name}${this.EVENT_KEY}`;
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dom/selector-engine.js
  var getSelector = (element) => {
    let selector = element.getAttribute("data-bs-target");
    if (!selector || selector === "#") {
      let hrefAttribute = element.getAttribute("href");
      if (!hrefAttribute || !hrefAttribute.includes("#") && !hrefAttribute.startsWith(".")) return null;
      if (hrefAttribute.includes("#") && !hrefAttribute.startsWith("#")) hrefAttribute = `#${hrefAttribute.split("#")[1]}`;
      selector = hrefAttribute && hrefAttribute !== "#" ? hrefAttribute.trim() : null;
    }
    return selector ? selector.split(",").map((sel) => parseSelector(sel)).join(",") : null;
  };
  var SelectorEngine = {
    find(selector, element = document.documentElement) {
      return [...Element.prototype.querySelectorAll.call(element, selector)];
    },
    findOne(selector, element = document.documentElement) {
      return Element.prototype.querySelector.call(element, selector);
    },
    parents(element, selector) {
      const parents = [];
      let ancestor = element.parentNode.closest(selector);
      while (ancestor) {
        parents.push(ancestor);
        ancestor = ancestor.parentNode.closest(selector);
      }
      return parents;
    },
    closest(element, selector) {
      return Element.prototype.closest.call(element, selector);
    },
    prev(element, selector) {
      let previous = element.previousElementSibling;
      while (previous) {
        if (previous.matches(selector)) return [previous];
        previous = previous.previousElementSibling;
      }
      return [];
    },
    next(element, selector) {
      let next = element.nextElementSibling;
      while (next) {
        if (next.matches(selector)) return [next];
        next = next.nextElementSibling;
      }
      return [];
    },
    getSelectorFromElement(element) {
      const selector = getSelector(element);
      if (selector) return SelectorEngine.findOne(selector) ? selector : null;
      return null;
    },
    getElementFromSelector(element) {
      const selector = getSelector(element);
      return selector ? SelectorEngine.findOne(selector) : null;
    },
    getMultipleElementsFromSelector(element) {
      const selector = getSelector(element);
      return selector ? SelectorEngine.find(selector) : [];
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/carousel.js
  var NAME = "carousel";
  var EVENT_KEY = `.bs.carousel`;
  var DATA_API_KEY = ".data-api";
  var ARROW_LEFT_KEY = "ArrowLeft";
  var ARROW_RIGHT_KEY = "ArrowRight";
  var DIRECTION_LEFT = "left";
  var DIRECTION_RIGHT = "right";
  var EVENT_SLIDE = `slide${EVENT_KEY}`;
  var EVENT_SLID = `slid${EVENT_KEY}`;
  var EVENT_KEYDOWN = `keydown${EVENT_KEY}`;
  var EVENT_MOUSEENTER = `mouseenter${EVENT_KEY}`;
  var EVENT_MOUSELEAVE = `mouseleave${EVENT_KEY}`;
  var EVENT_POINTERDOWN = `pointerdown${EVENT_KEY}`;
  var EVENT_LOAD_DATA_API = `load${EVENT_KEY}${DATA_API_KEY}`;
  var EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`;
  var CLASS_NAME_CAROUSEL = "carousel";
  var CLASS_NAME_ACTIVE = "active";
  var CLASS_NAME_FADE = "carousel-fade";
  var CLASS_NAME_CENTER = "carousel-center";
  var CLASS_NAME_AUTO = "carousel-auto";
  var CLASS_NAME_CLONE = "carousel-item-clone";
  var CLASS_NAME_PAUSED = "paused";
  var CLASS_NAME_PLAYING = "carousel-playing";
  var PROPERTY_INTERVAL = "--bs-carousel-interval";
  var SCROLL_DURATION = 300;
  var ACTIVE_RATIO_TOLERANCE = 0.05;
  var SELECTOR_ACTIVE = ".active";
  var SELECTOR_ITEM = `.carousel-item:not(.${CLASS_NAME_CLONE})`;
  var SELECTOR_ACTIVE_ITEM = SELECTOR_ACTIVE + SELECTOR_ITEM;
  var SELECTOR_INNER = ".carousel-inner";
  var SELECTOR_INDICATORS = ".carousel-indicators";
  var SELECTOR_PLAY_PAUSE = ".carousel-control-play-pause";
  var SELECTOR_DATA_SLIDE = "[data-bs-slide], [data-bs-slide-to]";
  var SELECTOR_DATA_SLIDE_PREV = '[data-bs-slide="prev"]';
  var SELECTOR_DATA_SLIDE_NEXT = '[data-bs-slide="next"]';
  var SELECTOR_DATA_AUTOPLAY = '[data-bs-autoplay="true"]';
  var ENDS_STOP = "stop";
  var ENDS_WRAP = "wrap";
  var ENDS_LOOP = "loop";
  var Default = {
    autoplay: false,
    ends: ENDS_LOOP,
    interval: 5e3,
    keyboard: true,
    pause: "hover"
  };
  var DefaultType = {
    autoplay: "boolean",
    ends: "string",
    interval: "number",
    keyboard: "boolean",
    pause: "(string|boolean)"
  };
  var easeInOutCubic = (progress) => progress < 0.5 ? 4 * progress * progress * progress : 1 - (-2 * progress + 2) ** 3 / 2;
  var Carousel = class extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      this._viewport = SelectorEngine.findOne(SELECTOR_INNER, this._element) || this._element;
      this._indicatorsElement = SelectorEngine.findOne(SELECTOR_INDICATORS, this._element);
      this._playPauseElement = SelectorEngine.findOne(SELECTOR_PLAY_PAUSE, this._element);
      this._prevControls = SelectorEngine.find(SELECTOR_DATA_SLIDE_PREV, this._element);
      this._nextControls = SelectorEngine.find(SELECTOR_DATA_SLIDE_NEXT, this._element);
      this._interval = null;
      this._observer = null;
      this._scrollFrame = null;
      this._looping = false;
      this._visibility = /* @__PURE__ */ new Map();
      this._playing = this._config.autoplay;
      this._activeIndex = this._initialActiveIndex();
      this._addEventListeners();
      this._observeItems();
      this._refreshActiveState();
      if (this._playing) this.cycle();
      this._updatePlayPauseControl();
    }
    static get Default() {
      return Default;
    }
    static get DefaultType() {
      return DefaultType;
    }
    static get NAME() {
      return NAME;
    }
    next() {
      this.to(this._navIndex() + 1);
    }
    nextWhenVisible() {
      if (document.visibilityState === "visible" && isVisible(this._element)) this.next();
    }
    prev() {
      this.to(this._navIndex() - 1);
    }
    pause() {
      this._clearInterval();
      this._element.classList.remove(CLASS_NAME_PLAYING);
    }
    cycle() {
      this._clearInterval();
      this._scheduleAutoplay();
      this._element.classList.add(CLASS_NAME_PLAYING);
    }
    to(index) {
      if (this._looping) return;
      const items = this._getItems();
      const rawIndex = Number.parseInt(index, 10);
      if (this._config.ends === ENDS_LOOP && !this._prefersReducedMotion() && this._canLoop()) {
        if (rawIndex > items.length - 1) {
          this._loopTransition(true);
          return;
        }
        if (rawIndex < 0) {
          this._loopTransition(false);
          return;
        }
      }
      const targetIndex = this._normalizeIndex(rawIndex, items.length);
      const currentIndex = this._navIndex();
      if (targetIndex === null || targetIndex === currentIndex) return;
      if (EventHandler.trigger(this._element, EVENT_SLIDE, {
        relatedTarget: items[targetIndex],
        direction: this._direction(currentIndex, targetIndex),
        from: currentIndex,
        to: targetIndex
      }).defaultPrevented) return;
      if (this._isFade()) {
        this._fadeTo(targetIndex);
        return;
      }
      this._scrollToIndex(targetIndex);
    }
    dispose() {
      this._clearInterval();
      if (this._observer) this._observer.disconnect();
      if (this._scrollFrame !== null) cancelAnimationFrame(this._scrollFrame);
      for (const clone of SelectorEngine.find(`.${CLASS_NAME_CLONE}`, this._viewport)) clone.remove();
      this._viewport.style.scrollSnapType = "";
      EventHandler.off(this._viewport, EVENT_KEY);
      super.dispose();
    }
    _configAfterMerge(config) {
      if (![
        ENDS_STOP,
        ENDS_WRAP,
        ENDS_LOOP
      ].includes(config.ends)) config.ends = Default.ends;
      return config;
    }
    _initialActiveIndex() {
      const active = SelectorEngine.findOne(SELECTOR_ACTIVE_ITEM, this._element);
      const index = active ? this._getItems().indexOf(active) : 0;
      return Math.max(index, 0);
    }
    _addEventListeners() {
      if (this._config.keyboard) EventHandler.on(this._element, EVENT_KEYDOWN, (event) => this._keydown(event));
      if (this._config.pause === "hover") {
        EventHandler.on(this._element, EVENT_MOUSEENTER, () => this.pause());
        EventHandler.on(this._element, EVENT_MOUSELEAVE, () => this._maybeEnableCycle());
      }
      EventHandler.on(this._viewport, EVENT_POINTERDOWN, () => this._pauseFromInteraction());
    }
    _keydown(event) {
      if (/input|textarea/i.test(event.target.tagName)) return;
      const { key } = event;
      if (key !== ARROW_LEFT_KEY && key !== ARROW_RIGHT_KEY) return;
      event.preventDefault();
      this._pauseFromInteraction();
      if (key === (isRTL() ? ARROW_LEFT_KEY : ARROW_RIGHT_KEY)) this.next();
      else this.prev();
    }
    _observeItems() {
      if (this._isFade() || typeof IntersectionObserver === "undefined") return;
      this._observer = new IntersectionObserver((entries) => this._handleIntersection(entries), {
        root: this._viewport,
        threshold: [
          0,
          0.25,
          0.5,
          0.75,
          1
        ]
      });
      for (const item of this._getItems()) this._observer.observe(item);
    }
    _handleIntersection(entries) {
      if (this._looping) return;
      for (const entry of entries) this._visibility.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      const ratios = this._getItems().map((item) => this._visibility.get(item) ?? 0);
      const maxRatio = Math.max(...ratios);
      let bestIndex = this._activeIndex;
      if (maxRatio > 0) bestIndex = ratios.findIndex((ratio) => ratio >= maxRatio - ACTIVE_RATIO_TOLERANCE);
      this._setActive(bestIndex);
      this._updateEndControls();
    }
    _navIndex() {
      if (this._isFade() || this._viewport.scrollWidth - this._viewport.clientWidth <= 0) return this._activeIndex;
      let index = this._activeIndex;
      let smallestDelta = Number.POSITIVE_INFINITY;
      for (const [itemIndex, item] of this._getItems().entries()) {
        const delta = Math.abs(this._scrollDelta(item));
        if (delta < smallestDelta) {
          smallestDelta = delta;
          index = itemIndex;
        }
      }
      return index;
    }
    _scrollToIndex(index) {
      const item = this._getItems()[index];
      if (!item) return;
      const left = this._scrollDelta(item);
      if (Math.abs(left) < 1) return;
      const targetLeft = this._viewport.scrollLeft + left;
      this._viewport.style.scrollSnapType = "none";
      this._animateScroll(targetLeft, () => {
        this._viewport.style.scrollSnapType = "";
        if (!this._observer) this._setActive(index);
        this._updateEndControls();
      });
    }
    _animateScroll(targetLeft, onComplete) {
      if (this._scrollFrame !== null) {
        cancelAnimationFrame(this._scrollFrame);
        this._scrollFrame = null;
      }
      const startLeft = this._viewport.scrollLeft;
      const distance = targetLeft - startLeft;
      if (this._prefersReducedMotion() || typeof requestAnimationFrame === "undefined") {
        this._viewport.scrollTo({
          left: targetLeft,
          behavior: "instant"
        });
        onComplete();
        return;
      }
      let startTime = null;
      const step = (now) => {
        if (startTime === null) startTime = now;
        const progress = Math.min((now - startTime) / SCROLL_DURATION, 1);
        this._viewport.scrollTo({
          left: startLeft + distance * easeInOutCubic(progress),
          behavior: "instant"
        });
        if (progress < 1) {
          this._scrollFrame = requestAnimationFrame(step);
          return;
        }
        this._viewport.scrollTo({
          left: targetLeft,
          behavior: "instant"
        });
        this._scrollFrame = null;
        onComplete();
      };
      this._scrollFrame = requestAnimationFrame(step);
    }
    _scrollDelta(element) {
      const viewportRect = this._viewport.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      if (this._element.classList.contains(CLASS_NAME_CENTER)) return rect.left + rect.width / 2 - (viewportRect.left + viewportRect.width / 2);
      const padStart = Number.parseFloat(getComputedStyle(this._viewport).scrollPaddingInlineStart) || 0;
      return isRTL() ? rect.right - (viewportRect.right - padStart) : rect.left - (viewportRect.left + padStart);
    }
    _loopTransition(isNext) {
      const items = this._getItems();
      const last = items.length - 1;
      const fromIndex = this._activeIndex;
      const toIndex = isNext ? 0 : last;
      const direction = this._loopDirection(isNext);
      if (EventHandler.trigger(this._element, EVENT_SLIDE, {
        relatedTarget: items[toIndex],
        direction,
        from: fromIndex,
        to: toIndex
      }).defaultPrevented) return;
      this._looping = true;
      const clone = (isNext ? items[0] : items[last]).cloneNode(true);
      clone.classList.add(CLASS_NAME_CLONE);
      clone.classList.remove(CLASS_NAME_ACTIVE);
      clone.removeAttribute("id");
      for (const node of SelectorEngine.find("[id]", clone)) node.removeAttribute("id");
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
      this._viewport.style.scrollSnapType = "none";
      if (isNext) this._viewport.append(clone);
      else {
        this._viewport.prepend(clone);
        this._jumpScroll(this._scrollDelta(items[fromIndex]));
      }
      this._animateScroll(this._viewport.scrollLeft + this._scrollDelta(clone), () => {
        clone.remove();
        this._jumpScroll(this._scrollDelta(items[toIndex]));
        this._activeIndex = toIndex;
        this._refreshActiveState();
        EventHandler.trigger(this._element, EVENT_SLID, {
          relatedTarget: items[toIndex],
          direction,
          from: fromIndex,
          to: toIndex
        });
        this._viewport.style.scrollSnapType = "";
        this._looping = false;
      });
    }
    _loopDirection(isNext) {
      if (isRTL()) return isNext ? DIRECTION_RIGHT : DIRECTION_LEFT;
      return isNext ? DIRECTION_LEFT : DIRECTION_RIGHT;
    }
    _jumpScroll(delta) {
      this._viewport.style.scrollSnapType = "none";
      this._viewport.scrollBy({
        left: delta,
        top: 0,
        behavior: "instant"
      });
    }
    _fadeTo(index) {
      this._setActive(index);
    }
    _setActive(index) {
      const items = this._getItems();
      if (index === this._activeIndex || !items[index]) return;
      const from = this._activeIndex;
      this._activeIndex = index;
      this._refreshActiveState();
      EventHandler.trigger(this._element, EVENT_SLID, {
        relatedTarget: items[index],
        direction: this._direction(from, index),
        from,
        to: index
      });
    }
    _refreshActiveState() {
      const items = this._getItems();
      for (const [index, item] of items.entries()) item.classList.toggle(CLASS_NAME_ACTIVE, index === this._activeIndex);
      this._setActiveIndicatorElement(this._activeIndex);
      this._updateEndControls();
    }
    _updateEndControls() {
      if (this._config.ends !== ENDS_STOP) return;
      const viewport = this._viewport;
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      let atStart;
      let atEnd;
      if (maxScroll > 0) {
        const progress = Math.abs(viewport.scrollLeft);
        atStart = progress <= 1;
        atEnd = progress >= maxScroll - 1;
      } else {
        const last = this._getItems().length - 1;
        atStart = this._activeIndex <= 0;
        atEnd = this._activeIndex >= last;
      }
      this._setControlsDisabled(this._prevControls, atStart);
      this._setControlsDisabled(this._nextControls, atEnd);
    }
    _setControlsDisabled(controls, disabled) {
      for (const control of controls) {
        if (disabled && control === document.activeElement) {
          ((controls === this._prevControls ? this._nextControls : this._prevControls)[0] ?? this._viewport).focus({ preventScroll: true });
          if (document.activeElement === control) control.blur();
        }
        control.disabled = disabled;
      }
    }
    _setActiveIndicatorElement(index) {
      if (!this._indicatorsElement) return;
      const active = SelectorEngine.findOne(SELECTOR_ACTIVE, this._indicatorsElement);
      if (active) {
        active.classList.remove(CLASS_NAME_ACTIVE);
        active.removeAttribute("aria-current");
      }
      const newActive = SelectorEngine.findOne(`[data-bs-slide-to="${index}"]`, this._indicatorsElement);
      if (newActive) {
        newActive.classList.add(CLASS_NAME_ACTIVE);
        newActive.setAttribute("aria-current", "true");
      }
    }
    _normalizeIndex(index, length) {
      if (Number.isNaN(index) || length === 0) return null;
      if (index < 0) return this._wrapsAround() ? length - 1 : null;
      if (index > length - 1) return this._wrapsAround() ? 0 : null;
      return index;
    }
    _wrapsAround() {
      return this._config.ends === ENDS_WRAP || this._config.ends === ENDS_LOOP;
    }
    _canLoop() {
      if (this._isFade() || this._getItems().length < 2) return false;
      const styles = getComputedStyle(this._element);
      const num = (name) => Number.parseFloat(styles.getPropertyValue(name)) || 0;
      return (num("--bs-carousel-items") || 1) === 1 && num("--bs-carousel-items-peek") === 0 && !this._element.classList.contains(CLASS_NAME_CENTER) && !this._element.classList.contains(CLASS_NAME_AUTO);
    }
    _direction(from, to) {
      const isNext = to > from;
      if (isRTL()) return isNext ? DIRECTION_RIGHT : DIRECTION_LEFT;
      return isNext ? DIRECTION_LEFT : DIRECTION_RIGHT;
    }
    _scheduleAutoplay(index = this._activeIndex) {
      const interval = this._itemInterval(index);
      this._element.style.setProperty(PROPERTY_INTERVAL, `${interval}ms`);
      this._interval = setTimeout(() => {
        const upcoming = this._upcomingIndex();
        this.nextWhenVisible();
        if (upcoming === null) {
          this.pause();
          return;
        }
        this._scheduleAutoplay(upcoming);
      }, interval);
    }
    _upcomingIndex() {
      return this._normalizeIndex(this._navIndex() + 1, this._getItems().length);
    }
    _itemInterval(index = this._activeIndex) {
      const item = this._getItems()[index];
      const interval = item ? Number.parseInt(item.getAttribute("data-bs-interval"), 10) : NaN;
      return Number.isNaN(interval) ? this._config.interval : interval;
    }
    _maybeEnableCycle() {
      if (!this._playing) return;
      this.cycle();
    }
    _pauseFromInteraction() {
      this._playing = false;
      this.pause();
      this._updatePlayPauseControl();
    }
    _togglePlayPause() {
      if (this._playing) {
        this._pauseFromInteraction();
        return;
      }
      this._playing = true;
      this.cycle();
      this._updatePlayPauseControl();
    }
    _updatePlayPauseControl() {
      if (!this._playPauseElement) return;
      this._playPauseElement.classList.toggle(CLASS_NAME_PAUSED, !this._playing);
      const label = this._playPauseElement.getAttribute(this._playing ? "data-bs-pause-label" : "data-bs-play-label");
      if (label) this._playPauseElement.setAttribute("aria-label", label);
    }
    _isFade() {
      return this._element.classList.contains(CLASS_NAME_FADE);
    }
    _prefersReducedMotion() {
      return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    _getItems() {
      return SelectorEngine.find(SELECTOR_ITEM, this._element);
    }
    _clearInterval() {
      if (this._interval) {
        clearTimeout(this._interval);
        this._interval = null;
      }
    }
  };
  EventHandler.on(document, EVENT_CLICK_DATA_API, SELECTOR_DATA_SLIDE, function(event) {
    const target = SelectorEngine.getElementFromSelector(this);
    if (!target || !target.classList.contains(CLASS_NAME_CAROUSEL)) return;
    event.preventDefault();
    const carousel = Carousel.getOrCreateInstance(target);
    carousel._pauseFromInteraction();
    const slideIndex = this.getAttribute("data-bs-slide-to");
    if (slideIndex) {
      carousel.to(slideIndex);
      return;
    }
    if (Manipulator.getDataAttribute(this, "slide") === "next") {
      carousel.next();
      return;
    }
    carousel.prev();
  });
  EventHandler.on(document, EVENT_CLICK_DATA_API, SELECTOR_PLAY_PAUSE, function(event) {
    const target = SelectorEngine.getElementFromSelector(this);
    if (!target || !target.classList.contains(CLASS_NAME_CAROUSEL)) return;
    event.preventDefault();
    Carousel.getOrCreateInstance(target)._togglePlayPause();
  });
  EventHandler.on(window, EVENT_LOAD_DATA_API, () => {
    const carousels = SelectorEngine.find(SELECTOR_DATA_AUTOPLAY);
    for (const carousel of carousels) Carousel.getOrCreateInstance(carousel);
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/hash-target.js
  var decodeFragment = (value) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  var getHashTarget = () => {
    const { hash } = window.location;
    if (!hash || hash === "#") return null;
    const id = decodeFragment(hash.slice(1));
    if (!id) return null;
    const element = document.getElementById(id);
    if (!element?.hasAttribute("data-bs-hash")) return null;
    return element;
  };
  var enableHashTarget = (namespace, handler) => {
    let generation = 0;
    const onHash = () => {
      const current = ++generation;
      const element = getHashTarget();
      if (!element || !handler.matches(element)) return;
      const anchor = handler.getAnchor?.(element);
      if (anchor) anchor.scrollIntoView();
      handler.open(element, () => {
        if (current === generation && element.isConnected && getHashTarget() === element) element.scrollIntoView();
      });
    };
    EventHandler.on(window, `load${namespace}`, onHash);
    EventHandler.on(window, `hashchange${namespace}`, onHash);
    if (document.readyState === "complete") onHash();
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/collapse.js
  var NAME2 = "collapse";
  var EVENT_KEY2 = `.bs.collapse`;
  var DATA_API_KEY2 = ".data-api";
  var EVENT_SHOW = `show${EVENT_KEY2}`;
  var EVENT_SHOWN = `shown${EVENT_KEY2}`;
  var EVENT_HIDE = `hide${EVENT_KEY2}`;
  var EVENT_HIDDEN = `hidden${EVENT_KEY2}`;
  var EVENT_CLICK_DATA_API2 = `click${EVENT_KEY2}${DATA_API_KEY2}`;
  var CLASS_NAME_SHOW = "show";
  var CLASS_NAME_COLLAPSE = "collapse";
  var CLASS_NAME_DEEPER_CHILDREN = `:scope .${CLASS_NAME_COLLAPSE} .${CLASS_NAME_COLLAPSE}`;
  var SELECTOR_ACTIVES = ".collapse.show";
  var SELECTOR_DATA_TOGGLE = '[data-bs-toggle="collapse"]';
  var Default2 = { parent: null };
  var DefaultType2 = { parent: "(null|element)" };
  var Collapse = class Collapse2 extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      this._isTransitioning = false;
      this._triggerArray = [];
      const toggleList = SelectorEngine.find(SELECTOR_DATA_TOGGLE);
      for (const elem of toggleList) {
        const selector = SelectorEngine.getSelectorFromElement(elem);
        const filterElement = SelectorEngine.find(selector).filter((foundElement) => foundElement === this._element);
        if (selector !== null && filterElement.length) this._triggerArray.push(elem);
      }
      this._initializeChildren();
      if (!this._config.parent) this._setAriaExpanded(this._triggerArray, this._isShown());
    }
    static get Default() {
      return Default2;
    }
    static get DefaultType() {
      return DefaultType2;
    }
    static get NAME() {
      return NAME2;
    }
    toggle() {
      return this._isShown() ? this.hide() : this.show();
    }
    async show() {
      if (this._isTransitioning || this._isShown()) return;
      let activeChildren = [];
      if (this._config.parent) activeChildren = this._getFirstLevelChildren(SELECTOR_ACTIVES).filter((element) => element !== this._element && !this._sharesTrigger(element)).map((element) => Collapse2.getOrCreateInstance(element));
      if (activeChildren.length && activeChildren[0]._isTransitioning) return;
      if (EventHandler.trigger(this._element, EVENT_SHOW).defaultPrevented) return;
      for (const activeInstance of activeChildren) activeInstance.hide();
      this._element.classList.add(CLASS_NAME_SHOW);
      this._setAriaExpanded(this._triggerArray, true);
      this._isTransitioning = true;
      const complete = () => {
        this._isTransitioning = false;
        EventHandler.trigger(this._element, EVENT_SHOWN);
      };
      await this._queueCallback(complete, this._element, this._isAnimated());
    }
    async hide() {
      if (this._isTransitioning || !this._isShown()) return;
      if (EventHandler.trigger(this._element, EVENT_HIDE).defaultPrevented) return;
      this._element.classList.remove(CLASS_NAME_SHOW);
      for (const trigger2 of this._triggerArray) {
        const element = SelectorEngine.getElementFromSelector(trigger2);
        if (element && !this._isShown(element)) this._setAriaExpanded([trigger2], false);
      }
      this._isTransitioning = true;
      const complete = () => {
        this._isTransitioning = false;
        EventHandler.trigger(this._element, EVENT_HIDDEN);
      };
      await this._queueCallback(complete, this._element, this._isAnimated());
    }
    _isShown(element = this._element) {
      return element.classList.contains(CLASS_NAME_SHOW);
    }
    _isAnimated() {
      return getTransitionDurationFromElement(this._element) > 0;
    }
    _sharesTrigger(element) {
      return this._triggerArray.some((trigger2) => SelectorEngine.getMultipleElementsFromSelector(trigger2).includes(element));
    }
    _configAfterMerge(config) {
      config.parent = getElement(config.parent);
      return config;
    }
    _initializeChildren() {
      if (!this._config.parent) return;
      const children = this._getFirstLevelChildren(SELECTOR_DATA_TOGGLE);
      for (const element of children) {
        const selected = SelectorEngine.getElementFromSelector(element);
        if (selected) this._setAriaExpanded([element], this._isShown(selected));
      }
    }
    _getFirstLevelChildren(selector) {
      const children = SelectorEngine.find(CLASS_NAME_DEEPER_CHILDREN, this._config.parent);
      return SelectorEngine.find(selector, this._config.parent).filter((element) => !children.includes(element));
    }
    _setAriaExpanded(triggerArray, isOpen) {
      if (!triggerArray.length) return;
      for (const element of triggerArray) setAriaAttribute(element, "aria-expanded", isOpen);
    }
  };
  EventHandler.on(document, EVENT_CLICK_DATA_API2, SELECTOR_DATA_TOGGLE, function(event) {
    if (event.target.tagName === "A" || event.delegateTarget && event.delegateTarget.tagName === "A") event.preventDefault();
    for (const element of SelectorEngine.getMultipleElementsFromSelector(this)) Collapse.getOrCreateInstance(element).toggle();
  });
  var getCollapseTrigger = (collapseEl) => {
    for (const trigger2 of SelectorEngine.find(SELECTOR_DATA_TOGGLE)) if (SelectorEngine.getMultipleElementsFromSelector(trigger2).includes(collapseEl)) return trigger2;
    return null;
  };
  enableHashTarget(`${EVENT_KEY2}${DATA_API_KEY2}`, {
    matches: (element) => element.classList.contains(CLASS_NAME_COLLAPSE),
    getAnchor: getCollapseTrigger,
    async open(element, done) {
      if (element.classList.contains(CLASS_NAME_SHOW)) {
        done();
        return;
      }
      await Collapse.getOrCreateInstance(element).show();
      if (element.classList.contains(CLASS_NAME_SHOW)) done();
    }
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/@floating-ui/utils/dist/floating-ui.utils.mjs
  var min = Math.min;
  var max = Math.max;
  var round = Math.round;
  var floor = Math.floor;
  var createCoords = (v) => ({
    x: v,
    y: v
  });
  var oppositeSideMap = {
    left: "right",
    right: "left",
    bottom: "top",
    top: "bottom"
  };
  function clamp(start, value, end) {
    return max(start, min(value, end));
  }
  function evaluate(value, param) {
    return typeof value === "function" ? value(param) : value;
  }
  function getSide(placement) {
    return placement.split("-")[0];
  }
  function getAlignment(placement) {
    return placement.split("-")[1];
  }
  function getOppositeAxis(axis) {
    return axis === "x" ? "y" : "x";
  }
  function getAxisLength(axis) {
    return axis === "y" ? "height" : "width";
  }
  function getSideAxis(placement) {
    const firstChar = placement[0];
    return firstChar === "t" || firstChar === "b" ? "y" : "x";
  }
  function getAlignmentAxis(placement) {
    return getOppositeAxis(getSideAxis(placement));
  }
  function getAlignmentSides(placement, rects, rtl) {
    if (rtl === void 0) {
      rtl = false;
    }
    const alignment = getAlignment(placement);
    const alignmentAxis = getAlignmentAxis(placement);
    const length = getAxisLength(alignmentAxis);
    let mainAlignmentSide = alignmentAxis === "x" ? alignment === (rtl ? "end" : "start") ? "right" : "left" : alignment === "start" ? "bottom" : "top";
    if (rects.reference[length] > rects.floating[length]) {
      mainAlignmentSide = getOppositePlacement(mainAlignmentSide);
    }
    return [mainAlignmentSide, getOppositePlacement(mainAlignmentSide)];
  }
  function getExpandedPlacements(placement) {
    const oppositePlacement = getOppositePlacement(placement);
    return [getOppositeAlignmentPlacement(placement), oppositePlacement, getOppositeAlignmentPlacement(oppositePlacement)];
  }
  function getOppositeAlignmentPlacement(placement) {
    return placement.includes("start") ? placement.replace("start", "end") : placement.replace("end", "start");
  }
  function getSideList(placement, isStart, rtl) {
    if (getSideAxis(placement) === "y") {
      return isStart !== !!rtl ? ["left", "right"] : ["right", "left"];
    }
    return isStart ? ["top", "bottom"] : ["bottom", "top"];
  }
  function getOppositeAxisPlacements(placement, flipAlignment, direction, rtl) {
    const alignment = getAlignment(placement);
    let list = getSideList(placement, direction === "start", rtl);
    if (alignment) {
      list = list.map((side) => side + "-" + alignment);
      if (flipAlignment) {
        list = list.concat(list.map(getOppositeAlignmentPlacement));
      }
    }
    return list;
  }
  function getOppositePlacement(placement) {
    const side = getSide(placement);
    return oppositeSideMap[side] + placement.slice(side.length);
  }
  function expandPaddingObject(padding) {
    var _padding$top, _padding$right, _padding$bottom, _padding$left;
    return {
      top: (_padding$top = padding.top) != null ? _padding$top : 0,
      right: (_padding$right = padding.right) != null ? _padding$right : 0,
      bottom: (_padding$bottom = padding.bottom) != null ? _padding$bottom : 0,
      left: (_padding$left = padding.left) != null ? _padding$left : 0
    };
  }
  function getPaddingObject(padding) {
    return typeof padding !== "number" ? expandPaddingObject(padding) : {
      top: padding,
      right: padding,
      bottom: padding,
      left: padding
    };
  }
  function rectToClientRect(rect) {
    const {
      x,
      y,
      width,
      height
    } = rect;
    return {
      width,
      height,
      top: y,
      left: x,
      right: x + width,
      bottom: y + height,
      x,
      y
    };
  }

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/@floating-ui/core/dist/floating-ui.core.mjs
  function computeCoordsFromPlacement(_ref, placement, rtl) {
    let {
      reference,
      floating
    } = _ref;
    const sideAxis = getSideAxis(placement);
    const alignmentAxis = getAlignmentAxis(placement);
    const sideLength = getAxisLength(sideAxis);
    const alignLength = getAxisLength(alignmentAxis);
    const side = getSide(placement);
    const alignment = getAlignment(placement);
    const commonAlign = reference[alignLength] / 2 - floating[alignLength] / 2;
    return {
      [sideAxis]: side === "top" || side === "left" ? reference[sideAxis] - floating[sideLength] : reference[sideAxis] + reference[sideLength],
      [alignmentAxis]: reference[alignmentAxis] + reference[alignLength] / 2 - floating[alignLength] / 2 + (alignment ? commonAlign * (alignment === "end" ? 1 : -1) * (rtl && sideAxis === "y" ? -1 : 1) : 0)
    };
  }
  async function detectOverflow(state, options) {
    var _await$platform$isEle;
    if (options === void 0) {
      options = {};
    }
    const {
      x,
      y,
      platform: platform2,
      rects,
      elements,
      strategy
    } = state;
    const {
      boundary = "clippingAncestors",
      rootBoundary = "viewport",
      elementContext = "floating",
      altBoundary = false,
      padding = 0
    } = evaluate(options, state);
    const paddingObject = getPaddingObject(padding);
    const altContext = elementContext === "floating" ? "reference" : "floating";
    const element = elements[altBoundary ? altContext : elementContext];
    const clippingClientRect = rectToClientRect(await platform2.getClippingRect({
      element: ((_await$platform$isEle = await (platform2.isElement == null ? void 0 : platform2.isElement(element))) != null ? _await$platform$isEle : true) ? element : element.contextElement || await (platform2.getDocumentElement == null ? void 0 : platform2.getDocumentElement(elements.floating)),
      boundary,
      rootBoundary,
      strategy
    }));
    const rect = elementContext === "floating" ? {
      x,
      y,
      width: rects.floating.width,
      height: rects.floating.height
    } : rects.reference;
    const offsetParent = await (platform2.getOffsetParent == null ? void 0 : platform2.getOffsetParent(elements.floating));
    const elementClientRect = rectToClientRect(platform2.convertOffsetParentRelativeRectToViewportRelativeRect ? await platform2.convertOffsetParentRelativeRectToViewportRelativeRect({
      elements,
      rect,
      offsetParent,
      strategy
    }) : rect);
    const scaleX = rect.width ? elementClientRect.width / rect.width : 0;
    const scaleY = rect.height ? elementClientRect.height / rect.height : 0;
    const offsetScale = await (platform2.isElement == null ? void 0 : platform2.isElement(offsetParent)) && await (platform2.getScale == null ? void 0 : platform2.getScale(offsetParent)) || {
      x: scaleX || scaleY || 1,
      y: scaleY || scaleX || 1
    };
    return {
      top: (clippingClientRect.top - elementClientRect.top + paddingObject.top) / offsetScale.y,
      bottom: (elementClientRect.bottom - clippingClientRect.bottom + paddingObject.bottom) / offsetScale.y,
      left: (clippingClientRect.left - elementClientRect.left + paddingObject.left) / offsetScale.x,
      right: (elementClientRect.right - clippingClientRect.right + paddingObject.right) / offsetScale.x
    };
  }
  var MAX_RESET_COUNT = 50;
  var computePosition = async (reference, floating, config) => {
    const {
      placement = "bottom",
      strategy = "absolute",
      middleware = [],
      platform: platform2
    } = config;
    const platformWithDetectOverflow = platform2.detectOverflow ? platform2 : {
      ...platform2,
      detectOverflow
    };
    const rtl = await (platform2.isRTL == null ? void 0 : platform2.isRTL(floating));
    let rects = await platform2.getElementRects({
      reference,
      floating,
      strategy
    });
    let {
      x,
      y
    } = computeCoordsFromPlacement(rects, placement, rtl);
    let statefulPlacement = placement;
    let resetCount = 0;
    const middlewareData = {};
    for (let i = 0; i < middleware.length; i++) {
      const currentMiddleware = middleware[i];
      if (!currentMiddleware) {
        continue;
      }
      const {
        name,
        fn
      } = currentMiddleware;
      const {
        x: nextX,
        y: nextY,
        data,
        reset
      } = await fn({
        x,
        y,
        initialPlacement: placement,
        placement: statefulPlacement,
        strategy,
        middlewareData,
        rects,
        platform: platformWithDetectOverflow,
        elements: {
          reference,
          floating
        }
      });
      x = nextX != null ? nextX : x;
      y = nextY != null ? nextY : y;
      middlewareData[name] = {
        ...middlewareData[name],
        ...data
      };
      if (reset && resetCount < MAX_RESET_COUNT) {
        resetCount++;
        if (typeof reset === "object") {
          if (reset.placement) {
            statefulPlacement = reset.placement;
          }
          if (reset.rects) {
            rects = reset.rects === true ? await platform2.getElementRects({
              reference,
              floating,
              strategy
            }) : reset.rects;
          }
          ({
            x,
            y
          } = computeCoordsFromPlacement(rects, statefulPlacement, rtl));
        }
        i = -1;
      }
    }
    return {
      x,
      y,
      placement: statefulPlacement,
      strategy,
      middlewareData
    };
  };
  var arrow = (options) => ({
    name: "arrow",
    options,
    async fn(state) {
      const {
        placement,
        rects,
        platform: platform2,
        elements,
        middlewareData
      } = state;
      const {
        element,
        padding = 0
      } = evaluate(options, state) || {};
      if (element == null) {
        return {};
      }
      const paddingObject = getPaddingObject(padding);
      const axis = getAlignmentAxis(placement);
      const length = getAxisLength(axis);
      const arrowDimensions = await platform2.getDimensions(element);
      const isYAxis = axis === "y";
      const minProp = isYAxis ? "top" : "left";
      const maxProp = isYAxis ? "bottom" : "right";
      const clientProp = isYAxis ? "clientHeight" : "clientWidth";
      const endDiff = rects.reference[length] + rects.reference[axis] - state[axis] - rects.floating[length];
      const startDiff = state[axis] - rects.reference[axis];
      const arrowOffsetParent = await (platform2.getOffsetParent == null ? void 0 : platform2.getOffsetParent(element));
      let clientSize = arrowOffsetParent ? arrowOffsetParent[clientProp] : 0;
      if (!clientSize || !await (platform2.isElement == null ? void 0 : platform2.isElement(arrowOffsetParent))) {
        clientSize = elements.floating[clientProp] || rects.floating[length];
      }
      const centerToReference = endDiff / 2 - startDiff / 2;
      const largestPossiblePadding = clientSize / 2 - arrowDimensions[length] / 2 - 1;
      const minPadding = min(paddingObject[minProp], largestPossiblePadding);
      const maxPadding = min(paddingObject[maxProp], largestPossiblePadding);
      const max2 = clientSize - arrowDimensions[length] - maxPadding;
      const center = clientSize / 2 - arrowDimensions[length] / 2 + centerToReference;
      const offset3 = clamp(minPadding, center, max2);
      const shouldAddOffset = !middlewareData.arrow && getAlignment(placement) != null && center !== offset3 && rects.reference[length] / 2 - (center < minPadding ? minPadding : maxPadding) - arrowDimensions[length] / 2 < 0;
      const alignmentOffset = shouldAddOffset ? center < minPadding ? center - minPadding : center - max2 : 0;
      return {
        [axis]: state[axis] + alignmentOffset,
        data: {
          [axis]: offset3,
          centerOffset: center - offset3 - alignmentOffset,
          ...shouldAddOffset && {
            alignmentOffset
          }
        },
        reset: shouldAddOffset
      };
    }
  });
  var flip = function(options) {
    if (options === void 0) {
      options = {};
    }
    return {
      name: "flip",
      options,
      async fn(state) {
        var _middlewareData$arrow, _middlewareData$flip;
        const {
          placement,
          middlewareData,
          rects,
          initialPlacement,
          platform: platform2,
          elements
        } = state;
        const {
          mainAxis: checkMainAxis = true,
          crossAxis: checkCrossAxis = true,
          fallbackPlacements: specifiedFallbackPlacements,
          fallbackStrategy = "bestFit",
          fallbackAxisSideDirection = "none",
          flipAlignment = true,
          ...detectOverflowOptions
        } = evaluate(options, state);
        if ((_middlewareData$arrow = middlewareData.arrow) != null && _middlewareData$arrow.alignmentOffset) {
          return {};
        }
        const side = getSide(placement);
        const initialSideAxis = getSideAxis(initialPlacement);
        const isBasePlacement = getSide(initialPlacement) === initialPlacement;
        const rtl = await (platform2.isRTL == null ? void 0 : platform2.isRTL(elements.floating));
        const fallbackPlacements = specifiedFallbackPlacements || (isBasePlacement || !flipAlignment ? [getOppositePlacement(initialPlacement)] : getExpandedPlacements(initialPlacement));
        const hasFallbackAxisSideDirection = fallbackAxisSideDirection !== "none";
        if (!specifiedFallbackPlacements && hasFallbackAxisSideDirection) {
          fallbackPlacements.push(...getOppositeAxisPlacements(initialPlacement, flipAlignment, fallbackAxisSideDirection, rtl));
        }
        const placements2 = [initialPlacement, ...fallbackPlacements];
        const overflow = await platform2.detectOverflow(state, detectOverflowOptions);
        const overflows = [];
        let overflowsData = ((_middlewareData$flip = middlewareData.flip) == null ? void 0 : _middlewareData$flip.overflows) || [];
        if (checkMainAxis) {
          overflows.push(overflow[side]);
        }
        if (checkCrossAxis) {
          const sides2 = getAlignmentSides(placement, rects, rtl);
          overflows.push(overflow[sides2[0]], overflow[sides2[1]]);
        }
        overflowsData = [...overflowsData, {
          placement,
          overflows
        }];
        if (!overflows.every((side2) => side2 <= 0)) {
          var _middlewareData$flip2, _overflowsData$filter;
          const nextIndex = (((_middlewareData$flip2 = middlewareData.flip) == null ? void 0 : _middlewareData$flip2.index) || 0) + 1;
          const nextPlacement = placements2[nextIndex];
          if (nextPlacement) {
            const ignoreCrossAxisOverflow = checkCrossAxis === "alignment" ? initialSideAxis !== getSideAxis(nextPlacement) : false;
            if (!ignoreCrossAxisOverflow || // We leave the current main axis only if every placement on that axis
            // overflows the main axis.
            overflowsData.every((d) => getSideAxis(d.placement) === initialSideAxis ? d.overflows[0] > 0 : true)) {
              return {
                data: {
                  index: nextIndex,
                  overflows: overflowsData
                },
                reset: {
                  placement: nextPlacement
                }
              };
            }
          }
          let resetPlacement = (_overflowsData$filter = overflowsData.filter((d) => d.overflows[0] <= 0).sort((a, b) => a.overflows[1] - b.overflows[1])[0]) == null ? void 0 : _overflowsData$filter.placement;
          if (!resetPlacement) {
            if (fallbackStrategy === "bestFit") {
              var _overflowsData$filter2;
              resetPlacement = (_overflowsData$filter2 = overflowsData.filter((d) => {
                const currentSideAxis = getSideAxis(d.placement);
                return !hasFallbackAxisSideDirection || currentSideAxis === initialSideAxis || // Create a bias to the `y` side axis due to horizontal
                // reading directions favoring greater width.
                currentSideAxis === "y";
              }).map((d) => [d.placement, d.overflows.reduce((acc, overflow2) => acc + (overflow2 > 0 ? overflow2 : 0), 0)]).sort((a, b) => a[1] - b[1])[0]) == null ? void 0 : _overflowsData$filter2[0];
            } else if (fallbackStrategy === "initialPlacement") {
              resetPlacement = initialPlacement;
            }
          }
          if (placement !== resetPlacement) {
            return {
              reset: {
                placement: resetPlacement
              }
            };
          }
        }
        return {};
      }
    };
  };
  var originSides = /* @__PURE__ */ new Set(["left", "top"]);
  async function convertValueToCoords(state, options) {
    const {
      placement,
      platform: platform2,
      elements
    } = state;
    const rtl = await (platform2.isRTL == null ? void 0 : platform2.isRTL(elements.floating));
    const side = getSide(placement);
    const alignment = getAlignment(placement);
    const isVertical = getSideAxis(placement) === "y";
    const mainAxisMulti = originSides.has(side) ? -1 : 1;
    const crossAxisMulti = rtl && isVertical ? -1 : 1;
    const rawValue = evaluate(options, state);
    let mainAxis;
    let crossAxis = 0;
    let alignmentAxis;
    if (typeof rawValue === "number") {
      mainAxis = rawValue;
    } else {
      mainAxis = rawValue.mainAxis || 0;
      crossAxis = rawValue.crossAxis || 0;
      alignmentAxis = rawValue.alignmentAxis;
    }
    if (alignment && typeof alignmentAxis === "number") {
      crossAxis = alignment === "end" ? alignmentAxis * -1 : alignmentAxis;
    }
    return isVertical ? {
      x: crossAxis * crossAxisMulti,
      y: mainAxis * mainAxisMulti
    } : {
      x: mainAxis * mainAxisMulti,
      y: crossAxis * crossAxisMulti
    };
  }
  var offset = function(options) {
    if (options === void 0) {
      options = 0;
    }
    return {
      name: "offset",
      options,
      async fn(state) {
        var _middlewareData$offse, _middlewareData$arrow;
        const {
          x,
          y,
          placement,
          middlewareData
        } = state;
        const diffCoords = await convertValueToCoords(state, options);
        if (placement === ((_middlewareData$offse = middlewareData.offset) == null ? void 0 : _middlewareData$offse.placement) && (_middlewareData$arrow = middlewareData.arrow) != null && _middlewareData$arrow.alignmentOffset) {
          return {};
        }
        return {
          x: x + diffCoords.x,
          y: y + diffCoords.y,
          data: {
            ...diffCoords,
            placement
          }
        };
      }
    };
  };
  var shift = function(options) {
    if (options === void 0) {
      options = {};
    }
    return {
      name: "shift",
      options,
      async fn(state) {
        const {
          x,
          y,
          placement,
          platform: platform2
        } = state;
        const {
          mainAxis: checkMainAxis = true,
          crossAxis: checkCrossAxis = false,
          limiter = {
            fn: (_ref) => {
              let {
                x: x2,
                y: y2
              } = _ref;
              return {
                x: x2,
                y: y2
              };
            }
          },
          ...detectOverflowOptions
        } = evaluate(options, state);
        const overflow = await platform2.detectOverflow(state, detectOverflowOptions);
        const crossAxis = getSideAxis(placement);
        const mainAxis = getOppositeAxis(crossAxis);
        let mainAxisCoord = state[mainAxis];
        let crossAxisCoord = state[crossAxis];
        const clampCoord = (axis, coord) => clamp(coord + overflow[axis === "y" ? "top" : "left"], coord, coord - overflow[axis === "y" ? "bottom" : "right"]);
        if (checkMainAxis) {
          mainAxisCoord = clampCoord(mainAxis, mainAxisCoord);
        }
        if (checkCrossAxis) {
          crossAxisCoord = clampCoord(crossAxis, crossAxisCoord);
        }
        const limitedCoords = limiter.fn({
          ...state,
          [mainAxis]: mainAxisCoord,
          [crossAxis]: crossAxisCoord
        });
        return {
          ...limitedCoords,
          data: {
            x: limitedCoords.x - x,
            y: limitedCoords.y - y,
            enabled: {
              [mainAxis]: checkMainAxis,
              [crossAxis]: checkCrossAxis
            }
          }
        };
      }
    };
  };
  var size = function(options) {
    if (options === void 0) {
      options = {};
    }
    return {
      name: "size",
      options,
      async fn(state) {
        const {
          placement,
          rects,
          platform: platform2,
          elements
        } = state;
        const {
          apply = () => {
          },
          ...detectOverflowOptions
        } = evaluate(options, state);
        const overflow = await platform2.detectOverflow(state, detectOverflowOptions);
        const side = getSide(placement);
        const alignment = getAlignment(placement);
        const isYAxis = getSideAxis(placement) === "y";
        const {
          width,
          height
        } = rects.floating;
        let heightSide;
        let widthSide;
        if (isYAxis) {
          heightSide = side;
          widthSide = alignment === (await (platform2.isRTL == null ? void 0 : platform2.isRTL(elements.floating)) ? "start" : "end") ? "left" : "right";
        } else {
          widthSide = side;
          heightSide = alignment === "end" ? "top" : "bottom";
        }
        const maximumClippingHeight = height - overflow.top - overflow.bottom;
        const maximumClippingWidth = width - overflow.left - overflow.right;
        const overflowAvailableHeight = min(height - overflow[heightSide], maximumClippingHeight);
        const overflowAvailableWidth = min(width - overflow[widthSide], maximumClippingWidth);
        const shiftData = state.middlewareData.shift;
        const noShift = !shiftData;
        let availableHeight = overflowAvailableHeight;
        let availableWidth = overflowAvailableWidth;
        if (shiftData != null && shiftData.enabled.x) {
          availableWidth = maximumClippingWidth;
        }
        if (shiftData != null && shiftData.enabled.y) {
          availableHeight = maximumClippingHeight;
        }
        if (noShift && !alignment) {
          if (isYAxis) {
            availableWidth = width - 2 * max(overflow.left, overflow.right);
          } else {
            availableHeight = height - 2 * max(overflow.top, overflow.bottom);
          }
        }
        await apply({
          ...state,
          availableWidth,
          availableHeight
        });
        const nextDimensions = await platform2.getDimensions(elements.floating);
        if (width !== nextDimensions.width || height !== nextDimensions.height) {
          return {
            reset: {
              rects: true
            }
          };
        }
        return {};
      }
    };
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/@floating-ui/utils/dist/floating-ui.utils.dom.mjs
  function hasWindow() {
    return typeof window !== "undefined";
  }
  function getNodeName(node) {
    if (isNode(node)) {
      return (node.nodeName || "").toLowerCase();
    }
    return "#document";
  }
  function getWindow(node) {
    var _node$ownerDocument;
    return (node == null || (_node$ownerDocument = node.ownerDocument) == null ? void 0 : _node$ownerDocument.defaultView) || window;
  }
  function getDocumentElement(node) {
    var _ref;
    return (_ref = (isNode(node) ? node.ownerDocument : node.document) || window.document) == null ? void 0 : _ref.documentElement;
  }
  function isNode(value) {
    if (!hasWindow()) {
      return false;
    }
    return value instanceof Node || value instanceof getWindow(value).Node;
  }
  function isElement2(value) {
    if (!hasWindow()) {
      return false;
    }
    return value instanceof Element || value instanceof getWindow(value).Element;
  }
  function isHTMLElement(value) {
    if (!hasWindow()) {
      return false;
    }
    return value instanceof HTMLElement || value instanceof getWindow(value).HTMLElement;
  }
  function isShadowRoot(value) {
    if (!hasWindow() || typeof ShadowRoot === "undefined") {
      return false;
    }
    return value instanceof ShadowRoot || value instanceof getWindow(value).ShadowRoot;
  }
  function isOverflowElement(element) {
    const {
      overflow,
      overflowX,
      overflowY,
      display
    } = getComputedStyle2(element);
    return /auto|scroll|overlay|hidden|clip/.test(overflow + overflowY + overflowX) && display !== "inline" && display !== "contents";
  }
  function isTableElement(element) {
    return /^(table|td|th)$/.test(getNodeName(element));
  }
  var topLayerSelectors = [":popover-open", ":modal"];
  function isTopLayer(element) {
    if (typeof element.matches !== "function") {
      return false;
    }
    for (let i = 0; i < topLayerSelectors.length; ) {
      try {
        if (element.matches(topLayerSelectors[i])) {
          return true;
        }
        i++;
      } catch (_e) {
        topLayerSelectors.splice(i, 1);
      }
    }
    return false;
  }
  var willChangeRe = /transform|translate|scale|rotate|perspective|filter/;
  var containRe = /paint|layout|strict|content/;
  var isNotNone = (value) => !!value && value !== "none";
  var isWebKitValue;
  function isContainingBlock(elementOrCss) {
    const css = isElement2(elementOrCss) ? getComputedStyle2(elementOrCss) : elementOrCss;
    return isNotNone(css.transform) || isNotNone(css.translate) || isNotNone(css.scale) || isNotNone(css.rotate) || isNotNone(css.perspective) || !isWebKit() && (isNotNone(css.backdropFilter) || isNotNone(css.filter)) || willChangeRe.test(css.willChange || "") || containRe.test(css.contain || "");
  }
  function getContainingBlock(element) {
    let currentNode = getParentNode(element);
    while (isHTMLElement(currentNode) && !isLastTraversableNode(currentNode)) {
      if (isContainingBlock(currentNode)) {
        return currentNode;
      } else if (isTopLayer(currentNode)) {
        return null;
      }
      currentNode = getParentNode(currentNode);
    }
    return null;
  }
  function isWebKit() {
    if (isWebKitValue == null) {
      isWebKitValue = typeof CSS !== "undefined" && CSS.supports && CSS.supports("-webkit-backdrop-filter", "none");
    }
    return isWebKitValue;
  }
  function isLastTraversableNode(node) {
    return /^(html|body|#document)$/.test(getNodeName(node));
  }
  function getComputedStyle2(element) {
    return getWindow(element).getComputedStyle(element);
  }
  function getNodeScroll(element) {
    if (isElement2(element)) {
      return {
        scrollLeft: element.scrollLeft,
        scrollTop: element.scrollTop
      };
    }
    return {
      scrollLeft: element.scrollX,
      scrollTop: element.scrollY
    };
  }
  function getParentNode(node) {
    if (getNodeName(node) === "html") {
      return node;
    }
    const result = (
      // Step into the shadow DOM of the parent of a slotted node.
      node.assignedSlot || // DOM Element detected.
      node.parentNode || // ShadowRoot detected.
      isShadowRoot(node) && node.host || // Fallback.
      getDocumentElement(node)
    );
    return isShadowRoot(result) ? result.host : result;
  }
  function getNearestOverflowAncestor(node) {
    const parentNode = getParentNode(node);
    if (isLastTraversableNode(parentNode)) {
      return (node.ownerDocument || node).body || getDocumentElement(node);
    }
    if (isHTMLElement(parentNode) && isOverflowElement(parentNode)) {
      return parentNode;
    }
    return getNearestOverflowAncestor(parentNode);
  }
  function getOverflowAncestors(node, list, traverseIframes) {
    var _node$ownerDocument2;
    if (list === void 0) {
      list = [];
    }
    if (traverseIframes === void 0) {
      traverseIframes = true;
    }
    const scrollableAncestor = getNearestOverflowAncestor(node);
    const isBody = scrollableAncestor === ((_node$ownerDocument2 = node.ownerDocument) == null ? void 0 : _node$ownerDocument2.body) || scrollableAncestor === getDocumentElement(node);
    const win = getWindow(scrollableAncestor);
    if (isBody) {
      const frameElement = getFrameElement(win);
      return list.concat(
        win,
        win.visualViewport || [],
        // A template content document has neither a body nor a document element.
        scrollableAncestor && isOverflowElement(scrollableAncestor) ? scrollableAncestor : [],
        frameElement && traverseIframes ? getOverflowAncestors(frameElement) : []
      );
    } else {
      return list.concat(scrollableAncestor, getOverflowAncestors(scrollableAncestor, [], traverseIframes));
    }
  }
  function getFrameElement(win) {
    return win.parent && Object.getPrototypeOf(win.parent) ? win.frameElement : null;
  }

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/@floating-ui/dom/dist/floating-ui.dom.mjs
  function getCssDimensions(element) {
    const css = getComputedStyle2(element);
    let width = parseFloat(css.width) || 0;
    let height = parseFloat(css.height) || 0;
    const hasOffset = isHTMLElement(element);
    const offsetWidth = hasOffset ? element.offsetWidth : width;
    const offsetHeight = hasOffset ? element.offsetHeight : height;
    const shouldFallback = round(width) !== offsetWidth || round(height) !== offsetHeight;
    if (shouldFallback) {
      width = offsetWidth;
      height = offsetHeight;
    }
    return {
      width,
      height,
      $: shouldFallback
    };
  }
  function unwrapElement(element) {
    return !isElement2(element) ? element.contextElement : element;
  }
  function getScale(element) {
    const domElement = unwrapElement(element);
    if (!isHTMLElement(domElement)) {
      return createCoords(1);
    }
    const rect = domElement.getBoundingClientRect();
    const {
      width,
      height,
      $
    } = getCssDimensions(domElement);
    const x = ($ ? round(rect.width) : rect.width) / width;
    const y = ($ ? round(rect.height) : rect.height) / height;
    return {
      x: x && Number.isFinite(x) ? x : 1,
      y: y && Number.isFinite(y) ? y : 1
    };
  }
  var noOffsets = /* @__PURE__ */ createCoords(0);
  function getVisualOffsets(element) {
    const win = getWindow(element);
    if (!isWebKit() || !win.visualViewport) {
      return noOffsets;
    }
    return {
      x: win.visualViewport.offsetLeft,
      y: win.visualViewport.offsetTop
    };
  }
  function shouldAddVisualOffsets(element, isFixed, floatingOffsetParent) {
    if (isFixed === void 0) {
      isFixed = false;
    }
    return !!floatingOffsetParent && isFixed && floatingOffsetParent === getWindow(element);
  }
  function getBoundingClientRect(element, includeScale, isFixedStrategy, offsetParent) {
    if (includeScale === void 0) {
      includeScale = false;
    }
    if (isFixedStrategy === void 0) {
      isFixedStrategy = false;
    }
    const clientRect = element.getBoundingClientRect();
    const domElement = unwrapElement(element);
    const scale = includeScale && (!offsetParent || isElement2(offsetParent)) ? getScale(offsetParent || element) : createCoords(1);
    const visualOffsets = shouldAddVisualOffsets(domElement, isFixedStrategy, offsetParent) ? getVisualOffsets(domElement) : createCoords(0);
    let x = (clientRect.left + visualOffsets.x) / scale.x;
    let y = (clientRect.top + visualOffsets.y) / scale.y;
    let width = clientRect.width / scale.x;
    let height = clientRect.height / scale.y;
    if (domElement && offsetParent) {
      const win = getWindow(domElement);
      const offsetWin = isElement2(offsetParent) ? getWindow(offsetParent) : offsetParent;
      let currentWin = win;
      let currentIFrame = getFrameElement(currentWin);
      while (currentIFrame && offsetWin !== currentWin) {
        const iframeScale = getScale(currentIFrame);
        const iframeRect = currentIFrame.getBoundingClientRect();
        const css = getComputedStyle2(currentIFrame);
        const left = iframeRect.left + (currentIFrame.clientLeft + parseFloat(css.paddingLeft)) * iframeScale.x;
        const top = iframeRect.top + (currentIFrame.clientTop + parseFloat(css.paddingTop)) * iframeScale.y;
        x *= iframeScale.x;
        y *= iframeScale.y;
        width *= iframeScale.x;
        height *= iframeScale.y;
        x += left;
        y += top;
        currentWin = getWindow(currentIFrame);
        currentIFrame = getFrameElement(currentWin);
      }
    }
    return rectToClientRect({
      width,
      height,
      x,
      y
    });
  }
  function getCurrentCSSZoom(element) {
    return element.currentCSSZoom || 1;
  }
  function getWindowScrollBarX(html, rect) {
    if (rect === void 0) {
      rect = html.getBoundingClientRect();
    }
    return rect.left + html.scrollLeft;
  }
  function getHTMLOffset(documentElement, scroll) {
    const htmlRect = documentElement.getBoundingClientRect();
    const x = htmlRect.left + scroll.scrollLeft - getWindowScrollBarX(documentElement, htmlRect);
    const y = htmlRect.top + scroll.scrollTop;
    return {
      x,
      y
    };
  }
  function convertOffsetParentRelativeRectToViewportRelativeRect(_ref) {
    let {
      elements,
      rect,
      offsetParent,
      strategy
    } = _ref;
    const isFixed = strategy === "fixed";
    const documentElement = getDocumentElement(offsetParent);
    if (offsetParent === documentElement) {
      return rect;
    }
    let scroll = {
      scrollLeft: 0,
      scrollTop: 0
    };
    let scale = createCoords(1);
    let offsetX = 0;
    let offsetY = 0;
    const isOffsetParentAnHTMLElement = isHTMLElement(offsetParent);
    if (isOffsetParentAnHTMLElement || !isFixed) {
      if (getNodeName(offsetParent) !== "body" || isOverflowElement(documentElement)) {
        scroll = getNodeScroll(offsetParent);
      }
      if (isOffsetParentAnHTMLElement) {
        const offsetRect = getBoundingClientRect(offsetParent);
        scale = getScale(offsetParent);
        offsetX = offsetRect.x + offsetParent.clientLeft * scale.x;
        offsetY = offsetRect.y + offsetParent.clientTop * scale.y;
      }
    }
    const htmlOffset = !isOffsetParentAnHTMLElement && !isFixed ? getHTMLOffset(documentElement, scroll) : createCoords(0);
    if (!isElement2(offsetParent) && elements) {
      scale = createCoords(getCurrentCSSZoom(elements.floating));
    }
    return {
      width: rect.width * scale.x,
      height: rect.height * scale.y,
      x: rect.x * scale.x - scroll.scrollLeft * (isOffsetParentAnHTMLElement ? scale.x : 1) + offsetX + htmlOffset.x,
      y: rect.y * scale.y - scroll.scrollTop * (isOffsetParentAnHTMLElement ? scale.y : 1) + offsetY + htmlOffset.y
    };
  }
  function getClientRects(element) {
    return element.getClientRects ? Array.from(element.getClientRects()) : [];
  }
  function getDocumentRect(html) {
    const scroll = getNodeScroll(html);
    const body = html.ownerDocument.body || html;
    const width = max(html.scrollWidth, html.clientWidth, body.scrollWidth, body.clientWidth);
    const height = max(html.scrollHeight, html.clientHeight, body.scrollHeight, body.clientHeight);
    let x = -scroll.scrollLeft + getWindowScrollBarX(html);
    const y = -scroll.scrollTop;
    if (getComputedStyle2(body).direction === "rtl") {
      x += max(html.clientWidth, body.clientWidth) - width;
    }
    return {
      width,
      height,
      x,
      y
    };
  }
  var SCROLLBAR_MAX = 25;
  function getViewportRect(element, strategy, rootBoundary) {
    if (rootBoundary === void 0) {
      rootBoundary = "viewport";
    }
    const isLayoutViewport = rootBoundary === "layoutViewport";
    const win = getWindow(element);
    const html = getDocumentElement(element);
    const visualViewport = win.visualViewport;
    let width = html.clientWidth;
    let height = html.clientHeight;
    let x = 0;
    let y = 0;
    if (visualViewport) {
      const layoutRelativeClientCoords = !isWebKit() || strategy === "fixed";
      if (isLayoutViewport) {
        if (!layoutRelativeClientCoords) {
          x = -visualViewport.offsetLeft;
          y = -visualViewport.offsetTop;
        }
      } else {
        width = visualViewport.width;
        height = visualViewport.height;
        if (layoutRelativeClientCoords) {
          x = visualViewport.offsetLeft;
          y = visualViewport.offsetTop;
        }
      }
    }
    const htmlRect = html.getBoundingClientRect();
    const windowScrollbarX = getWindowScrollBarX(html, htmlRect);
    const reservedWidth = win.document.compatMode === "BackCompat" ? width - html.clientWidth : html.clientWidth - html.offsetWidth * getCurrentCSSZoom(html);
    if (windowScrollbarX <= 0 && reservedWidth > 0 && reservedWidth / getCurrentCSSZoom(html.ownerDocument.body || html) <= SCROLLBAR_MAX) {
      const scrollbarGutter = getComputedStyle2(html).scrollbarGutter;
      if (scrollbarGutter && scrollbarGutter !== "auto") {
        width -= reservedWidth;
      }
    }
    return {
      width,
      height,
      x,
      y
    };
  }
  function getInnerBoundingClientRect(element, strategy) {
    const clientRect = getBoundingClientRect(element, true, strategy === "fixed");
    const top = clientRect.top + element.clientTop;
    const left = clientRect.left + element.clientLeft;
    const scale = getScale(element);
    const width = element.clientWidth * scale.x;
    const height = element.clientHeight * scale.y;
    const x = left * scale.x;
    const y = top * scale.y;
    return {
      width,
      height,
      x,
      y
    };
  }
  function getClientRectFromClippingAncestor(element, clippingAncestor, strategy) {
    let rect;
    if (clippingAncestor === "viewport" || clippingAncestor === "layoutViewport") {
      rect = getViewportRect(element, strategy, clippingAncestor);
    } else if (clippingAncestor === "document") {
      rect = getDocumentRect(getDocumentElement(element));
    } else if (isElement2(clippingAncestor)) {
      rect = getInnerBoundingClientRect(clippingAncestor, strategy);
    } else {
      const visualOffsets = getVisualOffsets(element);
      rect = {
        x: clippingAncestor.x - visualOffsets.x,
        y: clippingAncestor.y - visualOffsets.y,
        width: clippingAncestor.width,
        height: clippingAncestor.height
      };
    }
    return rectToClientRect(rect);
  }
  function getClippingElementAncestors(element, cache) {
    const cachedResult = cache.get(element);
    if (cachedResult) {
      return cachedResult;
    }
    let result = getOverflowAncestors(element, [], false).filter((el) => isElement2(el) && !isLastTraversableNode(el));
    let lastKeptComputedStyle = null;
    const elementIsFixed = getComputedStyle2(element).position === "fixed";
    let currentNode = elementIsFixed ? getParentNode(element) : element;
    while (isElement2(currentNode) && !isLastTraversableNode(currentNode)) {
      const computedStyle = getComputedStyle2(currentNode);
      const currentNodeIsContaining = isContainingBlock(currentNode);
      const lastPosition = lastKeptComputedStyle ? lastKeptComputedStyle.position : elementIsFixed ? "fixed" : "";
      const shouldDropCurrentNode = !currentNodeIsContaining && (lastPosition === "fixed" || lastPosition === "absolute" && computedStyle.position === "static");
      if (shouldDropCurrentNode) {
        result = result.filter((ancestor) => ancestor !== currentNode);
      } else {
        lastKeptComputedStyle = computedStyle;
      }
      if (isTopLayer(currentNode)) {
        const externalAncestors = getOverflowAncestors(currentNode, [], false);
        result = result.filter((ancestor) => !externalAncestors.includes(ancestor));
        break;
      }
      currentNode = getParentNode(currentNode);
    }
    cache.set(element, result);
    return result;
  }
  function getClippingRect(_ref) {
    let {
      element,
      boundary,
      rootBoundary,
      strategy
    } = _ref;
    const elementClippingAncestors = boundary === "clippingAncestors" ? isTopLayer(element) ? [] : getClippingElementAncestors(element, this._c) : [].concat(boundary);
    const clippingAncestors = [...elementClippingAncestors, rootBoundary];
    const firstRect = getClientRectFromClippingAncestor(element, clippingAncestors[0], strategy);
    let top = firstRect.top;
    let right = firstRect.right;
    let bottom = firstRect.bottom;
    let left = firstRect.left;
    for (let i = 1; i < clippingAncestors.length; i++) {
      const rect = getClientRectFromClippingAncestor(element, clippingAncestors[i], strategy);
      top = max(rect.top, top);
      right = min(rect.right, right);
      bottom = min(rect.bottom, bottom);
      left = max(rect.left, left);
    }
    return {
      width: right - left,
      height: bottom - top,
      x: left,
      y: top
    };
  }
  function getDimensions(element) {
    const {
      width,
      height
    } = getCssDimensions(element);
    return {
      width,
      height
    };
  }
  function getRectRelativeToOffsetParent(element, offsetParent, strategy, floating) {
    const isOffsetParentAnHTMLElement = isHTMLElement(offsetParent);
    const documentElement = getDocumentElement(offsetParent);
    const isFixed = strategy === "fixed";
    const rect = getBoundingClientRect(element, true, isFixed, offsetParent);
    let scroll = {
      scrollLeft: 0,
      scrollTop: 0
    };
    let offsetX = 0;
    let offsetY = 0;
    if (isOffsetParentAnHTMLElement || !isFixed) {
      if (getNodeName(offsetParent) !== "body" || isOverflowElement(documentElement)) {
        scroll = getNodeScroll(offsetParent);
      }
      if (isOffsetParentAnHTMLElement) {
        const offsetRect = getBoundingClientRect(offsetParent, true, isFixed, offsetParent);
        offsetX = offsetRect.x + offsetParent.clientLeft;
        offsetY = offsetRect.y + offsetParent.clientTop;
      }
    }
    if (!isOffsetParentAnHTMLElement) {
      offsetX = getWindowScrollBarX(documentElement);
    }
    const htmlOffset = !isOffsetParentAnHTMLElement && !isFixed ? getHTMLOffset(documentElement, scroll) : createCoords(0);
    const zoom = isElement2(offsetParent) ? 1 : getCurrentCSSZoom(floating);
    return {
      x: (rect.left + scroll.scrollLeft - offsetX - htmlOffset.x) / zoom,
      y: (rect.top + scroll.scrollTop - offsetY - htmlOffset.y) / zoom,
      width: rect.width / zoom,
      height: rect.height / zoom
    };
  }
  function isStaticPositioned(element) {
    return getComputedStyle2(element).position === "static";
  }
  function getTrueOffsetParent(element, polyfill) {
    if (!isHTMLElement(element) || getComputedStyle2(element).position === "fixed") {
      return null;
    }
    if (polyfill) {
      return polyfill(element);
    }
    let rawOffsetParent = element.offsetParent;
    if (getDocumentElement(element) === rawOffsetParent) {
      rawOffsetParent = rawOffsetParent.ownerDocument.body;
    }
    return rawOffsetParent;
  }
  function getOffsetParent(element, polyfill) {
    const win = getWindow(element);
    if (isTopLayer(element)) {
      return win;
    }
    if (!isHTMLElement(element)) {
      let svgOffsetParent = getParentNode(element);
      while (svgOffsetParent && !isLastTraversableNode(svgOffsetParent)) {
        if (isElement2(svgOffsetParent) && !isStaticPositioned(svgOffsetParent)) {
          return svgOffsetParent;
        }
        svgOffsetParent = getParentNode(svgOffsetParent);
      }
      return win;
    }
    let offsetParent = getTrueOffsetParent(element, polyfill);
    while (offsetParent && isTableElement(offsetParent) && isStaticPositioned(offsetParent)) {
      offsetParent = getTrueOffsetParent(offsetParent, polyfill);
    }
    if (offsetParent && isLastTraversableNode(offsetParent) && isStaticPositioned(offsetParent) && !isContainingBlock(offsetParent)) {
      return win;
    }
    return offsetParent || getContainingBlock(element) || win;
  }
  var getElementRects = async function(data) {
    const getOffsetParentFn = this.getOffsetParent || getOffsetParent;
    const getDimensionsFn = this.getDimensions;
    const floatingDimensions = await getDimensionsFn(data.floating);
    return {
      reference: getRectRelativeToOffsetParent(data.reference, await getOffsetParentFn(data.floating), data.strategy, data.floating),
      floating: {
        x: 0,
        y: 0,
        width: floatingDimensions.width,
        height: floatingDimensions.height
      }
    };
  };
  function isRTL2(element) {
    return getComputedStyle2(element).direction === "rtl";
  }
  var platform = {
    convertOffsetParentRelativeRectToViewportRelativeRect,
    getDocumentElement,
    getClippingRect,
    getOffsetParent,
    getElementRects,
    getClientRects,
    getDimensions,
    getScale,
    isElement: isElement2,
    isRTL: isRTL2
  };
  function rectsAreEqual(a, b) {
    return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
  }
  function observeMove(element, onMove, ancestorResize) {
    let io = null;
    let timeoutId;
    const root = getDocumentElement(element);
    function cleanup() {
      var _io;
      clearTimeout(timeoutId);
      (_io = io) == null || _io.disconnect();
      io = null;
    }
    function refresh(skip, threshold) {
      if (skip === void 0) {
        skip = false;
      }
      if (threshold === void 0) {
        threshold = 1;
      }
      cleanup();
      const elementRectForRootMargin = element.getBoundingClientRect();
      const {
        left,
        top,
        width,
        height
      } = elementRectForRootMargin;
      if (!skip) {
        onMove();
      }
      if (!width || !height) {
        return;
      }
      const insetTop = floor(top);
      const insetRight = floor(root.clientWidth - (left + width));
      const insetBottom = floor(root.clientHeight - (top + height));
      const insetLeft = floor(left);
      const rootMargin = -insetTop + "px " + -insetRight + "px " + -insetBottom + "px " + -insetLeft + "px";
      const options = {
        rootMargin,
        threshold: clamp(0, threshold, 1) || 1
      };
      let isFirstUpdate = true;
      function handleObserve(entries) {
        const ratio = entries[0].intersectionRatio;
        if (!rectsAreEqual(elementRectForRootMargin, element.getBoundingClientRect())) {
          return refresh();
        }
        if (ratio !== threshold) {
          if (!isFirstUpdate) {
            return refresh();
          }
          if (!ratio) {
            timeoutId = setTimeout(() => {
              refresh(false, 1e-7);
            }, 1e3);
          } else {
            refresh(false, ratio);
          }
        }
        isFirstUpdate = false;
      }
      try {
        io = new IntersectionObserver(handleObserve, {
          ...options,
          // Handle <iframe>s
          root: root.ownerDocument
        });
      } catch (_e) {
        io = new IntersectionObserver(handleObserve, options);
      }
      io.observe(element);
    }
    const win = getWindow(element);
    const handleResize = () => refresh(ancestorResize);
    win.addEventListener("resize", handleResize);
    refresh(true);
    return () => {
      win.removeEventListener("resize", handleResize);
      cleanup();
    };
  }
  function autoUpdate(reference, floating, update, options) {
    if (options === void 0) {
      options = {};
    }
    const {
      ancestorScroll = true,
      ancestorResize = true,
      elementResize = typeof ResizeObserver === "function",
      layoutShift = typeof IntersectionObserver === "function",
      animationFrame = false
    } = options;
    const referenceEl = unwrapElement(reference);
    const ancestors = ancestorScroll || ancestorResize ? [...referenceEl ? getOverflowAncestors(referenceEl) : [], ...floating ? getOverflowAncestors(floating) : []] : [];
    ancestors.forEach((ancestor) => {
      ancestorScroll && ancestor.addEventListener("scroll", update);
      ancestorResize && ancestor.addEventListener("resize", update);
    });
    const cleanupIo = referenceEl && layoutShift ? observeMove(referenceEl, update, ancestorResize) : null;
    let reobserveFrame = -1;
    let resizeObserver = null;
    let floatingWidth = -1;
    let floatingHeight = -1;
    let reobserveAfterReferenceResize = false;
    if (elementResize) {
      resizeObserver = new ResizeObserver((entries) => {
        let changed = false;
        let referenceResized = false;
        entries.forEach((_ref) => {
          let {
            target,
            contentRect
          } = _ref;
          if (target !== floating) {
            changed = true;
            referenceResized = true;
            return;
          }
          if (reobserveAfterReferenceResize) {
            reobserveAfterReferenceResize = false;
            changed = true;
          }
          const {
            width,
            height
          } = contentRect;
          if (width !== floatingWidth || height !== floatingHeight) {
            changed = true;
          }
          floatingWidth = width;
          floatingHeight = height;
        });
        if (!changed) {
          return;
        }
        if (resizeObserver && floating) {
          resizeObserver.unobserve(floating);
          cancelAnimationFrame(reobserveFrame);
          reobserveFrame = requestAnimationFrame(() => {
            var _resizeObserver;
            (_resizeObserver = resizeObserver) == null || _resizeObserver.observe(floating);
          });
          reobserveAfterReferenceResize = referenceResized;
        }
        update();
      });
      if (referenceEl && !animationFrame) {
        resizeObserver.observe(referenceEl);
      }
      if (floating) {
        resizeObserver.observe(floating);
      }
    }
    let frameId;
    let prevRefRect = null;
    let animationFrameStopped = false;
    if (animationFrame) {
      frameLoop();
    }
    function frameLoop() {
      const nextRefRect = getBoundingClientRect(reference);
      if (prevRefRect && !rectsAreEqual(prevRefRect, nextRefRect)) {
        update();
      }
      prevRefRect = nextRefRect;
      if (!animationFrameStopped) {
        frameId = requestAnimationFrame(frameLoop);
      }
    }
    update();
    return () => {
      var _resizeObserver2;
      ancestors.forEach((ancestor) => {
        ancestorScroll && ancestor.removeEventListener("scroll", update);
        ancestorResize && ancestor.removeEventListener("resize", update);
      });
      cleanupIo == null || cleanupIo();
      (_resizeObserver2 = resizeObserver) == null || _resizeObserver2.disconnect();
      resizeObserver = null;
      if (animationFrame) {
        animationFrameStopped = true;
        cancelAnimationFrame(frameId);
      }
    };
  }
  var offset2 = offset;
  var shift2 = shift;
  var flip2 = flip;
  var size2 = size;
  var arrow2 = arrow;
  var computePosition2 = (reference, floating, options) => {
    const cache = /* @__PURE__ */ new Map();
    const mergedOptions = options != null ? options : {};
    const platformWithCache = {
      ...platform,
      ...mergedOptions.platform,
      _c: cache
    };
    return computePosition(reference, floating, {
      ...mergedOptions,
      platform: platformWithCache
    });
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/floating-ui.js
  var BREAKPOINTS = {
    sm: 576,
    md: 768,
    lg: 1024,
    xl: 1280,
    "2xl": 1536
  };
  var parseResponsivePlacement = (placementString, defaultPlacement = "bottom") => {
    if (!placementString || !placementString.includes(":")) return null;
    const parts = placementString.split(/\s+/);
    const placements2 = { xs: defaultPlacement };
    for (const part of parts) if (part.includes(":")) {
      const [breakpoint, placement] = part.split(":");
      if (BREAKPOINTS[breakpoint] !== void 0) placements2[breakpoint] = placement;
    } else placements2.xs = part;
    return placements2;
  };
  var getResponsivePlacement = (responsivePlacements, defaultPlacement = "bottom") => {
    if (!responsivePlacements) return defaultPlacement;
    const viewportWidth = window.innerWidth;
    let activePlacement = responsivePlacements.xs || defaultPlacement;
    for (const breakpoint of [
      "sm",
      "md",
      "lg",
      "xl",
      "2xl"
    ]) if (viewportWidth >= BREAKPOINTS[breakpoint] && responsivePlacements[breakpoint]) activePlacement = responsivePlacements[breakpoint];
    return activePlacement;
  };
  var createBreakpointListeners = (callback) => {
    const listeners = [];
    for (const breakpoint of Object.keys(BREAKPOINTS)) {
      const minWidth = BREAKPOINTS[breakpoint];
      const mql = window.matchMedia(`(min-width: ${minWidth}px)`);
      mql.addEventListener("change", callback);
      listeners.push({
        mql,
        handler: callback
      });
    }
    return listeners;
  };
  var disposeBreakpointListeners = (listeners) => {
    for (const { mql, handler } of listeners) mql.removeEventListener("change", handler);
  };
  var toFloatingOffset = (value) => {
    return Array.isArray(value) ? {
      mainAxis: value[1] || 0,
      crossAxis: value[0] || 0
    } : value;
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/menu.js
  var NAME3 = "menu";
  var EVENT_KEY3 = `.bs.menu`;
  var DATA_API_KEY3 = ".data-api";
  var ESCAPE_KEY = "Escape";
  var TAB_KEY = "Tab";
  var ARROW_UP_KEY = "ArrowUp";
  var ARROW_DOWN_KEY = "ArrowDown";
  var ARROW_LEFT_KEY2 = "ArrowLeft";
  var ARROW_RIGHT_KEY2 = "ArrowRight";
  var HOME_KEY = "Home";
  var END_KEY = "End";
  var ENTER_KEY = "Enter";
  var SPACE_KEY = " ";
  var ITEM_NAVIGATION_KEYS = /* @__PURE__ */ new Set([
    ARROW_UP_KEY,
    ARROW_DOWN_KEY,
    ARROW_LEFT_KEY2,
    ARROW_RIGHT_KEY2,
    HOME_KEY,
    END_KEY
  ]);
  var RIGHT_MOUSE_BUTTON = 2;
  var SUBMENU_CLOSE_DELAY = 100;
  var EVENT_HIDE2 = `hide${EVENT_KEY3}`;
  var EVENT_HIDDEN2 = `hidden${EVENT_KEY3}`;
  var EVENT_SHOW2 = `show${EVENT_KEY3}`;
  var EVENT_SHOWN2 = `shown${EVENT_KEY3}`;
  var EVENT_CLICK_DATA_API3 = `click${EVENT_KEY3}${DATA_API_KEY3}`;
  var EVENT_KEYDOWN_DATA_API = `keydown${EVENT_KEY3}${DATA_API_KEY3}`;
  var EVENT_KEYUP_DATA_API = `keyup${EVENT_KEY3}${DATA_API_KEY3}`;
  var EVENT_TOUCH_MOUSEOVER = `mouseover${EVENT_KEY3}`;
  var CLASS_NAME_SHOW2 = "show";
  var CLASS_NAME_MENU_BACK = "menu-back";
  var SELECTOR_DATA_TOGGLE2 = '[data-bs-toggle="menu"]:not(.disabled):not(:disabled)';
  var SELECTOR_MENU = ".menu";
  var SELECTOR_SUBMENU = ".submenu";
  var SELECTOR_SUBMENU_TOGGLE = ".submenu > .menu-item";
  var SELECTOR_NAVBAR_NAV = ".navbar-nav";
  var SELECTOR_VISIBLE_ITEMS = ".menu-item:not(.disabled):not(:disabled)";
  var SELECTOR_TAB_STOPS = ":is(a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]):not(:disabled, .disabled)";
  var DEFAULT_PLACEMENT = "bottom-start";
  var SUBMENU_PLACEMENT = "end-start";
  var resolveLogicalPlacement = (placement) => {
    if (isRTL()) return placement.replace(/^start(?=-|$)/, "right").replace(/^end(?=-|$)/, "left");
    return placement.replace(/^start(?=-|$)/, "left").replace(/^end(?=-|$)/, "right");
  };
  var triangleSign = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  var Default3 = {
    autoClose: true,
    boundary: "clippingParents",
    container: false,
    display: "dynamic",
    offset: [0, 2],
    floatingConfig: null,
    menu: null,
    placement: DEFAULT_PLACEMENT,
    reference: "toggle",
    strategy: "absolute",
    submenuTrigger: "both",
    submenuDelay: SUBMENU_CLOSE_DELAY
  };
  var DefaultType3 = {
    autoClose: "(boolean|string)",
    boundary: "(string|element)",
    container: "(string|element|boolean)",
    display: "string",
    offset: "(array|string|function)",
    floatingConfig: "(null|object|function)",
    menu: "(null|element)",
    placement: "string",
    reference: "(string|element|object)",
    strategy: "string",
    submenuTrigger: "string",
    submenuDelay: "number"
  };
  var _a;
  var Menu = (_a = class extends BaseComponent {
    constructor(element, config) {
      if (typeof computePosition2 === "undefined") throw new TypeError("Bootstrap's menus require Floating UI (https://floating-ui.com)");
      super(element, config);
      this._floatingCleanup = null;
      this._mediaQueryListeners = [];
      this._responsivePlacements = null;
      this._parent = this._element.parentNode;
      this._openSubmenus = /* @__PURE__ */ new Map();
      this._submenuCloseTimeouts = /* @__PURE__ */ new Map();
      this._hoverIntentData = null;
      this._submenuPointerType = "mouse";
      this._touchMouseover = () => noop();
      this._touchMouseoverTargets = /* @__PURE__ */ new Set();
      this._menu = this._config.menu || this._findMenu();
      if (!this._config.menu && this._menu) this._parent = this._findWrapper(this._menu);
      this._isSubmenu = this._parent.classList?.contains("submenu");
      this._menuOriginalParent = this._menu?.parentNode;
      this._menuOriginalNextSibling = null;
      this._parseResponsivePlacements();
      this._setupSubmenuListeners();
      this._initSubmenuTriggers();
    }
    static get Default() {
      return Default3;
    }
    static get DefaultType() {
      return DefaultType3;
    }
    static get NAME() {
      return NAME3;
    }
    toggle() {
      return this._isShown() ? this.hide() : this.show();
    }
    show() {
      return this._show();
    }
    async _show(focus) {
      if (isDisabled(this._element) || this._isShown()) return;
      const relatedTarget = { relatedTarget: this._element };
      if (EventHandler.trigger(this._element, EVENT_SHOW2, relatedTarget).defaultPrevented) return;
      this._moveMenuToContainer();
      this._disposeFloating();
      this._submenuPointerType = "mouse";
      if ("ontouchstart" in document.documentElement && !this._parent.closest(SELECTOR_NAVBAR_NAV)) for (const element of document.body.children) {
        EventHandler.on(element, EVENT_TOUCH_MOUSEOVER, this._touchMouseover);
        this._touchMouseoverTargets.add(element);
      }
      this._element.setAttribute("aria-expanded", "true");
      this._menu.classList.add(CLASS_NAME_SHOW2);
      this._element.classList.add(CLASS_NAME_SHOW2);
      if (this._parent) this._parent.classList.add(CLASS_NAME_SHOW2);
      this._syncSubmenuLayout();
      this._createFloating();
      _a._openInstances.add(this);
      if (focus) focus();
      else this._element.focus({ focusVisible: false });
      if (!this._element || !this._isShown()) return;
      await this._queueCallback(() => {
        if (this._menu && this._isShown()) EventHandler.trigger(this._element, EVENT_SHOWN2, relatedTarget);
      }, this._menu, this._isAnimated());
    }
    async hide() {
      if (isDisabled(this._element) || !this._isShown()) return;
      const relatedTarget = { relatedTarget: this._element };
      await this._completeHide(relatedTarget);
    }
    dispose() {
      this._removeTouchMouseoverListeners();
      EventHandler.off(this._menu, EVENT_KEY3);
      this._disposeFloating();
      this._clearSize();
      this._restoreMenuToOriginalParent();
      this._disposeMediaQueryListeners();
      this._closeAllSubmenus();
      this._clearAllSubmenuTimeouts();
      _a._openInstances.delete(this);
      super.dispose();
    }
    update() {
      if (this._floatingCleanup) this._updateFloatingPosition();
    }
    _findMenu() {
      const wrapper = SelectorEngine.closest(this._element, `:has(${SELECTOR_MENU})`);
      return SelectorEngine.next(this._element, SELECTOR_MENU)[0] || SelectorEngine.prev(this._element, SELECTOR_MENU)[0] || SelectorEngine.findOne(SELECTOR_MENU, wrapper || this._parent);
    }
    _findWrapper(menu) {
      let wrapper = this._element.parentNode;
      while (wrapper instanceof Element && !wrapper.contains(menu)) wrapper = wrapper.parentNode;
      return wrapper instanceof Element ? wrapper : this._element.parentNode;
    }
    async _completeHide(relatedTarget) {
      if (EventHandler.trigger(this._element, EVENT_HIDE2, relatedTarget).defaultPrevented) return;
      this._closeAllSubmenus();
      this._removeTouchMouseoverListeners();
      this._menu.classList.remove(CLASS_NAME_SHOW2);
      this._element.classList.remove(CLASS_NAME_SHOW2);
      if (this._parent) this._parent.classList.remove(CLASS_NAME_SHOW2);
      this._element.setAttribute("aria-expanded", "false");
      _a._openInstances.delete(this);
      await this._queueCallback(() => {
        if (!this._menu || this._isShown()) return;
        this._disposeFloating();
        this._clearSize();
        this._restoreMenuToOriginalParent();
        Manipulator.removeDataAttribute(this._menu, "placement");
        Manipulator.removeDataAttribute(this._menu, "display");
        EventHandler.trigger(this._element, EVENT_HIDDEN2, relatedTarget);
      }, this._menu, this._isAnimated());
    }
    _removeTouchMouseoverListeners() {
      for (const element of this._touchMouseoverTargets) EventHandler.off(element, EVENT_TOUCH_MOUSEOVER, this._touchMouseover);
      this._touchMouseoverTargets.clear();
    }
    _getConfig(config) {
      config = super._getConfig(config);
      if (typeof config.reference === "object" && !isElement(config.reference) && typeof config.reference.getBoundingClientRect !== "function") throw new TypeError(`${NAME3.toUpperCase()}: Option "reference" provided type "object" without a required "getBoundingClientRect" method.`);
      return config;
    }
    _createFloating() {
      if (this._config.display === "static") {
        Manipulator.setDataAttribute(this._menu, "display", "static");
        return;
      }
      let referenceElement = this._element;
      if (this._config.reference === "parent") referenceElement = this._parent;
      else if (isElement(this._config.reference)) referenceElement = getElement(this._config.reference);
      else if (typeof this._config.reference === "object") referenceElement = this._config.reference;
      this._floatingCleanup = autoUpdate(referenceElement, this._menu, () => this._updateFloatingPosition(referenceElement));
    }
    async _updateFloatingPosition(referenceElement = null) {
      if (!this._menu) return;
      if (!referenceElement) if (this._config.reference === "parent") referenceElement = this._parent;
      else if (isElement(this._config.reference)) referenceElement = getElement(this._config.reference);
      else if (typeof this._config.reference === "object") referenceElement = this._config.reference;
      else referenceElement = this._element;
      const placement = this._getPlacement();
      const middleware = this._getFloatingMiddleware();
      const floatingConfig = this._getFloatingConfig(placement, middleware);
      await this._applyFloatingPosition(referenceElement, this._menu, floatingConfig.placement, floatingConfig.middleware, floatingConfig.strategy);
    }
    _isShown() {
      return this._menu.classList.contains(CLASS_NAME_SHOW2);
    }
    _isAnimated() {
      return getTransitionDurationFromElement(this._menu) > 0;
    }
    _getPlacement() {
      const placement = this._responsivePlacements ? getResponsivePlacement(this._responsivePlacements, DEFAULT_PLACEMENT) : this._config.placement;
      return resolveLogicalPlacement(placement);
    }
    _parseResponsivePlacements() {
      this._responsivePlacements = parseResponsivePlacement(this._config.placement, DEFAULT_PLACEMENT);
      if (this._responsivePlacements) this._setupMediaQueryListeners();
    }
    _setupMediaQueryListeners() {
      this._disposeMediaQueryListeners();
      this._mediaQueryListeners = createBreakpointListeners(() => {
        if (this._isShown()) this._updateFloatingPosition();
      });
    }
    _disposeMediaQueryListeners() {
      disposeBreakpointListeners(this._mediaQueryListeners);
      this._mediaQueryListeners = [];
    }
    _getOffset() {
      const { offset: offsetConfig } = this._config;
      if (typeof offsetConfig === "string") return offsetConfig.split(",").map((value) => Number.parseInt(value, 10));
      if (typeof offsetConfig === "function") return ({ placement, rects }) => {
        return toFloatingOffset(offsetConfig({
          placement,
          reference: rects.reference,
          floating: rects.floating
        }, this._element));
      };
      return offsetConfig;
    }
    _getFloatingMiddleware() {
      const offsetValue = this._getOffset();
      const boundary = this._config.boundary === "clippingParents" ? "clippingAncestors" : this._config.boundary;
      return [
        offset2(typeof offsetValue === "function" ? offsetValue : toFloatingOffset(offsetValue)),
        flip2({
          boundary,
          fallbackPlacements: this._getFallbackPlacements()
        }),
        shift2({ boundary }),
        size2({
          boundary,
          apply: ({ availableWidth, availableHeight, elements }) => {
            if (this._menu !== elements.floating || !this._isShown() || getComputedStyle(this._menu).position === "static") return;
            this._menu.style.setProperty("--bs-menu-available-width", `${Math.max(0, Math.floor(availableWidth))}px`);
            this._menu.style.setProperty("--bs-menu-available-height", `${Math.max(0, Math.floor(availableHeight))}px`);
            this._syncSubmenuLayout();
          }
        })
      ];
    }
    _syncSubmenuLayout() {
      if (!this._openSubmenus.size) this._menu.toggleAttribute("data-bs-menu-constrained", this._menu.scrollHeight > this._menu.clientHeight);
      else if (this._usesStackedSubmenus() && this._menu.scrollHeight > this._menu.clientHeight) this._menu.setAttribute("data-bs-menu-constrained", "");
      const { overflowX, overflowY } = getComputedStyle(this._menu);
      this._menu.toggleAttribute("data-bs-menu-stacked", overflowX !== "visible" || overflowY !== "visible");
    }
    _clearSize() {
      if (this._menu) {
        this._menu.style.removeProperty("--bs-menu-available-width");
        this._menu.style.removeProperty("--bs-menu-available-height");
        this._menu.removeAttribute("data-bs-menu-constrained");
        this._menu.removeAttribute("data-bs-menu-stacked");
      }
    }
    _getFallbackPlacements() {
      return {
        bottom: [
          "top",
          "bottom-start",
          "bottom-end",
          "top-start",
          "top-end"
        ],
        "bottom-start": [
          "top-start",
          "bottom-end",
          "top-end"
        ],
        "bottom-end": [
          "top-end",
          "bottom-start",
          "top-start"
        ],
        top: [
          "bottom",
          "top-start",
          "top-end",
          "bottom-start",
          "bottom-end"
        ],
        "top-start": [
          "bottom-start",
          "top-end",
          "bottom-end"
        ],
        "top-end": [
          "bottom-end",
          "top-start",
          "bottom-start"
        ],
        right: [
          "left",
          "right-start",
          "right-end",
          "left-start",
          "left-end"
        ],
        "right-start": [
          "left-start",
          "right-end",
          "left-end",
          "top-start",
          "bottom-start"
        ],
        "right-end": [
          "left-end",
          "right-start",
          "left-start",
          "top-end",
          "bottom-end"
        ],
        left: [
          "right",
          "left-start",
          "left-end",
          "right-start",
          "right-end"
        ],
        "left-start": [
          "right-start",
          "left-end",
          "right-end",
          "top-start",
          "bottom-start"
        ],
        "left-end": [
          "right-end",
          "left-start",
          "right-start",
          "top-end",
          "bottom-end"
        ]
      }[this._getPlacement()] || [
        "top",
        "bottom",
        "right",
        "left"
      ];
    }
    _getFloatingConfig(placement, middleware) {
      const defaultConfig = {
        placement,
        middleware,
        strategy: this._config.strategy
      };
      return {
        ...defaultConfig,
        ...execute(this._config.floatingConfig, [void 0, defaultConfig])
      };
    }
    _disposeFloating() {
      if (this._floatingCleanup) {
        this._floatingCleanup();
        this._floatingCleanup = null;
      }
    }
    _getContainer() {
      const { container } = this._config;
      if (container === false) return null;
      return container === true ? document.body : getElement(container);
    }
    _moveMenuToContainer() {
      const container = this._getContainer();
      if (!container || !this._menu) return;
      if (this._menu.parentNode !== container) {
        this._menuOriginalNextSibling = this._menu.nextSibling;
        container.append(this._menu);
      }
    }
    _restoreMenuToOriginalParent() {
      if (!this._menuOriginalParent || !this._menu) return;
      if (this._menu.parentNode !== this._menuOriginalParent) {
        const nextSibling = this._menuOriginalNextSibling;
        this._menuOriginalParent.insertBefore(this._menu, nextSibling?.parentNode === this._menuOriginalParent ? nextSibling : null);
      }
    }
    async _applyFloatingPosition(reference, floating, placement, middleware, strategy = "absolute") {
      if (!floating.isConnected) return null;
      const { x, y, placement: finalPlacement } = await computePosition2(reference, floating, {
        placement,
        middleware,
        strategy
      });
      if (!floating.isConnected) return null;
      Object.assign(floating.style, {
        position: strategy,
        left: `${x}px`,
        top: `${y}px`,
        margin: "0"
      });
      Manipulator.setDataAttribute(floating, "placement", finalPlacement);
      return finalPlacement;
    }
    _setupSubmenuListeners() {
      if (this._config.submenuTrigger === "hover" || this._config.submenuTrigger === "both") {
        EventHandler.on(this._menu, `mouseenter${EVENT_KEY3}`, SELECTOR_SUBMENU_TOGGLE, (event) => {
          this._onSubmenuTriggerEnter(event);
        });
        EventHandler.on(this._menu, `mouseleave${EVENT_KEY3}`, SELECTOR_SUBMENU, (event) => {
          this._onSubmenuLeave(event);
        });
        EventHandler.on(this._menu, `mousemove${EVENT_KEY3}`, (event) => {
          this._trackMousePosition(event);
        });
      }
      if (this._config.submenuTrigger === "both") EventHandler.on(this._menu, `pointerover${EVENT_KEY3}`, (event) => {
        this._submenuPointerType = event.pointerType;
      });
      if ([
        "click",
        "hover",
        "both"
      ].includes(this._config.submenuTrigger)) EventHandler.on(this._menu, `click${EVENT_KEY3}`, SELECTOR_SUBMENU_TOGGLE, (event) => {
        if (this._config.submenuTrigger !== "hover" || this._usesStackedSubmenus()) this._onSubmenuTriggerClick(event);
      });
    }
    _usesStackedSubmenus() {
      return getComputedStyle(this._menu).getPropertyValue("--bs-menu-stack-submenus") === "1";
    }
    _onSubmenuTriggerEnter(event) {
      if (this._submenuPointerType !== "mouse" || this._usesStackedSubmenus()) return;
      const trigger2 = event.target.closest(SELECTOR_SUBMENU_TOGGLE);
      if (!trigger2) return;
      const submenuWrapper = trigger2.closest(SELECTOR_SUBMENU);
      const submenu = SelectorEngine.findOne(SELECTOR_MENU, submenuWrapper);
      if (!submenu) return;
      this._cancelSubmenuCloseTimeout(submenu);
      this._closeSiblingSubmenus(submenuWrapper);
      this._openSubmenu(trigger2, submenu, submenuWrapper);
    }
    _onSubmenuLeave(event) {
      if (this._submenuPointerType !== "mouse" || this._usesStackedSubmenus()) return;
      const submenuWrapper = event.target.closest(SELECTOR_SUBMENU);
      const submenu = SelectorEngine.findOne(SELECTOR_MENU, submenuWrapper);
      if (!submenu || !this._openSubmenus.has(submenu)) return;
      if (this._isMovingTowardSubmenu(event, submenu)) return;
      this._scheduleSubmenuClose(submenu, submenuWrapper);
    }
    _onSubmenuTriggerClick(event) {
      const trigger2 = event.target.closest(SELECTOR_SUBMENU_TOGGLE);
      if (!trigger2) return;
      event.preventDefault();
      event.stopPropagation();
      const submenuWrapper = trigger2.closest(SELECTOR_SUBMENU);
      const submenu = SelectorEngine.findOne(SELECTOR_MENU, submenuWrapper);
      if (!submenu) return;
      if (this._openSubmenus.has(submenu)) this._closeSubmenu(submenu, submenuWrapper);
      else {
        this._closeSiblingSubmenus(submenuWrapper);
        this._openSubmenu(trigger2, submenu, submenuWrapper);
        if (this._usesStackedSubmenus()) this._getItemsInMenu(submenu)[0]?.focus();
      }
    }
    _initSubmenuTriggers() {
      if (!this._menu) return;
      for (const trigger2 of SelectorEngine.find(SELECTOR_SUBMENU_TOGGLE, this._menu)) {
        if (!SelectorEngine.findOne(SELECTOR_MENU, trigger2.parentElement)) continue;
        trigger2.setAttribute("aria-haspopup", "true");
        if (!trigger2.hasAttribute("aria-expanded")) trigger2.setAttribute("aria-expanded", "false");
      }
    }
    _openSubmenu(trigger2, submenu, submenuWrapper) {
      if (this._openSubmenus.has(submenu)) return;
      trigger2.setAttribute("aria-expanded", "true");
      trigger2.setAttribute("aria-haspopup", "true");
      submenu.style.opacity = "0";
      submenu.classList.add(CLASS_NAME_SHOW2);
      submenuWrapper.classList.add(CLASS_NAME_SHOW2);
      const backItem = document.createElement(submenu.matches("ul, ol, menu") ? "li" : "div");
      backItem.className = CLASS_NAME_MENU_BACK;
      const backButton = document.createElement("button");
      backButton.type = "button";
      backButton.className = "menu-item";
      backButton.textContent = "Back";
      backButton.addEventListener("click", (event) => {
        event.stopPropagation();
        this._closeSubmenu(submenu, submenuWrapper);
        trigger2.focus();
      });
      backItem.append(backButton);
      submenu.prepend(backItem);
      const cleanup = this._createSubmenuFloating(submenu, submenuWrapper);
      this._openSubmenus.set(submenu, () => {
        cleanup();
        backItem.remove();
      });
      EventHandler.on(submenu, `mouseenter${EVENT_KEY3}`, () => {
        this._cancelSubmenuCloseTimeout(submenu);
      });
    }
    _closeSubmenu(submenu, submenuWrapper) {
      if (!this._openSubmenus.has(submenu)) return;
      const nestedSubmenus = SelectorEngine.find(`${SELECTOR_SUBMENU} ${SELECTOR_MENU}.${CLASS_NAME_SHOW2}`, submenu);
      for (const nested of nestedSubmenus) {
        const nestedWrapper = nested.closest(SELECTOR_SUBMENU);
        this._closeSubmenu(nested, nestedWrapper);
      }
      const trigger2 = SelectorEngine.findOne(SELECTOR_SUBMENU_TOGGLE, submenuWrapper);
      const cleanup = this._openSubmenus.get(submenu);
      if (cleanup) cleanup();
      this._openSubmenus.delete(submenu);
      EventHandler.off(submenu, `mouseenter${EVENT_KEY3}`);
      this._cancelSubmenuCloseTimeout(submenu);
      if (trigger2) trigger2.setAttribute("aria-expanded", "false");
      submenu.classList.remove(CLASS_NAME_SHOW2);
      submenuWrapper.classList.remove(CLASS_NAME_SHOW2);
      submenu.style.opacity = "";
    }
    _closeAllSubmenus() {
      for (const [submenu] of this._openSubmenus) {
        const submenuWrapper = submenu.closest(SELECTOR_SUBMENU);
        this._closeSubmenu(submenu, submenuWrapper);
      }
    }
    _closeSiblingSubmenus(currentSubmenuWrapper) {
      const parent = currentSubmenuWrapper.parentNode;
      const siblingSubmenus = SelectorEngine.find(`${SELECTOR_SUBMENU} > ${SELECTOR_MENU}.${CLASS_NAME_SHOW2}`, parent);
      for (const siblingMenu of siblingSubmenus) {
        const siblingWrapper = siblingMenu.closest(SELECTOR_SUBMENU);
        if (siblingWrapper !== currentSubmenuWrapper) this._closeSubmenu(siblingMenu, siblingWrapper);
      }
    }
    _createSubmenuFloating(submenu, submenuWrapper) {
      const referenceElement = submenuWrapper;
      const placement = resolveLogicalPlacement(SUBMENU_PLACEMENT);
      const middleware = [
        offset2({
          mainAxis: 0,
          crossAxis: -4
        }),
        flip2({ fallbackPlacements: [
          resolveLogicalPlacement("start-start"),
          resolveLogicalPlacement("end-end"),
          resolveLogicalPlacement("start-end")
        ] }),
        shift2({ padding: 8 })
      ];
      const updatePosition = async () => {
        if (this._usesStackedSubmenus()) {
          submenu.style.opacity = "";
          return;
        }
        await this._applyFloatingPosition(referenceElement, submenu, placement, middleware);
        submenu.style.opacity = "";
      };
      return autoUpdate(referenceElement, submenu, updatePosition);
    }
    _scheduleSubmenuClose(submenu, submenuWrapper) {
      this._cancelSubmenuCloseTimeout(submenu);
      const timeoutId = setTimeout(() => {
        this._closeSubmenu(submenu, submenuWrapper);
        this._submenuCloseTimeouts.delete(submenu);
      }, this._config.submenuDelay);
      this._submenuCloseTimeouts.set(submenu, timeoutId);
    }
    _cancelSubmenuCloseTimeout(submenu) {
      const timeoutId = this._submenuCloseTimeouts.get(submenu);
      if (timeoutId) {
        clearTimeout(timeoutId);
        this._submenuCloseTimeouts.delete(submenu);
      }
    }
    _clearAllSubmenuTimeouts() {
      for (const timeoutId of this._submenuCloseTimeouts.values()) clearTimeout(timeoutId);
      this._submenuCloseTimeouts.clear();
    }
    _trackMousePosition(event) {
      this._hoverIntentData = {
        x: event.clientX,
        y: event.clientY,
        timestamp: Date.now()
      };
    }
    _isMovingTowardSubmenu(event, submenu) {
      if (!this._hoverIntentData) return false;
      const submenuRect = submenu.getBoundingClientRect();
      const currentPos = {
        x: event.clientX,
        y: event.clientY
      };
      const lastPos = {
        x: this._hoverIntentData.x,
        y: this._hoverIntentData.y
      };
      const targetX = isRTL() ? submenuRect.right : submenuRect.left;
      const topCorner = {
        x: targetX,
        y: submenuRect.top
      };
      const bottomCorner = {
        x: targetX,
        y: submenuRect.bottom
      };
      return this._pointInTriangle(currentPos, lastPos, topCorner, bottomCorner);
    }
    _pointInTriangle(point, v1, v2, v3) {
      const d1 = triangleSign(point, v1, v2);
      const d2 = triangleSign(point, v2, v3);
      const d3 = triangleSign(point, v3, v1);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    _getItemsInMenu(menu) {
      const backSelector = this._usesStackedSubmenus() ? `, :scope > .${CLASS_NAME_MENU_BACK} > ${SELECTOR_VISIBLE_ITEMS}` : "";
      return SelectorEngine.find(`:scope > ${SELECTOR_VISIBLE_ITEMS}, :scope > ${SELECTOR_SUBMENU} > ${SELECTOR_VISIBLE_ITEMS}${backSelector}`, menu).filter((element) => isVisible(element));
    }
    _selectMenuItem({ key, target }) {
      const currentMenu = target.closest(SELECTOR_MENU) || this._menu;
      const items = this._getItemsInMenu(currentMenu);
      if (!items.length) return;
      const nextItem = getNextActiveElement(items, target, key === ARROW_DOWN_KEY, !items.includes(target));
      nextItem.focus();
      this._closeUnrelatedSubmenus(currentMenu, nextItem);
    }
    _handlePortaledTab(event) {
      if (!this._isShown() || this._menu.parentNode === this._menuOriginalParent || event.defaultPrevented) return;
      const stops = SelectorEngine.find(SELECTOR_TAB_STOPS, this._menu).filter((element) => (element.tabIndex >= 0 || element.isContentEditable && !element.hasAttribute("tabindex")) && !element.closest("[inert]") && isVisible(element));
      const first = stops[0];
      if (event.target === this._element && !event.shiftKey && first) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        this._element.focus();
      } else if (!event.shiftKey && event.target === stops.at(-1)) this._element.focus();
    }
    _closeUnrelatedSubmenus(currentMenu, focusedElement) {
      for (const [submenu] of this._openSubmenus) {
        const submenuWrapper = submenu.closest(SELECTOR_SUBMENU);
        if (!submenuWrapper || submenuWrapper.parentElement !== currentMenu || submenuWrapper.contains(focusedElement)) continue;
        this._closeSubmenu(submenu, submenuWrapper);
      }
    }
    _handleSubmenuKeydown(event) {
      const { key, target } = event;
      const isRtl = isRTL();
      const enterKey = isRtl ? ARROW_LEFT_KEY2 : ARROW_RIGHT_KEY2;
      const exitKey = isRtl ? ARROW_RIGHT_KEY2 : ARROW_LEFT_KEY2;
      const submenuWrapper = target.closest(SELECTOR_SUBMENU);
      const isSubmenuToggle = target.matches(SELECTOR_SUBMENU_TOGGLE);
      if ((key === ENTER_KEY || key === SPACE_KEY || key === enterKey) && submenuWrapper && isSubmenuToggle) {
        event.preventDefault();
        event.stopPropagation();
        const submenu = SelectorEngine.findOne(SELECTOR_MENU, submenuWrapper);
        if (submenu) {
          this._closeSiblingSubmenus(submenuWrapper);
          this._openSubmenu(target, submenu, submenuWrapper);
          requestAnimationFrame(() => {
            if (this._openSubmenus?.has(submenu)) (this._usesStackedSubmenus() ? this._getItemsInMenu(submenu)[0] : SelectorEngine.findOne(`${SELECTOR_VISIBLE_ITEMS}:not(.${CLASS_NAME_MENU_BACK} > *)`, submenu))?.focus();
          });
        }
        return true;
      }
      if (key === exitKey) {
        const currentMenu = target.closest(SELECTOR_MENU);
        const parentSubmenuWrapper = currentMenu?.closest(SELECTOR_SUBMENU);
        if (parentSubmenuWrapper) {
          event.preventDefault();
          event.stopPropagation();
          const parentTrigger = SelectorEngine.findOne(SELECTOR_SUBMENU_TOGGLE, parentSubmenuWrapper);
          this._closeSubmenu(currentMenu, parentSubmenuWrapper);
          if (parentTrigger) parentTrigger.focus();
          return true;
        }
      }
      if (key === HOME_KEY || key === END_KEY) {
        const currentMenu = target.closest(SELECTOR_MENU);
        if (!currentMenu) return false;
        event.preventDefault();
        event.stopPropagation();
        const items = this._getItemsInMenu(currentMenu);
        if (items.length) {
          const targetItem = key === HOME_KEY ? items[0] : items.at(-1);
          targetItem.focus();
          this._closeUnrelatedSubmenus(currentMenu, targetItem);
        }
        return true;
      }
      return false;
    }
    _handleEscape(event) {
      if (!this._isShown()) return;
      event.preventDefault();
      event.stopPropagation();
      const currentMenu = event.target.closest(SELECTOR_MENU);
      const parentSubmenuWrapper = currentMenu?.closest(SELECTOR_SUBMENU);
      if (currentMenu && parentSubmenuWrapper && this._openSubmenus.has(currentMenu)) {
        this._closeSubmenu(currentMenu, parentSubmenuWrapper);
        SelectorEngine.findOne(SELECTOR_SUBMENU_TOGGLE, parentSubmenuWrapper)?.focus();
        return;
      }
      this.hide();
      this._element.focus();
    }
    static clearMenus(event) {
      if (event.button === RIGHT_MOUSE_BUTTON || event.type === "keyup" && event.key !== TAB_KEY) return;
      for (const instance of _a._openInstances) {
        if (instance._config.autoClose === false) continue;
        const composedPath = event.composedPath();
        const isMenuTarget = composedPath.includes(instance._menu);
        if (composedPath.includes(instance._element) || instance._config.autoClose === "inside" && !isMenuTarget || instance._config.autoClose === "outside" && isMenuTarget) continue;
        const formAncestor = event.target.closest?.("form");
        const isInsideMenuForm = Boolean(formAncestor) && instance._menu.contains(formAncestor);
        if (instance._menu.contains(event.target) && (event.type === "keyup" && event.key === TAB_KEY || /input|select|option|textarea|form/i.test(event.target.tagName) || isInsideMenuForm)) continue;
        const relatedTarget = { relatedTarget: instance._element };
        if (event.type === "click") relatedTarget.clickEvent = event;
        instance._completeHide(relatedTarget);
      }
    }
    static _getToggleFromKeydownContext(element, event) {
      if (element.matches(SELECTOR_DATA_TOGGLE2)) return element;
      for (const instance of _a._openInstances) if (instance._element === event.target || instance._menu?.contains(event.target)) return instance._element;
      return SelectorEngine.prev(element, SELECTOR_DATA_TOGGLE2)[0] || SelectorEngine.next(element, SELECTOR_DATA_TOGGLE2)[0] || SelectorEngine.findOne(SELECTOR_DATA_TOGGLE2, event.delegateTarget.parentNode);
    }
    static dataApiKeydownHandler(event) {
      if (event.isComposing || event.keyCode === 229) return;
      const { key, target } = event;
      if (key !== ESCAPE_KEY && key !== TAB_KEY) {
        const activatesSubmenu = (key === ENTER_KEY || key === SPACE_KEY) && target.matches(SELECTOR_SUBMENU_TOGGLE);
        const isMenuItemOrToggle = target.matches(`${SELECTOR_DATA_TOGGLE2}, .menu-item`);
        if (!(ITEM_NAVIGATION_KEYS.has(key) || activatesSubmenu) || !isMenuItemOrToggle || target.isContentEditable || target.matches("input, select, textarea")) return;
      }
      const getToggleButton = _a._getToggleFromKeydownContext(this, event);
      if (!getToggleButton) return;
      if (key === TAB_KEY) {
        _a.getInstance(getToggleButton)?._handlePortaledTab(event);
        return;
      }
      const instance = _a.getOrCreateInstance(getToggleButton);
      if (key === ESCAPE_KEY) instance._handleEscape(event);
      else if (key === ARROW_UP_KEY || key === ARROW_DOWN_KEY) {
        event.preventDefault();
        event.stopPropagation();
        instance.show();
        instance._selectMenuItem(event);
      } else instance._handleSubmenuKeydown(event);
    }
  }, __publicField(_a, "_openInstances", /* @__PURE__ */ new Set()), _a);
  EventHandler.on(document, EVENT_KEYDOWN_DATA_API, SELECTOR_DATA_TOGGLE2, Menu.dataApiKeydownHandler);
  EventHandler.on(document, EVENT_KEYDOWN_DATA_API, SELECTOR_MENU, Menu.dataApiKeydownHandler);
  EventHandler.on(document, EVENT_CLICK_DATA_API3, Menu.clearMenus);
  EventHandler.on(document, EVENT_KEYUP_DATA_API, Menu.clearMenus);
  EventHandler.on(document, EVENT_CLICK_DATA_API3, SELECTOR_DATA_TOGGLE2, function(event) {
    event.preventDefault();
    Menu.getOrCreateInstance(this).toggle();
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/component-functions.js
  var enableDismissTrigger = (component, method = "hide") => {
    const clickEvent = `click.dismiss${component.EVENT_KEY}`;
    const name = component.NAME;
    const usesNativeDialog = name === "dialog" || name === "drawer";
    EventHandler.on(document, clickEvent, `[data-bs-dismiss="${name}"]`, function(event) {
      if (["A", "AREA"].includes(this.tagName)) event.preventDefault();
      if (isDisabled(this)) return;
      const target = SelectorEngine.getElementFromSelector(this) || this.closest(`.${name}, [class*=":${name}"]`);
      if (!target || usesNativeDialog && !(target instanceof HTMLDialogElement)) return;
      component.getOrCreateInstance(target)[method]();
    });
  };
  var onDocumentReady = (eventName, callback) => {
    EventHandler.on(document, eventName, callback);
    if (document.readyState !== "loading") callback();
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/combobox.js
  var NAME4 = "combobox";
  var EVENT_KEY4 = `.bs.combobox`;
  var DATA_API_KEY4 = ".data-api";
  var ESCAPE_KEY2 = "Escape";
  var TAB_KEY2 = "Tab";
  var ARROW_UP_KEY2 = "ArrowUp";
  var ARROW_DOWN_KEY2 = "ArrowDown";
  var HOME_KEY2 = "Home";
  var END_KEY2 = "End";
  var ENTER_KEY2 = "Enter";
  var SPACE_KEY2 = " ";
  var EVENT_CHANGE = `change${EVENT_KEY4}`;
  var EVENT_CLICK_DATA_API4 = `click${EVENT_KEY4}${DATA_API_KEY4}`;
  var CLASS_NAME_SHOW3 = "show";
  var CLASS_NAME_SELECTED = "selected";
  var CLASS_NAME_PLACEHOLDER = "combobox-placeholder";
  var DISMISS_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>';
  var SELECTOR_DATA_TOGGLE3 = '[data-bs-toggle="combobox"]';
  var SELECTOR_MENU2 = ".menu";
  var SELECTOR_MENU_ITEM = ".menu-item[data-bs-value]";
  var SELECTOR_VISIBLE_ITEMS2 = ".menu-item[data-bs-value]:not(.disabled):not(:disabled)";
  var SELECTOR_VALUE = ".combobox-value";
  var SELECTOR_SEARCH_INPUT = ".combobox-search-input";
  var SELECTOR_NO_RESULTS = ".combobox-no-results";
  var ComboboxMenu = class extends Menu {
    show(focus) {
      return this._show(focus);
    }
  };
  var Default4 = {
    allowCustom: false,
    createOnBlur: false,
    maxItems: null,
    separator: null,
    boundary: "clippingParents",
    input: null,
    multiple: false,
    name: null,
    offset: [0, 2],
    placeholder: "",
    placement: "bottom-start",
    search: false,
    searchNormalize: false
  };
  var DefaultType4 = {
    allowCustom: "boolean",
    createOnBlur: "boolean",
    maxItems: "(number|null)",
    separator: "(string|null)",
    boundary: "(string|element)",
    input: "(null|element)",
    multiple: "boolean",
    name: "(string|null)",
    offset: "(array|string|function)",
    placeholder: "string",
    placement: "string",
    search: "boolean",
    searchNormalize: "boolean"
  };
  var Combobox = class extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      this._editor = this._element.matches("input") ? this._element : SelectorEngine.findOne(".combobox-input, .form-ghost", this._element);
      if (this._editor === this._element && this._config.multiple) throw new TypeError("COMBOBOX: Multiple selection requires a wrapping element.");
      this._toggle = this._editor ?? this._element;
      const field = this._editor && !this._element.matches("input") ? this._element : this._toggle;
      this._menu = SelectorEngine.next(field, SELECTOR_MENU2)[0];
      this._ownsMenu = !this._menu && Boolean(this._editor);
      if (this._ownsMenu) {
        this._menu = document.createElement("div");
        this._menu.className = "menu";
        field.after(this._menu);
      }
      this._menuMinWidth = this._menu.style.minWidth;
      this._valueDisplay = SelectorEngine.findOne(SELECTOR_VALUE, this._toggle);
      this._searchInput = this._editor ?? SelectorEngine.findOne(SELECTOR_SEARCH_INPUT, this._menu);
      this._noResults = SelectorEngine.findOne(SELECTOR_NO_RESULTS, this._menu);
      this._activeItem = null;
      this._chips = /* @__PURE__ */ new Map();
      this._selectedChips = /* @__PURE__ */ new Set();
      this._anchorChip = null;
      this._focusingChip = false;
      this._composing = false;
      this._query = null;
      this._status = null;
      this._attributes = /* @__PURE__ */ new Map();
      if (this._editor) this._setupEditor();
      this._hiddenInput = null;
      this._menuInstance = null;
      this._ownsInput = false;
      this._inputDisabled = false;
      this._extraInputs = [];
      this._initialSelection = this._getSelectedItems();
      this._form = null;
      this._menuEventHandlers = /* @__PURE__ */ new Map();
      this._changeId = 0;
      this._formObserver = new MutationObserver((records) => {
        this._readInputDisabled(records);
        this.update();
      });
      this._submitHandler = () => this.update();
      this._resetTimeouts = /* @__PURE__ */ new Set();
      this._resetHandler = (event) => {
        const timeout = window.setTimeout(() => {
          this._resetTimeouts.delete(timeout);
          if (!this._element || event.defaultPrevented || event.target !== this._form) return;
          const selected = new Set(this._initialSelection);
          for (const item of SelectorEngine.find(SELECTOR_MENU_ITEM, this._menu)) {
            item.classList.toggle(CLASS_NAME_SELECTED, selected.has(item));
            setAriaAttribute(item, "aria-selected", selected.has(item));
          }
          this._query = null;
          this._selectedChips.clear();
          this._anchorChip = null;
          this.update();
        });
        this._resetTimeouts.add(timeout);
      };
      this._createHiddenInput();
      this._createMenuInstance();
      this.update();
      this._addEventListeners();
    }
    static get Default() {
      return Default4;
    }
    static get DefaultType() {
      return DefaultType4;
    }
    static get NAME() {
      return NAME4;
    }
    toggle() {
      return this._isShown() ? this.hide() : this.show();
    }
    show() {
      return this._showMenu();
    }
    async hide() {
      await this._menuInstance.hide();
    }
    update() {
      this._changeId++;
      this._readInputDisabled(this._formObserver.takeRecords());
      this._syncOptionRoles();
      this._updateToggleText();
      this._updateHiddenInput();
      this._observeFormState();
      if (this._editor && this._activeItem && !this._getVisibleItems().includes(this._activeItem)) this._setActiveItem(null);
    }
    dispose() {
      this._resetTimeouts.forEach((timeout) => clearTimeout(timeout));
      this._readInputDisabled(this._formObserver.takeRecords());
      this._formObserver.disconnect();
      EventHandler.off(this._form, `reset${EVENT_KEY4}`, this._resetHandler);
      EventHandler.off(this._form, `submit${EVENT_KEY4}`, this._submitHandler);
      for (const [event, handler] of this._menuEventHandlers) EventHandler.off(this._toggle, event, handler);
      this._removeExtraInputs();
      if (this._hiddenInput && !this._ownsInput) this._hiddenInput.disabled = this._inputDisabled;
      if (this._menuInstance) {
        this._menuInstance.dispose();
        this._menuInstance = null;
      }
      if (this._hiddenInput && this._ownsInput) {
        this._hiddenInput.remove();
        this._hiddenInput = null;
      }
      for (const chip of this._chips.values()) chip.remove();
      if (this._editor) {
        this._editor.classList.remove(CLASS_NAME_SHOW3);
        this._element.classList.remove(CLASS_NAME_SHOW3);
        this._menu.classList.remove(CLASS_NAME_SHOW3);
        this._activeItem?.classList.remove("active");
      }
      this._status?.remove();
      this._menu.style.minWidth = this._menuMinWidth;
      for (const [element, attributes] of this._attributes) for (const [name, value] of attributes) if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
      if (this._ownsMenu) this._menu.remove();
      EventHandler.off(this._menu, EVENT_KEY4);
      EventHandler.off(this._toggle, EVENT_KEY4);
      EventHandler.off(this._searchInput, EVENT_KEY4);
      super.dispose();
    }
    getValues() {
      return this._getSelectedItems().map((item) => item.dataset.bsValue ?? "");
    }
    add(value) {
      if (this._isDisabled() || this._config.multiple && this._config.maxItems !== null && this.getValues().length >= this._config.maxItems) return null;
      let item = SelectorEngine.find(SELECTOR_MENU_ITEM, this._menu).find((option) => option.dataset.bsValue === value);
      if (!item && this._config.allowCustom && value.trim()) {
        item = document.createElement("button");
        item.setAttribute("type", "button");
        item.className = "menu-item";
        item.dataset.bsValue = value;
        item.textContent = value;
        this._menu.append(item);
      }
      if (!item || item.classList.contains(CLASS_NAME_SELECTED) || isDisabled(item)) return null;
      this._selectItem(item);
      return this._element && item.classList.contains(CLASS_NAME_SELECTED) ? this._chips.get(item) ?? item : null;
    }
    remove(value) {
      const item = this._getSelectedItems().find((option) => typeof value === "string" ? option.dataset.bsValue === value : option === value || this._chips.get(option) === value);
      if (!item || isDisabled(item) || this._isDisabled()) return false;
      return this._removeItems([item]);
    }
    clear() {
      this._clearSelection(null);
    }
    _clearSelection(query) {
      this._removeItems(this._getSelectedItems(), query);
    }
    focus() {
      this._toggle?.focus();
    }
    getSelectedValues() {
      return this._getSelectedItems().filter((item) => this._selectedChips.has(this._chips.get(item))).map((item) => item.dataset.bsValue ?? "");
    }
    selectChip(chip, options = {}) {
      const chips = this._getChipElements();
      if (this._isDisabled() || !chips.includes(chip)) return;
      const previous = new Set(this._selectedChips);
      const { addToSelection = false, rangeSelect = false } = options;
      if (rangeSelect && this._anchorChip && chips.includes(this._anchorChip)) {
        const anchor = chips.indexOf(this._anchorChip);
        const target = chips.indexOf(chip);
        if (!addToSelection) this._selectedChips.clear();
        for (let index = Math.min(anchor, target); index <= Math.max(anchor, target); index++) this._selectedChips.add(chips[index]);
      } else if (addToSelection) if (this._selectedChips.has(chip)) this._selectedChips.delete(chip);
      else {
        this._selectedChips.add(chip);
        this._anchorChip = chip;
      }
      else {
        this._selectedChips = /* @__PURE__ */ new Set([chip]);
        this._anchorChip = chip;
      }
      if (previous.size !== this._selectedChips.size || [...previous].some((element) => !this._selectedChips.has(element))) this._notifyChipSelection();
    }
    clearSelection() {
      this._anchorChip = null;
      if (!this._selectedChips.size) return;
      this._selectedChips.clear();
      this._notifyChipSelection();
    }
    removeSelected() {
      const chips = this._getChipElements();
      const active = document.activeElement?.closest(".chip");
      const index = Math.max(0, chips.indexOf(active));
      const items = this._getSelectedItems().filter((item) => this._selectedChips.has(this._chips.get(item)));
      const changed = this._removeItems(items);
      if (changed && this._element) {
        const remaining = this._getChipElements();
        const target = remaining[Math.min(index, remaining.length - 1)];
        if (target) this._focusChip(target);
        else this._editor.focus();
      }
      return changed;
    }
    _getChipElements() {
      return this._getSelectedItems().filter((item) => !isDisabled(item)).map((item) => this._chips.get(item)).filter((chip) => Boolean(chip));
    }
    _syncChipSelection() {
      for (const chip of this._chips.values()) {
        const selected = this._selectedChips.has(chip);
        chip.classList.toggle("active", selected);
        if (selected) chip.setAttribute("aria-description", "Selected for removal");
        else chip.removeAttribute("aria-description");
      }
    }
    _notifyChipSelection() {
      this._syncChipSelection();
      const items = this._getSelectedItems().filter((item) => this._selectedChips.has(this._chips.get(item)));
      const selected = items.map((item) => item.dataset.bsValue ?? "");
      if (this._status) this._status.textContent = selected.length ? `${selected.length} chip${selected.length === 1 ? "" : "s"} selected for removal` : "Chip selection cleared";
      EventHandler.trigger(this._element, `select${EVENT_KEY4}`, {
        selected,
        items
      });
    }
    _focusChip(chip, options = {}) {
      this.selectChip(chip, options);
      if (!this._element) return;
      this.hide();
      if (this._element) this._focusSelectedChip(chip);
    }
    _focusSelectedChip(chip) {
      this._focusingChip = true;
      try {
        chip.focus();
      } finally {
        if (this._element) this._focusingChip = false;
      }
    }
    _selectAllChips() {
      const chips = this._getChipElements();
      if (!chips.length) return;
      this._selectedChips = new Set(chips);
      this._anchorChip ?? (this._anchorChip = chips[0]);
      this._notifyChipSelection();
    }
    _removeItems(items, query = null) {
      if (this._isDisabled() || !items.length) return false;
      const allowed = [];
      const changeId = this._changeId;
      for (const item of items) {
        if (isDisabled(item)) continue;
        const event = EventHandler.trigger(this._element, `remove${EVENT_KEY4}`, {
          value: item.dataset.bsValue,
          item
        });
        if (!this._element || changeId !== this._changeId) return false;
        if (!event.defaultPrevented) allowed.push(item);
      }
      for (const item of allowed) {
        item.classList.remove(CLASS_NAME_SELECTED);
        setAriaAttribute(item, "aria-selected", false);
      }
      if (allowed.length) this._selectionChanged(allowed.length === 1 ? allowed[0] : null, query);
      return allowed.length > 0;
    }
    _isDisabled() {
      return isDisabled(this._element) || isDisabled(this._toggle) || this._toggle.matches(":disabled");
    }
    _setAttribute(element, name, value) {
      if (!this._attributes.has(element)) this._attributes.set(element, /* @__PURE__ */ new Map());
      const attributes = this._attributes.get(element);
      if (!attributes.has(name)) attributes.set(name, element.getAttribute(name));
      element.setAttribute(name, value);
    }
    _syncOptionRoles() {
      if (!this._menu.id) this._setAttribute(this._menu, "id", getUID("combobox-"));
      this._setAttribute(this._toggle, "aria-controls", this._menu.id);
      this._setAttribute(this._toggle, "aria-haspopup", "listbox");
      this._setAttribute(this._menu, "role", "listbox");
      if (this._config.multiple) this._setAttribute(this._menu, "aria-multiselectable", "true");
      for (const item of SelectorEngine.find(SELECTOR_MENU_ITEM, this._menu)) {
        this._setAttribute(item, "role", "option");
        this._setAttribute(item, "aria-selected", String(item.classList.contains(CLASS_NAME_SELECTED)));
      }
    }
    _setupEditor() {
      const editor = this._editor;
      if (this._config.placeholder && !editor.placeholder) this._setAttribute(editor, "placeholder", this._config.placeholder);
      if (!this._menu.id) this._setAttribute(this._menu, "id", getUID("combobox-"));
      this._setAttribute(editor, "role", "combobox");
      this._setAttribute(editor, "aria-autocomplete", "list");
      this._setAttribute(editor, "aria-expanded", "false");
      this._setAttribute(editor, "aria-controls", this._menu.id);
      this._setAttribute(editor, "autocomplete", "off");
      this._setAttribute(editor, "aria-activedescendant", "");
      editor.removeAttribute("aria-activedescendant");
      this._setAttribute(this._menu, "role", "listbox");
      if (this._config.multiple) this._setAttribute(this._menu, "aria-multiselectable", "true");
      this._status = document.createElement("span");
      this._status.className = "visually-hidden";
      this._status.setAttribute("role", "status");
      this._menu.after(this._status);
    }
    _getItemLabel(item) {
      return SelectorEngine.findOne(".menu-item-content > span:first-child", item)?.textContent ?? item.textContent.trim();
    }
    _renderEditor() {
      const editor = this._editor;
      const selected = this._getSelectedItems();
      const selectedSet = new Set(selected);
      for (const [item, chip] of this._chips) if (!selectedSet.has(item)) {
        chip.remove();
        this._chips.delete(item);
        this._selectedChips.delete(chip);
        if (this._anchorChip === chip) this._anchorChip = null;
      }
      for (const item of SelectorEngine.find(SELECTOR_MENU_ITEM, this._menu)) {
        if (!item.id) this._setAttribute(item, "id", getUID("combobox-option-"));
        this._setAttribute(item, "tabindex", "-1");
      }
      if (!this._config.multiple) {
        const value2 = this._query ?? (selected.length ? this._getItemLabel(selected[0]) : "");
        if (editor.value !== value2) editor.value = value2;
        return;
      }
      let next = this._hiddenInput?.parentElement === editor.parentElement && this._hiddenInput.compareDocumentPosition(editor) === Node.DOCUMENT_POSITION_FOLLOWING ? this._hiddenInput : editor;
      for (let index = selected.length - 1; index >= 0; index--) {
        const item = selected[index];
        let chip = this._chips.get(item);
        const label = this._getItemLabel(item);
        if (!chip) {
          chip = document.createElement("span");
          chip.className = "chip";
          chip.tabIndex = -1;
          const text = document.createElement("span");
          const button = document.createElement("button");
          button.type = "button";
          button.className = "chip-dismiss";
          button.innerHTML = DISMISS_ICON;
          chip.append(text, button);
          this._chips.set(item, chip);
        }
        this._updateChipState(item, chip, label);
        if (chip.nextElementSibling !== next) next.before(chip);
        next = chip;
      }
      this._syncChipSelection();
      const value = this._query ?? "";
      if (editor.value !== value) editor.value = value;
      this._menuInstance?.update();
    }
    _updateChipState(item, chip, label) {
      chip.firstElementChild.textContent = label;
      const button = chip.lastElementChild;
      button.setAttribute("aria-label", `Remove ${label}`);
      button.disabled = this._isDisabled() || isDisabled(item);
      chip.setAttribute("role", "group");
      chip.setAttribute("aria-label", label);
      chip.classList.toggle("disabled", button.disabled);
      if (button.disabled) {
        chip.setAttribute("aria-disabled", "true");
        this._selectedChips.delete(chip);
        if (this._anchorChip === chip) this._anchorChip = null;
      } else chip.removeAttribute("aria-disabled");
    }
    _setActiveItem(item) {
      this._activeItem?.classList.remove("active");
      this._activeItem = item;
      if (!item) {
        this._editor.removeAttribute("aria-activedescendant");
        return;
      }
      item.classList.add("active");
      this._editor.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest" });
    }
    _addEditorListeners() {
      const editor = this._editor;
      EventHandler.on(this._menu, `mousedown${EVENT_KEY4}`, SELECTOR_MENU_ITEM, (event) => event.preventDefault());
      EventHandler.on(editor, `input${EVENT_KEY4}`, (event) => {
        if (this._composing || event.isComposing) {
          this._query = editor.value;
          return;
        }
        if (this._isDisabled()) return;
        this._handleEditorInput();
      });
      EventHandler.on(editor, `compositionstart${EVENT_KEY4}`, () => {
        this._composing = true;
      });
      EventHandler.on(editor, `compositionend${EVENT_KEY4}`, () => {
        this._composing = false;
        if (this._element && !this._isDisabled()) this._handleEditorInput(document.activeElement === editor);
      });
      EventHandler.on(editor, `paste${EVENT_KEY4}`, (event) => {
        const { separator, allowCustom } = this._config;
        const text = event.clipboardData?.getData("text") ?? "";
        if (!allowCustom || !separator || !text.includes(separator) || this._isDisabled()) return;
        event.preventDefault();
        for (const value of text.split(separator)) {
          this.add(value.trim());
          if (!this._element) return;
        }
      });
      EventHandler.on(editor, `blur${EVENT_KEY4}`, (event) => {
        if (!this._composing && this._config.allowCustom && this._config.createOnBlur && !event.relatedTarget?.closest(".chip, .menu")) this.add(editor.value.trim());
      });
      EventHandler.on(editor, `focus${EVENT_KEY4}`, () => this.clearSelection());
      EventHandler.on(this._element, `mousedown${EVENT_KEY4}`, ".chip", (event) => {
        if (!event.target.closest(".chip-dismiss")) event.preventDefault();
      });
      EventHandler.on(this._element, `focusin${EVENT_KEY4}`, ".chip", (event) => {
        if (this._focusingChip || this._isDisabled()) return;
        const chip = event.target.closest(".chip");
        if (!this._selectedChips.has(chip)) this.selectChip(chip);
        if (this._element) this.hide();
      });
      EventHandler.on(this._element, `click${EVENT_KEY4}`, ".chip", (event) => {
        if (event.target.closest(".chip-dismiss") || this._isDisabled()) return;
        event.preventDefault();
        event.stopPropagation();
        const chip = event.target.closest(".chip");
        this._focusChip(chip, {
          addToSelection: event.metaKey || event.ctrlKey,
          rangeSelect: event.shiftKey
        });
      });
      EventHandler.on(this._element, `keydown${EVENT_KEY4}`, ".chip", (event) => this._handleChipKeydown(event));
      EventHandler.on(this._element, `click${EVENT_KEY4}`, ".chip-dismiss", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const chip = event.target.closest(".chip");
        this.remove(chip);
        if (this._element) editor.focus();
      });
    }
    _handleEditorInput(openMenu = true) {
      const editor = this._editor;
      let query = editor.value;
      if (this._config.allowCustom && this._config.separator && query.includes(this._config.separator)) {
        const parts = query.split(this._config.separator);
        query = parts.pop();
        for (const part of parts) {
          this.add(part.trim());
          if (!this._element) return;
        }
      }
      if (!this._config.multiple && this._getSelectedItems().length) {
        this._clearSelection(query);
        if (!this._element) return;
        if (this._getSelectedItems().length) {
          this._query = null;
          this._renderEditor();
          return;
        }
      }
      this._query = query;
      if (editor.value !== query) editor.value = query;
      this._filterItems(query);
      this._setActiveItem(null);
      if (openMenu && this._getVisibleItems().length) this.show();
      else this.hide();
    }
    _handleEditorKeydown(event) {
      if (this._composing || event.isComposing || event.keyCode === 229 || this._isDisabled()) return;
      const editor = this._editor;
      if ([ARROW_DOWN_KEY2, ARROW_UP_KEY2].includes(event.key)) {
        event.preventDefault();
        const items = this._getVisibleItems();
        if (items.length) {
          const item = getNextActiveElement(items, this._activeItem, event.key === ARROW_DOWN_KEY2, true);
          this.show();
          if (this._element) this._setActiveItem(item);
        }
        return;
      }
      if (event.key === ENTER_KEY2) {
        if (this._activeItem && this._isShown()) {
          event.preventDefault();
          this._selectItem(this._activeItem);
        } else if (this._config.allowCustom && editor.value.trim()) {
          event.preventDefault();
          this.add(editor.value.trim());
        }
        return;
      }
      if (event.key === ESCAPE_KEY2 || event.key === TAB_KEY2) {
        if (event.key === ESCAPE_KEY2 && this._isShown()) event.preventDefault();
        this.hide();
        if (this._element) this._setActiveItem(null);
        return;
      }
      this._handleEditorChipFocus(event);
    }
    _handleEditorChipFocus(event) {
      const editor = this._editor;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a" && !editor.value) {
        const chips = this._getChipElements();
        if (chips.length) {
          event.preventDefault();
          this._selectAllChips();
          if (this._element) {
            this.hide();
            if (this._element) this._focusSelectedChip(chips.at(-1));
          }
        }
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const previousKey = getComputedStyle(editor).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
      const backwardDelete = ["Backspace", "Delete"].includes(event.key) && !editor.value;
      const atStart = event.key === previousKey && editor.selectionStart === 0 && editor.selectionEnd === 0;
      if (backwardDelete || atStart) {
        const chip = this._getChipElements().at(-1);
        if (chip) {
          event.preventDefault();
          this._focusChip(chip, { addToSelection: event.shiftKey });
        }
      }
    }
    _handleChipKeydown(event) {
      if (this._composing || event.isComposing || event.keyCode === 229 || this._isDisabled()) return;
      const chip = event.target.closest(".chip");
      const chips = this._getChipElements();
      const index = chips.indexOf(chip);
      if (index === -1) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
        event.preventDefault();
        this._selectAllChips();
        return;
      }
      if (["Backspace", "Delete"].includes(event.key)) {
        event.preventDefault();
        this._deleteChipSelection(chip);
        return;
      }
      const rtl = getComputedStyle(this._editor).direction === "rtl";
      if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        const next = index + (event.key === "ArrowRight" === rtl ? -1 : 1);
        if (next >= chips.length) {
          this.clearSelection();
          if (this._element) this._editor.focus();
        } else this._focusChip(chips[Math.max(0, next)], { rangeSelect: event.shiftKey });
      } else if (event.key === HOME_KEY2 || event.key === END_KEY2 && event.shiftKey) {
        event.preventDefault();
        const target = event.key === HOME_KEY2 ? chips[0] : chips.at(-1);
        this._focusChip(target, { rangeSelect: event.shiftKey });
      } else if ([END_KEY2, ESCAPE_KEY2].includes(event.key)) {
        event.preventDefault();
        this.clearSelection();
        if (this._element) this._editor.focus();
      }
    }
    _deleteChipSelection(chip) {
      if (!this._selectedChips.has(chip)) this.selectChip(chip);
      if (this._element) this.removeSelected();
    }
    _isShown() {
      return this._menu.classList.contains(CLASS_NAME_SHOW3);
    }
    _configAfterMerge(config) {
      if (config.maxItems !== null && (!Number.isSafeInteger(config.maxItems) || config.maxItems < 1)) throw new TypeError('COMBOBOX: Option "maxItems" must be a positive integer or null.');
      if (config.input !== null) {
        const input = getElement(config.input);
        if (!(input instanceof HTMLInputElement) || input.type !== "hidden") throw new TypeError('COMBOBOX: Option "input" must reference a hidden input.');
        config.input = input;
      }
      return config;
    }
    _createHiddenInput() {
      if (this._config.input) {
        this._hiddenInput = this._config.input;
        this._inputDisabled = this._hiddenInput.disabled;
        return;
      }
      if (!this._config.name) return;
      this._hiddenInput = document.createElement("input");
      this._hiddenInput.type = "hidden";
      this._hiddenInput.name = this._config.name;
      (this._editor ? this._element : this._toggle).before(this._hiddenInput);
      this._ownsInput = true;
    }
    _removeExtraInputs() {
      for (const input of this._extraInputs) input.remove();
      this._extraInputs = [];
    }
    _readInputDisabled(records) {
      if (!this._ownsInput && records.some((record) => record.target === this._hiddenInput && record.attributeName === "disabled")) this._inputDisabled = this._hiddenInput.disabled;
    }
    _observeFormState() {
      this._formObserver.disconnect();
      if (this._element !== this._toggle) this._formObserver.observe(this._element, {
        attributes: true,
        attributeFilter: ["class"]
      });
      this._formObserver.observe(this._toggle, {
        attributes: true,
        attributeFilter: [
          "disabled",
          "class",
          "form"
        ]
      });
      if (this._hiddenInput) this._formObserver.observe(this._hiddenInput, {
        attributes: true,
        attributeFilter: [
          "disabled",
          "name",
          "form"
        ]
      });
      const fieldsets = /* @__PURE__ */ new Set();
      for (const element of [this._toggle, this._hiddenInput]) for (let parent = element?.parentElement; parent; parent = parent.parentElement) if (parent.matches("fieldset")) fieldsets.add(parent);
      for (const fieldset of fieldsets) this._formObserver.observe(fieldset, {
        attributes: true,
        attributeFilter: ["disabled"]
      });
      const form = this._hiddenInput ? this._hiddenInput.form : this._toggle instanceof HTMLInputElement || this._toggle instanceof HTMLButtonElement ? this._toggle.form : this._toggle.closest("form");
      if (form !== this._form) {
        EventHandler.off(this._form, `reset${EVENT_KEY4}`, this._resetHandler);
        EventHandler.off(this._form, `submit${EVENT_KEY4}`, this._submitHandler);
        this._form = form;
        EventHandler.on(this._form, `reset${EVENT_KEY4}`, this._resetHandler);
        EventHandler.on(this._form, `submit${EVENT_KEY4}`, this._submitHandler);
      }
    }
    async _showMenu(focus) {
      if (this._isDisabled() || this._isShown() || this._editor && !this._getVisibleItems().length) return;
      const search = this._editor || isDisabled(this._searchInput) ? null : this._searchInput;
      await this._menuInstance.show(focus ?? (search ? () => search.focus({ preventScroll: true }) : void 0));
    }
    _createMenuInstance() {
      this._menuInstance = new ComboboxMenu(this._toggle, {
        menu: this._menu,
        reference: this._editor ? this._element : "toggle",
        autoClose: this._config.multiple ? "outside" : true,
        boundary: this._config.boundary,
        offset: this._config.offset,
        placement: this._config.placement,
        floatingConfig: this._editor ? (config) => ({
          ...config,
          middleware: [...config.middleware, {
            name: "comboboxSize",
            fn: ({ elements, rects }) => {
              if (this._element) elements.floating.style.minWidth = `${rects.reference.width}px`;
              return {};
            }
          }]
        }) : null
      });
    }
    _addEventListeners() {
      for (const type of [
        "show",
        "shown",
        "hide",
        "hidden"
      ]) {
        const event = Menu.eventName(type);
        const handler = (menuEvent) => {
          if (!this._element) return;
          if (type === "hidden" && this._editor) this._setActiveItem(null);
          if (EventHandler.trigger(this._element, this.constructor.eventName(type))?.defaultPrevented || !this._element) {
            menuEvent.preventDefault();
            return;
          }
          if (type === "show" && !menuEvent.defaultPrevented && this._searchInput && !this._editor) {
            this._searchInput.value = "";
            this._filterItems("");
          }
        };
        this._menuEventHandlers.set(event, handler);
        EventHandler.on(this._toggle, event, handler);
      }
      EventHandler.on(this._menu, `click${EVENT_KEY4}`, SELECTOR_MENU_ITEM, (event) => {
        const item = event.target.closest(SELECTOR_MENU_ITEM);
        if (!item || isDisabled(item)) return;
        event.preventDefault();
        event.stopPropagation();
        this._selectItem(item);
      });
      EventHandler.on(this._toggle, `keydown${EVENT_KEY4}`, (event) => {
        if (this._editor) this._handleEditorKeydown(event);
        else this._handleToggleKeydown(event);
      });
      EventHandler.on(this._menu, `keydown${EVENT_KEY4}`, (event) => {
        this._handleMenuKeydown(event);
      });
      if (this._editor) {
        this._addEditorListeners();
        return;
      }
      if (this._searchInput) {
        EventHandler.on(this._toggle, `mousedown${EVENT_KEY4}`, (event) => {
          if (event.button === 0 && !this._isShown() && !this._isDisabled() && !isDisabled(this._searchInput)) event.preventDefault();
        });
        EventHandler.on(this._searchInput, `input${EVENT_KEY4}`, () => {
          this._filterItems(this._searchInput.value);
        });
        EventHandler.on(this._searchInput, `keydown${EVENT_KEY4}`, (event) => {
          if (event.isComposing || event.keyCode === 229) return;
          if (event.key === ARROW_DOWN_KEY2) {
            event.preventDefault();
            const items = this._getVisibleItems();
            if (items.length > 0) items[0].focus();
          }
          if (event.key === ESCAPE_KEY2) {
            this.hide();
            this._toggle?.focus();
          }
        });
      }
    }
    _selectItem(item) {
      if (this._isDisabled() || isDisabled(item) || !this._menu.contains(item)) return;
      const previous = this._getSelectedItems();
      if (this._config.multiple && !previous.includes(item) && this._config.maxItems !== null && previous.length >= this._config.maxItems) return;
      if (!this._config.multiple && previous.length === 1 && previous[0] === item) return;
      const changeId = this._changeId;
      const type = this._config.multiple && previous.includes(item) ? "remove" : "add";
      const event = EventHandler.trigger(this._element, `${type}${EVENT_KEY4}`, {
        value: item.dataset.bsValue,
        item
      });
      if (!this._element || event.defaultPrevented || changeId !== this._changeId || this._isDisabled() || isDisabled(item) || !this._menu.contains(item)) return;
      if (this._config.multiple) {
        item.classList.toggle(CLASS_NAME_SELECTED);
        setAriaAttribute(item, "aria-selected", item.classList.contains(CLASS_NAME_SELECTED));
      } else {
        for (const selected of previous) {
          selected.classList.remove(CLASS_NAME_SELECTED);
          selected.setAttribute("aria-selected", "false");
        }
        item.classList.add(CLASS_NAME_SELECTED);
        item.setAttribute("aria-selected", "true");
      }
      this._selectionChanged(item);
    }
    _selectionChanged(item, query = null) {
      this._query = query;
      this.update();
      const changeId = this._changeId;
      const { multiple } = this._config;
      const values = this.getValues();
      const value = multiple ? values : values[0] ?? "";
      const target = this._hiddenInput ?? this._element;
      for (const event of ["input", "change"]) {
        EventHandler.trigger(target, event);
        if (!this._element || changeId !== this._changeId) return;
      }
      EventHandler.trigger(this._element, EVENT_CHANGE, {
        value,
        item
      });
      if (!this._element || changeId !== this._changeId) return;
      if (this._editor) {
        this._setActiveItem(null);
        this._filterItems("");
        if (this._status) this._status.textContent = `${values.length} selected`;
      }
      if (!multiple && query === null) {
        this.hide();
        this._toggle?.focus();
      }
    }
    _updateToggleText() {
      if (this._editor) {
        this._renderEditor();
        return;
      }
      const selectedItems = this._getSelectedItems();
      if (selectedItems.length === 0) {
        this._showPlaceholder();
        return;
      }
      this._valueDisplay.classList.remove(CLASS_NAME_PLACEHOLDER);
      if (this._config.multiple && selectedItems.length > 1) this._valueDisplay.textContent = `${selectedItems.length} selected`;
      else {
        const item = selectedItems[0];
        const label = SelectorEngine.findOne(".menu-item-content > span:first-child", item);
        this._valueDisplay.textContent = label ? label.textContent : item.textContent.trim();
      }
    }
    _showPlaceholder() {
      const { placeholder } = this._config;
      this._valueDisplay.textContent = placeholder;
      this._valueDisplay.classList.toggle(CLASS_NAME_PLACEHOLDER, Boolean(placeholder));
    }
    _updateHiddenInput() {
      const input = this._hiddenInput;
      if (!input) return;
      const selected = this._getSelectedItems();
      const values = selected.filter((item) => !isDisabled(item)).map((item) => item.dataset.bsValue ?? "");
      const submittedValues = this._config.multiple ? values : [values[0] ?? ""];
      const disabled = this._inputDisabled || this._isDisabled() || selected.length > 0 && values.length === 0;
      if (this._ownsInput) {
        const anchor = this._editor ? this._element : this._toggle;
        const fields = [input, ...this._extraInputs];
        if (fields.at(-1).nextElementSibling !== anchor) for (const field of fields) anchor.before(field);
        const form = this._toggle.getAttribute("form");
        if (form === null) input.removeAttribute("form");
        else input.setAttribute("form", form);
      }
      input.value = submittedValues[0] ?? "";
      input.disabled = disabled || submittedValues.length === 0;
      for (let index = 1; index < submittedValues.length; index++) {
        let extra = this._extraInputs[index - 1];
        if (!extra) {
          extra = document.createElement("input");
          extra.type = "hidden";
          this._extraInputs.push(extra);
        }
        const previous = this._extraInputs[index - 2] ?? input;
        if (!previous.parentNode) extra.remove();
        else if (extra.previousElementSibling !== previous) previous.after(extra);
        extra.name = input.name;
        extra.value = submittedValues[index];
        extra.disabled = disabled;
        const form = input.getAttribute("form");
        if (form === null) extra.removeAttribute("form");
        else extra.setAttribute("form", form);
      }
      for (const extra of this._extraInputs.splice(Math.max(0, submittedValues.length - 1))) extra.remove();
      this._formObserver.takeRecords();
    }
    _getSelectedItems() {
      return SelectorEngine.find(`${SELECTOR_MENU_ITEM}.${CLASS_NAME_SELECTED}`, this._menu);
    }
    _getVisibleItems() {
      return SelectorEngine.find(SELECTOR_VISIBLE_ITEMS2, this._menu).filter((item) => {
        if (!this._editor) return isVisible(item);
        for (let current = item; current && current !== this._menu; current = current.parentElement) {
          const style = getComputedStyle(current);
          if (current.hidden || style.display === "none" || style.visibility === "hidden") return false;
        }
        return true;
      });
    }
    _filterItems(query) {
      const normalizedQuery = this._normalizeText(query.toLowerCase().trim());
      const items = SelectorEngine.find(SELECTOR_MENU_ITEM, this._menu);
      let visibleCount = 0;
      for (const item of items) {
        const text = this._normalizeText(item.textContent.toLowerCase().trim());
        const matches = !normalizedQuery || text.includes(normalizedQuery);
        item.style.display = matches ? "" : "none";
        if (matches) visibleCount++;
      }
      if (this._noResults) this._noResults.classList.toggle("d-none", visibleCount > 0);
    }
    _normalizeText(text) {
      if (this._config.searchNormalize) return text.normalize("NFD").replace(/[\u0300-\u036F]/g, "");
      return text;
    }
    _handleToggleKeydown(event) {
      if (event.isComposing || event.keyCode === 229) return;
      const { key } = event;
      if (key === ARROW_DOWN_KEY2 || key === ARROW_UP_KEY2) {
        event.preventDefault();
        const focusItem = () => {
          const items = this._getVisibleItems();
          ((key === ARROW_DOWN_KEY2 ? items[0] : items.at(-1)) ?? (isDisabled(this._searchInput) ? this._toggle : this._searchInput))?.focus();
        };
        if (this._isShown()) focusItem();
        else this._showMenu(focusItem);
        return;
      }
      if (key === ESCAPE_KEY2 && this._isShown()) {
        event.preventDefault();
        event.stopPropagation();
        this.hide();
        return;
      }
      if ((key === ENTER_KEY2 || key === SPACE_KEY2) && !this._isShown()) {
        event.preventDefault();
        this.show();
      }
    }
    _handleMenuKeydown(event) {
      if (event.isComposing || event.keyCode === 229) return;
      const { key, target } = event;
      if (key === ESCAPE_KEY2) {
        event.preventDefault();
        event.stopPropagation();
        this.hide();
        this._toggle?.focus();
        return;
      }
      if (key === TAB_KEY2) {
        this.hide();
        return;
      }
      const isInput = target.matches("input");
      if (key === ARROW_DOWN_KEY2 || key === ARROW_UP_KEY2) {
        event.preventDefault();
        const items = this._getVisibleItems();
        if (items.length > 0) getNextActiveElement(items, target, key === ARROW_DOWN_KEY2, !items.includes(target)).focus();
        return;
      }
      if ((key === HOME_KEY2 || key === END_KEY2) && !isInput) {
        event.preventDefault();
        const items = this._getVisibleItems();
        if (items.length > 0) (key === HOME_KEY2 ? items[0] : items.at(-1)).focus();
        return;
      }
      if ((key === ENTER_KEY2 || key === SPACE_KEY2) && !isInput) {
        event.preventDefault();
        const item = target.closest(SELECTOR_MENU_ITEM);
        if (item && !isDisabled(item)) this._selectItem(item);
      }
    }
  };
  EventHandler.on(document, EVENT_CLICK_DATA_API4, SELECTOR_DATA_TOGGLE3, function(event) {
    const instance = Combobox.getOrCreateInstance(this);
    if (this.matches("input") || this.querySelector(".combobox-input, .form-ghost")) {
      if (!event.target.closest(".chip")) {
        instance.focus();
        instance.show();
      }
      return;
    }
    event.preventDefault();
    instance.toggle();
  });
  onDocumentReady("DOMContentLoaded", () => {
    for (const toggle of SelectorEngine.find(SELECTOR_DATA_TOGGLE3)) Combobox.getOrCreateInstance(toggle);
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/scroll-lock.js
  var CLASS_NAME_OPEN = "dialog-open";
  var SELECTOR_FIXED_CONTENT = ".fixed-top, .fixed-bottom, .is-fixed";
  var owners = /* @__PURE__ */ new Map();
  var restore = null;
  var observer = null;
  var getStyleChange = (element, property, offset3) => {
    const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0;
    return {
      element,
      property,
      value: element.style.getPropertyValue(property),
      priority: element.style.getPropertyPriority(property),
      adjustedValue: `${value + offset3}px`
    };
  };
  var releaseUnusedLock = () => {
    for (const [owner, onDetach] of owners) if (!owner.isConnected) {
      owners.delete(owner);
      if (onDetach) queueMicrotask(onDetach);
    } else if (!owner.open) owners.delete(owner);
    if (owners.size === 0 && restore) {
      observer?.disconnect();
      observer = null;
      restore();
      restore = null;
    }
  };
  var lockScroll = (owner, onDetach) => {
    releaseUnusedLock();
    if (owners.has(owner)) return;
    owners.set(owner, onDetach);
    if (owners.size > 1) return;
    const root = document.documentElement;
    const alreadyLocked = root.classList.contains(CLASS_NAME_OPEN);
    const initialWidth = root.offsetWidth;
    const viewportWidth = root.clientWidth;
    const initialLeft = root.getBoundingClientRect().left + root.clientLeft + window.scrollX;
    const changes = [];
    const fixed = SelectorEngine.find(SELECTOR_FIXED_CONTENT).filter((element) => !element.closest("dialog") && getComputedStyle(element).position === "fixed" && element.clientWidth >= viewportWidth).map((element) => ({
      element,
      width: element.offsetWidth
    }));
    root.classList.add(CLASS_NAME_OPEN);
    const width = Math.max(0, root.offsetWidth - initialWidth);
    const side = initialLeft > root.getBoundingClientRect().left + root.clientLeft + window.scrollX ? "left" : "right";
    const fixedChanges = fixed.map((item) => ({
      element: item.element,
      width: Math.max(0, item.element.offsetWidth - item.width)
    }));
    if (width > 0) changes.push(getStyleChange(root, `padding-${side}`, width));
    for (const item of fixedChanges) if (item.width > 0) changes.push(getStyleChange(item.element, `margin-${side}`, item.width));
    for (const { element, property, adjustedValue } of changes) element.style.setProperty(property, adjustedValue, "important");
    restore = () => {
      for (const { element, property, value, priority } of changes) if (value) element.style.setProperty(property, value, priority);
      else element.style.removeProperty(property);
      if (!alreadyLocked) root.classList.remove(CLASS_NAME_OPEN);
    };
    observer = new MutationObserver(releaseUnusedLock);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open"]
    });
  };
  var unlockScroll = (owner) => {
    owners.delete(owner);
    releaseUnusedLock();
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dialog-base.js
  var DialogBase = class extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      this._isTransitioning = false;
      this._opening = false;
      this._active = Boolean(this._element?.open);
      this._openedAsModal = Boolean(this._element?.matches(":modal"));
      this._operation = 0;
      this._returnFocus = null;
      this._closedBy = void 0;
      this._cancelTransition = null;
      this._addDialogListeners();
    }
    static get NAME() {
      return "dialogbase";
    }
    toggle(relatedTarget) {
      return this._element?.open ? this.hide() : this.show(relatedTarget);
    }
    async show(relatedTarget) {
      if (!this._canShow(relatedTarget)) return;
      await this._show(relatedTarget);
    }
    async hide() {
      if (!this._canHide()) return;
      await this._hide();
    }
    _canShow(relatedTarget) {
      if (this._active && this._element?.isConnected && !this._element.open) {
        unlockScroll(this._element);
        this._finishHide();
      }
      if (!this._element?.isConnected || this._element.open || this._isTransitioning) return false;
      return !EventHandler.trigger(this._element, this.constructor.eventName("show"), { relatedTarget }).defaultPrevented;
    }
    async _show(relatedTarget, returnFocus = relatedTarget) {
      if (!this._element?.isConnected || this._element.open || this._isTransitioning) return;
      const operation = ++this._operation;
      this._isTransitioning = true;
      this._opening = true;
      this._active = true;
      const previousFocus = this._element.ownerDocument.activeElement;
      this._returnFocus = returnFocus === void 0 && previousFocus instanceof HTMLElement ? previousFocus : returnFocus ?? null;
      this._onBeforeShow();
      const { modal, preventBodyScroll } = this._getShowOptions();
      this._showElement({
        modal,
        preventBodyScroll
      });
      if (!this._element || this._operation !== operation) return;
      if (!this._element.open) {
        this._clearOpenState();
        this._active = false;
        this._returnFocus = null;
        this._isTransitioning = false;
        this._opening = false;
        return;
      }
      await this._queueLifecycle(() => {
        if (this._operation !== operation || !this._element.open || !this._element.isConnected) return;
        this._isTransitioning = false;
        this._opening = false;
        EventHandler.trigger(this._element, this.constructor.eventName("shown"), { relatedTarget });
      }, this._isAnimated());
    }
    _canHide() {
      if (!this._element?.open || this._isTransitioning && !this._opening) return false;
      return !EventHandler.trigger(this._element, this.constructor.eventName("hide")).defaultPrevented;
    }
    async _hide(restoreFocus = true) {
      if (!this._element?.open || this._isTransitioning && !this._opening) return;
      const operation = ++this._operation;
      this._cancelTransition?.();
      this._isTransitioning = true;
      this._opening = false;
      if (!restoreFocus) this._returnFocus = null;
      this._hideElement();
      await this._queueLifecycle(() => {
        if (this._operation === operation) {
          this._closeAndCleanup();
          if (this._element && !this._element.open && this._operation === operation) this._finishHide();
        }
      }, this._shouldDeferClose());
    }
    dispose() {
      if (!this._element) return;
      this._cancelTransition?.();
      if (this._element.open) {
        this._hideChildComponents();
        this._closeAndCleanup();
      }
      if (!this._element) return;
      unlockScroll(this._element);
      this._clearOpenState();
      EventHandler.off(this._element, "cancel", this._cancelHandler);
      EventHandler.off(this._element, "close", this._closeHandler);
      EventHandler.off(this._element, "toggle", this._toggleHandler);
      super.dispose();
    }
    _getShowOptions() {
      return {
        modal: true,
        preventBodyScroll: true
      };
    }
    _onBeforeShow() {
    }
    _onAfterHide() {
    }
    _isAnimated() {
      return !this._element.classList.contains(this._getInstantClassName());
    }
    _getInstantClassName() {
      return "dialog-instant";
    }
    _getStaticClassName() {
      return "dialog-static";
    }
    _onCancel() {
    }
    _showElement({ modal = true, preventBodyScroll = true } = {}) {
      this._openedAsModal = modal;
      this._closedBy = this._element.getAttribute("closedby");
      this._element.setAttribute("closedby", modal && this._config.keyboard ? "closerequest" : "none");
      this._element.classList.toggle("dialog-no-backdrop", !this._config.backdrop);
      if (modal) this._element.showModal();
      else this._element.show();
      if (preventBodyScroll && this._element?.open) {
        const element = this._element;
        lockScroll(element, () => {
          if (this._element === element && this._active && !element.isConnected) {
            this._hideChildComponents();
            this._closeAndCleanup();
            this._finishHide();
          }
        });
      }
    }
    _hideElement() {
      this._hideChildComponents();
      this._element.classList.add("hiding");
    }
    _closeAndCleanup() {
      const element = this._element;
      element.close();
      unlockScroll(element);
    }
    _clearOpenState() {
      this._openedAsModal = false;
      this._element.classList.remove("hiding", "dialog-no-backdrop", this._getStaticClassName());
      if (this._closedBy === null) this._element.removeAttribute("closedby");
      else if (this._closedBy !== void 0) this._element.setAttribute("closedby", this._closedBy);
      this._closedBy = void 0;
      this._onAfterHide();
    }
    _finishHide() {
      const element = this._element;
      const trigger2 = this._returnFocus;
      const { activeElement, body } = element.ownerDocument;
      const restoreFocus = activeElement === body || element.contains(activeElement);
      this._cancelTransition?.();
      this._clearOpenState();
      this._active = false;
      this._returnFocus = null;
      this._isTransitioning = false;
      this._opening = false;
      this._operation++;
      if (trigger2 && restoreFocus && isVisible(trigger2)) trigger2.focus({ preventScroll: true });
      EventHandler.trigger(element, this.constructor.eventName("hidden"));
    }
    _queueLifecycle(callback, animated) {
      if (!animated) {
        callback();
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        const cancel = executeAfterTransition(() => {
          this._cancelTransition = null;
          callback();
          resolve();
        }, this._element);
        this._cancelTransition = () => {
          cancel?.();
          this._cancelTransition = null;
          resolve();
        };
      });
    }
    _shouldDeferClose() {
      return false;
    }
    _triggerBackdropTransition() {
      if (EventHandler.trigger(this._element, this.constructor.eventName("hidePrevented")).defaultPrevented) return;
      const staticClass = this._getStaticClassName();
      this._element.classList.add(staticClass);
      this._queueCallback(() => {
        this._element.classList.remove(staticClass);
      }, this._element);
    }
    _hideChildComponents() {
      for (const el of SelectorEngine.find('[data-bs-toggle="tooltip"], [data-bs-toggle="popover"], [data-bs-toggle="datepicker"]', this._element)) {
        const instance = data_default.get(el, `bs.${el.getAttribute("data-bs-toggle")}`);
        if (instance && typeof instance.hide === "function") instance.hide();
      }
      for (const el of SelectorEngine.find(".toast.show", this._element)) {
        const instance = data_default.get(el, "bs.toast");
        if (instance && typeof instance.hide === "function") instance.hide();
      }
    }
    _addDialogListeners() {
      if (!this._element) return;
      const eventKey = this.constructor.EVENT_KEY;
      this._closeHandler = () => {
        if (!this._element.open) {
          unlockScroll(this._element);
          if (this._active) {
            this._hideChildComponents();
            this._finishHide();
          }
        }
      };
      EventHandler.on(this._element, "close", this._closeHandler);
      this._toggleHandler = () => {
        if (this._element.open && !this._active) {
          this._active = true;
          this._openedAsModal = this._element.matches(":modal");
        }
      };
      EventHandler.on(this._element, "toggle", this._toggleHandler);
      this._cancelHandler = (event) => {
        if (event.target !== this._element) return;
        event.preventDefault();
        if (!this._config.keyboard) {
          this._triggerBackdropTransition();
          return;
        }
        this._onCancel();
        this.hide();
      };
      EventHandler.on(this._element, "cancel", this._cancelHandler);
      EventHandler.on(this._element, `keydown${eventKey}`, (event) => {
        if (event.key !== "Escape" || event.defaultPrevented || !this._element.open || event.target.closest("dialog") !== this._element) return;
        if (this._openedAsModal && this._config.keyboard) return;
        event.preventDefault();
        if (!this._config.keyboard) {
          if (this._openedAsModal) this._triggerBackdropTransition();
          return;
        }
        this._onCancel();
        this.hide();
      });
      const isOutside = (event) => {
        const { left, right, top, bottom } = this._element.getBoundingClientRect();
        return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
      };
      let backdropPress = false;
      EventHandler.on(this._element, `pointerdown${eventKey}`, (event) => {
        backdropPress = event.button === 0 && event.target === this._element && isOutside(event);
      });
      EventHandler.on(this._element, `pointercancel${eventKey}`, () => {
        backdropPress = false;
      });
      EventHandler.on(this._element, `click${eventKey}`, (event) => {
        const startedOutside = backdropPress;
        backdropPress = false;
        if (!startedOutside || !event.detail || event.target !== this._element || !this._openedAsModal || !isOutside(event)) return;
        if (this._config.backdrop === false) return;
        if (this._config.backdrop === "static") {
          this._triggerBackdropTransition();
          return;
        }
        this.hide();
      });
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/dialog.js
  var NAME5 = "dialog";
  var EVENT_KEY5 = `.bs.dialog`;
  var DATA_API_KEY5 = ".data-api";
  var EVENT_CANCEL = `cancel${EVENT_KEY5}`;
  var EVENT_CLICK_DATA_API5 = `click${EVENT_KEY5}${DATA_API_KEY5}`;
  var CLASS_NAME_NONMODAL = "dialog-nonmodal";
  var CLASS_NAME_INSTANT = "dialog-instant";
  var CLASS_NAME_SWAP_IN = "dialog-swap-in";
  var SELECTOR_DATA_TOGGLE4 = '[data-bs-toggle="dialog"]';
  var Default5 = {
    backdrop: true,
    keyboard: true,
    modal: true
  };
  var DefaultType5 = {
    backdrop: "(boolean|string)",
    keyboard: "boolean",
    modal: "boolean"
  };
  var _a2;
  var Dialog = (_a2 = class extends DialogBase {
    constructor(element, config) {
      super(element, config);
    }
    static get Default() {
      return Default5;
    }
    static get DefaultType() {
      return DefaultType5;
    }
    static get NAME() {
      return NAME5;
    }
    static _handleDataApiClick(trigger2, event) {
      const target = SelectorEngine.getElementFromSelector(trigger2);
      if (!(target instanceof HTMLDialogElement) || isDisabled(trigger2)) return;
      if (["A", "AREA"].includes(trigger2.tagName)) event.preventDefault();
      const config = Manipulator.getDataAttributes(trigger2);
      const currentDialog = trigger2.closest("dialog.dialog[open]");
      if (currentDialog === target) return;
      if (!(currentDialog && currentDialog !== target)) {
        _a2.getOrCreateInstance(target, config).toggle(trigger2);
        return;
      }
      if (currentDialog.classList.contains(CLASS_NAME_SWAP_IN)) return;
      const newDialog = _a2.getOrCreateInstance(target, config);
      const currentInstance = _a2.getOrCreateInstance(currentDialog);
      if (!newDialog._canShow(trigger2) || !currentInstance._canHide()) return;
      const returnFocus = currentInstance._returnFocus;
      const wasInstant = currentDialog.classList.contains(CLASS_NAME_INSTANT);
      target.classList.add(CLASS_NAME_SWAP_IN);
      newDialog._show(trigger2, returnFocus).finally(() => {
        target.classList.remove(CLASS_NAME_SWAP_IN);
      });
      if (target.open) {
        currentDialog.classList.add(CLASS_NAME_INSTANT);
        currentInstance._hide(false).finally(() => {
          if (!wasInstant) currentDialog.classList.remove(CLASS_NAME_INSTANT);
        });
      }
    }
    handleUpdate() {
    }
    _getShowOptions() {
      return {
        modal: this._config.modal,
        preventBodyScroll: this._config.modal
      };
    }
    _onBeforeShow() {
      if (!this._config.modal) this._element.classList.add(CLASS_NAME_NONMODAL);
    }
    _onAfterHide() {
      this._element.classList.remove(CLASS_NAME_NONMODAL);
    }
    _shouldDeferClose() {
      return this._isAnimated();
    }
    _onCancel() {
      EventHandler.trigger(this._element, EVENT_CANCEL);
    }
  }, EventHandler.on(document, EVENT_CLICK_DATA_API5, SELECTOR_DATA_TOGGLE4, function(event) {
    _a2._handleDataApiClick(this, event);
  }), _a2);
  enableDismissTrigger(Dialog);

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/swipe.js
  var NAME6 = "swipe";
  var EVENT_KEY6 = ".bs.swipe";
  var EVENT_TOUCHSTART = `touchstart${EVENT_KEY6}`;
  var EVENT_TOUCHMOVE = `touchmove${EVENT_KEY6}`;
  var EVENT_TOUCHEND = `touchend${EVENT_KEY6}`;
  var EVENT_TOUCHCANCEL = `touchcancel${EVENT_KEY6}`;
  var EVENT_POINTERDOWN2 = `pointerdown${EVENT_KEY6}`;
  var EVENT_POINTERUP = `pointerup${EVENT_KEY6}`;
  var EVENT_POINTERCANCEL = `pointercancel${EVENT_KEY6}`;
  var POINTER_TYPE_TOUCH = "touch";
  var POINTER_TYPE_PEN = "pen";
  var CLASS_NAME_POINTER_EVENT = "pointer-event";
  var SWIPE_THRESHOLD = 40;
  var Default6 = {
    endCallback: null,
    leftCallback: null,
    rightCallback: null,
    upCallback: null,
    downCallback: null
  };
  var DefaultType6 = {
    endCallback: "(function|null)",
    leftCallback: "(function|null)",
    rightCallback: "(function|null)",
    upCallback: "(function|null)",
    downCallback: "(function|null)"
  };
  var Swipe = class Swipe2 extends Config {
    constructor(element, config) {
      super();
      this._element = element;
      if (!element || !Swipe2.isSupported()) return;
      this._config = this._getConfig(config);
      this._deltaX = 0;
      this._deltaY = 0;
      this._pointerId = null;
      this._touchStart = null;
      this._supportPointerEvents = Boolean(window.PointerEvent);
      this._initEvents();
    }
    static get Default() {
      return Default6;
    }
    static get DefaultType() {
      return DefaultType6;
    }
    static get NAME() {
      return NAME6;
    }
    dispose() {
      EventHandler.off(this._element, EVENT_KEY6);
      this._element?.classList.remove(CLASS_NAME_POINTER_EVENT);
    }
    _start(event) {
      if (!this._supportPointerEvents) {
        this._touchStart = event.touches.length === 1 ? event.touches[0] : null;
        this._deltaX = 0;
        this._deltaY = 0;
        return;
      }
      if (this._eventIsPointerPenTouch(event)) {
        this._pointerId = event.pointerId;
        this._deltaX = event.clientX;
        this._deltaY = event.clientY;
      }
    }
    _end(event) {
      if (this._supportPointerEvents) {
        if (!this._eventIsPointerPenTouch(event) || this._pointerId !== event.pointerId) return;
        this._pointerId = null;
        this._deltaX = event.clientX - this._deltaX;
        this._deltaY = event.clientY - this._deltaY;
      } else if (!this._touchStart) return;
      this._touchStart = null;
      this._handleSwipe();
      execute(this._config.endCallback);
    }
    _move(event) {
      if (event.touches.length !== 1) this._touchStart = null;
      if (!this._touchStart) return;
      this._deltaX = event.touches[0].clientX - this._touchStart.clientX;
      this._deltaY = event.touches[0].clientY - this._touchStart.clientY;
    }
    _handleSwipe() {
      const absDeltaX = Math.abs(this._deltaX);
      const absDeltaY = Math.abs(this._deltaY);
      if (absDeltaY > absDeltaX && absDeltaY > SWIPE_THRESHOLD) {
        const direction = this._deltaY > 0 ? "down" : "up";
        this._deltaX = 0;
        this._deltaY = 0;
        execute(direction === "down" ? this._config.downCallback : this._config.upCallback);
        return;
      }
      if (absDeltaX > SWIPE_THRESHOLD) {
        const direction = absDeltaX / this._deltaX;
        this._deltaX = 0;
        this._deltaY = 0;
        if (!direction) return;
        execute(direction > 0 ? this._config.rightCallback : this._config.leftCallback);
        return;
      }
      this._deltaX = 0;
      this._deltaY = 0;
    }
    _initEvents() {
      if (this._supportPointerEvents) {
        EventHandler.on(this._element, EVENT_POINTERDOWN2, (event) => this._start(event));
        EventHandler.on(this._element, EVENT_POINTERUP, (event) => this._end(event));
        EventHandler.on(this._element, EVENT_POINTERCANCEL, (event) => {
          if (this._pointerId === event.pointerId) this._pointerId = null;
        });
        this._element.classList.add(CLASS_NAME_POINTER_EVENT);
      } else {
        EventHandler.on(this._element, EVENT_TOUCHSTART, (event) => this._start(event));
        EventHandler.on(this._element, EVENT_TOUCHMOVE, (event) => this._move(event));
        EventHandler.on(this._element, EVENT_TOUCHEND, (event) => this._end(event));
        EventHandler.on(this._element, EVENT_TOUCHCANCEL, () => {
          this._touchStart = null;
        });
      }
    }
    _eventIsPointerPenTouch(event) {
      return this._supportPointerEvents && (event.pointerType === POINTER_TYPE_PEN || event.pointerType === POINTER_TYPE_TOUCH);
    }
    static isSupported() {
      return "ontouchstart" in document.documentElement || navigator.maxTouchPoints > 0;
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/drawer.js
  var NAME7 = "drawer";
  var EVENT_KEY7 = `.bs.drawer`;
  var DATA_API_KEY6 = ".data-api";
  var EVENT_LOAD_DATA_API2 = `load${EVENT_KEY7}${DATA_API_KEY6}`;
  var EVENT_RESIZE = `resize${EVENT_KEY7}`;
  var EVENT_CLICK_DATA_API6 = `click${EVENT_KEY7}${DATA_API_KEY6}`;
  var SELECTOR_DATA_TOGGLE5 = '[data-bs-toggle="drawer"]';
  var SELECTOR_RESPONSIVE = 'dialog[class*="\\:drawer"]';
  var SELECTOR_OPEN = 'dialog.drawer[open], dialog[open][class*="\\:drawer"]';
  var SELECTOR_RESIZE = `${SELECTOR_OPEN}, ${SELECTOR_RESPONSIVE}`;
  var inlineAttributes = /* @__PURE__ */ new WeakMap();
  var drawerIsInline = (element) => element.matches(SELECTOR_RESPONSIVE) && getComputedStyle(element).getPropertyValue("--drawer-inline").trim() === "1";
  var syncInlineSemantics = (element, inline2) => {
    const saved = inlineAttributes.get(element);
    if (inline2 && !saved) {
      const attributes = /* @__PURE__ */ new Map();
      for (const name of [
        "role",
        "aria-label",
        "aria-labelledby",
        "aria-describedby",
        "aria-modal"
      ]) {
        attributes.set(name, element.getAttribute(name));
        element.removeAttribute(name);
      }
      element.setAttribute("role", "presentation");
      inlineAttributes.set(element, attributes);
    } else if (!inline2 && saved) {
      for (const [name, value] of saved) if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
      inlineAttributes.delete(element);
    }
  };
  var Default7 = {
    backdrop: true,
    keyboard: true,
    scroll: false
  };
  var DefaultType7 = {
    backdrop: "(boolean|string)",
    keyboard: "boolean",
    scroll: "boolean"
  };
  var _a3;
  var Drawer = (_a3 = class extends DialogBase {
    constructor(element, config) {
      super(element, config);
      this._swipeHelper = null;
      this._resizeObserver = null;
      this._resizeFrame = null;
      this._initResizeObserver();
    }
    static get Default() {
      return Default7;
    }
    static get DefaultType() {
      return DefaultType7;
    }
    static get NAME() {
      return NAME7;
    }
    static _toggleDrawer(target, trigger2) {
      const drawer = _a3.getOrCreateInstance(target, Manipulator.getDataAttributes(trigger2));
      if (target.open) {
        drawer.hide();
        return;
      }
      const other = SelectorEngine.findOne(SELECTOR_OPEN);
      if (!other) {
        drawer.show(trigger2);
        return;
      }
      const source = _a3.getOrCreateInstance(other);
      if (!drawer._canShow(trigger2) || !source._canHide()) return;
      const returnFocus = other.contains(trigger2) ? source._returnFocus : trigger2;
      drawer._show(trigger2, returnFocus);
      if (target.open) source._hide(false);
    }
    dispose() {
      if (this._swipeHelper) this._swipeHelper.dispose();
      if (this._resizeObserver) this._resizeObserver.disconnect();
      if (this._resizeFrame !== null) cancelAnimationFrame(this._resizeFrame);
      super.dispose();
    }
    _getShowOptions() {
      return {
        modal: Boolean(this._config.backdrop) || !this._config.scroll,
        preventBodyScroll: !this._config.scroll
      };
    }
    _onBeforeShow() {
      this._swipeHelper?.dispose();
      this._swipeHelper = null;
      this._initSwipe();
    }
    _canShow(relatedTarget) {
      return !this._isInline() && super._canShow(relatedTarget);
    }
    async _show(relatedTarget, returnFocus = relatedTarget) {
      if (this._isInline()) return;
      await super._show(relatedTarget, returnFocus);
      if (this._element?.open && this._isInline()) await this.hide();
    }
    _onAfterHide() {
      syncInlineSemantics(this._element, this._isInline());
    }
    _isInline() {
      return Boolean(this._element && drawerIsInline(this._element));
    }
    _getInstantClassName() {
      return "drawer-instant";
    }
    _getStaticClassName() {
      return "drawer-static";
    }
    _shouldDeferClose() {
      return this._isAnimated();
    }
    _initResizeObserver() {
      const navbar = this._element?.closest(".navbar");
      if (!navbar || typeof ResizeObserver === "undefined") return;
      this._resizeObserver = new ResizeObserver(() => {
        if (this._resizeFrame !== null) cancelAnimationFrame(this._resizeFrame);
        this._resizeFrame = requestAnimationFrame(() => {
          this._resizeFrame = null;
          if (this._element.open && getComputedStyle(this._element).position !== "fixed") this.hide();
        });
      });
      this._resizeObserver.observe(navbar);
    }
    _initSwipe() {
      if (this._swipeHelper || !Swipe.isSupported()) return;
      const swipeConfig = {};
      const element = this._element;
      const rtl = element.matches(":dir(rtl)");
      if (element.classList.contains("drawer-bottom")) swipeConfig.downCallback = () => this.hide();
      else if (element.classList.contains("drawer-top")) swipeConfig.upCallback = () => this.hide();
      else if (element.classList.contains("drawer-end")) if (rtl) swipeConfig.leftCallback = () => this.hide();
      else swipeConfig.rightCallback = () => this.hide();
      else if (rtl) swipeConfig.rightCallback = () => this.hide();
      else swipeConfig.leftCallback = () => this.hide();
      this._swipeHelper = new Swipe(SelectorEngine.findOne(".drawer-header", element) || element, swipeConfig);
    }
  }, EventHandler.on(document, EVENT_CLICK_DATA_API6, SELECTOR_DATA_TOGGLE5, function(event) {
    const target = SelectorEngine.getElementFromSelector(this);
    if (!(target instanceof HTMLDialogElement) || isDisabled(this)) return;
    if (["A", "AREA"].includes(this.tagName)) event.preventDefault();
    _a3._toggleDrawer(target, this);
  }), _a3);
  EventHandler.on(window, EVENT_LOAD_DATA_API2, () => {
    for (const element of SelectorEngine.find(SELECTOR_OPEN)) Drawer.getOrCreateInstance(element);
  });
  onDocumentReady(`DOMContentLoaded${EVENT_KEY7}${DATA_API_KEY6}`, () => {
    for (const element of SelectorEngine.find(SELECTOR_RESPONSIVE)) syncInlineSemantics(element, !element.open && drawerIsInline(element));
  });
  document.addEventListener("beforetoggle", (event) => {
    if (event.target instanceof HTMLDialogElement && event.newState === "open") syncInlineSemantics(event.target, false);
  }, true);
  document.addEventListener("close", (event) => {
    if (event.target instanceof HTMLDialogElement && event.target.matches(SELECTOR_RESPONSIVE)) syncInlineSemantics(event.target, !event.target.open && drawerIsInline(event.target));
  }, true);
  EventHandler.on(window, EVENT_RESIZE, () => {
    for (const element of SelectorEngine.find(SELECTOR_RESIZE)) {
      const inline2 = drawerIsInline(element);
      syncInlineSemantics(element, !element.open && inline2);
      if (element.open && (inline2 || getComputedStyle(element).position !== "fixed")) Drawer.getOrCreateInstance(element).hide();
    }
  });
  enableDismissTrigger(Drawer);

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/sanitizer.js
  var ARIA_ATTRIBUTE_PATTERN = /^aria-[\w-]*$/i;
  var DefaultAllowlist = {
    "*": [
      "class",
      "dir",
      "id",
      "lang",
      "role",
      ARIA_ATTRIBUTE_PATTERN
    ],
    a: [
      "target",
      "href",
      "title",
      "rel"
    ],
    area: [],
    b: [],
    br: [],
    col: [],
    code: [],
    dd: [],
    div: [],
    dl: [],
    dt: [],
    em: [],
    hr: [],
    h1: [],
    h2: [],
    h3: [],
    h4: [],
    h5: [],
    h6: [],
    i: [],
    img: [
      "src",
      "srcset",
      "alt",
      "title",
      "width",
      "height"
    ],
    li: [],
    ol: [],
    p: [],
    pre: [],
    s: [],
    small: [],
    span: [],
    sub: [],
    sup: [],
    strong: [],
    u: [],
    ul: []
  };
  var uriAttributes = /* @__PURE__ */ new Set([
    "background",
    "cite",
    "href",
    "itemtype",
    "longdesc",
    "poster",
    "src",
    "xlink:href"
  ]);
  var SAFE_URL_PATTERN = /^(?!(?:javascript|data|vbscript):)(?:[a-z0-9+.-]+:|[^&:/?#]*(?:[/?#]|$))/i;
  var DATA_URL_PATTERN = /^data:(?:image\/(?:bmp|gif|jpeg|jpg|png|tiff|webp)|video\/(?:mpeg|mp4|ogg|webm)|audio\/(?:mp3|oga|ogg|opus));base64,[\d+/a-z=]+$/i;
  var allowedAttribute = (attribute, allowedAttributeList) => {
    const attributeName = attribute.nodeName.toLowerCase();
    if (allowedAttributeList.includes(attributeName)) {
      if (uriAttributes.has(attributeName)) return Boolean(SAFE_URL_PATTERN.test(attribute.nodeValue) || DATA_URL_PATTERN.test(attribute.nodeValue));
      return true;
    }
    return allowedAttributeList.filter((attributeRegex) => attributeRegex instanceof RegExp).some((regex) => regex.test(attributeName));
  };
  function sanitizeHtml(unsafeHtml, allowList, sanitizeFunction) {
    if (!unsafeHtml.length) return unsafeHtml;
    if (sanitizeFunction && typeof sanitizeFunction === "function") return sanitizeFunction(unsafeHtml);
    const createdDocument = new window.DOMParser().parseFromString(unsafeHtml, "text/html");
    const elements = [...createdDocument.body.querySelectorAll("*")];
    for (const element of elements) {
      const elementName = element.nodeName.toLowerCase();
      if (!Object.keys(allowList).includes(elementName)) {
        element.remove();
        continue;
      }
      const attributeList = [...element.attributes];
      const allowedAttributes = [...allowList["*"] || [], ...allowList[elementName] || []];
      for (const attribute of attributeList) if (!allowedAttribute(attribute, allowedAttributes)) element.removeAttribute(attribute.nodeName);
    }
    return createdDocument.body.innerHTML;
  }

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/util/template-factory.js
  var NAME8 = "TemplateFactory";
  var Default8 = {
    allowList: DefaultAllowlist,
    content: {},
    extraClass: "",
    html: false,
    sanitize: true,
    sanitizeFn: null,
    template: "<div></div>"
  };
  var DefaultType8 = {
    allowList: "object",
    content: "object",
    extraClass: "(string|function)",
    html: "boolean",
    sanitize: "boolean",
    sanitizeFn: "(null|function)",
    template: "string"
  };
  var DefaultContentType = {
    entry: "(string|element|function|null)",
    selector: "(string|element)"
  };
  var TemplateFactory = class extends Config {
    constructor(config) {
      super();
      this._config = this._getConfig(config);
    }
    static get Default() {
      return Default8;
    }
    static get DefaultType() {
      return DefaultType8;
    }
    static get NAME() {
      return NAME8;
    }
    getContent() {
      return Object.values(this._config.content).map((config) => this._resolvePossibleFunction(config)).filter(Boolean);
    }
    hasContent() {
      return this.getContent().length > 0;
    }
    changeContent(content) {
      this._checkContent(content);
      this._config.content = {
        ...this._config.content,
        ...content
      };
      return this;
    }
    toHtml() {
      const templateWrapper = document.createElement("div");
      templateWrapper.innerHTML = this._maybeSanitize(this._config.template);
      for (const [selector, text] of Object.entries(this._config.content)) this._setContent(templateWrapper, text, selector);
      const template = templateWrapper.children[0];
      const extraClass = this._resolvePossibleFunction(this._config.extraClass);
      if (extraClass) template.classList.add(...extraClass.split(" "));
      return template;
    }
    _typeCheckConfig(config) {
      super._typeCheckConfig(config);
      this._checkContent(config.content);
    }
    _checkContent(arg) {
      for (const [selector, content] of Object.entries(arg)) super._typeCheckConfig({
        selector,
        entry: content
      }, DefaultContentType);
    }
    _setContent(template, content, selector) {
      const templateElement = SelectorEngine.findOne(selector, template);
      if (!templateElement) return;
      content = this._resolvePossibleFunction(content);
      if (!content) {
        templateElement.remove();
        return;
      }
      if (isElement(content)) {
        this._putElementInTemplate(getElement(content), templateElement);
        return;
      }
      if (this._config.html) {
        templateElement.innerHTML = this._maybeSanitize(content);
        return;
      }
      templateElement.textContent = content;
    }
    _maybeSanitize(arg) {
      return this._config.sanitize ? sanitizeHtml(arg, this._config.allowList, this._config.sanitizeFn) : arg;
    }
    _resolvePossibleFunction(arg) {
      return execute(arg, [void 0, this]);
    }
    _putElementInTemplate(element, templateElement) {
      if (this._config.html) {
        templateElement.innerHTML = "";
        templateElement.append(element);
        return;
      }
      templateElement.textContent = element.textContent;
    }
  };

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/tooltip.js
  var NAME9 = "tooltip";
  var DISALLOWED_ATTRIBUTES = /* @__PURE__ */ new Set([
    "sanitize",
    "allowList",
    "sanitizeFn"
  ]);
  var ESCAPE_KEY3 = "Escape";
  var CLASS_NAME_SHOW4 = "show";
  var SELECTOR_TOOLTIP_INNER = ".tooltip-inner";
  var SELECTOR_DATA_TOGGLE6 = '[data-bs-toggle="tooltip"]';
  var TRIGGER_HOVER = "hover";
  var TRIGGER_FOCUS = "focus";
  var TRIGGER_CLICK = "click";
  var TRIGGER_MANUAL = "manual";
  var EVENT_HIDE3 = "hide";
  var EVENT_HIDDEN3 = "hidden";
  var EVENT_SHOW3 = "show";
  var EVENT_SHOWN3 = "shown";
  var EVENT_INSERTED = "inserted";
  var EVENT_CLICK = "click";
  var EVENT_FOCUSIN = "focusin";
  var EVENT_FOCUSOUT = "focusout";
  var EVENT_MOUSEENTER2 = "mouseenter";
  var EVENT_MOUSELEAVE2 = "mouseleave";
  var EVENT_POINTERDOWN3 = "pointerdown";
  var EVENT_POINTERUP2 = "pointerup";
  var EVENT_KEYDOWN2 = "keydown";
  var AttachmentMap = {
    AUTO: "auto",
    TOP: "top",
    RIGHT: isRTL() ? "left" : "right",
    BOTTOM: "bottom",
    LEFT: isRTL() ? "right" : "left"
  };
  var Default9 = {
    allowList: DefaultAllowlist,
    animation: true,
    boundary: "clippingParents",
    container: false,
    customClass: "",
    delay: 0,
    fallbackPlacements: [
      "top",
      "right",
      "bottom",
      "left"
    ],
    html: false,
    offset: [0, 6],
    placement: "top",
    floatingConfig: null,
    sanitize: true,
    sanitizeFn: null,
    selector: false,
    template: '<div class="tooltip" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>',
    title: "",
    trigger: "hover focus"
  };
  var DefaultType9 = {
    allowList: "object",
    animation: "boolean",
    boundary: "(string|element)",
    container: "(string|element|boolean)",
    customClass: "(string|function)",
    delay: "(number|object)",
    fallbackPlacements: "array",
    html: "boolean",
    offset: "(array|string|function)",
    placement: "(string|function)",
    floatingConfig: "(null|object|function)",
    sanitize: "boolean",
    sanitizeFn: "(null|function)",
    selector: "(string|boolean)",
    template: "string",
    title: "(string|element|function)",
    trigger: "string"
  };
  var Tooltip = class extends BaseComponent {
    constructor(element, config) {
      if (typeof computePosition2 === "undefined") throw new TypeError("Bootstrap's tooltips require Floating UI (https://floating-ui.com)");
      super(element, config);
      this._isEnabled = true;
      this._timeout = 0;
      this._resolveTimeout = null;
      this._isHovered = null;
      this._activeTrigger = {};
      this._floatingCleanup = null;
      this._keydownHandler = null;
      this._tipEventOut = null;
      this._outsidePointerHandler = null;
      this._tipPointerUpHandler = null;
      this._tipPointerDown = false;
      this._templateFactory = null;
      this._newContent = null;
      this._mediaQueryListeners = [];
      this._responsivePlacements = null;
      this.tip = null;
      this._parseResponsivePlacements();
      this._setListeners();
      if (!this._config.selector) this._fixTitle();
    }
    static get Default() {
      return Default9;
    }
    static get DefaultType() {
      return DefaultType9;
    }
    static get NAME() {
      return NAME9;
    }
    enable() {
      this._isEnabled = true;
    }
    disable() {
      this._isEnabled = false;
    }
    toggleEnabled() {
      this._isEnabled = !this._isEnabled;
    }
    toggle() {
      if (!this._isEnabled) return Promise.resolve();
      return this._isShown() ? this._leave() : this._enter();
    }
    dispose() {
      this._clearTimeout();
      this._removeEscapeListener();
      this._removeFocusOutsideListener();
      if (this._element.getAttribute("data-bs-original-title")) this._element.setAttribute("title", this._element.getAttribute("data-bs-original-title"));
      this._disposeFloating();
      this._disposeMediaQueryListeners();
      super.dispose();
    }
    async show() {
      if (this._element.style.display === "none") throw new Error("Please use show on visible elements");
      if (!(this._isWithContent() && this._isEnabled)) return;
      const showEvent = EventHandler.trigger(this._element, this.constructor.eventName(EVENT_SHOW3));
      const isInTheDom = (findShadowRoot(this._element) || this._element.ownerDocument.documentElement).contains(this._element);
      if (showEvent.defaultPrevented || !isInTheDom) {
        this._isHovered = false;
        return;
      }
      this._disposeFloating();
      const tip = this._getTipElement();
      this._element.setAttribute("aria-describedby", tip.getAttribute("id"));
      let { container } = this._config;
      const closestDialog = this._element.closest("dialog[open]");
      if (closestDialog && container === document.body) container = closestDialog;
      if (!this._element.ownerDocument.documentElement.contains(this.tip)) {
        container.append(tip);
        EventHandler.trigger(this._element, this.constructor.eventName(EVENT_INSERTED));
        this._setTipListeners(tip);
      }
      await this._createFloating(tip);
      tip.classList.add(CLASS_NAME_SHOW4);
      this._setEscapeListener();
      this._setFocusOutsideListener();
      if ("ontouchstart" in document.documentElement) for (const element of document.body.children) EventHandler.on(element, "mouseover", noop);
      const complete = () => {
        EventHandler.trigger(this._element, this.constructor.eventName(EVENT_SHOWN3));
        if (this._isHovered === false) this._leave();
        this._isHovered = null;
      };
      await this._queueCallback(complete, this.tip, this._isAnimated());
    }
    async hide() {
      if (!this._isShown()) return;
      if (EventHandler.trigger(this._element, this.constructor.eventName(EVENT_HIDE3)).defaultPrevented) return;
      this._removeEscapeListener();
      this._removeFocusOutsideListener();
      this._getTipElement().classList.remove(CLASS_NAME_SHOW4);
      if ("ontouchstart" in document.documentElement) for (const element of document.body.children) EventHandler.off(element, "mouseover", noop);
      this._activeTrigger[TRIGGER_CLICK] = false;
      this._activeTrigger[TRIGGER_FOCUS] = false;
      this._activeTrigger[TRIGGER_HOVER] = false;
      this._isHovered = null;
      const complete = () => {
        if (this._isWithActiveTrigger()) return;
        if (!this._isHovered) this._disposeFloating();
        this._element.removeAttribute("aria-describedby");
        EventHandler.trigger(this._element, this.constructor.eventName(EVENT_HIDDEN3));
      };
      await this._queueCallback(complete, this.tip, this._isAnimated());
    }
    update() {
      if (this._floatingCleanup && this.tip) this._updateFloatingPosition();
    }
    _isWithContent() {
      return Boolean(this._getTitle()) || this._hasNewContent();
    }
    _hasNewContent() {
      return Boolean(this._newContent) && Object.values(this._newContent).some(Boolean);
    }
    _getTipElement() {
      if (!this.tip) this.tip = this._createTipElement(this._newContent || this._getContentForTemplate());
      return this.tip;
    }
    _createTipElement(content) {
      const tip = this._getTemplateFactory(content).toHtml();
      tip.classList.remove(CLASS_NAME_SHOW4);
      tip.classList.add(`bs-${this.constructor.NAME}-auto`);
      const tipId = getUID(this.constructor.NAME).toString();
      tip.setAttribute("id", tipId);
      if (!this._config.animation) tip.classList.add(this._getInstantClassName());
      this._setFocusTipListeners(tip);
      return tip;
    }
    setContent(content) {
      this._newContent = content;
      if (this._isShown()) {
        this._disposeFloating();
        this.show();
      }
    }
    _getTemplateFactory(content) {
      if (this._templateFactory) this._templateFactory.changeContent(content);
      else this._templateFactory = new TemplateFactory({
        ...this._config,
        content,
        extraClass: this._resolvePossibleFunction(this._config.customClass)
      });
      return this._templateFactory;
    }
    _getContentForTemplate() {
      return { [SELECTOR_TOOLTIP_INNER]: this._getTitle() };
    }
    _getTitle() {
      return this._resolvePossibleFunction(this._config.title) || this._element.getAttribute("data-bs-original-title");
    }
    _initializeOnDelegatedTarget(event) {
      return this.constructor.getOrCreateInstance(event.delegateTarget, this._getDelegateConfig());
    }
    _getInstantClassName() {
      return `${this.constructor.NAME}-instant`;
    }
    _isAnimated() {
      return getTransitionDurationFromElement(this.tip) > 0;
    }
    _isShown() {
      return this.tip && this.tip.classList.contains(CLASS_NAME_SHOW4);
    }
    _getPlacement(tip) {
      if (this._responsivePlacements) {
        const placement2 = getResponsivePlacement(this._responsivePlacements, "top");
        return AttachmentMap[placement2.toUpperCase()] || placement2;
      }
      const placement = execute(this._config.placement, [
        this,
        tip,
        this._element
      ]);
      return AttachmentMap[placement.toUpperCase()] || placement;
    }
    _parseResponsivePlacements() {
      if (typeof this._config.placement !== "string") {
        this._responsivePlacements = null;
        return;
      }
      this._responsivePlacements = parseResponsivePlacement(this._config.placement, "top");
      if (this._responsivePlacements) this._setupMediaQueryListeners();
    }
    _setupMediaQueryListeners() {
      this._disposeMediaQueryListeners();
      this._mediaQueryListeners = createBreakpointListeners(() => {
        if (this._isShown()) this._updateFloatingPosition();
      });
    }
    _disposeMediaQueryListeners() {
      disposeBreakpointListeners(this._mediaQueryListeners);
      this._mediaQueryListeners = [];
    }
    async _createFloating(tip) {
      const placement = this._getPlacement(tip);
      const arrowElement = tip.querySelector(`.${this.constructor.NAME}-arrow`);
      await this._updateFloatingPosition(tip, placement, arrowElement);
      this._floatingCleanup = autoUpdate(this._element, tip, () => this._updateFloatingPosition(tip, null, arrowElement));
    }
    async _updateFloatingPosition(tip = this.tip, placement = null, arrowElement = null) {
      if (!tip) return;
      if (!placement) placement = this._getPlacement(tip);
      if (!arrowElement) arrowElement = tip.querySelector(`.${this.constructor.NAME}-arrow`);
      const middleware = this._getFloatingMiddleware(arrowElement);
      const floatingConfig = this._getFloatingConfig(placement, middleware);
      const { x, y, placement: finalPlacement, middlewareData } = await computePosition2(this._element, tip, floatingConfig);
      Object.assign(tip.style, {
        position: "absolute",
        left: `${x}px`,
        top: `${y}px`
      });
      if (arrowElement) arrowElement.style.position = "absolute";
      Manipulator.setDataAttribute(tip, "placement", finalPlacement);
      if (arrowElement && middlewareData.arrow) {
        const { x: arrowX, y: arrowY } = middlewareData.arrow;
        const isVertical = finalPlacement.startsWith("top") || finalPlacement.startsWith("bottom");
        Object.assign(arrowElement.style, {
          left: isVertical && arrowX !== void 0 ? `${arrowX}px` : "",
          top: !isVertical && arrowY !== void 0 ? `${arrowY}px` : "",
          right: "",
          bottom: ""
        });
      }
    }
    _getOffset() {
      const { offset: offset3 } = this._config;
      if (typeof offset3 === "string") return offset3.split(",").map((value) => Number.parseInt(value, 10));
      if (typeof offset3 === "function") return ({ placement, rects }) => {
        return toFloatingOffset(offset3({
          placement,
          reference: rects.reference,
          floating: rects.floating
        }, this._element));
      };
      return offset3;
    }
    _resolvePossibleFunction(arg) {
      return execute(arg, [this._element, this._element]);
    }
    _getFloatingMiddleware(arrowElement) {
      const offsetValue = this._getOffset();
      const middleware = [
        offset2(typeof offsetValue === "function" ? offsetValue : toFloatingOffset(offsetValue)),
        flip2({ fallbackPlacements: this._config.fallbackPlacements }),
        shift2({ boundary: this._config.boundary === "clippingParents" ? "clippingAncestors" : this._config.boundary })
      ];
      if (arrowElement) middleware.push(arrow2({ element: arrowElement }));
      return middleware;
    }
    _getFloatingConfig(placement, middleware) {
      const defaultConfig = {
        placement,
        middleware
      };
      return {
        ...defaultConfig,
        ...execute(this._config.floatingConfig, [void 0, defaultConfig])
      };
    }
    _setListeners() {
      const triggers = this._config.trigger.split(" ");
      for (const trigger2 of triggers) if (trigger2 === "click") EventHandler.on(this._element, this.constructor.eventName(EVENT_CLICK), this._config.selector, (event) => {
        const context = this._initializeOnDelegatedTarget(event);
        context._activeTrigger[TRIGGER_CLICK] = !(context._isShown() && context._activeTrigger[TRIGGER_CLICK]);
        context.toggle();
      });
      else if (trigger2 !== TRIGGER_MANUAL) {
        const [eventIn, eventOut] = this._getTriggerEvents(trigger2);
        EventHandler.on(this._element, eventIn, this._config.selector, (event) => {
          const context = this._initializeOnDelegatedTarget(event);
          context._activeTrigger[event.type === "focusin" ? TRIGGER_FOCUS : TRIGGER_HOVER] = true;
          context._enter();
        });
        EventHandler.on(this._element, eventOut, this._config.selector, (event) => {
          const context = this._initializeOnDelegatedTarget(event);
          if (event.type === "focusout") context._activeTrigger[TRIGGER_FOCUS] = context._isInside(event.relatedTarget) || context._tipPointerDown;
          else context._activeTrigger[TRIGGER_HOVER] = context._isInside(event.relatedTarget);
          context._leave();
        });
      }
    }
    _setTipListeners(tip) {
      const trigger2 = this._getTrigger();
      if (trigger2 === TRIGGER_MANUAL || trigger2.includes(TRIGGER_CLICK)) return;
      this._tipEventOut = (event) => {
        this._activeTrigger[event.type === "focusout" ? TRIGGER_FOCUS : TRIGGER_HOVER] = this._isInside(event.relatedTarget);
        this._leave();
      };
      for (const name of trigger2.split(" ")) if (name === TRIGGER_HOVER || name === TRIGGER_FOCUS) {
        const [, eventOut] = this._getTriggerEvents(name);
        EventHandler.on(tip, eventOut, this._tipEventOut);
      }
    }
    _removeTipListeners(tip) {
      if (!this._tipEventOut) return;
      const trigger2 = this._getTrigger();
      for (const name of trigger2.split(" ")) if (name === TRIGGER_HOVER || name === TRIGGER_FOCUS) {
        const [, eventOut] = this._getTriggerEvents(name);
        EventHandler.off(tip, eventOut, this._tipEventOut);
      }
      this._tipEventOut = null;
    }
    _isInside(target) {
      return target instanceof Node && (this._element.contains(target) || Boolean(this.tip?.contains(target)));
    }
    _getTrigger() {
      return this._config._trigger;
    }
    _getTriggerEvents(trigger2) {
      return {
        [TRIGGER_HOVER]: [this.constructor.eventName(EVENT_MOUSEENTER2), this.constructor.eventName(EVENT_MOUSELEAVE2)],
        [TRIGGER_FOCUS]: [this.constructor.eventName(EVENT_FOCUSIN), this.constructor.eventName(EVENT_FOCUSOUT)]
      }[trigger2];
    }
    _hasFocusTrigger() {
      return this._getTrigger().split(" ").includes(TRIGGER_FOCUS);
    }
    _setFocusTipListeners(tip) {
      if (!this._hasFocusTrigger()) return;
      EventHandler.on(tip, this.constructor.eventName(EVENT_POINTERDOWN3), () => {
        this._tipPointerDown = true;
        this._activeTrigger[TRIGGER_FOCUS] = true;
      });
      EventHandler.on(tip, this.constructor.eventName(EVENT_FOCUSIN), () => {
        this._activeTrigger[TRIGGER_FOCUS] = true;
      });
      EventHandler.on(tip, this.constructor.eventName(EVENT_FOCUSOUT), (event) => {
        this._activeTrigger[TRIGGER_FOCUS] = this._isInside(event.relatedTarget) || this._tipPointerDown;
        this._leave();
      });
    }
    _setFocusOutsideListener() {
      if (this._outsidePointerHandler || !this._hasFocusTrigger()) return;
      this._tipPointerUpHandler = () => {
        this._tipPointerDown = false;
      };
      this._outsidePointerHandler = (event) => {
        if (!this._isShown() || this._isInside(event.target)) return;
        this._activeTrigger[TRIGGER_FOCUS] = false;
        this.hide();
      };
      const doc = this._element.ownerDocument;
      doc.addEventListener(EVENT_POINTERUP2, this._tipPointerUpHandler, true);
      doc.addEventListener(EVENT_POINTERDOWN3, this._outsidePointerHandler, true);
    }
    _removeFocusOutsideListener() {
      const doc = this._element?.ownerDocument;
      if (this._tipPointerUpHandler && doc) doc.removeEventListener(EVENT_POINTERUP2, this._tipPointerUpHandler, true);
      if (this._outsidePointerHandler && doc) doc.removeEventListener(EVENT_POINTERDOWN3, this._outsidePointerHandler, true);
      this._tipPointerUpHandler = null;
      this._outsidePointerHandler = null;
      this._tipPointerDown = false;
    }
    _setEscapeListener() {
      if (this._keydownHandler) return;
      this._keydownHandler = (event) => {
        if (event.key !== ESCAPE_KEY3 || !this._isShown() || !this.tip.isConnected) return;
        event.preventDefault();
        event.stopPropagation();
        this.hide();
      };
      this._element.ownerDocument.addEventListener(EVENT_KEYDOWN2, this._keydownHandler, true);
    }
    _removeEscapeListener() {
      if (!this._keydownHandler) return;
      this._element.ownerDocument.removeEventListener(EVENT_KEYDOWN2, this._keydownHandler, true);
      this._keydownHandler = null;
    }
    _fixTitle() {
      const title = this._element.getAttribute("title");
      if (!title) return;
      if (!this._element.getAttribute("aria-label") && !this._element.textContent.trim()) this._element.setAttribute("aria-label", title);
      this._element.setAttribute("data-bs-original-title", title);
      this._element.removeAttribute("title");
    }
    _enter() {
      if (this._isShown() || this._isHovered) {
        this._isHovered = true;
        return Promise.resolve();
      }
      this._isHovered = true;
      return this._setTimeout(() => this._isHovered ? this.show() : void 0, this._config.delay.show);
    }
    _leave() {
      if (this._isWithActiveTrigger()) return Promise.resolve();
      this._isHovered = false;
      return this._setTimeout(() => this._isHovered ? void 0 : this.hide(), this._config.delay.hide);
    }
    _setTimeout(handler, timeout) {
      this._clearTimeout();
      return new Promise((resolve) => {
        this._resolveTimeout = resolve;
        this._timeout = setTimeout(() => {
          this._resolveTimeout = null;
          resolve(handler());
        }, timeout);
      });
    }
    _clearTimeout() {
      clearTimeout(this._timeout);
      if (this._resolveTimeout) {
        this._resolveTimeout();
        this._resolveTimeout = null;
      }
    }
    _isWithActiveTrigger() {
      return Object.values(this._activeTrigger).includes(true);
    }
    _getConfig(config) {
      const dataAttributes = Manipulator.getDataAttributes(this._element);
      for (const dataAttribute of Object.keys(dataAttributes)) if (DISALLOWED_ATTRIBUTES.has(dataAttribute)) delete dataAttributes[dataAttribute];
      if (this._element.getAttribute("data-bs-title") !== null) dataAttributes.title = this._element.getAttribute("data-bs-title");
      if (this._element.getAttribute("data-bs-content") !== null) dataAttributes.content = this._element.getAttribute("data-bs-content");
      config = {
        ...dataAttributes,
        ...typeof config === "object" && config ? config : {}
      };
      config = this._mergeConfigObj(config);
      config = this._configAfterMerge(config);
      this._typeCheckConfig(config);
      return config;
    }
    _configAfterMerge(config) {
      config.container = config.container === false ? document.body : getElement(config.container);
      config._trigger = config._trigger || config.trigger;
      if (typeof config.delay === "number") config.delay = {
        show: config.delay,
        hide: config.delay
      };
      if (config.title === null) config.title = "";
      else if (typeof config.title === "number" || typeof config.title === "boolean") config.title = config.title.toString();
      if (config.content === null) config.content = "";
      else if (typeof config.content === "number" || typeof config.content === "boolean") config.content = config.content.toString();
      return config;
    }
    _getDelegateConfig() {
      const config = {};
      for (const [key, value] of Object.entries(this._config)) if (this.constructor.Default[key] !== value) config[key] = value;
      config.selector = false;
      config.trigger = "manual";
      return config;
    }
    _disposeFloating() {
      if (this._floatingCleanup) {
        this._floatingCleanup();
        this._floatingCleanup = null;
      }
      if (this.tip) {
        this._removeTipListeners(this.tip);
        EventHandler.off(this.tip, this.constructor.EVENT_KEY);
        this.tip.remove();
        this.tip = null;
      }
    }
  };
  var initTooltip = (event) => {
    const target = event.target.closest(SELECTOR_DATA_TOGGLE6);
    if (!target) return;
    Tooltip.getOrCreateInstance(target);
  };
  EventHandler.on(document, EVENT_FOCUSIN, SELECTOR_DATA_TOGGLE6, initTooltip);
  EventHandler.on(document, EVENT_MOUSEENTER2, SELECTOR_DATA_TOGGLE6, initTooltip);

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/popover.js
  var NAME10 = "popover";
  var SELECTOR_TITLE = ".popover-header";
  var SELECTOR_CONTENT = ".popover-body";
  var SELECTOR_DATA_TOGGLE7 = '[data-bs-toggle="popover"]';
  var EVENT_CLICK2 = "click";
  var EVENT_FOCUSIN2 = "focusin";
  var EVENT_MOUSEENTER3 = "mouseenter";
  var Default10 = {
    ...Tooltip.Default,
    content: "",
    offset: [0, 8],
    placement: "right",
    template: '<div class="popover" role="tooltip"><div class="popover-arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div></div>',
    trigger: "click"
  };
  var DefaultType10 = {
    ...Tooltip.DefaultType,
    content: "(null|string|element|function)"
  };
  var Popover = class extends Tooltip {
    constructor(element, config) {
      super(element, config);
    }
    static get Default() {
      return Default10;
    }
    static get DefaultType() {
      return DefaultType10;
    }
    static get NAME() {
      return NAME10;
    }
    _isWithContent() {
      return Boolean(this._getTitle() || this._getContent()) || this._hasNewContent();
    }
    _getContentForTemplate() {
      return {
        [SELECTOR_TITLE]: this._getTitle(),
        [SELECTOR_CONTENT]: this._getContent()
      };
    }
    _getContent() {
      return this._resolvePossibleFunction(this._config.content);
    }
  };
  var initPopover = (event) => {
    const target = event.target.closest(SELECTOR_DATA_TOGGLE7);
    if (!target) return;
    const popover = Popover.getOrCreateInstance(target);
    if (event.type === "click" && popover._getTrigger().split(" ").includes("click")) event.preventDefault();
  };
  EventHandler.on(document, EVENT_CLICK2, SELECTOR_DATA_TOGGLE7, initPopover);
  EventHandler.on(document, EVENT_FOCUSIN2, SELECTOR_DATA_TOGGLE7, initPopover);
  EventHandler.on(document, EVENT_MOUSEENTER3, SELECTOR_DATA_TOGGLE7, initPopover);

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/range.js
  var NAME11 = "range";
  var EVENT_KEY8 = `.bs.range`;
  var DATA_API_KEY7 = ".data-api";
  var EVENT_CHANGED = `changed${EVENT_KEY8}`;
  var EVENT_DOM_CONTENT_LOADED = `DOMContentLoaded${EVENT_KEY8}${DATA_API_KEY7}`;
  var EVENT_INPUT = "input";
  var EVENT_CHANGE2 = "change";
  var EVENT_RESET = "reset";
  var SELECTOR_RANGE = ".form-range";
  var SELECTOR_INPUT = ".form-range-input";
  var CLASS_NAME_BUBBLE = "form-range-bubble";
  var CLASS_NAME_TICKS = "form-range-ticks";
  var CLASS_NAME_TICK = "form-range-tick";
  var CLASS_NAME_TICK_LABEL = "form-range-tick-label";
  var PROPERTY_FILL = "--bs-range-fill";
  var Default11 = {
    bubble: false,
    formatter: null
  };
  var DefaultType11 = {
    bubble: "(boolean|null)",
    formatter: "(function|null)"
  };
  var Range = class extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      if (!this._element) return;
      this._input = SelectorEngine.findOne(SELECTOR_INPUT, this._element);
      if (!this._input) return;
      this._bubble = null;
      this._bubbleText = null;
      this._ticks = null;
      this._updateHandler = () => this._update();
      this._initialConfig = { ...config };
      this._form = null;
      this._resetTimeouts = /* @__PURE__ */ new Set();
      this._resetHandler = (event) => {
        const timeout = window.setTimeout(() => {
          this._resetTimeouts.delete(timeout);
          if (!event.defaultPrevented) this._update();
        }, 0);
        this._resetTimeouts.add(timeout);
      };
      this._syncBubble();
      this._syncForm();
      this._createTicks();
      this._addEventListeners();
      this._update();
    }
    static get Default() {
      return Default11;
    }
    static get DefaultType() {
      return DefaultType11;
    }
    static get NAME() {
      return NAME11;
    }
    update() {
      if (!this._input) return;
      this._config = this._getConfig(this._initialConfig);
      this._syncBubble();
      this._ticks?.remove();
      this._ticks = null;
      this._createTicks();
      this._syncForm();
      this._update();
    }
    dispose() {
      EventHandler.off(this._input, EVENT_INPUT, this._updateHandler);
      EventHandler.off(this._input, EVENT_CHANGE2, this._updateHandler);
      EventHandler.off(this._form, EVENT_RESET, this._resetHandler);
      this._resetTimeouts?.forEach((timeout) => clearTimeout(timeout));
      this._bubble?.remove();
      this._ticks?.remove();
      super.dispose();
    }
    _configAfterMerge(config) {
      if (config.bubble === null) config.bubble = true;
      return config;
    }
    _syncBubble() {
      if (this._config.bubble) {
        if (!this._bubble) this._createBubble();
      } else {
        this._bubble?.remove();
        this._bubble = null;
        this._bubbleText = null;
      }
    }
    _syncForm() {
      const { form } = this._input;
      if (form === this._form) return;
      EventHandler.off(this._form, EVENT_RESET, this._resetHandler);
      this._resetTimeouts.forEach((timeout) => clearTimeout(timeout));
      this._resetTimeouts.clear();
      this._form = form;
      EventHandler.on(this._form, EVENT_RESET, this._resetHandler);
    }
    _addEventListeners() {
      EventHandler.on(this._input, EVENT_INPUT, this._updateHandler);
      EventHandler.on(this._input, EVENT_CHANGE2, this._updateHandler);
    }
    _min() {
      return this._input.min === "" ? 0 : Number.parseFloat(this._input.min);
    }
    _max() {
      return this._input.max === "" ? 100 : Number.parseFloat(this._input.max);
    }
    _value() {
      return Number.parseFloat(this._input.value);
    }
    _ratio() {
      const span = this._max() - this._min();
      return span > 0 ? (this._value() - this._min()) / span : 0;
    }
    _update() {
      this._element.style.setProperty(PROPERTY_FILL, `${this._ratio()}`);
      if (this._bubbleText) this._bubbleText.textContent = this._format(this._value());
      EventHandler.trigger(this._input, EVENT_CHANGED, { value: this._value() });
    }
    _format(value) {
      return typeof this._config.formatter === "function" ? this._config.formatter(value) : String(value);
    }
    _createBubble() {
      this._bubble = document.createElement("div");
      this._bubble.className = `${CLASS_NAME_BUBBLE} tooltip bs-tooltip-top show`;
      this._bubble.setAttribute("aria-hidden", "true");
      const arrow3 = document.createElement("div");
      arrow3.className = "tooltip-arrow";
      this._bubbleText = document.createElement("div");
      this._bubbleText.className = "tooltip-inner";
      this._bubble.append(arrow3, this._bubbleText);
      this._input.insertAdjacentElement("afterend", this._bubble);
    }
    _createTicks() {
      const listId = this._input.getAttribute("list");
      const datalist = listId ? document.getElementById(listId) : null;
      if (!datalist) return;
      const min2 = this._min();
      const span = this._max() - min2 || 1;
      const points = [];
      for (const option of SelectorEngine.find("option", datalist)) {
        const value = Number.parseFloat(option.value);
        if (!Number.isNaN(value)) {
          const ratio = Math.min(Math.max((value - min2) / span, 0), 1);
          points.push({
            ratio,
            label: option.label
          });
        }
      }
      if (points.length === 0) return;
      points.sort((a, b) => a.ratio - b.ratio);
      this._ticks = document.createElement("div");
      this._ticks.className = CLASS_NAME_TICKS;
      this._ticks.setAttribute("aria-hidden", "true");
      const stops = [
        0,
        ...points.map((point) => point.ratio),
        1
      ];
      this._ticks.style.gridTemplateColumns = stops.slice(1).map((stop, index) => `${stop - stops[index]}fr`).join(" ");
      for (const [index, point] of points.entries()) {
        const tick = document.createElement("span");
        tick.className = CLASS_NAME_TICK;
        tick.style.gridColumnStart = `${index + 2}`;
        if (point.label) {
          const label = document.createElement("span");
          label.className = CLASS_NAME_TICK_LABEL;
          label.textContent = point.label;
          tick.append(label);
        }
        this._ticks.append(tick);
      }
      this._element.append(this._ticks);
    }
  };
  onDocumentReady(EVENT_DOM_CONTENT_LOADED, () => {
    for (const element of SelectorEngine.find(SELECTOR_RANGE)) Range.getOrCreateInstance(element);
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/tab.js
  var NAME12 = "tab";
  var EVENT_KEY9 = `.bs.tab`;
  var EVENT_HIDE4 = `hide${EVENT_KEY9}`;
  var EVENT_HIDDEN4 = `hidden${EVENT_KEY9}`;
  var EVENT_SHOW4 = `show${EVENT_KEY9}`;
  var EVENT_SHOWN4 = `shown${EVENT_KEY9}`;
  var EVENT_CLICK_DATA_API7 = `click${EVENT_KEY9}`;
  var EVENT_KEYDOWN3 = `keydown${EVENT_KEY9}`;
  var EVENT_LOAD_DATA_API3 = `load${EVENT_KEY9}`;
  var ARROW_LEFT_KEY3 = "ArrowLeft";
  var ARROW_RIGHT_KEY3 = "ArrowRight";
  var ARROW_UP_KEY3 = "ArrowUp";
  var ARROW_DOWN_KEY3 = "ArrowDown";
  var HOME_KEY3 = "Home";
  var END_KEY3 = "End";
  var CLASS_NAME_ACTIVE2 = "active";
  var CLASS_NAME_SHOW5 = "show";
  var SELECTOR_MENU_TOGGLE = '[data-bs-toggle="menu"]';
  var SELECTOR_MENU3 = ".menu";
  var NOT_SELECTOR_MENU_TOGGLE = `:not(${SELECTOR_MENU_TOGGLE})`;
  var SELECTOR_TAB_PANEL = '.list-group, .nav, [role="tablist"]';
  var SELECTOR_OUTER = ".nav-item, .list-group-item";
  var SELECTOR_INNER2 = `.nav-link${NOT_SELECTOR_MENU_TOGGLE}, .list-group-item${NOT_SELECTOR_MENU_TOGGLE}, [role="tab"]${NOT_SELECTOR_MENU_TOGGLE}`;
  var SELECTOR_DATA_TOGGLE8 = '[data-bs-toggle="tab"]';
  var SELECTOR_INNER_ELEM = `${SELECTOR_INNER2}, ${SELECTOR_DATA_TOGGLE8}`;
  var SELECTOR_DATA_TOGGLE_ACTIVE = `.${CLASS_NAME_ACTIVE2}[data-bs-toggle="tab"]`;
  var activationIds = /* @__PURE__ */ new WeakMap();
  var Tab = class Tab2 extends BaseComponent {
    constructor(element) {
      super(element);
      this._parent = this._element.closest(SELECTOR_TAB_PANEL);
      if (!this._parent) throw new TypeError(`${this._element.outerHTML} has no valid parent ${SELECTOR_TAB_PANEL}`);
      this._setInitialAttributes(this._parent, this._getChildren());
      EventHandler.on(this._element, EVENT_KEYDOWN3, (event) => this._keydown(event));
    }
    static get NAME() {
      return NAME12;
    }
    async show() {
      const innerElem = this._element;
      if (this._elemIsActive(innerElem)) return;
      const active = this._getActiveElem();
      const hideEvent = active ? EventHandler.trigger(active, EVENT_HIDE4, { relatedTarget: innerElem }) : null;
      if (EventHandler.trigger(innerElem, EVENT_SHOW4, { relatedTarget: active }).defaultPrevented || hideEvent && hideEvent.defaultPrevented) return;
      const activationId = (activationIds.get(this._parent) || 0) + 1;
      activationIds.set(this._parent, activationId);
      this._deactivate(active, innerElem);
      await this._activate(innerElem, active, activationId);
    }
    async _activate(element, relatedElem, activationId) {
      if (!element) return;
      element.classList.add(CLASS_NAME_ACTIVE2);
      if (element.getAttribute("role") !== "tab") {
        element.classList.add(CLASS_NAME_SHOW5);
        return;
      }
      const pane = SelectorEngine.getElementFromSelector(element);
      this._activate(pane);
      const complete = () => {
        if (activationId !== activationIds.get(this._parent) || !this._elemIsActive(element)) return;
        element.removeAttribute("tabindex");
        setAriaAttribute(element, "aria-selected", true);
        this._toggleMenu(element, true);
        EventHandler.trigger(element, EVENT_SHOWN4, { relatedTarget: relatedElem });
      };
      await this._queueCallback(complete, pane ?? element, getTransitionDurationFromElement(pane) > 0);
    }
    async _deactivate(element, relatedElem) {
      if (!element) return;
      element.classList.remove(CLASS_NAME_ACTIVE2);
      element.blur();
      if (element.getAttribute("role") !== "tab") {
        element.classList.remove(CLASS_NAME_SHOW5);
        return;
      }
      this._deactivate(SelectorEngine.getElementFromSelector(element));
      const complete = () => {
        setAriaAttribute(element, "aria-selected", false);
        element.setAttribute("tabindex", "-1");
        this._toggleMenu(element, false);
        EventHandler.trigger(element, EVENT_HIDDEN4, { relatedTarget: relatedElem });
      };
      await this._queueCallback(complete, element, false);
    }
    _keydown(event) {
      if (![
        ARROW_LEFT_KEY3,
        ARROW_RIGHT_KEY3,
        ARROW_UP_KEY3,
        ARROW_DOWN_KEY3,
        HOME_KEY3,
        END_KEY3
      ].includes(event.key)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.stopPropagation();
      event.preventDefault();
      const children = this._getChildren().filter((element) => !isDisabled(element));
      let nextActiveElement;
      if ([HOME_KEY3, END_KEY3].includes(event.key)) nextActiveElement = event.key === HOME_KEY3 ? children[0] : children.at(-1);
      else {
        const isNext = [ARROW_RIGHT_KEY3, ARROW_DOWN_KEY3].includes(event.key);
        nextActiveElement = getNextActiveElement(children, event.target, isNext, true);
      }
      if (nextActiveElement) {
        nextActiveElement.focus({ preventScroll: true });
        Tab2.getOrCreateInstance(nextActiveElement).show();
      }
    }
    _getChildren() {
      return SelectorEngine.find(SELECTOR_INNER_ELEM, this._parent);
    }
    _getActiveElem() {
      return this._getChildren().find((child) => this._elemIsActive(child)) || null;
    }
    _setInitialAttributes(parent, children) {
      this._setAttributeIfNotExists(parent, "role", "tablist");
      for (const child of children) this._setInitialAttributesOnChild(child);
    }
    _setInitialAttributesOnChild(child) {
      child = this._getInnerElement(child);
      const isActive = this._elemIsActive(child);
      const outerElem = this._getOuterElement(child);
      setAriaAttribute(child, "aria-selected", isActive);
      if (outerElem !== child) this._setAttributeIfNotExists(outerElem, "role", "presentation");
      if (!isActive) child.setAttribute("tabindex", "-1");
      this._setAttributeIfNotExists(child, "role", "tab");
      this._setInitialAttributesOnTargetPanel(child);
    }
    _setInitialAttributesOnTargetPanel(child) {
      const target = SelectorEngine.getElementFromSelector(child);
      if (!target) return;
      this._setAttributeIfNotExists(target, "role", "tabpanel");
      if (child.id) this._setAttributeIfNotExists(target, "aria-labelledby", `${child.id}`);
    }
    _toggleMenu(element, open) {
      const outerElem = this._getOuterElement(element);
      const menuToggle = SelectorEngine.findOne(SELECTOR_MENU_TOGGLE, outerElem);
      if (!menuToggle) return;
      const menu = SelectorEngine.findOne(SELECTOR_MENU3, outerElem);
      menuToggle.classList.toggle(CLASS_NAME_ACTIVE2, open);
      if (menu) menu.classList.toggle(CLASS_NAME_SHOW5, open);
      setAriaAttribute(menuToggle, "aria-expanded", open);
    }
    _setAttributeIfNotExists(element, attribute, value) {
      if (!element.hasAttribute(attribute)) element.setAttribute(attribute, value);
    }
    _elemIsActive(elem) {
      return elem.classList.contains(CLASS_NAME_ACTIVE2);
    }
    _getInnerElement(elem) {
      return elem.matches(SELECTOR_INNER_ELEM) ? elem : SelectorEngine.findOne(SELECTOR_INNER_ELEM, elem);
    }
    _getOuterElement(elem) {
      return elem.closest(SELECTOR_OUTER) || elem;
    }
  };
  EventHandler.on(document, EVENT_CLICK_DATA_API7, SELECTOR_DATA_TOGGLE8, function(event) {
    if (["A", "AREA"].includes(this.tagName)) event.preventDefault();
    if (isDisabled(this)) return;
    Tab.getOrCreateInstance(this).show();
  });
  EventHandler.on(window, EVENT_LOAD_DATA_API3, () => {
    for (const element of SelectorEngine.find(SELECTOR_DATA_TOGGLE_ACTIVE)) Tab.getOrCreateInstance(element);
  });
  var getTabTriggerFromPane = (pane) => {
    const labelledBy = pane.getAttribute("aria-labelledby");
    if (labelledBy) {
      const byLabel = document.getElementById(labelledBy);
      if (byLabel?.matches(SELECTOR_DATA_TOGGLE8)) return byLabel;
    }
    const { id } = pane;
    if (!id) return null;
    const escapedId = CSS.escape(id);
    return SelectorEngine.findOne(`${SELECTOR_DATA_TOGGLE8}[data-bs-target="#${escapedId}"], ${SELECTOR_DATA_TOGGLE8}[href="#${escapedId}"]`);
  };
  enableHashTarget(`${EVENT_KEY9}.data-api`, {
    matches: (element) => Boolean(getTabTriggerFromPane(element)),
    getAnchor: getTabTriggerFromPane,
    async open(element, done) {
      const trigger2 = getTabTriggerFromPane(element);
      if (!trigger2) return;
      if (trigger2.classList.contains(CLASS_NAME_ACTIVE2)) {
        done();
        return;
      }
      await Tab.getOrCreateInstance(trigger2).show();
      if (trigger2.classList.contains(CLASS_NAME_ACTIVE2)) done();
    }
  });

  // ../../../../../tmp/tmp.imHlhfcEuR/node_modules/bootstrap/js/dist/toast.js
  var NAME13 = "toast";
  var EVENT_KEY10 = `.bs.toast`;
  var EVENT_MOUSEOVER = `mouseover${EVENT_KEY10}`;
  var EVENT_MOUSEOUT = `mouseout${EVENT_KEY10}`;
  var EVENT_FOCUSIN3 = `focusin${EVENT_KEY10}`;
  var EVENT_FOCUSOUT2 = `focusout${EVENT_KEY10}`;
  var EVENT_HIDE5 = `hide${EVENT_KEY10}`;
  var EVENT_HIDDEN5 = `hidden${EVENT_KEY10}`;
  var EVENT_SHOW5 = `show${EVENT_KEY10}`;
  var EVENT_SHOWN5 = `shown${EVENT_KEY10}`;
  var CLASS_NAME_INSTANT2 = "toast-instant";
  var CLASS_NAME_SHOW6 = "show";
  var DefaultType12 = {
    autohide: "boolean",
    delay: "number"
  };
  var Default12 = {
    autohide: true,
    delay: 5e3
  };
  var Toast = class extends BaseComponent {
    constructor(element, config) {
      super(element, config);
      this._timeout = null;
      this._hasMouseInteraction = false;
      this._hasKeyboardInteraction = false;
      this._setListeners();
    }
    static get Default() {
      return Default12;
    }
    static get DefaultType() {
      return DefaultType12;
    }
    static get NAME() {
      return NAME13;
    }
    async show() {
      if (EventHandler.trigger(this._element, EVENT_SHOW5).defaultPrevented) return;
      this._clearTimeout();
      const complete = () => {
        EventHandler.trigger(this._element, EVENT_SHOWN5);
        this._maybeScheduleHide();
      };
      this._element.classList.add(CLASS_NAME_SHOW6);
      await this._queueCallback(complete, this._element, this._isAnimated());
    }
    async hide() {
      if (!this.isShown()) return;
      if (EventHandler.trigger(this._element, EVENT_HIDE5).defaultPrevented) return;
      const complete = () => {
        EventHandler.trigger(this._element, EVENT_HIDDEN5);
      };
      this._element.classList.remove(CLASS_NAME_SHOW6);
      await this._queueCallback(complete, this._element, this._isAnimated());
    }
    dispose() {
      this._clearTimeout();
      if (this.isShown()) this._element.classList.remove(CLASS_NAME_SHOW6);
      super.dispose();
    }
    isShown() {
      return this._element.classList.contains(CLASS_NAME_SHOW6);
    }
    _isAnimated() {
      return !this._element.classList.contains(CLASS_NAME_INSTANT2);
    }
    _maybeScheduleHide() {
      if (!this._config.autohide) return;
      if (this._hasMouseInteraction || this._hasKeyboardInteraction) return;
      this._timeout = setTimeout(() => {
        this.hide();
      }, this._config.delay);
    }
    _onInteraction(event, isInteracting) {
      switch (event.type) {
        case "mouseover":
        case "mouseout":
          this._hasMouseInteraction = isInteracting;
          break;
        case "focusin":
        case "focusout":
          this._hasKeyboardInteraction = isInteracting;
          break;
        default:
          break;
      }
      if (isInteracting) {
        this._clearTimeout();
        return;
      }
      const nextElement = event.relatedTarget;
      if (this._element === nextElement || this._element.contains(nextElement)) return;
      this._maybeScheduleHide();
    }
    _setListeners() {
      EventHandler.on(this._element, EVENT_MOUSEOVER, (event) => this._onInteraction(event, true));
      EventHandler.on(this._element, EVENT_MOUSEOUT, (event) => this._onInteraction(event, false));
      EventHandler.on(this._element, EVENT_FOCUSIN3, (event) => this._onInteraction(event, true));
      EventHandler.on(this._element, EVENT_FOCUSOUT2, (event) => this._onInteraction(event, false));
    }
    _clearTimeout() {
      clearTimeout(this._timeout);
      this._timeout = null;
    }
  };
  enableDismissTrigger(Toast);
  return __toCommonJS(bootstrap_entry_exports);
})();
/*! Bundled license information:

bootstrap/js/dist/dom/data.js:
  (*!
  * Bootstrap data.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/dom/event-handler.js:
  (*!
  * Bootstrap event-handler.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/dom/manipulator.js:
  (*!
  * Bootstrap manipulator.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/index.js:
  (*!
  * Bootstrap index.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/config.js:
  (*!
  * Bootstrap config.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/base-component.js:
  (*!
  * Bootstrap base-component.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/dom/selector-engine.js:
  (*!
  * Bootstrap selector-engine.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/carousel.js:
  (*!
  * Bootstrap carousel.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/hash-target.js:
  (*!
  * Bootstrap hash-target.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/collapse.js:
  (*!
  * Bootstrap collapse.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/floating-ui.js:
  (*!
  * Bootstrap floating-ui.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/menu.js:
  (*!
  * Bootstrap menu.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/component-functions.js:
  (*!
  * Bootstrap component-functions.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/combobox.js:
  (*!
  * Bootstrap combobox.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/scroll-lock.js:
  (*!
  * Bootstrap scroll-lock.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/dialog-base.js:
  (*!
  * Bootstrap dialog-base.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/dialog.js:
  (*!
  * Bootstrap dialog.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/swipe.js:
  (*!
  * Bootstrap swipe.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/drawer.js:
  (*!
  * Bootstrap drawer.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/sanitizer.js:
  (*!
  * Bootstrap sanitizer.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/util/template-factory.js:
  (*!
  * Bootstrap template-factory.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/tooltip.js:
  (*!
  * Bootstrap tooltip.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/popover.js:
  (*!
  * Bootstrap popover.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/range.js:
  (*!
  * Bootstrap range.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/tab.js:
  (*!
  * Bootstrap tab.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)

bootstrap/js/dist/toast.js:
  (*!
  * Bootstrap toast.js v6.0.0-alpha.2 (https://getbootstrap.com/)
  * Copyright 2011-2026 The Bootstrap Authors (https://github.com/twbs/bootstrap/graphs/contributors)
  * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
  *)
*/
