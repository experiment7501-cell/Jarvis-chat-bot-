const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/googleContacts-DHxAi8PB.js","assets/vendor-firebase-BXhvm1I-.js","assets/web-BYZVb2_m.js","assets/vendor-motion-CMWHd819.js","assets/vendor-genai-DDA1pPv0.js","assets/vendor-icons-hW4gRzBV.js","assets/vendor-markdown-ByIrXuz_.js","assets/web-BD-va2SN.js","assets/LiveVoiceMode-S5yavxYh.js","assets/liveAudioEngine-Bd65IGwT.js","assets/LiveVisionMode-r6wQr1H-.js","assets/SettingsSheetContent-8VN4EzCS.js","assets/GoogleContactsSheet-DGVwM44u.js"])))=>i.map(i=>d[i]);
import { a as requireReact, r as reactExports, j as jsxRuntimeExports, R as React, m as motion, A as AnimatePresence, u as useDragControls, b as useReducedMotion, c as useMotionValue, d as useSpring, e as useTransform, M as MotionConfig } from "./vendor-motion-CMWHd819.js";
import { T as Type, G as GoogleGenAI, M as Modality, a as ThinkingLevel } from "./vendor-genai-DDA1pPv0.js";
import { R as Radio, M as MicOff, D as Download, a as Mic, V as Volume2, C as ChevronRight, P as Phone, b as Camera, c as MessageSquare, d as Clock, e as RotateCcw, f as CircleAlert, F as Film, g as Pencil, G as Globe, Z as Zap, h as CircleCheck, L as LoaderCircle, S as ShieldAlert, i as CircleX, j as Settings, U as Users, E as ExternalLink, k as Square, l as Check, m as Copy, X, n as Paperclip, o as Send, T as Trash2, A as ArrowDown, p as Timer, q as Smartphone, r as Share, s as SquarePlus, W as WifiOff, H as House, t as TriangleAlert, u as RefreshCw, v as Sun, w as Moon, x as History, B as Brain } from "./vendor-icons-hW4gRzBV.js";
import { M as Markdown, r as rehypeHighlight, a as remarkGfm } from "./vendor-markdown-ByIrXuz_.js";
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
var client = { exports: {} };
var reactDomClient_production = {};
var scheduler = { exports: {} };
var scheduler_production = {};
/**
 * @license React
 * scheduler.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredScheduler_production;
function requireScheduler_production() {
  if (hasRequiredScheduler_production) return scheduler_production;
  hasRequiredScheduler_production = 1;
  (function(exports$1) {
    function push(heap, node) {
      var index = heap.length;
      heap.push(node);
      a: for (; 0 < index; ) {
        var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
        if (0 < compare(parent, node))
          heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
        else break a;
      }
    }
    function peek(heap) {
      return 0 === heap.length ? null : heap[0];
    }
    function pop(heap) {
      if (0 === heap.length) return null;
      var first = heap[0], last = heap.pop();
      if (last !== first) {
        heap[0] = last;
        a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength; ) {
          var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
          if (0 > compare(left, last))
            rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
          else if (rightIndex < length && 0 > compare(right, last))
            heap[index] = right, heap[rightIndex] = last, index = rightIndex;
          else break a;
        }
      }
      return first;
    }
    function compare(a, b) {
      var diff = a.sortIndex - b.sortIndex;
      return 0 !== diff ? diff : a.id - b.id;
    }
    exports$1.unstable_now = void 0;
    if ("object" === typeof performance && "function" === typeof performance.now) {
      var localPerformance = performance;
      exports$1.unstable_now = function() {
        return localPerformance.now();
      };
    } else {
      var localDate = Date, initialTime = localDate.now();
      exports$1.unstable_now = function() {
        return localDate.now() - initialTime;
      };
    }
    var taskQueue = [], timerQueue = [], taskIdCounter = 1, currentTask = null, currentPriorityLevel = 3, isPerformingWork = false, isHostCallbackScheduled = false, isHostTimeoutScheduled = false, needsPaint = false, localSetTimeout = "function" === typeof setTimeout ? setTimeout : null, localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null, localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
    function advanceTimers(currentTime) {
      for (var timer = peek(timerQueue); null !== timer; ) {
        if (null === timer.callback) pop(timerQueue);
        else if (timer.startTime <= currentTime)
          pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
        else break;
        timer = peek(timerQueue);
      }
    }
    function handleTimeout(currentTime) {
      isHostTimeoutScheduled = false;
      advanceTimers(currentTime);
      if (!isHostCallbackScheduled)
        if (null !== peek(taskQueue))
          isHostCallbackScheduled = true, isMessageLoopRunning || (isMessageLoopRunning = true, schedulePerformWorkUntilDeadline());
        else {
          var firstTimer = peek(timerQueue);
          null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
        }
    }
    var isMessageLoopRunning = false, taskTimeoutID = -1, frameInterval = 5, startTime = -1;
    function shouldYieldToHost() {
      return needsPaint ? true : exports$1.unstable_now() - startTime < frameInterval ? false : true;
    }
    function performWorkUntilDeadline() {
      needsPaint = false;
      if (isMessageLoopRunning) {
        var currentTime = exports$1.unstable_now();
        startTime = currentTime;
        var hasMoreWork = true;
        try {
          a: {
            isHostCallbackScheduled = false;
            isHostTimeoutScheduled && (isHostTimeoutScheduled = false, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
            isPerformingWork = true;
            var previousPriorityLevel = currentPriorityLevel;
            try {
              b: {
                advanceTimers(currentTime);
                for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost()); ) {
                  var callback = currentTask.callback;
                  if ("function" === typeof callback) {
                    currentTask.callback = null;
                    currentPriorityLevel = currentTask.priorityLevel;
                    var continuationCallback = callback(
                      currentTask.expirationTime <= currentTime
                    );
                    currentTime = exports$1.unstable_now();
                    if ("function" === typeof continuationCallback) {
                      currentTask.callback = continuationCallback;
                      advanceTimers(currentTime);
                      hasMoreWork = true;
                      break b;
                    }
                    currentTask === peek(taskQueue) && pop(taskQueue);
                    advanceTimers(currentTime);
                  } else pop(taskQueue);
                  currentTask = peek(taskQueue);
                }
                if (null !== currentTask) hasMoreWork = true;
                else {
                  var firstTimer = peek(timerQueue);
                  null !== firstTimer && requestHostTimeout(
                    handleTimeout,
                    firstTimer.startTime - currentTime
                  );
                  hasMoreWork = false;
                }
              }
              break a;
            } finally {
              currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = false;
            }
            hasMoreWork = void 0;
          }
        } finally {
          hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = false;
        }
      }
    }
    var schedulePerformWorkUntilDeadline;
    if ("function" === typeof localSetImmediate)
      schedulePerformWorkUntilDeadline = function() {
        localSetImmediate(performWorkUntilDeadline);
      };
    else if ("undefined" !== typeof MessageChannel) {
      var channel = new MessageChannel(), port = channel.port2;
      channel.port1.onmessage = performWorkUntilDeadline;
      schedulePerformWorkUntilDeadline = function() {
        port.postMessage(null);
      };
    } else
      schedulePerformWorkUntilDeadline = function() {
        localSetTimeout(performWorkUntilDeadline, 0);
      };
    function requestHostTimeout(callback, ms) {
      taskTimeoutID = localSetTimeout(function() {
        callback(exports$1.unstable_now());
      }, ms);
    }
    exports$1.unstable_IdlePriority = 5;
    exports$1.unstable_ImmediatePriority = 1;
    exports$1.unstable_LowPriority = 4;
    exports$1.unstable_NormalPriority = 3;
    exports$1.unstable_Profiling = null;
    exports$1.unstable_UserBlockingPriority = 2;
    exports$1.unstable_cancelCallback = function(task) {
      task.callback = null;
    };
    exports$1.unstable_forceFrameRate = function(fps) {
      0 > fps || 125 < fps ? console.error(
        "forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"
      ) : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
    };
    exports$1.unstable_getCurrentPriorityLevel = function() {
      return currentPriorityLevel;
    };
    exports$1.unstable_next = function(eventHandler) {
      switch (currentPriorityLevel) {
        case 1:
        case 2:
        case 3:
          var priorityLevel = 3;
          break;
        default:
          priorityLevel = currentPriorityLevel;
      }
      var previousPriorityLevel = currentPriorityLevel;
      currentPriorityLevel = priorityLevel;
      try {
        return eventHandler();
      } finally {
        currentPriorityLevel = previousPriorityLevel;
      }
    };
    exports$1.unstable_requestPaint = function() {
      needsPaint = true;
    };
    exports$1.unstable_runWithPriority = function(priorityLevel, eventHandler) {
      switch (priorityLevel) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          priorityLevel = 3;
      }
      var previousPriorityLevel = currentPriorityLevel;
      currentPriorityLevel = priorityLevel;
      try {
        return eventHandler();
      } finally {
        currentPriorityLevel = previousPriorityLevel;
      }
    };
    exports$1.unstable_scheduleCallback = function(priorityLevel, callback, options) {
      var currentTime = exports$1.unstable_now();
      "object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
      switch (priorityLevel) {
        case 1:
          var timeout = -1;
          break;
        case 2:
          timeout = 250;
          break;
        case 5:
          timeout = 1073741823;
          break;
        case 4:
          timeout = 1e4;
          break;
        default:
          timeout = 5e3;
      }
      timeout = options + timeout;
      priorityLevel = {
        id: taskIdCounter++,
        callback,
        priorityLevel,
        startTime: options,
        expirationTime: timeout,
        sortIndex: -1
      };
      options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = true, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = true, isMessageLoopRunning || (isMessageLoopRunning = true, schedulePerformWorkUntilDeadline())));
      return priorityLevel;
    };
    exports$1.unstable_shouldYield = shouldYieldToHost;
    exports$1.unstable_wrapCallback = function(callback) {
      var parentPriorityLevel = currentPriorityLevel;
      return function() {
        var previousPriorityLevel = currentPriorityLevel;
        currentPriorityLevel = parentPriorityLevel;
        try {
          return callback.apply(this, arguments);
        } finally {
          currentPriorityLevel = previousPriorityLevel;
        }
      };
    };
  })(scheduler_production);
  return scheduler_production;
}
var hasRequiredScheduler;
function requireScheduler() {
  if (hasRequiredScheduler) return scheduler.exports;
  hasRequiredScheduler = 1;
  {
    scheduler.exports = requireScheduler_production();
  }
  return scheduler.exports;
}
var reactDom = { exports: {} };
var reactDom_production = {};
/**
 * @license React
 * react-dom.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredReactDom_production;
function requireReactDom_production() {
  if (hasRequiredReactDom_production) return reactDom_production;
  hasRequiredReactDom_production = 1;
  var React2 = requireReact();
  function formatProdErrorMessage(code) {
    var url = "https://react.dev/errors/" + code;
    if (1 < arguments.length) {
      url += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var i = 2; i < arguments.length; i++)
        url += "&args[]=" + encodeURIComponent(arguments[i]);
    }
    return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function noop() {
  }
  var Internals = {
    d: {
      f: noop,
      r: function() {
        throw Error(formatProdErrorMessage(522));
      },
      D: noop,
      C: noop,
      L: noop,
      m: noop,
      X: noop,
      S: noop,
      M: noop
    },
    p: 0,
    findDOMNode: null
  }, REACT_PORTAL_TYPE = Symbol.for("react.portal");
  function createPortal$1(children, containerInfo, implementation) {
    var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
    return {
      $$typeof: REACT_PORTAL_TYPE,
      key: null == key ? null : "" + key,
      children,
      containerInfo,
      implementation
    };
  }
  var ReactSharedInternals = React2.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function getCrossOriginStringAs(as, input) {
    if ("font" === as) return "";
    if ("string" === typeof input)
      return "use-credentials" === input ? input : "";
  }
  reactDom_production.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
  reactDom_production.createPortal = function(children, container) {
    var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
    if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType)
      throw Error(formatProdErrorMessage(299));
    return createPortal$1(children, container, null, key);
  };
  reactDom_production.flushSync = function(fn) {
    var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
    try {
      if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
    } finally {
      ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
    }
  };
  reactDom_production.preconnect = function(href, options) {
    "string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
  };
  reactDom_production.prefetchDNS = function(href) {
    "string" === typeof href && Internals.d.D(href);
  };
  reactDom_production.preinit = function(href, options) {
    if ("string" === typeof href && options && "string" === typeof options.as) {
      var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
      "style" === as ? Internals.d.S(
        href,
        "string" === typeof options.precedence ? options.precedence : void 0,
        {
          crossOrigin,
          integrity,
          fetchPriority
        }
      ) : "script" === as && Internals.d.X(href, {
        crossOrigin,
        integrity,
        fetchPriority,
        nonce: "string" === typeof options.nonce ? options.nonce : void 0
      });
    }
  };
  reactDom_production.preinitModule = function(href, options) {
    if ("string" === typeof href)
      if ("object" === typeof options && null !== options) {
        if (null == options.as || "script" === options.as) {
          var crossOrigin = getCrossOriginStringAs(
            options.as,
            options.crossOrigin
          );
          Internals.d.M(href, {
            crossOrigin,
            integrity: "string" === typeof options.integrity ? options.integrity : void 0,
            nonce: "string" === typeof options.nonce ? options.nonce : void 0
          });
        }
      } else null == options && Internals.d.M(href);
  };
  reactDom_production.preload = function(href, options) {
    if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
      var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
      Internals.d.L(href, as, {
        crossOrigin,
        integrity: "string" === typeof options.integrity ? options.integrity : void 0,
        nonce: "string" === typeof options.nonce ? options.nonce : void 0,
        type: "string" === typeof options.type ? options.type : void 0,
        fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
        referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
        imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
        imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
        media: "string" === typeof options.media ? options.media : void 0
      });
    }
  };
  reactDom_production.preloadModule = function(href, options) {
    if ("string" === typeof href)
      if (options) {
        var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
        Internals.d.m(href, {
          as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
          crossOrigin,
          integrity: "string" === typeof options.integrity ? options.integrity : void 0
        });
      } else Internals.d.m(href);
  };
  reactDom_production.requestFormReset = function(form) {
    Internals.d.r(form);
  };
  reactDom_production.unstable_batchedUpdates = function(fn, a) {
    return fn(a);
  };
  reactDom_production.useFormState = function(action, initialState, permalink) {
    return ReactSharedInternals.H.useFormState(action, initialState, permalink);
  };
  reactDom_production.useFormStatus = function() {
    return ReactSharedInternals.H.useHostTransitionStatus();
  };
  reactDom_production.version = "19.2.4";
  return reactDom_production;
}
var hasRequiredReactDom;
function requireReactDom() {
  if (hasRequiredReactDom) return reactDom.exports;
  hasRequiredReactDom = 1;
  function checkDCE() {
    if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") {
      return;
    }
    try {
      __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
    } catch (err) {
      console.error(err);
    }
  }
  {
    checkDCE();
    reactDom.exports = requireReactDom_production();
  }
  return reactDom.exports;
}
/**
 * @license React
 * react-dom-client.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredReactDomClient_production;
function requireReactDomClient_production() {
  if (hasRequiredReactDomClient_production) return reactDomClient_production;
  hasRequiredReactDomClient_production = 1;
  var Scheduler = requireScheduler(), React2 = requireReact(), ReactDOM = requireReactDom();
  function formatProdErrorMessage(code) {
    var url = "https://react.dev/errors/" + code;
    if (1 < arguments.length) {
      url += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var i = 2; i < arguments.length; i++)
        url += "&args[]=" + encodeURIComponent(arguments[i]);
    }
    return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function isValidContainer(node) {
    return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
  }
  function getNearestMountedFiber(fiber) {
    var node = fiber, nearestMounted = fiber;
    if (fiber.alternate) for (; node.return; ) node = node.return;
    else {
      fiber = node;
      do
        node = fiber, 0 !== (node.flags & 4098) && (nearestMounted = node.return), fiber = node.return;
      while (fiber);
    }
    return 3 === node.tag ? nearestMounted : null;
  }
  function getSuspenseInstanceFromFiber(fiber) {
    if (13 === fiber.tag) {
      var suspenseState = fiber.memoizedState;
      null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
      if (null !== suspenseState) return suspenseState.dehydrated;
    }
    return null;
  }
  function getActivityInstanceFromFiber(fiber) {
    if (31 === fiber.tag) {
      var activityState = fiber.memoizedState;
      null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
      if (null !== activityState) return activityState.dehydrated;
    }
    return null;
  }
  function assertIsMounted(fiber) {
    if (getNearestMountedFiber(fiber) !== fiber)
      throw Error(formatProdErrorMessage(188));
  }
  function findCurrentFiberUsingSlowPath(fiber) {
    var alternate = fiber.alternate;
    if (!alternate) {
      alternate = getNearestMountedFiber(fiber);
      if (null === alternate) throw Error(formatProdErrorMessage(188));
      return alternate !== fiber ? null : fiber;
    }
    for (var a = fiber, b = alternate; ; ) {
      var parentA = a.return;
      if (null === parentA) break;
      var parentB = parentA.alternate;
      if (null === parentB) {
        b = parentA.return;
        if (null !== b) {
          a = b;
          continue;
        }
        break;
      }
      if (parentA.child === parentB.child) {
        for (parentB = parentA.child; parentB; ) {
          if (parentB === a) return assertIsMounted(parentA), fiber;
          if (parentB === b) return assertIsMounted(parentA), alternate;
          parentB = parentB.sibling;
        }
        throw Error(formatProdErrorMessage(188));
      }
      if (a.return !== b.return) a = parentA, b = parentB;
      else {
        for (var didFindChild = false, child$0 = parentA.child; child$0; ) {
          if (child$0 === a) {
            didFindChild = true;
            a = parentA;
            b = parentB;
            break;
          }
          if (child$0 === b) {
            didFindChild = true;
            b = parentA;
            a = parentB;
            break;
          }
          child$0 = child$0.sibling;
        }
        if (!didFindChild) {
          for (child$0 = parentB.child; child$0; ) {
            if (child$0 === a) {
              didFindChild = true;
              a = parentB;
              b = parentA;
              break;
            }
            if (child$0 === b) {
              didFindChild = true;
              b = parentB;
              a = parentA;
              break;
            }
            child$0 = child$0.sibling;
          }
          if (!didFindChild) throw Error(formatProdErrorMessage(189));
        }
      }
      if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
    }
    if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
    return a.stateNode.current === a ? fiber : alternate;
  }
  function findCurrentHostFiberImpl(node) {
    var tag = node.tag;
    if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
    for (node = node.child; null !== node; ) {
      tag = findCurrentHostFiberImpl(node);
      if (null !== tag) return tag;
      node = node.sibling;
    }
    return null;
  }
  var assign = Object.assign, REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element"), REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = Symbol.for("react.memo"), REACT_LAZY_TYPE = Symbol.for("react.lazy");
  var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
  var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
  var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
  function getIteratorFn(maybeIterable) {
    if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
    maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
    return "function" === typeof maybeIterable ? maybeIterable : null;
  }
  var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
  function getComponentNameFromType(type) {
    if (null == type) return null;
    if ("function" === typeof type)
      return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
    if ("string" === typeof type) return type;
    switch (type) {
      case REACT_FRAGMENT_TYPE:
        return "Fragment";
      case REACT_PROFILER_TYPE:
        return "Profiler";
      case REACT_STRICT_MODE_TYPE:
        return "StrictMode";
      case REACT_SUSPENSE_TYPE:
        return "Suspense";
      case REACT_SUSPENSE_LIST_TYPE:
        return "SuspenseList";
      case REACT_ACTIVITY_TYPE:
        return "Activity";
    }
    if ("object" === typeof type)
      switch (type.$$typeof) {
        case REACT_PORTAL_TYPE:
          return "Portal";
        case REACT_CONTEXT_TYPE:
          return type.displayName || "Context";
        case REACT_CONSUMER_TYPE:
          return (type._context.displayName || "Context") + ".Consumer";
        case REACT_FORWARD_REF_TYPE:
          var innerType = type.render;
          type = type.displayName;
          type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
          return type;
        case REACT_MEMO_TYPE:
          return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
        case REACT_LAZY_TYPE:
          innerType = type._payload;
          type = type._init;
          try {
            return getComponentNameFromType(type(innerType));
          } catch (x) {
          }
      }
    return null;
  }
  var isArrayImpl = Array.isArray, ReactSharedInternals = React2.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, sharedNotPendingObject = {
    pending: false,
    data: null,
    method: null,
    action: null
  }, valueStack = [], index = -1;
  function createCursor(defaultValue) {
    return { current: defaultValue };
  }
  function pop(cursor) {
    0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
  }
  function push(cursor, value) {
    index++;
    valueStack[index] = cursor.current;
    cursor.current = value;
  }
  var contextStackCursor = createCursor(null), contextFiberStackCursor = createCursor(null), rootInstanceStackCursor = createCursor(null), hostTransitionProviderCursor = createCursor(null);
  function pushHostContainer(fiber, nextRootInstance) {
    push(rootInstanceStackCursor, nextRootInstance);
    push(contextFiberStackCursor, fiber);
    push(contextStackCursor, null);
    switch (nextRootInstance.nodeType) {
      case 9:
      case 11:
        fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
        break;
      default:
        if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI)
          nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
        else
          switch (fiber) {
            case "svg":
              fiber = 1;
              break;
            case "math":
              fiber = 2;
              break;
            default:
              fiber = 0;
          }
    }
    pop(contextStackCursor);
    push(contextStackCursor, fiber);
  }
  function popHostContainer() {
    pop(contextStackCursor);
    pop(contextFiberStackCursor);
    pop(rootInstanceStackCursor);
  }
  function pushHostContext(fiber) {
    null !== fiber.memoizedState && push(hostTransitionProviderCursor, fiber);
    var context = contextStackCursor.current;
    var JSCompiler_inline_result = getChildHostContextProd(context, fiber.type);
    context !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
  }
  function popHostContext(fiber) {
    contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
    hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
  }
  var prefix, suffix;
  function describeBuiltInComponentFrame(name) {
    if (void 0 === prefix)
      try {
        throw Error();
      } catch (x) {
        var match = x.stack.trim().match(/\n( *(at )?)/);
        prefix = match && match[1] || "";
        suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
      }
    return "\n" + prefix + name + suffix;
  }
  var reentry = false;
  function describeNativeComponentFrame(fn, construct) {
    if (!fn || reentry) return "";
    reentry = true;
    var previousPrepareStackTrace = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var RunInRootFrame = {
        DetermineComponentFrameRoot: function() {
          try {
            if (construct) {
              var Fake = function() {
                throw Error();
              };
              Object.defineProperty(Fake.prototype, "props", {
                set: function() {
                  throw Error();
                }
              });
              if ("object" === typeof Reflect && Reflect.construct) {
                try {
                  Reflect.construct(Fake, []);
                } catch (x) {
                  var control = x;
                }
                Reflect.construct(fn, [], Fake);
              } else {
                try {
                  Fake.call();
                } catch (x$1) {
                  control = x$1;
                }
                fn.call(Fake.prototype);
              }
            } else {
              try {
                throw Error();
              } catch (x$2) {
                control = x$2;
              }
              (Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {
              });
            }
          } catch (sample) {
            if (sample && control && "string" === typeof sample.stack)
              return [sample.stack, control.stack];
          }
          return [null, null];
        }
      };
      RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var namePropDescriptor = Object.getOwnPropertyDescriptor(
        RunInRootFrame.DetermineComponentFrameRoot,
        "name"
      );
      namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(
        RunInRootFrame.DetermineComponentFrameRoot,
        "name",
        { value: "DetermineComponentFrameRoot" }
      );
      var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
      if (sampleStack && controlStack) {
        var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
        for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot"); )
          RunInRootFrame++;
        for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes(
          "DetermineComponentFrameRoot"
        ); )
          namePropDescriptor++;
        if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length)
          for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]; )
            namePropDescriptor--;
        for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--)
          if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
            if (1 !== RunInRootFrame || 1 !== namePropDescriptor) {
              do
                if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
                  var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
                  fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
                  return frame;
                }
              while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
            }
            break;
          }
      }
    } finally {
      reentry = false, Error.prepareStackTrace = previousPrepareStackTrace;
    }
    return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
  }
  function describeFiber(fiber, childFiber) {
    switch (fiber.tag) {
      case 26:
      case 27:
      case 5:
        return describeBuiltInComponentFrame(fiber.type);
      case 16:
        return describeBuiltInComponentFrame("Lazy");
      case 13:
        return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
      case 19:
        return describeBuiltInComponentFrame("SuspenseList");
      case 0:
      case 15:
        return describeNativeComponentFrame(fiber.type, false);
      case 11:
        return describeNativeComponentFrame(fiber.type.render, false);
      case 1:
        return describeNativeComponentFrame(fiber.type, true);
      case 31:
        return describeBuiltInComponentFrame("Activity");
      default:
        return "";
    }
  }
  function getStackByFiberInDevAndProd(workInProgress2) {
    try {
      var info = "", previous = null;
      do
        info += describeFiber(workInProgress2, previous), previous = workInProgress2, workInProgress2 = workInProgress2.return;
      while (workInProgress2);
      return info;
    } catch (x) {
      return "\nError generating stack: " + x.message + "\n" + x.stack;
    }
  }
  var hasOwnProperty = Object.prototype.hasOwnProperty, scheduleCallback$3 = Scheduler.unstable_scheduleCallback, cancelCallback$1 = Scheduler.unstable_cancelCallback, shouldYield = Scheduler.unstable_shouldYield, requestPaint = Scheduler.unstable_requestPaint, now = Scheduler.unstable_now, getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel, ImmediatePriority = Scheduler.unstable_ImmediatePriority, UserBlockingPriority = Scheduler.unstable_UserBlockingPriority, NormalPriority$1 = Scheduler.unstable_NormalPriority, LowPriority = Scheduler.unstable_LowPriority, IdlePriority = Scheduler.unstable_IdlePriority, log$1 = Scheduler.log, unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue, rendererID = null, injectedHook = null;
  function setIsStrictModeForDevtools(newIsStrictMode) {
    "function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
    if (injectedHook && "function" === typeof injectedHook.setStrictMode)
      try {
        injectedHook.setStrictMode(rendererID, newIsStrictMode);
      } catch (err) {
      }
  }
  var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback, log = Math.log, LN2 = Math.LN2;
  function clz32Fallback(x) {
    x >>>= 0;
    return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
  }
  var nextTransitionUpdateLane = 256, nextTransitionDeferredLane = 262144, nextRetryLane = 4194304;
  function getHighestPriorityLanes(lanes) {
    var pendingSyncLanes = lanes & 42;
    if (0 !== pendingSyncLanes) return pendingSyncLanes;
    switch (lanes & -lanes) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return lanes & 261888;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return lanes & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return lanes & 62914560;
      case 67108864:
        return 67108864;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 0;
      default:
        return lanes;
    }
  }
  function getNextLanes(root2, wipLanes, rootHasPendingCommit) {
    var pendingLanes = root2.pendingLanes;
    if (0 === pendingLanes) return 0;
    var nextLanes = 0, suspendedLanes = root2.suspendedLanes, pingedLanes = root2.pingedLanes;
    root2 = root2.warmLanes;
    var nonIdlePendingLanes = pendingLanes & 134217727;
    0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root2, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root2, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
    return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
  }
  function checkIfRootIsPrerendering(root2, renderLanes2) {
    return 0 === (root2.pendingLanes & ~(root2.suspendedLanes & ~root2.pingedLanes) & renderLanes2);
  }
  function computeExpirationTime(lane, currentTime) {
    switch (lane) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return currentTime + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return currentTime + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return -1;
      case 67108864:
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function claimNextRetryLane() {
    var lane = nextRetryLane;
    nextRetryLane <<= 1;
    0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
    return lane;
  }
  function createLaneMap(initial) {
    for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
    return laneMap;
  }
  function markRootUpdated$1(root2, updateLane) {
    root2.pendingLanes |= updateLane;
    268435456 !== updateLane && (root2.suspendedLanes = 0, root2.pingedLanes = 0, root2.warmLanes = 0);
  }
  function markRootFinished(root2, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
    var previouslyPendingLanes = root2.pendingLanes;
    root2.pendingLanes = remainingLanes;
    root2.suspendedLanes = 0;
    root2.pingedLanes = 0;
    root2.warmLanes = 0;
    root2.expiredLanes &= remainingLanes;
    root2.entangledLanes &= remainingLanes;
    root2.errorRecoveryDisabledLanes &= remainingLanes;
    root2.shellSuspendCounter = 0;
    var entanglements = root2.entanglements, expirationTimes = root2.expirationTimes, hiddenUpdates = root2.hiddenUpdates;
    for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes; ) {
      var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
      entanglements[index$7] = 0;
      expirationTimes[index$7] = -1;
      var hiddenUpdatesForLane = hiddenUpdates[index$7];
      if (null !== hiddenUpdatesForLane)
        for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
          var update = hiddenUpdatesForLane[index$7];
          null !== update && (update.lane &= -536870913);
        }
      remainingLanes &= ~lane;
    }
    0 !== spawnedLane && markSpawnedDeferredLane(root2, spawnedLane, 0);
    0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root2.tag && (root2.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
  }
  function markSpawnedDeferredLane(root2, spawnedLane, entangledLanes) {
    root2.pendingLanes |= spawnedLane;
    root2.suspendedLanes &= ~spawnedLane;
    var spawnedLaneIndex = 31 - clz32(spawnedLane);
    root2.entangledLanes |= spawnedLane;
    root2.entanglements[spawnedLaneIndex] = root2.entanglements[spawnedLaneIndex] | 1073741824 | entangledLanes & 261930;
  }
  function markRootEntangled(root2, entangledLanes) {
    var rootEntangledLanes = root2.entangledLanes |= entangledLanes;
    for (root2 = root2.entanglements; rootEntangledLanes; ) {
      var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
      lane & entangledLanes | root2[index$8] & entangledLanes && (root2[index$8] |= entangledLanes);
      rootEntangledLanes &= ~lane;
    }
  }
  function getBumpedLaneForHydration(root2, renderLanes2) {
    var renderLane = renderLanes2 & -renderLanes2;
    renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
    return 0 !== (renderLane & (root2.suspendedLanes | renderLanes2)) ? 0 : renderLane;
  }
  function getBumpedLaneForHydrationByLane(lane) {
    switch (lane) {
      case 2:
        lane = 1;
        break;
      case 8:
        lane = 4;
        break;
      case 32:
        lane = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        lane = 128;
        break;
      case 268435456:
        lane = 134217728;
        break;
      default:
        lane = 0;
    }
    return lane;
  }
  function lanesToEventPriority(lanes) {
    lanes &= -lanes;
    return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 134217727) ? 32 : 268435456 : 8 : 2;
  }
  function resolveUpdatePriority() {
    var updatePriority = ReactDOMSharedInternals.p;
    if (0 !== updatePriority) return updatePriority;
    updatePriority = window.event;
    return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
  }
  function runWithPriority(priority, fn) {
    var previousPriority = ReactDOMSharedInternals.p;
    try {
      return ReactDOMSharedInternals.p = priority, fn();
    } finally {
      ReactDOMSharedInternals.p = previousPriority;
    }
  }
  var randomKey = Math.random().toString(36).slice(2), internalInstanceKey = "__reactFiber$" + randomKey, internalPropsKey = "__reactProps$" + randomKey, internalContainerInstanceKey = "__reactContainer$" + randomKey, internalEventHandlersKey = "__reactEvents$" + randomKey, internalEventHandlerListenersKey = "__reactListeners$" + randomKey, internalEventHandlesSetKey = "__reactHandles$" + randomKey, internalRootNodeResourcesKey = "__reactResources$" + randomKey, internalHoistableMarker = "__reactMarker$" + randomKey;
  function detachDeletedInstance(node) {
    delete node[internalInstanceKey];
    delete node[internalPropsKey];
    delete node[internalEventHandlersKey];
    delete node[internalEventHandlerListenersKey];
    delete node[internalEventHandlesSetKey];
  }
  function getClosestInstanceFromNode(targetNode) {
    var targetInst = targetNode[internalInstanceKey];
    if (targetInst) return targetInst;
    for (var parentNode = targetNode.parentNode; parentNode; ) {
      if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
        parentNode = targetInst.alternate;
        if (null !== targetInst.child || null !== parentNode && null !== parentNode.child)
          for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode; ) {
            if (parentNode = targetNode[internalInstanceKey]) return parentNode;
            targetNode = getParentHydrationBoundary(targetNode);
          }
        return targetInst;
      }
      targetNode = parentNode;
      parentNode = targetNode.parentNode;
    }
    return null;
  }
  function getInstanceFromNode(node) {
    if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
      var tag = node.tag;
      if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag)
        return node;
    }
    return null;
  }
  function getNodeFromInstance(inst) {
    var tag = inst.tag;
    if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
    throw Error(formatProdErrorMessage(33));
  }
  function getResourcesFromRoot(root2) {
    var resources = root2[internalRootNodeResourcesKey];
    resources || (resources = root2[internalRootNodeResourcesKey] = { hoistableStyles: /* @__PURE__ */ new Map(), hoistableScripts: /* @__PURE__ */ new Map() });
    return resources;
  }
  function markNodeAsHoistable(node) {
    node[internalHoistableMarker] = true;
  }
  var allNativeEvents = /* @__PURE__ */ new Set(), registrationNameDependencies = {};
  function registerTwoPhaseEvent(registrationName, dependencies) {
    registerDirectEvent(registrationName, dependencies);
    registerDirectEvent(registrationName + "Capture", dependencies);
  }
  function registerDirectEvent(registrationName, dependencies) {
    registrationNameDependencies[registrationName] = dependencies;
    for (registrationName = 0; registrationName < dependencies.length; registrationName++)
      allNativeEvents.add(dependencies[registrationName]);
  }
  var VALID_ATTRIBUTE_NAME_REGEX = RegExp(
    "^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"
  ), illegalAttributeNameCache = {}, validatedAttributeNameCache = {};
  function isAttributeNameSafe(attributeName) {
    if (hasOwnProperty.call(validatedAttributeNameCache, attributeName))
      return true;
    if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return false;
    if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName))
      return validatedAttributeNameCache[attributeName] = true;
    illegalAttributeNameCache[attributeName] = true;
    return false;
  }
  function setValueForAttribute(node, name, value) {
    if (isAttributeNameSafe(name))
      if (null === value) node.removeAttribute(name);
      else {
        switch (typeof value) {
          case "undefined":
          case "function":
          case "symbol":
            node.removeAttribute(name);
            return;
          case "boolean":
            var prefix$10 = name.toLowerCase().slice(0, 5);
            if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
              node.removeAttribute(name);
              return;
            }
        }
        node.setAttribute(name, "" + value);
      }
  }
  function setValueForKnownAttribute(node, name, value) {
    if (null === value) node.removeAttribute(name);
    else {
      switch (typeof value) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          node.removeAttribute(name);
          return;
      }
      node.setAttribute(name, "" + value);
    }
  }
  function setValueForNamespacedAttribute(node, namespace, name, value) {
    if (null === value) node.removeAttribute(name);
    else {
      switch (typeof value) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          node.removeAttribute(name);
          return;
      }
      node.setAttributeNS(namespace, name, "" + value);
    }
  }
  function getToStringValue(value) {
    switch (typeof value) {
      case "bigint":
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return value;
      case "object":
        return value;
      default:
        return "";
    }
  }
  function isCheckable(elem) {
    var type = elem.type;
    return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
  }
  function trackValueOnNode(node, valueField, currentValue) {
    var descriptor = Object.getOwnPropertyDescriptor(
      node.constructor.prototype,
      valueField
    );
    if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
      var get = descriptor.get, set = descriptor.set;
      Object.defineProperty(node, valueField, {
        configurable: true,
        get: function() {
          return get.call(this);
        },
        set: function(value) {
          currentValue = "" + value;
          set.call(this, value);
        }
      });
      Object.defineProperty(node, valueField, {
        enumerable: descriptor.enumerable
      });
      return {
        getValue: function() {
          return currentValue;
        },
        setValue: function(value) {
          currentValue = "" + value;
        },
        stopTracking: function() {
          node._valueTracker = null;
          delete node[valueField];
        }
      };
    }
  }
  function track(node) {
    if (!node._valueTracker) {
      var valueField = isCheckable(node) ? "checked" : "value";
      node._valueTracker = trackValueOnNode(
        node,
        valueField,
        "" + node[valueField]
      );
    }
  }
  function updateValueIfChanged(node) {
    if (!node) return false;
    var tracker = node._valueTracker;
    if (!tracker) return true;
    var lastValue = tracker.getValue();
    var value = "";
    node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
    node = value;
    return node !== lastValue ? (tracker.setValue(node), true) : false;
  }
  function getActiveElement(doc) {
    doc = doc || ("undefined" !== typeof document ? document : void 0);
    if ("undefined" === typeof doc) return null;
    try {
      return doc.activeElement || doc.body;
    } catch (e) {
      return doc.body;
    }
  }
  var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
  function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
    return value.replace(
      escapeSelectorAttributeValueInsideDoubleQuotesRegex,
      function(ch) {
        return "\\" + ch.charCodeAt(0).toString(16) + " ";
      }
    );
  }
  function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
    element.name = "";
    null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
    if (null != value)
      if ("number" === type) {
        if (0 === value && "" === element.value || element.value != value)
          element.value = "" + getToStringValue(value);
      } else
        element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
    else
      "submit" !== type && "reset" !== type || element.removeAttribute("value");
    null != value ? setDefaultValue(element, type, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, type, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
    null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
    null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
    null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
  }
  function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating2) {
    null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
    if (null != value || null != defaultValue) {
      if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
        track(element);
        return;
      }
      defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
      value = null != value ? "" + getToStringValue(value) : defaultValue;
      isHydrating2 || value === element.value || (element.value = value);
      element.defaultValue = value;
    }
    checked = null != checked ? checked : defaultChecked;
    checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
    element.checked = isHydrating2 ? element.checked : !!checked;
    element.defaultChecked = !!checked;
    null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
    track(element);
  }
  function setDefaultValue(node, type, value) {
    "number" === type && getActiveElement(node.ownerDocument) === node || node.defaultValue === "" + value || (node.defaultValue = "" + value);
  }
  function updateOptions(node, multiple, propValue, setDefaultSelected) {
    node = node.options;
    if (multiple) {
      multiple = {};
      for (var i = 0; i < propValue.length; i++)
        multiple["$" + propValue[i]] = true;
      for (propValue = 0; propValue < node.length; propValue++)
        i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = true);
    } else {
      propValue = "" + getToStringValue(propValue);
      multiple = null;
      for (i = 0; i < node.length; i++) {
        if (node[i].value === propValue) {
          node[i].selected = true;
          setDefaultSelected && (node[i].defaultSelected = true);
          return;
        }
        null !== multiple || node[i].disabled || (multiple = node[i]);
      }
      null !== multiple && (multiple.selected = true);
    }
  }
  function updateTextarea(element, value, defaultValue) {
    if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
      element.defaultValue !== value && (element.defaultValue = value);
      return;
    }
    element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
  }
  function initTextarea(element, value, defaultValue, children) {
    if (null == value) {
      if (null != children) {
        if (null != defaultValue) throw Error(formatProdErrorMessage(92));
        if (isArrayImpl(children)) {
          if (1 < children.length) throw Error(formatProdErrorMessage(93));
          children = children[0];
        }
        defaultValue = children;
      }
      null == defaultValue && (defaultValue = "");
      value = defaultValue;
    }
    defaultValue = getToStringValue(value);
    element.defaultValue = defaultValue;
    children = element.textContent;
    children === defaultValue && "" !== children && null !== children && (element.value = children);
    track(element);
  }
  function setTextContent(node, text) {
    if (text) {
      var firstChild = node.firstChild;
      if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
        firstChild.nodeValue = text;
        return;
      }
    }
    node.textContent = text;
  }
  var unitlessNumbers = new Set(
    "animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(
      " "
    )
  );
  function setValueForStyle(style2, styleName, value) {
    var isCustomProperty = 0 === styleName.indexOf("--");
    null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style2.setProperty(styleName, "") : "float" === styleName ? style2.cssFloat = "" : style2[styleName] = "" : isCustomProperty ? style2.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style2.cssFloat = value : style2[styleName] = ("" + value).trim() : style2[styleName] = value + "px";
  }
  function setValueForStyles(node, styles, prevStyles) {
    if (null != styles && "object" !== typeof styles)
      throw Error(formatProdErrorMessage(62));
    node = node.style;
    if (null != prevStyles) {
      for (var styleName in prevStyles)
        !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "");
      for (var styleName$16 in styles)
        styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && setValueForStyle(node, styleName$16, styleName);
    } else
      for (var styleName$17 in styles)
        styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
  }
  function isCustomElement(tagName) {
    if (-1 === tagName.indexOf("-")) return false;
    switch (tagName) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return false;
      default:
        return true;
    }
  }
  var aliases = /* @__PURE__ */ new Map([
    ["acceptCharset", "accept-charset"],
    ["htmlFor", "for"],
    ["httpEquiv", "http-equiv"],
    ["crossOrigin", "crossorigin"],
    ["accentHeight", "accent-height"],
    ["alignmentBaseline", "alignment-baseline"],
    ["arabicForm", "arabic-form"],
    ["baselineShift", "baseline-shift"],
    ["capHeight", "cap-height"],
    ["clipPath", "clip-path"],
    ["clipRule", "clip-rule"],
    ["colorInterpolation", "color-interpolation"],
    ["colorInterpolationFilters", "color-interpolation-filters"],
    ["colorProfile", "color-profile"],
    ["colorRendering", "color-rendering"],
    ["dominantBaseline", "dominant-baseline"],
    ["enableBackground", "enable-background"],
    ["fillOpacity", "fill-opacity"],
    ["fillRule", "fill-rule"],
    ["floodColor", "flood-color"],
    ["floodOpacity", "flood-opacity"],
    ["fontFamily", "font-family"],
    ["fontSize", "font-size"],
    ["fontSizeAdjust", "font-size-adjust"],
    ["fontStretch", "font-stretch"],
    ["fontStyle", "font-style"],
    ["fontVariant", "font-variant"],
    ["fontWeight", "font-weight"],
    ["glyphName", "glyph-name"],
    ["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
    ["glyphOrientationVertical", "glyph-orientation-vertical"],
    ["horizAdvX", "horiz-adv-x"],
    ["horizOriginX", "horiz-origin-x"],
    ["imageRendering", "image-rendering"],
    ["letterSpacing", "letter-spacing"],
    ["lightingColor", "lighting-color"],
    ["markerEnd", "marker-end"],
    ["markerMid", "marker-mid"],
    ["markerStart", "marker-start"],
    ["overlinePosition", "overline-position"],
    ["overlineThickness", "overline-thickness"],
    ["paintOrder", "paint-order"],
    ["panose-1", "panose-1"],
    ["pointerEvents", "pointer-events"],
    ["renderingIntent", "rendering-intent"],
    ["shapeRendering", "shape-rendering"],
    ["stopColor", "stop-color"],
    ["stopOpacity", "stop-opacity"],
    ["strikethroughPosition", "strikethrough-position"],
    ["strikethroughThickness", "strikethrough-thickness"],
    ["strokeDasharray", "stroke-dasharray"],
    ["strokeDashoffset", "stroke-dashoffset"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeMiterlimit", "stroke-miterlimit"],
    ["strokeOpacity", "stroke-opacity"],
    ["strokeWidth", "stroke-width"],
    ["textAnchor", "text-anchor"],
    ["textDecoration", "text-decoration"],
    ["textRendering", "text-rendering"],
    ["transformOrigin", "transform-origin"],
    ["underlinePosition", "underline-position"],
    ["underlineThickness", "underline-thickness"],
    ["unicodeBidi", "unicode-bidi"],
    ["unicodeRange", "unicode-range"],
    ["unitsPerEm", "units-per-em"],
    ["vAlphabetic", "v-alphabetic"],
    ["vHanging", "v-hanging"],
    ["vIdeographic", "v-ideographic"],
    ["vMathematical", "v-mathematical"],
    ["vectorEffect", "vector-effect"],
    ["vertAdvY", "vert-adv-y"],
    ["vertOriginX", "vert-origin-x"],
    ["vertOriginY", "vert-origin-y"],
    ["wordSpacing", "word-spacing"],
    ["writingMode", "writing-mode"],
    ["xmlnsXlink", "xmlns:xlink"],
    ["xHeight", "x-height"]
  ]), isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function sanitizeURL(url) {
    return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
  }
  function noop$1() {
  }
  var currentReplayingEvent = null;
  function getEventTarget(nativeEvent) {
    nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
    nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
    return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
  }
  var restoreTarget = null, restoreQueue = null;
  function restoreStateOfTarget(target) {
    var internalInstance = getInstanceFromNode(target);
    if (internalInstance && (target = internalInstance.stateNode)) {
      var props = target[internalPropsKey] || null;
      a: switch (target = internalInstance.stateNode, internalInstance.type) {
        case "input":
          updateInput(
            target,
            props.value,
            props.defaultValue,
            props.defaultValue,
            props.checked,
            props.defaultChecked,
            props.type,
            props.name
          );
          internalInstance = props.name;
          if ("radio" === props.type && null != internalInstance) {
            for (props = target; props.parentNode; ) props = props.parentNode;
            props = props.querySelectorAll(
              'input[name="' + escapeSelectorAttributeValueInsideDoubleQuotes(
                "" + internalInstance
              ) + '"][type="radio"]'
            );
            for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
              var otherNode = props[internalInstance];
              if (otherNode !== target && otherNode.form === target.form) {
                var otherProps = otherNode[internalPropsKey] || null;
                if (!otherProps) throw Error(formatProdErrorMessage(90));
                updateInput(
                  otherNode,
                  otherProps.value,
                  otherProps.defaultValue,
                  otherProps.defaultValue,
                  otherProps.checked,
                  otherProps.defaultChecked,
                  otherProps.type,
                  otherProps.name
                );
              }
            }
            for (internalInstance = 0; internalInstance < props.length; internalInstance++)
              otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
          }
          break a;
        case "textarea":
          updateTextarea(target, props.value, props.defaultValue);
          break a;
        case "select":
          internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, false);
      }
    }
  }
  var isInsideEventHandler = false;
  function batchedUpdates$1(fn, a, b) {
    if (isInsideEventHandler) return fn(a, b);
    isInsideEventHandler = true;
    try {
      var JSCompiler_inline_result = fn(a);
      return JSCompiler_inline_result;
    } finally {
      if (isInsideEventHandler = false, null !== restoreTarget || null !== restoreQueue) {
        if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn))
          for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
      }
    }
  }
  function getListener(inst, registrationName) {
    var stateNode = inst.stateNode;
    if (null === stateNode) return null;
    var props = stateNode[internalPropsKey] || null;
    if (null === props) return null;
    stateNode = props[registrationName];
    a: switch (registrationName) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
        inst = !props;
        break a;
      default:
        inst = false;
    }
    if (inst) return null;
    if (stateNode && "function" !== typeof stateNode)
      throw Error(
        formatProdErrorMessage(231, registrationName, typeof stateNode)
      );
    return stateNode;
  }
  var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement), passiveBrowserEventsSupported = false;
  if (canUseDOM)
    try {
      var options = {};
      Object.defineProperty(options, "passive", {
        get: function() {
          passiveBrowserEventsSupported = true;
        }
      });
      window.addEventListener("test", options, options);
      window.removeEventListener("test", options, options);
    } catch (e) {
      passiveBrowserEventsSupported = false;
    }
  var root = null, startText = null, fallbackText = null;
  function getData() {
    if (fallbackText) return fallbackText;
    var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
    for (start = 0; start < startLength && startValue[start] === endValue[start]; start++) ;
    var minEnd = startLength - start;
    for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++) ;
    return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
  }
  function getEventCharCode(nativeEvent) {
    var keyCode = nativeEvent.keyCode;
    "charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
    10 === nativeEvent && (nativeEvent = 13);
    return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
  }
  function functionThatReturnsTrue() {
    return true;
  }
  function functionThatReturnsFalse() {
    return false;
  }
  function createSyntheticEvent(Interface) {
    function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
      this._reactName = reactName;
      this._targetInst = targetInst;
      this.type = reactEventType;
      this.nativeEvent = nativeEvent;
      this.target = nativeEventTarget;
      this.currentTarget = null;
      for (var propName in Interface)
        Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
      this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : false === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
      this.isPropagationStopped = functionThatReturnsFalse;
      return this;
    }
    assign(SyntheticBaseEvent.prototype, {
      preventDefault: function() {
        this.defaultPrevented = true;
        var event = this.nativeEvent;
        event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = false), this.isDefaultPrevented = functionThatReturnsTrue);
      },
      stopPropagation: function() {
        var event = this.nativeEvent;
        event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = true), this.isPropagationStopped = functionThatReturnsTrue);
      },
      persist: function() {
      },
      isPersistent: functionThatReturnsTrue
    });
    return SyntheticBaseEvent;
  }
  var EventInterface = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function(event) {
      return event.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0
  }, SyntheticEvent = createSyntheticEvent(EventInterface), UIEventInterface = assign({}, EventInterface, { view: 0, detail: 0 }), SyntheticUIEvent = createSyntheticEvent(UIEventInterface), lastMovementX, lastMovementY, lastMouseEvent, MouseEventInterface = assign({}, UIEventInterface, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: getEventModifierState,
    button: 0,
    buttons: 0,
    relatedTarget: function(event) {
      return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
    },
    movementX: function(event) {
      if ("movementX" in event) return event.movementX;
      event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
      return lastMovementX;
    },
    movementY: function(event) {
      return "movementY" in event ? event.movementY : lastMovementY;
    }
  }), SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface), DragEventInterface = assign({}, MouseEventInterface, { dataTransfer: 0 }), SyntheticDragEvent = createSyntheticEvent(DragEventInterface), FocusEventInterface = assign({}, UIEventInterface, { relatedTarget: 0 }), SyntheticFocusEvent = createSyntheticEvent(FocusEventInterface), AnimationEventInterface = assign({}, EventInterface, {
    animationName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), SyntheticAnimationEvent = createSyntheticEvent(AnimationEventInterface), ClipboardEventInterface = assign({}, EventInterface, {
    clipboardData: function(event) {
      return "clipboardData" in event ? event.clipboardData : window.clipboardData;
    }
  }), SyntheticClipboardEvent = createSyntheticEvent(ClipboardEventInterface), CompositionEventInterface = assign({}, EventInterface, { data: 0 }), SyntheticCompositionEvent = createSyntheticEvent(CompositionEventInterface), normalizeKey = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, translateToKey = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, modifierKeyToProp = {
    Alt: "altKey",
    Control: "ctrlKey",
    Meta: "metaKey",
    Shift: "shiftKey"
  };
  function modifierStateGetter(keyArg) {
    var nativeEvent = this.nativeEvent;
    return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : false;
  }
  function getEventModifierState() {
    return modifierStateGetter;
  }
  var KeyboardEventInterface = assign({}, UIEventInterface, {
    key: function(nativeEvent) {
      if (nativeEvent.key) {
        var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
        if ("Unidentified" !== key) return key;
      }
      return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
    },
    code: 0,
    location: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    repeat: 0,
    locale: 0,
    getModifierState: getEventModifierState,
    charCode: function(event) {
      return "keypress" === event.type ? getEventCharCode(event) : 0;
    },
    keyCode: function(event) {
      return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
    },
    which: function(event) {
      return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
    }
  }), SyntheticKeyboardEvent = createSyntheticEvent(KeyboardEventInterface), PointerEventInterface = assign({}, MouseEventInterface, {
    pointerId: 0,
    width: 0,
    height: 0,
    pressure: 0,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    pointerType: 0,
    isPrimary: 0
  }), SyntheticPointerEvent = createSyntheticEvent(PointerEventInterface), TouchEventInterface = assign({}, UIEventInterface, {
    touches: 0,
    targetTouches: 0,
    changedTouches: 0,
    altKey: 0,
    metaKey: 0,
    ctrlKey: 0,
    shiftKey: 0,
    getModifierState: getEventModifierState
  }), SyntheticTouchEvent = createSyntheticEvent(TouchEventInterface), TransitionEventInterface = assign({}, EventInterface, {
    propertyName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  }), SyntheticTransitionEvent = createSyntheticEvent(TransitionEventInterface), WheelEventInterface = assign({}, MouseEventInterface, {
    deltaX: function(event) {
      return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
    },
    deltaY: function(event) {
      return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), SyntheticWheelEvent = createSyntheticEvent(WheelEventInterface), ToggleEventInterface = assign({}, EventInterface, {
    newState: 0,
    oldState: 0
  }), SyntheticToggleEvent = createSyntheticEvent(ToggleEventInterface), END_KEYCODES = [9, 13, 27, 32], canUseCompositionEvent = canUseDOM && "CompositionEvent" in window, documentMode = null;
  canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
  var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode, useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode), SPACEBAR_CHAR = String.fromCharCode(32), hasSpaceKeypress = false;
  function isFallbackCompositionEnd(domEventName, nativeEvent) {
    switch (domEventName) {
      case "keyup":
        return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
      case "keydown":
        return 229 !== nativeEvent.keyCode;
      case "keypress":
      case "mousedown":
      case "focusout":
        return true;
      default:
        return false;
    }
  }
  function getDataFromCustomEvent(nativeEvent) {
    nativeEvent = nativeEvent.detail;
    return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
  }
  var isComposing = false;
  function getNativeBeforeInputChars(domEventName, nativeEvent) {
    switch (domEventName) {
      case "compositionend":
        return getDataFromCustomEvent(nativeEvent);
      case "keypress":
        if (32 !== nativeEvent.which) return null;
        hasSpaceKeypress = true;
        return SPACEBAR_CHAR;
      case "textInput":
        return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
      default:
        return null;
    }
  }
  function getFallbackBeforeInputChars(domEventName, nativeEvent) {
    if (isComposing)
      return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = false, domEventName) : null;
    switch (domEventName) {
      case "paste":
        return null;
      case "keypress":
        if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
          if (nativeEvent.char && 1 < nativeEvent.char.length)
            return nativeEvent.char;
          if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
        }
        return null;
      case "compositionend":
        return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
      default:
        return null;
    }
  }
  var supportedInputTypes = {
    color: true,
    date: true,
    datetime: true,
    "datetime-local": true,
    email: true,
    month: true,
    number: true,
    password: true,
    range: true,
    search: true,
    tel: true,
    text: true,
    time: true,
    url: true,
    week: true
  };
  function isTextInputElement(elem) {
    var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
    return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? true : false;
  }
  function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
    restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
    inst = accumulateTwoPhaseListeners(inst, "onChange");
    0 < inst.length && (nativeEvent = new SyntheticEvent(
      "onChange",
      "change",
      null,
      nativeEvent,
      target
    ), dispatchQueue.push({ event: nativeEvent, listeners: inst }));
  }
  var activeElement$1 = null, activeElementInst$1 = null;
  function runEventInBatch(dispatchQueue) {
    processDispatchQueue(dispatchQueue, 0);
  }
  function getInstIfValueChanged(targetInst) {
    var targetNode = getNodeFromInstance(targetInst);
    if (updateValueIfChanged(targetNode)) return targetInst;
  }
  function getTargetInstForChangeEvent(domEventName, targetInst) {
    if ("change" === domEventName) return targetInst;
  }
  var isInputEventSupported = false;
  if (canUseDOM) {
    var JSCompiler_inline_result$jscomp$286;
    if (canUseDOM) {
      var isSupported$jscomp$inline_427 = "oninput" in document;
      if (!isSupported$jscomp$inline_427) {
        var element$jscomp$inline_428 = document.createElement("div");
        element$jscomp$inline_428.setAttribute("oninput", "return;");
        isSupported$jscomp$inline_427 = "function" === typeof element$jscomp$inline_428.oninput;
      }
      JSCompiler_inline_result$jscomp$286 = isSupported$jscomp$inline_427;
    } else JSCompiler_inline_result$jscomp$286 = false;
    isInputEventSupported = JSCompiler_inline_result$jscomp$286 && (!document.documentMode || 9 < document.documentMode);
  }
  function stopWatchingForValueChange() {
    activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
  }
  function handlePropertyChange(nativeEvent) {
    if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
      var dispatchQueue = [];
      createAndAccumulateChangeEvent(
        dispatchQueue,
        activeElementInst$1,
        nativeEvent,
        getEventTarget(nativeEvent)
      );
      batchedUpdates$1(runEventInBatch, dispatchQueue);
    }
  }
  function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
    "focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
  }
  function getTargetInstForInputEventPolyfill(domEventName) {
    if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName)
      return getInstIfValueChanged(activeElementInst$1);
  }
  function getTargetInstForClickEvent(domEventName, targetInst) {
    if ("click" === domEventName) return getInstIfValueChanged(targetInst);
  }
  function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
    if ("input" === domEventName || "change" === domEventName)
      return getInstIfValueChanged(targetInst);
  }
  function is(x, y) {
    return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
  }
  var objectIs = "function" === typeof Object.is ? Object.is : is;
  function shallowEqual(objA, objB) {
    if (objectIs(objA, objB)) return true;
    if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB)
      return false;
    var keysA = Object.keys(objA), keysB = Object.keys(objB);
    if (keysA.length !== keysB.length) return false;
    for (keysB = 0; keysB < keysA.length; keysB++) {
      var currentKey = keysA[keysB];
      if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey]))
        return false;
    }
    return true;
  }
  function getLeafNode(node) {
    for (; node && node.firstChild; ) node = node.firstChild;
    return node;
  }
  function getNodeForCharacterOffset(root2, offset) {
    var node = getLeafNode(root2);
    root2 = 0;
    for (var nodeEnd; node; ) {
      if (3 === node.nodeType) {
        nodeEnd = root2 + node.textContent.length;
        if (root2 <= offset && nodeEnd >= offset)
          return { node, offset: offset - root2 };
        root2 = nodeEnd;
      }
      a: {
        for (; node; ) {
          if (node.nextSibling) {
            node = node.nextSibling;
            break a;
          }
          node = node.parentNode;
        }
        node = void 0;
      }
      node = getLeafNode(node);
    }
  }
  function containsNode(outerNode, innerNode) {
    return outerNode && innerNode ? outerNode === innerNode ? true : outerNode && 3 === outerNode.nodeType ? false : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : false : false;
  }
  function getActiveElementDeep(containerInfo) {
    containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
    for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement; ) {
      try {
        var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
      } catch (err) {
        JSCompiler_inline_result = false;
      }
      if (JSCompiler_inline_result) containerInfo = element.contentWindow;
      else break;
      element = getActiveElement(containerInfo.document);
    }
    return element;
  }
  function hasSelectionCapabilities(elem) {
    var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
    return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
  }
  var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode, activeElement = null, activeElementInst = null, lastSelection = null, mouseDown = false;
  function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
    var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
    mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = { start: doc.selectionStart, end: doc.selectionEnd } : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
      anchorNode: doc.anchorNode,
      anchorOffset: doc.anchorOffset,
      focusNode: doc.focusNode,
      focusOffset: doc.focusOffset
    }), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent(
      "onSelect",
      "select",
      null,
      nativeEvent,
      nativeEventTarget
    ), dispatchQueue.push({ event: nativeEvent, listeners: doc }), nativeEvent.target = activeElement)));
  }
  function makePrefixMap(styleProp, eventName) {
    var prefixes = {};
    prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
    prefixes["Webkit" + styleProp] = "webkit" + eventName;
    prefixes["Moz" + styleProp] = "moz" + eventName;
    return prefixes;
  }
  var vendorPrefixes = {
    animationend: makePrefixMap("Animation", "AnimationEnd"),
    animationiteration: makePrefixMap("Animation", "AnimationIteration"),
    animationstart: makePrefixMap("Animation", "AnimationStart"),
    transitionrun: makePrefixMap("Transition", "TransitionRun"),
    transitionstart: makePrefixMap("Transition", "TransitionStart"),
    transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
    transitionend: makePrefixMap("Transition", "TransitionEnd")
  }, prefixedEventNames = {}, style = {};
  canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
  function getVendorPrefixedEventName(eventName) {
    if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
    if (!vendorPrefixes[eventName]) return eventName;
    var prefixMap = vendorPrefixes[eventName], styleProp;
    for (styleProp in prefixMap)
      if (prefixMap.hasOwnProperty(styleProp) && styleProp in style)
        return prefixedEventNames[eventName] = prefixMap[styleProp];
    return eventName;
  }
  var ANIMATION_END = getVendorPrefixedEventName("animationend"), ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration"), ANIMATION_START = getVendorPrefixedEventName("animationstart"), TRANSITION_RUN = getVendorPrefixedEventName("transitionrun"), TRANSITION_START = getVendorPrefixedEventName("transitionstart"), TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel"), TRANSITION_END = getVendorPrefixedEventName("transitionend"), topLevelEventsToReactNames = /* @__PURE__ */ new Map(), simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(
    " "
  );
  simpleEventPluginEvents.push("scrollEnd");
  function registerSimpleEvent(domEventName, reactName) {
    topLevelEventsToReactNames.set(domEventName, reactName);
    registerTwoPhaseEvent(reactName, [domEventName]);
  }
  var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
    if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
      var event = new window.ErrorEvent("error", {
        bubbles: true,
        cancelable: true,
        message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
        error
      });
      if (!window.dispatchEvent(event)) return;
    } else if ("object" === typeof process && "function" === typeof process.emit) {
      process.emit("uncaughtException", error);
      return;
    }
    console.error(error);
  }, concurrentQueues = [], concurrentQueuesIndex = 0, concurrentlyUpdatedLanes = 0;
  function finishQueueingConcurrentUpdates() {
    for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex; ) {
      var fiber = concurrentQueues[i];
      concurrentQueues[i++] = null;
      var queue = concurrentQueues[i];
      concurrentQueues[i++] = null;
      var update = concurrentQueues[i];
      concurrentQueues[i++] = null;
      var lane = concurrentQueues[i];
      concurrentQueues[i++] = null;
      if (null !== queue && null !== update) {
        var pending = queue.pending;
        null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
        queue.pending = update;
      }
      0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
    }
  }
  function enqueueUpdate$1(fiber, queue, update, lane) {
    concurrentQueues[concurrentQueuesIndex++] = fiber;
    concurrentQueues[concurrentQueuesIndex++] = queue;
    concurrentQueues[concurrentQueuesIndex++] = update;
    concurrentQueues[concurrentQueuesIndex++] = lane;
    concurrentlyUpdatedLanes |= lane;
    fiber.lanes |= lane;
    fiber = fiber.alternate;
    null !== fiber && (fiber.lanes |= lane);
  }
  function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
    enqueueUpdate$1(fiber, queue, update, lane);
    return getRootForUpdatedFiber(fiber);
  }
  function enqueueConcurrentRenderForLane(fiber, lane) {
    enqueueUpdate$1(fiber, null, null, lane);
    return getRootForUpdatedFiber(fiber);
  }
  function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
    sourceFiber.lanes |= lane;
    var alternate = sourceFiber.alternate;
    null !== alternate && (alternate.lanes |= lane);
    for (var isHidden = false, parent = sourceFiber.return; null !== parent; )
      parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = true)), sourceFiber = parent, parent = parent.return;
    return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
  }
  function getRootForUpdatedFiber(sourceFiber) {
    if (50 < nestedUpdateCount)
      throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
    for (var parent = sourceFiber.return; null !== parent; )
      sourceFiber = parent, parent = sourceFiber.return;
    return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
  }
  var emptyContextObject = {};
  function FiberNode(tag, pendingProps, key, mode) {
    this.tag = tag;
    this.key = key;
    this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
    this.index = 0;
    this.refCleanup = this.ref = null;
    this.pendingProps = pendingProps;
    this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
    this.mode = mode;
    this.subtreeFlags = this.flags = 0;
    this.deletions = null;
    this.childLanes = this.lanes = 0;
    this.alternate = null;
  }
  function createFiberImplClass(tag, pendingProps, key, mode) {
    return new FiberNode(tag, pendingProps, key, mode);
  }
  function shouldConstruct(Component) {
    Component = Component.prototype;
    return !(!Component || !Component.isReactComponent);
  }
  function createWorkInProgress(current, pendingProps) {
    var workInProgress2 = current.alternate;
    null === workInProgress2 ? (workInProgress2 = createFiberImplClass(
      current.tag,
      pendingProps,
      current.key,
      current.mode
    ), workInProgress2.elementType = current.elementType, workInProgress2.type = current.type, workInProgress2.stateNode = current.stateNode, workInProgress2.alternate = current, current.alternate = workInProgress2) : (workInProgress2.pendingProps = pendingProps, workInProgress2.type = current.type, workInProgress2.flags = 0, workInProgress2.subtreeFlags = 0, workInProgress2.deletions = null);
    workInProgress2.flags = current.flags & 65011712;
    workInProgress2.childLanes = current.childLanes;
    workInProgress2.lanes = current.lanes;
    workInProgress2.child = current.child;
    workInProgress2.memoizedProps = current.memoizedProps;
    workInProgress2.memoizedState = current.memoizedState;
    workInProgress2.updateQueue = current.updateQueue;
    pendingProps = current.dependencies;
    workInProgress2.dependencies = null === pendingProps ? null : { lanes: pendingProps.lanes, firstContext: pendingProps.firstContext };
    workInProgress2.sibling = current.sibling;
    workInProgress2.index = current.index;
    workInProgress2.ref = current.ref;
    workInProgress2.refCleanup = current.refCleanup;
    return workInProgress2;
  }
  function resetWorkInProgress(workInProgress2, renderLanes2) {
    workInProgress2.flags &= 65011714;
    var current = workInProgress2.alternate;
    null === current ? (workInProgress2.childLanes = 0, workInProgress2.lanes = renderLanes2, workInProgress2.child = null, workInProgress2.subtreeFlags = 0, workInProgress2.memoizedProps = null, workInProgress2.memoizedState = null, workInProgress2.updateQueue = null, workInProgress2.dependencies = null, workInProgress2.stateNode = null) : (workInProgress2.childLanes = current.childLanes, workInProgress2.lanes = current.lanes, workInProgress2.child = current.child, workInProgress2.subtreeFlags = 0, workInProgress2.deletions = null, workInProgress2.memoizedProps = current.memoizedProps, workInProgress2.memoizedState = current.memoizedState, workInProgress2.updateQueue = current.updateQueue, workInProgress2.type = current.type, renderLanes2 = current.dependencies, workInProgress2.dependencies = null === renderLanes2 ? null : {
      lanes: renderLanes2.lanes,
      firstContext: renderLanes2.firstContext
    });
    return workInProgress2;
  }
  function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
    var fiberTag = 0;
    owner = type;
    if ("function" === typeof type) shouldConstruct(type) && (fiberTag = 1);
    else if ("string" === typeof type)
      fiberTag = isHostHoistableType(
        type,
        pendingProps,
        contextStackCursor.current
      ) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
    else
      a: switch (type) {
        case REACT_ACTIVITY_TYPE:
          return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
        case REACT_FRAGMENT_TYPE:
          return createFiberFromFragment(pendingProps.children, mode, lanes, key);
        case REACT_STRICT_MODE_TYPE:
          fiberTag = 8;
          mode |= 24;
          break;
        case REACT_PROFILER_TYPE:
          return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
        case REACT_SUSPENSE_TYPE:
          return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
        case REACT_SUSPENSE_LIST_TYPE:
          return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
        default:
          if ("object" === typeof type && null !== type)
            switch (type.$$typeof) {
              case REACT_CONTEXT_TYPE:
                fiberTag = 10;
                break a;
              case REACT_CONSUMER_TYPE:
                fiberTag = 9;
                break a;
              case REACT_FORWARD_REF_TYPE:
                fiberTag = 11;
                break a;
              case REACT_MEMO_TYPE:
                fiberTag = 14;
                break a;
              case REACT_LAZY_TYPE:
                fiberTag = 16;
                owner = null;
                break a;
            }
          fiberTag = 29;
          pendingProps = Error(
            formatProdErrorMessage(130, null === type ? "null" : typeof type, "")
          );
          owner = null;
      }
    key = createFiberImplClass(fiberTag, pendingProps, key, mode);
    key.elementType = type;
    key.type = owner;
    key.lanes = lanes;
    return key;
  }
  function createFiberFromFragment(elements, mode, lanes, key) {
    elements = createFiberImplClass(7, elements, key, mode);
    elements.lanes = lanes;
    return elements;
  }
  function createFiberFromText(content, mode, lanes) {
    content = createFiberImplClass(6, content, null, mode);
    content.lanes = lanes;
    return content;
  }
  function createFiberFromDehydratedFragment(dehydratedNode) {
    var fiber = createFiberImplClass(18, null, null, 0);
    fiber.stateNode = dehydratedNode;
    return fiber;
  }
  function createFiberFromPortal(portal, mode, lanes) {
    mode = createFiberImplClass(
      4,
      null !== portal.children ? portal.children : [],
      portal.key,
      mode
    );
    mode.lanes = lanes;
    mode.stateNode = {
      containerInfo: portal.containerInfo,
      pendingChildren: null,
      implementation: portal.implementation
    };
    return mode;
  }
  var CapturedStacks = /* @__PURE__ */ new WeakMap();
  function createCapturedValueAtFiber(value, source) {
    if ("object" === typeof value && null !== value) {
      var existing = CapturedStacks.get(value);
      if (void 0 !== existing) return existing;
      source = {
        value,
        source,
        stack: getStackByFiberInDevAndProd(source)
      };
      CapturedStacks.set(value, source);
      return source;
    }
    return {
      value,
      source,
      stack: getStackByFiberInDevAndProd(source)
    };
  }
  var forkStack = [], forkStackIndex = 0, treeForkProvider = null, treeForkCount = 0, idStack = [], idStackIndex = 0, treeContextProvider = null, treeContextId = 1, treeContextOverflow = "";
  function pushTreeFork(workInProgress2, totalChildren) {
    forkStack[forkStackIndex++] = treeForkCount;
    forkStack[forkStackIndex++] = treeForkProvider;
    treeForkProvider = workInProgress2;
    treeForkCount = totalChildren;
  }
  function pushTreeId(workInProgress2, totalChildren, index2) {
    idStack[idStackIndex++] = treeContextId;
    idStack[idStackIndex++] = treeContextOverflow;
    idStack[idStackIndex++] = treeContextProvider;
    treeContextProvider = workInProgress2;
    var baseIdWithLeadingBit = treeContextId;
    workInProgress2 = treeContextOverflow;
    var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
    baseIdWithLeadingBit &= ~(1 << baseLength);
    index2 += 1;
    var length = 32 - clz32(totalChildren) + baseLength;
    if (30 < length) {
      var numberOfOverflowBits = baseLength - baseLength % 5;
      length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
      baseIdWithLeadingBit >>= numberOfOverflowBits;
      baseLength -= numberOfOverflowBits;
      treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index2 << baseLength | baseIdWithLeadingBit;
      treeContextOverflow = length + workInProgress2;
    } else
      treeContextId = 1 << length | index2 << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress2;
  }
  function pushMaterializedTreeId(workInProgress2) {
    null !== workInProgress2.return && (pushTreeFork(workInProgress2, 1), pushTreeId(workInProgress2, 1, 0));
  }
  function popTreeContext(workInProgress2) {
    for (; workInProgress2 === treeForkProvider; )
      treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
    for (; workInProgress2 === treeContextProvider; )
      treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
  }
  function restoreSuspendedTreeContext(workInProgress2, suspendedContext) {
    idStack[idStackIndex++] = treeContextId;
    idStack[idStackIndex++] = treeContextOverflow;
    idStack[idStackIndex++] = treeContextProvider;
    treeContextId = suspendedContext.id;
    treeContextOverflow = suspendedContext.overflow;
    treeContextProvider = workInProgress2;
  }
  var hydrationParentFiber = null, nextHydratableInstance = null, isHydrating = false, hydrationErrors = null, rootOrSingletonContext = false, HydrationMismatchException = Error(formatProdErrorMessage(519));
  function throwOnHydrationMismatch(fiber) {
    var error = Error(
      formatProdErrorMessage(
        418,
        1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML",
        ""
      )
    );
    queueHydrationError(createCapturedValueAtFiber(error, fiber));
    throw HydrationMismatchException;
  }
  function prepareToHydrateHostInstance(fiber) {
    var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
    instance[internalInstanceKey] = fiber;
    instance[internalPropsKey] = props;
    switch (type) {
      case "dialog":
        listenToNonDelegatedEvent("cancel", instance);
        listenToNonDelegatedEvent("close", instance);
        break;
      case "iframe":
      case "object":
      case "embed":
        listenToNonDelegatedEvent("load", instance);
        break;
      case "video":
      case "audio":
        for (type = 0; type < mediaEventTypes.length; type++)
          listenToNonDelegatedEvent(mediaEventTypes[type], instance);
        break;
      case "source":
        listenToNonDelegatedEvent("error", instance);
        break;
      case "img":
      case "image":
      case "link":
        listenToNonDelegatedEvent("error", instance);
        listenToNonDelegatedEvent("load", instance);
        break;
      case "details":
        listenToNonDelegatedEvent("toggle", instance);
        break;
      case "input":
        listenToNonDelegatedEvent("invalid", instance);
        initInput(
          instance,
          props.value,
          props.defaultValue,
          props.checked,
          props.defaultChecked,
          props.type,
          props.name,
          true
        );
        break;
      case "select":
        listenToNonDelegatedEvent("invalid", instance);
        break;
      case "textarea":
        listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
    }
    type = props.children;
    "string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || true === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = true) : instance = false;
    instance || throwOnHydrationMismatch(fiber, true);
  }
  function popToNextHostParent(fiber) {
    for (hydrationParentFiber = fiber.return; hydrationParentFiber; )
      switch (hydrationParentFiber.tag) {
        case 5:
        case 31:
        case 13:
          rootOrSingletonContext = false;
          return;
        case 27:
        case 3:
          rootOrSingletonContext = true;
          return;
        default:
          hydrationParentFiber = hydrationParentFiber.return;
      }
  }
  function popHydrationState(fiber) {
    if (fiber !== hydrationParentFiber) return false;
    if (!isHydrating) return popToNextHostParent(fiber), isHydrating = true, false;
    var tag = fiber.tag, JSCompiler_temp;
    if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
      if (JSCompiler_temp = 5 === tag)
        JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
      JSCompiler_temp = !JSCompiler_temp;
    }
    JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
    popToNextHostParent(fiber);
    if (13 === tag) {
      fiber = fiber.memoizedState;
      fiber = null !== fiber ? fiber.dehydrated : null;
      if (!fiber) throw Error(formatProdErrorMessage(317));
      nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
    } else if (31 === tag) {
      fiber = fiber.memoizedState;
      fiber = null !== fiber ? fiber.dehydrated : null;
      if (!fiber) throw Error(formatProdErrorMessage(317));
      nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
    } else
      27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
    return true;
  }
  function resetHydrationState() {
    nextHydratableInstance = hydrationParentFiber = null;
    isHydrating = false;
  }
  function upgradeHydrationErrorsToRecoverable() {
    var queuedErrors = hydrationErrors;
    null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(
      workInProgressRootRecoverableErrors,
      queuedErrors
    ), hydrationErrors = null);
    return queuedErrors;
  }
  function queueHydrationError(error) {
    null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
  }
  var valueCursor = createCursor(null), currentlyRenderingFiber$1 = null, lastContextDependency = null;
  function pushProvider(providerFiber, context, nextValue) {
    push(valueCursor, context._currentValue);
    context._currentValue = nextValue;
  }
  function popProvider(context) {
    context._currentValue = valueCursor.current;
    pop(valueCursor);
  }
  function scheduleContextWorkOnParentPath(parent, renderLanes2, propagationRoot) {
    for (; null !== parent; ) {
      var alternate = parent.alternate;
      (parent.childLanes & renderLanes2) !== renderLanes2 ? (parent.childLanes |= renderLanes2, null !== alternate && (alternate.childLanes |= renderLanes2)) : null !== alternate && (alternate.childLanes & renderLanes2) !== renderLanes2 && (alternate.childLanes |= renderLanes2);
      if (parent === propagationRoot) break;
      parent = parent.return;
    }
  }
  function propagateContextChanges(workInProgress2, contexts, renderLanes2, forcePropagateEntireTree) {
    var fiber = workInProgress2.child;
    null !== fiber && (fiber.return = workInProgress2);
    for (; null !== fiber; ) {
      var list = fiber.dependencies;
      if (null !== list) {
        var nextFiber = fiber.child;
        list = list.firstContext;
        a: for (; null !== list; ) {
          var dependency = list;
          list = fiber;
          for (var i = 0; i < contexts.length; i++)
            if (dependency.context === contexts[i]) {
              list.lanes |= renderLanes2;
              dependency = list.alternate;
              null !== dependency && (dependency.lanes |= renderLanes2);
              scheduleContextWorkOnParentPath(
                list.return,
                renderLanes2,
                workInProgress2
              );
              forcePropagateEntireTree || (nextFiber = null);
              break a;
            }
          list = dependency.next;
        }
      } else if (18 === fiber.tag) {
        nextFiber = fiber.return;
        if (null === nextFiber) throw Error(formatProdErrorMessage(341));
        nextFiber.lanes |= renderLanes2;
        list = nextFiber.alternate;
        null !== list && (list.lanes |= renderLanes2);
        scheduleContextWorkOnParentPath(nextFiber, renderLanes2, workInProgress2);
        nextFiber = null;
      } else nextFiber = fiber.child;
      if (null !== nextFiber) nextFiber.return = fiber;
      else
        for (nextFiber = fiber; null !== nextFiber; ) {
          if (nextFiber === workInProgress2) {
            nextFiber = null;
            break;
          }
          fiber = nextFiber.sibling;
          if (null !== fiber) {
            fiber.return = nextFiber.return;
            nextFiber = fiber;
            break;
          }
          nextFiber = nextFiber.return;
        }
      fiber = nextFiber;
    }
  }
  function propagateParentContextChanges(current, workInProgress2, renderLanes2, forcePropagateEntireTree) {
    current = null;
    for (var parent = workInProgress2, isInsidePropagationBailout = false; null !== parent; ) {
      if (!isInsidePropagationBailout) {
        if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = true;
        else if (0 !== (parent.flags & 262144)) break;
      }
      if (10 === parent.tag) {
        var currentParent = parent.alternate;
        if (null === currentParent) throw Error(formatProdErrorMessage(387));
        currentParent = currentParent.memoizedProps;
        if (null !== currentParent) {
          var context = parent.type;
          objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
        }
      } else if (parent === hostTransitionProviderCursor.current) {
        currentParent = parent.alternate;
        if (null === currentParent) throw Error(formatProdErrorMessage(387));
        currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
      }
      parent = parent.return;
    }
    null !== current && propagateContextChanges(
      workInProgress2,
      current,
      renderLanes2,
      forcePropagateEntireTree
    );
    workInProgress2.flags |= 262144;
  }
  function checkIfContextChanged(currentDependencies) {
    for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies; ) {
      if (!objectIs(
        currentDependencies.context._currentValue,
        currentDependencies.memoizedValue
      ))
        return true;
      currentDependencies = currentDependencies.next;
    }
    return false;
  }
  function prepareToReadContext(workInProgress2) {
    currentlyRenderingFiber$1 = workInProgress2;
    lastContextDependency = null;
    workInProgress2 = workInProgress2.dependencies;
    null !== workInProgress2 && (workInProgress2.firstContext = null);
  }
  function readContext(context) {
    return readContextForConsumer(currentlyRenderingFiber$1, context);
  }
  function readContextDuringReconciliation(consumer, context) {
    null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
    return readContextForConsumer(consumer, context);
  }
  function readContextForConsumer(consumer, context) {
    var value = context._currentValue;
    context = { context, memoizedValue: value, next: null };
    if (null === lastContextDependency) {
      if (null === consumer) throw Error(formatProdErrorMessage(308));
      lastContextDependency = context;
      consumer.dependencies = { lanes: 0, firstContext: context };
      consumer.flags |= 524288;
    } else lastContextDependency = lastContextDependency.next = context;
    return value;
  }
  var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
    var listeners2 = [], signal = this.signal = {
      aborted: false,
      addEventListener: function(type, listener) {
        listeners2.push(listener);
      }
    };
    this.abort = function() {
      signal.aborted = true;
      listeners2.forEach(function(listener) {
        return listener();
      });
    };
  }, scheduleCallback$2 = Scheduler.unstable_scheduleCallback, NormalPriority = Scheduler.unstable_NormalPriority, CacheContext = {
    $$typeof: REACT_CONTEXT_TYPE,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0
  };
  function createCache() {
    return {
      controller: new AbortControllerLocal(),
      data: /* @__PURE__ */ new Map(),
      refCount: 0
    };
  }
  function releaseCache(cache) {
    cache.refCount--;
    0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
      cache.controller.abort();
    });
  }
  var currentEntangledListeners = null, currentEntangledPendingCount = 0, currentEntangledLane = 0, currentEntangledActionThenable = null;
  function entangleAsyncAction(transition, thenable) {
    if (null === currentEntangledListeners) {
      var entangledListeners = currentEntangledListeners = [];
      currentEntangledPendingCount = 0;
      currentEntangledLane = requestTransitionLane();
      currentEntangledActionThenable = {
        status: "pending",
        value: void 0,
        then: function(resolve) {
          entangledListeners.push(resolve);
        }
      };
    }
    currentEntangledPendingCount++;
    thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
    return thenable;
  }
  function pingEngtangledActionScope() {
    if (0 === --currentEntangledPendingCount && null !== currentEntangledListeners) {
      null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
      var listeners2 = currentEntangledListeners;
      currentEntangledListeners = null;
      currentEntangledLane = 0;
      currentEntangledActionThenable = null;
      for (var i = 0; i < listeners2.length; i++) (0, listeners2[i])();
    }
  }
  function chainThenableValue(thenable, result) {
    var listeners2 = [], thenableWithOverride = {
      status: "pending",
      value: null,
      reason: null,
      then: function(resolve) {
        listeners2.push(resolve);
      }
    };
    thenable.then(
      function() {
        thenableWithOverride.status = "fulfilled";
        thenableWithOverride.value = result;
        for (var i = 0; i < listeners2.length; i++) (0, listeners2[i])(result);
      },
      function(error) {
        thenableWithOverride.status = "rejected";
        thenableWithOverride.reason = error;
        for (error = 0; error < listeners2.length; error++)
          (0, listeners2[error])(void 0);
      }
    );
    return thenableWithOverride;
  }
  var prevOnStartTransitionFinish = ReactSharedInternals.S;
  ReactSharedInternals.S = function(transition, returnValue) {
    globalMostRecentTransitionTime = now();
    "object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
    null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
  };
  var resumedCache = createCursor(null);
  function peekCacheFromPool() {
    var cacheResumedFromPreviousRender = resumedCache.current;
    return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
  }
  function pushTransition(offscreenWorkInProgress, prevCachePool) {
    null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
  }
  function getSuspendedCache() {
    var cacheFromPool = peekCacheFromPool();
    return null === cacheFromPool ? null : { parent: CacheContext._currentValue, pool: cacheFromPool };
  }
  var SuspenseException = Error(formatProdErrorMessage(460)), SuspenseyCommitException = Error(formatProdErrorMessage(474)), SuspenseActionException = Error(formatProdErrorMessage(542)), noopSuspenseyCommitThenable = { then: function() {
  } };
  function isThenableResolved(thenable) {
    thenable = thenable.status;
    return "fulfilled" === thenable || "rejected" === thenable;
  }
  function trackUsedThenable(thenableState2, thenable, index2) {
    index2 = thenableState2[index2];
    void 0 === index2 ? thenableState2.push(thenable) : index2 !== thenable && (thenable.then(noop$1, noop$1), thenable = index2);
    switch (thenable.status) {
      case "fulfilled":
        return thenable.value;
      case "rejected":
        throw thenableState2 = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState2), thenableState2;
      default:
        if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
        else {
          thenableState2 = workInProgressRoot;
          if (null !== thenableState2 && 100 < thenableState2.shellSuspendCounter)
            throw Error(formatProdErrorMessage(482));
          thenableState2 = thenable;
          thenableState2.status = "pending";
          thenableState2.then(
            function(fulfilledValue) {
              if ("pending" === thenable.status) {
                var fulfilledThenable = thenable;
                fulfilledThenable.status = "fulfilled";
                fulfilledThenable.value = fulfilledValue;
              }
            },
            function(error) {
              if ("pending" === thenable.status) {
                var rejectedThenable = thenable;
                rejectedThenable.status = "rejected";
                rejectedThenable.reason = error;
              }
            }
          );
        }
        switch (thenable.status) {
          case "fulfilled":
            return thenable.value;
          case "rejected":
            throw thenableState2 = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState2), thenableState2;
        }
        suspendedThenable = thenable;
        throw SuspenseException;
    }
  }
  function resolveLazy(lazyType) {
    try {
      var init = lazyType._init;
      return init(lazyType._payload);
    } catch (x) {
      if (null !== x && "object" === typeof x && "function" === typeof x.then)
        throw suspendedThenable = x, SuspenseException;
      throw x;
    }
  }
  var suspendedThenable = null;
  function getSuspendedThenable() {
    if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
    var thenable = suspendedThenable;
    suspendedThenable = null;
    return thenable;
  }
  function checkIfUseWrappedInAsyncCatch(rejectedReason) {
    if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException)
      throw Error(formatProdErrorMessage(483));
  }
  var thenableState$1 = null, thenableIndexCounter$1 = 0;
  function unwrapThenable(thenable) {
    var index2 = thenableIndexCounter$1;
    thenableIndexCounter$1 += 1;
    null === thenableState$1 && (thenableState$1 = []);
    return trackUsedThenable(thenableState$1, thenable, index2);
  }
  function coerceRef(workInProgress2, element) {
    element = element.props.ref;
    workInProgress2.ref = void 0 !== element ? element : null;
  }
  function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
    if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE)
      throw Error(formatProdErrorMessage(525));
    returnFiber = Object.prototype.toString.call(newChild);
    throw Error(
      formatProdErrorMessage(
        31,
        "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber
      )
    );
  }
  function createChildReconciler(shouldTrackSideEffects) {
    function deleteChild(returnFiber, childToDelete) {
      if (shouldTrackSideEffects) {
        var deletions = returnFiber.deletions;
        null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
      }
    }
    function deleteRemainingChildren(returnFiber, currentFirstChild) {
      if (!shouldTrackSideEffects) return null;
      for (; null !== currentFirstChild; )
        deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
      return null;
    }
    function mapRemainingChildren(currentFirstChild) {
      for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild; )
        null !== currentFirstChild.key ? existingChildren.set(currentFirstChild.key, currentFirstChild) : existingChildren.set(currentFirstChild.index, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
      return existingChildren;
    }
    function useFiber(fiber, pendingProps) {
      fiber = createWorkInProgress(fiber, pendingProps);
      fiber.index = 0;
      fiber.sibling = null;
      return fiber;
    }
    function placeChild(newFiber, lastPlacedIndex, newIndex) {
      newFiber.index = newIndex;
      if (!shouldTrackSideEffects)
        return newFiber.flags |= 1048576, lastPlacedIndex;
      newIndex = newFiber.alternate;
      if (null !== newIndex)
        return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 67108866, lastPlacedIndex) : newIndex;
      newFiber.flags |= 67108866;
      return lastPlacedIndex;
    }
    function placeSingleChild(newFiber) {
      shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 67108866);
      return newFiber;
    }
    function updateTextNode(returnFiber, current, textContent, lanes) {
      if (null === current || 6 !== current.tag)
        return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
      current = useFiber(current, textContent);
      current.return = returnFiber;
      return current;
    }
    function updateElement(returnFiber, current, element, lanes) {
      var elementType = element.type;
      if (elementType === REACT_FRAGMENT_TYPE)
        return updateFragment(
          returnFiber,
          current,
          element.props.children,
          lanes,
          element.key
        );
      if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type))
        return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
      current = createFiberFromTypeAndProps(
        element.type,
        element.key,
        element.props,
        null,
        returnFiber.mode,
        lanes
      );
      coerceRef(current, element);
      current.return = returnFiber;
      return current;
    }
    function updatePortal(returnFiber, current, portal, lanes) {
      if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation)
        return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
      current = useFiber(current, portal.children || []);
      current.return = returnFiber;
      return current;
    }
    function updateFragment(returnFiber, current, fragment, lanes, key) {
      if (null === current || 7 !== current.tag)
        return current = createFiberFromFragment(
          fragment,
          returnFiber.mode,
          lanes,
          key
        ), current.return = returnFiber, current;
      current = useFiber(current, fragment);
      current.return = returnFiber;
      return current;
    }
    function createChild(returnFiber, newChild, lanes) {
      if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild)
        return newChild = createFiberFromText(
          "" + newChild,
          returnFiber.mode,
          lanes
        ), newChild.return = returnFiber, newChild;
      if ("object" === typeof newChild && null !== newChild) {
        switch (newChild.$$typeof) {
          case REACT_ELEMENT_TYPE:
            return lanes = createFiberFromTypeAndProps(
              newChild.type,
              newChild.key,
              newChild.props,
              null,
              returnFiber.mode,
              lanes
            ), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
          case REACT_PORTAL_TYPE:
            return newChild = createFiberFromPortal(
              newChild,
              returnFiber.mode,
              lanes
            ), newChild.return = returnFiber, newChild;
          case REACT_LAZY_TYPE:
            return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
        }
        if (isArrayImpl(newChild) || getIteratorFn(newChild))
          return newChild = createFiberFromFragment(
            newChild,
            returnFiber.mode,
            lanes,
            null
          ), newChild.return = returnFiber, newChild;
        if ("function" === typeof newChild.then)
          return createChild(returnFiber, unwrapThenable(newChild), lanes);
        if (newChild.$$typeof === REACT_CONTEXT_TYPE)
          return createChild(
            returnFiber,
            readContextDuringReconciliation(returnFiber, newChild),
            lanes
          );
        throwOnInvalidObjectTypeImpl(returnFiber, newChild);
      }
      return null;
    }
    function updateSlot(returnFiber, oldFiber, newChild, lanes) {
      var key = null !== oldFiber ? oldFiber.key : null;
      if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild)
        return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
      if ("object" === typeof newChild && null !== newChild) {
        switch (newChild.$$typeof) {
          case REACT_ELEMENT_TYPE:
            return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
          case REACT_PORTAL_TYPE:
            return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
          case REACT_LAZY_TYPE:
            return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
        }
        if (isArrayImpl(newChild) || getIteratorFn(newChild))
          return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
        if ("function" === typeof newChild.then)
          return updateSlot(
            returnFiber,
            oldFiber,
            unwrapThenable(newChild),
            lanes
          );
        if (newChild.$$typeof === REACT_CONTEXT_TYPE)
          return updateSlot(
            returnFiber,
            oldFiber,
            readContextDuringReconciliation(returnFiber, newChild),
            lanes
          );
        throwOnInvalidObjectTypeImpl(returnFiber, newChild);
      }
      return null;
    }
    function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
      if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild)
        return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
      if ("object" === typeof newChild && null !== newChild) {
        switch (newChild.$$typeof) {
          case REACT_ELEMENT_TYPE:
            return existingChildren = existingChildren.get(
              null === newChild.key ? newIdx : newChild.key
            ) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
          case REACT_PORTAL_TYPE:
            return existingChildren = existingChildren.get(
              null === newChild.key ? newIdx : newChild.key
            ) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
          case REACT_LAZY_TYPE:
            return newChild = resolveLazy(newChild), updateFromMap(
              existingChildren,
              returnFiber,
              newIdx,
              newChild,
              lanes
            );
        }
        if (isArrayImpl(newChild) || getIteratorFn(newChild))
          return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
        if ("function" === typeof newChild.then)
          return updateFromMap(
            existingChildren,
            returnFiber,
            newIdx,
            unwrapThenable(newChild),
            lanes
          );
        if (newChild.$$typeof === REACT_CONTEXT_TYPE)
          return updateFromMap(
            existingChildren,
            returnFiber,
            newIdx,
            readContextDuringReconciliation(returnFiber, newChild),
            lanes
          );
        throwOnInvalidObjectTypeImpl(returnFiber, newChild);
      }
      return null;
    }
    function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
      for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
        oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
        var newFiber = updateSlot(
          returnFiber,
          oldFiber,
          newChildren[newIdx],
          lanes
        );
        if (null === newFiber) {
          null === oldFiber && (oldFiber = nextOldFiber);
          break;
        }
        shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
        currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
        null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
        previousNewFiber = newFiber;
        oldFiber = nextOldFiber;
      }
      if (newIdx === newChildren.length)
        return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
      if (null === oldFiber) {
        for (; newIdx < newChildren.length; newIdx++)
          oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(
            oldFiber,
            currentFirstChild,
            newIdx
          ), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
        isHydrating && pushTreeFork(returnFiber, newIdx);
        return resultingFirstChild;
      }
      for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++)
        nextOldFiber = updateFromMap(
          oldFiber,
          returnFiber,
          newIdx,
          newChildren[newIdx],
          lanes
        ), null !== nextOldFiber && (shouldTrackSideEffects && null !== nextOldFiber.alternate && oldFiber.delete(
          null === nextOldFiber.key ? newIdx : nextOldFiber.key
        ), currentFirstChild = placeChild(
          nextOldFiber,
          currentFirstChild,
          newIdx
        ), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
      shouldTrackSideEffects && oldFiber.forEach(function(child) {
        return deleteChild(returnFiber, child);
      });
      isHydrating && pushTreeFork(returnFiber, newIdx);
      return resultingFirstChild;
    }
    function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
      if (null == newChildren) throw Error(formatProdErrorMessage(151));
      for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
        oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
        var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
        if (null === newFiber) {
          null === oldFiber && (oldFiber = nextOldFiber);
          break;
        }
        shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
        currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
        null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
        previousNewFiber = newFiber;
        oldFiber = nextOldFiber;
      }
      if (step.done)
        return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
      if (null === oldFiber) {
        for (; !step.done; newIdx++, step = newChildren.next())
          step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
        isHydrating && pushTreeFork(returnFiber, newIdx);
        return resultingFirstChild;
      }
      for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next())
        step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && null !== step.alternate && oldFiber.delete(null === step.key ? newIdx : step.key), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
      shouldTrackSideEffects && oldFiber.forEach(function(child) {
        return deleteChild(returnFiber, child);
      });
      isHydrating && pushTreeFork(returnFiber, newIdx);
      return resultingFirstChild;
    }
    function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
      "object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && (newChild = newChild.props.children);
      if ("object" === typeof newChild && null !== newChild) {
        switch (newChild.$$typeof) {
          case REACT_ELEMENT_TYPE:
            a: {
              for (var key = newChild.key; null !== currentFirstChild; ) {
                if (currentFirstChild.key === key) {
                  key = newChild.type;
                  if (key === REACT_FRAGMENT_TYPE) {
                    if (7 === currentFirstChild.tag) {
                      deleteRemainingChildren(
                        returnFiber,
                        currentFirstChild.sibling
                      );
                      lanes = useFiber(
                        currentFirstChild,
                        newChild.props.children
                      );
                      lanes.return = returnFiber;
                      returnFiber = lanes;
                      break a;
                    }
                  } else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
                    deleteRemainingChildren(
                      returnFiber,
                      currentFirstChild.sibling
                    );
                    lanes = useFiber(currentFirstChild, newChild.props);
                    coerceRef(lanes, newChild);
                    lanes.return = returnFiber;
                    returnFiber = lanes;
                    break a;
                  }
                  deleteRemainingChildren(returnFiber, currentFirstChild);
                  break;
                } else deleteChild(returnFiber, currentFirstChild);
                currentFirstChild = currentFirstChild.sibling;
              }
              newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(
                newChild.props.children,
                returnFiber.mode,
                lanes,
                newChild.key
              ), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(
                newChild.type,
                newChild.key,
                newChild.props,
                null,
                returnFiber.mode,
                lanes
              ), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
            }
            return placeSingleChild(returnFiber);
          case REACT_PORTAL_TYPE:
            a: {
              for (key = newChild.key; null !== currentFirstChild; ) {
                if (currentFirstChild.key === key)
                  if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
                    deleteRemainingChildren(
                      returnFiber,
                      currentFirstChild.sibling
                    );
                    lanes = useFiber(currentFirstChild, newChild.children || []);
                    lanes.return = returnFiber;
                    returnFiber = lanes;
                    break a;
                  } else {
                    deleteRemainingChildren(returnFiber, currentFirstChild);
                    break;
                  }
                else deleteChild(returnFiber, currentFirstChild);
                currentFirstChild = currentFirstChild.sibling;
              }
              lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
              lanes.return = returnFiber;
              returnFiber = lanes;
            }
            return placeSingleChild(returnFiber);
          case REACT_LAZY_TYPE:
            return newChild = resolveLazy(newChild), reconcileChildFibersImpl(
              returnFiber,
              currentFirstChild,
              newChild,
              lanes
            );
        }
        if (isArrayImpl(newChild))
          return reconcileChildrenArray(
            returnFiber,
            currentFirstChild,
            newChild,
            lanes
          );
        if (getIteratorFn(newChild)) {
          key = getIteratorFn(newChild);
          if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
          newChild = key.call(newChild);
          return reconcileChildrenIterator(
            returnFiber,
            currentFirstChild,
            newChild,
            lanes
          );
        }
        if ("function" === typeof newChild.then)
          return reconcileChildFibersImpl(
            returnFiber,
            currentFirstChild,
            unwrapThenable(newChild),
            lanes
          );
        if (newChild.$$typeof === REACT_CONTEXT_TYPE)
          return reconcileChildFibersImpl(
            returnFiber,
            currentFirstChild,
            readContextDuringReconciliation(returnFiber, newChild),
            lanes
          );
        throwOnInvalidObjectTypeImpl(returnFiber, newChild);
      }
      return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
    }
    return function(returnFiber, currentFirstChild, newChild, lanes) {
      try {
        thenableIndexCounter$1 = 0;
        var firstChildFiber = reconcileChildFibersImpl(
          returnFiber,
          currentFirstChild,
          newChild,
          lanes
        );
        thenableState$1 = null;
        return firstChildFiber;
      } catch (x) {
        if (x === SuspenseException || x === SuspenseActionException) throw x;
        var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
        fiber.lanes = lanes;
        fiber.return = returnFiber;
        return fiber;
      } finally {
      }
    };
  }
  var reconcileChildFibers = createChildReconciler(true), mountChildFibers = createChildReconciler(false), hasForceUpdate = false;
  function initializeUpdateQueue(fiber) {
    fiber.updateQueue = {
      baseState: fiber.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: { pending: null, lanes: 0, hiddenCallbacks: null },
      callbacks: null
    };
  }
  function cloneUpdateQueue(current, workInProgress2) {
    current = current.updateQueue;
    workInProgress2.updateQueue === current && (workInProgress2.updateQueue = {
      baseState: current.baseState,
      firstBaseUpdate: current.firstBaseUpdate,
      lastBaseUpdate: current.lastBaseUpdate,
      shared: current.shared,
      callbacks: null
    });
  }
  function createUpdate(lane) {
    return { lane, tag: 0, payload: null, callback: null, next: null };
  }
  function enqueueUpdate(fiber, update, lane) {
    var updateQueue = fiber.updateQueue;
    if (null === updateQueue) return null;
    updateQueue = updateQueue.shared;
    if (0 !== (executionContext & 2)) {
      var pending = updateQueue.pending;
      null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
      updateQueue.pending = update;
      update = getRootForUpdatedFiber(fiber);
      markUpdateLaneFromFiberToRoot(fiber, null, lane);
      return update;
    }
    enqueueUpdate$1(fiber, updateQueue, update, lane);
    return getRootForUpdatedFiber(fiber);
  }
  function entangleTransitions(root2, fiber, lane) {
    fiber = fiber.updateQueue;
    if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
      var queueLanes = fiber.lanes;
      queueLanes &= root2.pendingLanes;
      lane |= queueLanes;
      fiber.lanes = lane;
      markRootEntangled(root2, lane);
    }
  }
  function enqueueCapturedUpdate(workInProgress2, capturedUpdate) {
    var queue = workInProgress2.updateQueue, current = workInProgress2.alternate;
    if (null !== current && (current = current.updateQueue, queue === current)) {
      var newFirst = null, newLast = null;
      queue = queue.firstBaseUpdate;
      if (null !== queue) {
        do {
          var clone = {
            lane: queue.lane,
            tag: queue.tag,
            payload: queue.payload,
            callback: null,
            next: null
          };
          null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
          queue = queue.next;
        } while (null !== queue);
        null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
      } else newFirst = newLast = capturedUpdate;
      queue = {
        baseState: current.baseState,
        firstBaseUpdate: newFirst,
        lastBaseUpdate: newLast,
        shared: current.shared,
        callbacks: current.callbacks
      };
      workInProgress2.updateQueue = queue;
      return;
    }
    workInProgress2 = queue.lastBaseUpdate;
    null === workInProgress2 ? queue.firstBaseUpdate = capturedUpdate : workInProgress2.next = capturedUpdate;
    queue.lastBaseUpdate = capturedUpdate;
  }
  var didReadFromEntangledAsyncAction = false;
  function suspendIfUpdateReadFromEntangledAsyncAction() {
    if (didReadFromEntangledAsyncAction) {
      var entangledActionThenable = currentEntangledActionThenable;
      if (null !== entangledActionThenable) throw entangledActionThenable;
    }
  }
  function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes2) {
    didReadFromEntangledAsyncAction = false;
    var queue = workInProgress$jscomp$0.updateQueue;
    hasForceUpdate = false;
    var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
    if (null !== pendingQueue) {
      queue.shared.pending = null;
      var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
      lastPendingUpdate.next = null;
      null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
      lastBaseUpdate = lastPendingUpdate;
      var current = workInProgress$jscomp$0.alternate;
      null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
    }
    if (null !== firstBaseUpdate) {
      var newState = queue.baseState;
      lastBaseUpdate = 0;
      current = firstPendingUpdate = lastPendingUpdate = null;
      pendingQueue = firstBaseUpdate;
      do {
        var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
        if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes2 & updateLane) === updateLane) {
          0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = true);
          null !== current && (current = current.next = {
            lane: 0,
            tag: pendingQueue.tag,
            payload: pendingQueue.payload,
            callback: null,
            next: null
          });
          a: {
            var workInProgress2 = workInProgress$jscomp$0, update = pendingQueue;
            updateLane = props;
            var instance = instance$jscomp$0;
            switch (update.tag) {
              case 1:
                workInProgress2 = update.payload;
                if ("function" === typeof workInProgress2) {
                  newState = workInProgress2.call(instance, newState, updateLane);
                  break a;
                }
                newState = workInProgress2;
                break a;
              case 3:
                workInProgress2.flags = workInProgress2.flags & -65537 | 128;
              case 0:
                workInProgress2 = update.payload;
                updateLane = "function" === typeof workInProgress2 ? workInProgress2.call(instance, newState, updateLane) : workInProgress2;
                if (null === updateLane || void 0 === updateLane) break a;
                newState = assign({}, newState, updateLane);
                break a;
              case 2:
                hasForceUpdate = true;
            }
          }
          updateLane = pendingQueue.callback;
          null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
        } else
          isHiddenUpdate = {
            lane: updateLane,
            tag: pendingQueue.tag,
            payload: pendingQueue.payload,
            callback: pendingQueue.callback,
            next: null
          }, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
        pendingQueue = pendingQueue.next;
        if (null === pendingQueue)
          if (pendingQueue = queue.shared.pending, null === pendingQueue)
            break;
          else
            isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
      } while (1);
      null === current && (lastPendingUpdate = newState);
      queue.baseState = lastPendingUpdate;
      queue.firstBaseUpdate = firstPendingUpdate;
      queue.lastBaseUpdate = current;
      null === firstBaseUpdate && (queue.shared.lanes = 0);
      workInProgressRootSkippedLanes |= lastBaseUpdate;
      workInProgress$jscomp$0.lanes = lastBaseUpdate;
      workInProgress$jscomp$0.memoizedState = newState;
    }
  }
  function callCallback(callback, context) {
    if ("function" !== typeof callback)
      throw Error(formatProdErrorMessage(191, callback));
    callback.call(context);
  }
  function commitCallbacks(updateQueue, context) {
    var callbacks = updateQueue.callbacks;
    if (null !== callbacks)
      for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++)
        callCallback(callbacks[updateQueue], context);
  }
  var currentTreeHiddenStackCursor = createCursor(null), prevEntangledRenderLanesCursor = createCursor(0);
  function pushHiddenContext(fiber, context) {
    fiber = entangledRenderLanes;
    push(prevEntangledRenderLanesCursor, fiber);
    push(currentTreeHiddenStackCursor, context);
    entangledRenderLanes = fiber | context.baseLanes;
  }
  function reuseHiddenContextOnStack() {
    push(prevEntangledRenderLanesCursor, entangledRenderLanes);
    push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
  }
  function popHiddenContext() {
    entangledRenderLanes = prevEntangledRenderLanesCursor.current;
    pop(currentTreeHiddenStackCursor);
    pop(prevEntangledRenderLanesCursor);
  }
  var suspenseHandlerStackCursor = createCursor(null), shellBoundary = null;
  function pushPrimaryTreeSuspenseHandler(handler) {
    var current = handler.alternate;
    push(suspenseStackCursor, suspenseStackCursor.current & 1);
    push(suspenseHandlerStackCursor, handler);
    null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
  }
  function pushDehydratedActivitySuspenseHandler(fiber) {
    push(suspenseStackCursor, suspenseStackCursor.current);
    push(suspenseHandlerStackCursor, fiber);
    null === shellBoundary && (shellBoundary = fiber);
  }
  function pushOffscreenSuspenseHandler(fiber) {
    22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
  }
  function reuseSuspenseHandlerOnStack() {
    push(suspenseStackCursor, suspenseStackCursor.current);
    push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
  }
  function popSuspenseHandler(fiber) {
    pop(suspenseHandlerStackCursor);
    shellBoundary === fiber && (shellBoundary = null);
    pop(suspenseStackCursor);
  }
  var suspenseStackCursor = createCursor(0);
  function findFirstSuspended(row) {
    for (var node = row; null !== node; ) {
      if (13 === node.tag) {
        var state = node.memoizedState;
        if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state)))
          return node;
      } else if (19 === node.tag && ("forwards" === node.memoizedProps.revealOrder || "backwards" === node.memoizedProps.revealOrder || "unstable_legacy-backwards" === node.memoizedProps.revealOrder || "together" === node.memoizedProps.revealOrder)) {
        if (0 !== (node.flags & 128)) return node;
      } else if (null !== node.child) {
        node.child.return = node;
        node = node.child;
        continue;
      }
      if (node === row) break;
      for (; null === node.sibling; ) {
        if (null === node.return || node.return === row) return null;
        node = node.return;
      }
      node.sibling.return = node.return;
      node = node.sibling;
    }
    return null;
  }
  var renderLanes = 0, currentlyRenderingFiber = null, currentHook = null, workInProgressHook = null, didScheduleRenderPhaseUpdate = false, didScheduleRenderPhaseUpdateDuringThisPass = false, shouldDoubleInvokeUserFnsInHooksDEV = false, localIdCounter = 0, thenableIndexCounter = 0, thenableState = null, globalClientIdCounter = 0;
  function throwInvalidHookError() {
    throw Error(formatProdErrorMessage(321));
  }
  function areHookInputsEqual(nextDeps, prevDeps) {
    if (null === prevDeps) return false;
    for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++)
      if (!objectIs(nextDeps[i], prevDeps[i])) return false;
    return true;
  }
  function renderWithHooks(current, workInProgress2, Component, props, secondArg, nextRenderLanes) {
    renderLanes = nextRenderLanes;
    currentlyRenderingFiber = workInProgress2;
    workInProgress2.memoizedState = null;
    workInProgress2.updateQueue = null;
    workInProgress2.lanes = 0;
    ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
    shouldDoubleInvokeUserFnsInHooksDEV = false;
    nextRenderLanes = Component(props, secondArg);
    shouldDoubleInvokeUserFnsInHooksDEV = false;
    didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(
      workInProgress2,
      Component,
      props,
      secondArg
    ));
    finishRenderingHooks(current);
    return nextRenderLanes;
  }
  function finishRenderingHooks(current) {
    ReactSharedInternals.H = ContextOnlyDispatcher;
    var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
    renderLanes = 0;
    workInProgressHook = currentHook = currentlyRenderingFiber = null;
    didScheduleRenderPhaseUpdate = false;
    thenableIndexCounter = 0;
    thenableState = null;
    if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
    null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = true));
  }
  function renderWithHooksAgain(workInProgress2, Component, props, secondArg) {
    currentlyRenderingFiber = workInProgress2;
    var numberOfReRenders = 0;
    do {
      didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
      thenableIndexCounter = 0;
      didScheduleRenderPhaseUpdateDuringThisPass = false;
      if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
      numberOfReRenders += 1;
      workInProgressHook = currentHook = null;
      if (null != workInProgress2.updateQueue) {
        var children = workInProgress2.updateQueue;
        children.lastEffect = null;
        children.events = null;
        children.stores = null;
        null != children.memoCache && (children.memoCache.index = 0);
      }
      ReactSharedInternals.H = HooksDispatcherOnRerender;
      children = Component(props, secondArg);
    } while (didScheduleRenderPhaseUpdateDuringThisPass);
    return children;
  }
  function TransitionAwareHostComponent() {
    var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
    maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
    dispatcher = dispatcher.useState()[0];
    (null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
    return maybeThenable;
  }
  function checkDidRenderIdHook() {
    var didRenderIdHook = 0 !== localIdCounter;
    localIdCounter = 0;
    return didRenderIdHook;
  }
  function bailoutHooks(current, workInProgress2, lanes) {
    workInProgress2.updateQueue = current.updateQueue;
    workInProgress2.flags &= -2053;
    current.lanes &= ~lanes;
  }
  function resetHooksOnUnwind(workInProgress2) {
    if (didScheduleRenderPhaseUpdate) {
      for (workInProgress2 = workInProgress2.memoizedState; null !== workInProgress2; ) {
        var queue = workInProgress2.queue;
        null !== queue && (queue.pending = null);
        workInProgress2 = workInProgress2.next;
      }
      didScheduleRenderPhaseUpdate = false;
    }
    renderLanes = 0;
    workInProgressHook = currentHook = currentlyRenderingFiber = null;
    didScheduleRenderPhaseUpdateDuringThisPass = false;
    thenableIndexCounter = localIdCounter = 0;
    thenableState = null;
  }
  function mountWorkInProgressHook() {
    var hook = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
    return workInProgressHook;
  }
  function updateWorkInProgressHook() {
    if (null === currentHook) {
      var nextCurrentHook = currentlyRenderingFiber.alternate;
      nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
    } else nextCurrentHook = currentHook.next;
    var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
    if (null !== nextWorkInProgressHook)
      workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
    else {
      if (null === nextCurrentHook) {
        if (null === currentlyRenderingFiber.alternate)
          throw Error(formatProdErrorMessage(467));
        throw Error(formatProdErrorMessage(310));
      }
      currentHook = nextCurrentHook;
      nextCurrentHook = {
        memoizedState: currentHook.memoizedState,
        baseState: currentHook.baseState,
        baseQueue: currentHook.baseQueue,
        queue: currentHook.queue,
        next: null
      };
      null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
    }
    return workInProgressHook;
  }
  function createFunctionComponentUpdateQueue() {
    return { lastEffect: null, events: null, stores: null, memoCache: null };
  }
  function useThenable(thenable) {
    var index2 = thenableIndexCounter;
    thenableIndexCounter += 1;
    null === thenableState && (thenableState = []);
    thenable = trackUsedThenable(thenableState, thenable, index2);
    index2 = currentlyRenderingFiber;
    null === (null === workInProgressHook ? index2.memoizedState : workInProgressHook.next) && (index2 = index2.alternate, ReactSharedInternals.H = null === index2 || null === index2.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
    return thenable;
  }
  function use(usable) {
    if (null !== usable && "object" === typeof usable) {
      if ("function" === typeof usable.then) return useThenable(usable);
      if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
    }
    throw Error(formatProdErrorMessage(438, String(usable)));
  }
  function useMemoCache(size) {
    var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
    null !== updateQueue && (memoCache = updateQueue.memoCache);
    if (null == memoCache) {
      var current = currentlyRenderingFiber.alternate;
      null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
        data: current.data.map(function(array) {
          return array.slice();
        }),
        index: 0
      })));
    }
    null == memoCache && (memoCache = { data: [], index: 0 });
    null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
    updateQueue.memoCache = memoCache;
    updateQueue = memoCache.data[memoCache.index];
    if (void 0 === updateQueue)
      for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++)
        updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
    memoCache.index++;
    return updateQueue;
  }
  function basicStateReducer(state, action) {
    return "function" === typeof action ? action(state) : action;
  }
  function updateReducer(reducer) {
    var hook = updateWorkInProgressHook();
    return updateReducerImpl(hook, currentHook, reducer);
  }
  function updateReducerImpl(hook, current, reducer) {
    var queue = hook.queue;
    if (null === queue) throw Error(formatProdErrorMessage(311));
    queue.lastRenderedReducer = reducer;
    var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
    if (null !== pendingQueue) {
      if (null !== baseQueue) {
        var baseFirst = baseQueue.next;
        baseQueue.next = pendingQueue.next;
        pendingQueue.next = baseFirst;
      }
      current.baseQueue = baseQueue = pendingQueue;
      queue.pending = null;
    }
    pendingQueue = hook.baseState;
    if (null === baseQueue) hook.memoizedState = pendingQueue;
    else {
      current = baseQueue.next;
      var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$60 = false;
      do {
        var updateLane = update.lane & -536870913;
        if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
          var revertLane = update.revertLane;
          if (0 === revertLane)
            null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
              lane: 0,
              revertLane: 0,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null
            }), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$60 = true);
          else if ((renderLanes & revertLane) === revertLane) {
            update = update.next;
            revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$60 = true);
            continue;
          } else
            updateLane = {
              lane: 0,
              revertLane: update.revertLane,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null
            }, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
          updateLane = update.action;
          shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
          pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
        } else
          revertLane = {
            lane: updateLane,
            revertLane: update.revertLane,
            gesture: update.gesture,
            action: update.action,
            hasEagerState: update.hasEagerState,
            eagerState: update.eagerState,
            next: null
          }, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
        update = update.next;
      } while (null !== update && update !== current);
      null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
      if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = true, didReadFromEntangledAsyncAction$60 && (reducer = currentEntangledActionThenable, null !== reducer)))
        throw reducer;
      hook.memoizedState = pendingQueue;
      hook.baseState = baseFirst;
      hook.baseQueue = newBaseQueueLast;
      queue.lastRenderedState = pendingQueue;
    }
    null === baseQueue && (queue.lanes = 0);
    return [hook.memoizedState, queue.dispatch];
  }
  function rerenderReducer(reducer) {
    var hook = updateWorkInProgressHook(), queue = hook.queue;
    if (null === queue) throw Error(formatProdErrorMessage(311));
    queue.lastRenderedReducer = reducer;
    var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
    if (null !== lastRenderPhaseUpdate) {
      queue.pending = null;
      var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
      do
        newState = reducer(newState, update.action), update = update.next;
      while (update !== lastRenderPhaseUpdate);
      objectIs(newState, hook.memoizedState) || (didReceiveUpdate = true);
      hook.memoizedState = newState;
      null === hook.baseQueue && (hook.baseState = newState);
      queue.lastRenderedState = newState;
    }
    return [newState, dispatch];
  }
  function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
    var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
    if (isHydrating$jscomp$0) {
      if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
      getServerSnapshot = getServerSnapshot();
    } else getServerSnapshot = getSnapshot();
    var snapshotChanged = !objectIs(
      (currentHook || hook).memoizedState,
      getServerSnapshot
    );
    snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = true);
    hook = hook.queue;
    updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [
      subscribe
    ]);
    if (hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && workInProgressHook.memoizedState.tag & 1) {
      fiber.flags |= 2048;
      pushSimpleEffect(
        9,
        { destroy: void 0 },
        updateStoreInstance.bind(
          null,
          fiber,
          hook,
          getServerSnapshot,
          getSnapshot
        ),
        null
      );
      if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
      isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
    }
    return getServerSnapshot;
  }
  function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
    fiber.flags |= 16384;
    fiber = { getSnapshot, value: renderedSnapshot };
    getSnapshot = currentlyRenderingFiber.updateQueue;
    null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
  }
  function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
    inst.value = nextSnapshot;
    inst.getSnapshot = getSnapshot;
    checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
  }
  function subscribeToStore(fiber, inst, subscribe) {
    return subscribe(function() {
      checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
    });
  }
  function checkIfSnapshotChanged(inst) {
    var latestGetSnapshot = inst.getSnapshot;
    inst = inst.value;
    try {
      var nextValue = latestGetSnapshot();
      return !objectIs(inst, nextValue);
    } catch (error) {
      return true;
    }
  }
  function forceStoreRerender(fiber) {
    var root2 = enqueueConcurrentRenderForLane(fiber, 2);
    null !== root2 && scheduleUpdateOnFiber(root2, fiber, 2);
  }
  function mountStateImpl(initialState) {
    var hook = mountWorkInProgressHook();
    if ("function" === typeof initialState) {
      var initialStateInitializer = initialState;
      initialState = initialStateInitializer();
      if (shouldDoubleInvokeUserFnsInHooksDEV) {
        setIsStrictModeForDevtools(true);
        try {
          initialStateInitializer();
        } finally {
          setIsStrictModeForDevtools(false);
        }
      }
    }
    hook.memoizedState = hook.baseState = initialState;
    hook.queue = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: basicStateReducer,
      lastRenderedState: initialState
    };
    return hook;
  }
  function updateOptimisticImpl(hook, current, passthrough, reducer) {
    hook.baseState = passthrough;
    return updateReducerImpl(
      hook,
      currentHook,
      "function" === typeof reducer ? reducer : basicStateReducer
    );
  }
  function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
    if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
    fiber = actionQueue.action;
    if (null !== fiber) {
      var actionNode = {
        payload,
        action: fiber,
        next: null,
        isTransition: true,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(listener) {
          actionNode.listeners.push(listener);
        }
      };
      null !== ReactSharedInternals.T ? setPendingState(true) : actionNode.isTransition = false;
      setState(actionNode);
      setPendingState = actionQueue.pending;
      null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
    }
  }
  function runActionStateAction(actionQueue, node) {
    var action = node.action, payload = node.payload, prevState = actionQueue.state;
    if (node.isTransition) {
      var prevTransition = ReactSharedInternals.T, currentTransition = {};
      ReactSharedInternals.T = currentTransition;
      try {
        var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
        null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
        handleActionReturnValue(actionQueue, node, returnValue);
      } catch (error) {
        onActionError(actionQueue, node, error);
      } finally {
        null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
      }
    } else
      try {
        prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
      } catch (error$66) {
        onActionError(actionQueue, node, error$66);
      }
  }
  function handleActionReturnValue(actionQueue, node, returnValue) {
    null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(
      function(nextState) {
        onActionSuccess(actionQueue, node, nextState);
      },
      function(error) {
        return onActionError(actionQueue, node, error);
      }
    ) : onActionSuccess(actionQueue, node, returnValue);
  }
  function onActionSuccess(actionQueue, actionNode, nextState) {
    actionNode.status = "fulfilled";
    actionNode.value = nextState;
    notifyActionListeners(actionNode);
    actionQueue.state = nextState;
    actionNode = actionQueue.pending;
    null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
  }
  function onActionError(actionQueue, actionNode, error) {
    var last = actionQueue.pending;
    actionQueue.pending = null;
    if (null !== last) {
      last = last.next;
      do
        actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
      while (actionNode !== last);
    }
    actionQueue.action = null;
  }
  function notifyActionListeners(actionNode) {
    actionNode = actionNode.listeners;
    for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
  }
  function actionStateReducer(oldState, newState) {
    return newState;
  }
  function mountActionState(action, initialStateProp) {
    if (isHydrating) {
      var ssrFormState = workInProgressRoot.formState;
      if (null !== ssrFormState) {
        a: {
          var JSCompiler_inline_result = currentlyRenderingFiber;
          if (isHydrating) {
            if (nextHydratableInstance) {
              b: {
                var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
                for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType; ) {
                  if (!inRootOrSingleton) {
                    JSCompiler_inline_result$jscomp$0 = null;
                    break b;
                  }
                  JSCompiler_inline_result$jscomp$0 = getNextHydratable(
                    JSCompiler_inline_result$jscomp$0.nextSibling
                  );
                  if (null === JSCompiler_inline_result$jscomp$0) {
                    JSCompiler_inline_result$jscomp$0 = null;
                    break b;
                  }
                }
                inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
                JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
              }
              if (JSCompiler_inline_result$jscomp$0) {
                nextHydratableInstance = getNextHydratable(
                  JSCompiler_inline_result$jscomp$0.nextSibling
                );
                JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
                break a;
              }
            }
            throwOnHydrationMismatch(JSCompiler_inline_result);
          }
          JSCompiler_inline_result = false;
        }
        JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
      }
    }
    ssrFormState = mountWorkInProgressHook();
    ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
    JSCompiler_inline_result = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: actionStateReducer,
      lastRenderedState: initialStateProp
    };
    ssrFormState.queue = JSCompiler_inline_result;
    ssrFormState = dispatchSetState.bind(
      null,
      currentlyRenderingFiber,
      JSCompiler_inline_result
    );
    JSCompiler_inline_result.dispatch = ssrFormState;
    JSCompiler_inline_result = mountStateImpl(false);
    inRootOrSingleton = dispatchOptimisticSetState.bind(
      null,
      currentlyRenderingFiber,
      false,
      JSCompiler_inline_result.queue
    );
    JSCompiler_inline_result = mountWorkInProgressHook();
    JSCompiler_inline_result$jscomp$0 = {
      state: initialStateProp,
      dispatch: null,
      action,
      pending: null
    };
    JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
    ssrFormState = dispatchActionState.bind(
      null,
      currentlyRenderingFiber,
      JSCompiler_inline_result$jscomp$0,
      inRootOrSingleton,
      ssrFormState
    );
    JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
    JSCompiler_inline_result.memoizedState = action;
    return [initialStateProp, ssrFormState, false];
  }
  function updateActionState(action) {
    var stateHook = updateWorkInProgressHook();
    return updateActionStateImpl(stateHook, currentHook, action);
  }
  function updateActionStateImpl(stateHook, currentStateHook, action) {
    currentStateHook = updateReducerImpl(
      stateHook,
      currentStateHook,
      actionStateReducer
    )[0];
    stateHook = updateReducer(basicStateReducer)[0];
    if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then)
      try {
        var state = useThenable(currentStateHook);
      } catch (x) {
        if (x === SuspenseException) throw SuspenseActionException;
        throw x;
      }
    else state = currentStateHook;
    currentStateHook = updateWorkInProgressHook();
    var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
    action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(
      9,
      { destroy: void 0 },
      actionStateActionEffect.bind(null, actionQueue, action),
      null
    ));
    return [state, dispatch, stateHook];
  }
  function actionStateActionEffect(actionQueue, action) {
    actionQueue.action = action;
  }
  function rerenderActionState(action) {
    var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
    if (null !== currentStateHook)
      return updateActionStateImpl(stateHook, currentStateHook, action);
    updateWorkInProgressHook();
    stateHook = stateHook.memoizedState;
    currentStateHook = updateWorkInProgressHook();
    var dispatch = currentStateHook.queue.dispatch;
    currentStateHook.memoizedState = action;
    return [stateHook, dispatch, false];
  }
  function pushSimpleEffect(tag, inst, create, deps) {
    tag = { tag, create, deps, inst, next: null };
    inst = currentlyRenderingFiber.updateQueue;
    null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
    create = inst.lastEffect;
    null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
    return tag;
  }
  function updateRef() {
    return updateWorkInProgressHook().memoizedState;
  }
  function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
    var hook = mountWorkInProgressHook();
    currentlyRenderingFiber.flags |= fiberFlags;
    hook.memoizedState = pushSimpleEffect(
      1 | hookFlags,
      { destroy: void 0 },
      create,
      void 0 === deps ? null : deps
    );
  }
  function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
    var hook = updateWorkInProgressHook();
    deps = void 0 === deps ? null : deps;
    var inst = hook.memoizedState.inst;
    null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(
      1 | hookFlags,
      inst,
      create,
      deps
    ));
  }
  function mountEffect(create, deps) {
    mountEffectImpl(8390656, 8, create, deps);
  }
  function updateEffect(create, deps) {
    updateEffectImpl(2048, 8, create, deps);
  }
  function useEffectEventImpl(payload) {
    currentlyRenderingFiber.flags |= 4;
    var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
    if (null === componentUpdateQueue)
      componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
    else {
      var events = componentUpdateQueue.events;
      null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
    }
  }
  function updateEvent(callback) {
    var ref = updateWorkInProgressHook().memoizedState;
    useEffectEventImpl({ ref, nextImpl: callback });
    return function() {
      if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
      return ref.impl.apply(void 0, arguments);
    };
  }
  function updateInsertionEffect(create, deps) {
    return updateEffectImpl(4, 2, create, deps);
  }
  function updateLayoutEffect(create, deps) {
    return updateEffectImpl(4, 4, create, deps);
  }
  function imperativeHandleEffect(create, ref) {
    if ("function" === typeof ref) {
      create = create();
      var refCleanup = ref(create);
      return function() {
        "function" === typeof refCleanup ? refCleanup() : ref(null);
      };
    }
    if (null !== ref && void 0 !== ref)
      return create = create(), ref.current = create, function() {
        ref.current = null;
      };
  }
  function updateImperativeHandle(ref, create, deps) {
    deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
    updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
  }
  function mountDebugValue() {
  }
  function updateCallback(callback, deps) {
    var hook = updateWorkInProgressHook();
    deps = void 0 === deps ? null : deps;
    var prevState = hook.memoizedState;
    if (null !== deps && areHookInputsEqual(deps, prevState[1]))
      return prevState[0];
    hook.memoizedState = [callback, deps];
    return callback;
  }
  function updateMemo(nextCreate, deps) {
    var hook = updateWorkInProgressHook();
    deps = void 0 === deps ? null : deps;
    var prevState = hook.memoizedState;
    if (null !== deps && areHookInputsEqual(deps, prevState[1]))
      return prevState[0];
    prevState = nextCreate();
    if (shouldDoubleInvokeUserFnsInHooksDEV) {
      setIsStrictModeForDevtools(true);
      try {
        nextCreate();
      } finally {
        setIsStrictModeForDevtools(false);
      }
    }
    hook.memoizedState = [prevState, deps];
    return prevState;
  }
  function mountDeferredValueImpl(hook, value, initialValue) {
    if (void 0 === initialValue || 0 !== (renderLanes & 1073741824) && 0 === (workInProgressRootRenderLanes & 261930))
      return hook.memoizedState = value;
    hook.memoizedState = initialValue;
    hook = requestDeferredLane();
    currentlyRenderingFiber.lanes |= hook;
    workInProgressRootSkippedLanes |= hook;
    return initialValue;
  }
  function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
    if (objectIs(value, prevValue)) return value;
    if (null !== currentTreeHiddenStackCursor.current)
      return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = true), hook;
    if (0 === (renderLanes & 42) || 0 !== (renderLanes & 1073741824) && 0 === (workInProgressRootRenderLanes & 261930))
      return didReceiveUpdate = true, hook.memoizedState = value;
    hook = requestDeferredLane();
    currentlyRenderingFiber.lanes |= hook;
    workInProgressRootSkippedLanes |= hook;
    return prevValue;
  }
  function startTransition(fiber, queue, pendingState, finishedState, callback) {
    var previousPriority = ReactDOMSharedInternals.p;
    ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
    var prevTransition = ReactSharedInternals.T, currentTransition = {};
    ReactSharedInternals.T = currentTransition;
    dispatchOptimisticSetState(fiber, false, queue, pendingState);
    try {
      var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
      null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
      if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) {
        var thenableForFinishedState = chainThenableValue(
          returnValue,
          finishedState
        );
        dispatchSetStateInternal(
          fiber,
          queue,
          thenableForFinishedState,
          requestUpdateLane(fiber)
        );
      } else
        dispatchSetStateInternal(
          fiber,
          queue,
          finishedState,
          requestUpdateLane(fiber)
        );
    } catch (error) {
      dispatchSetStateInternal(
        fiber,
        queue,
        { then: function() {
        }, status: "rejected", reason: error },
        requestUpdateLane()
      );
    } finally {
      ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
    }
  }
  function noop() {
  }
  function startHostTransition(formFiber, pendingState, action, formData) {
    if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
    var queue = ensureFormComponentIsStateful(formFiber).queue;
    startTransition(
      formFiber,
      queue,
      pendingState,
      sharedNotPendingObject,
      null === action ? noop : function() {
        requestFormReset$1(formFiber);
        return action(formData);
      }
    );
  }
  function ensureFormComponentIsStateful(formFiber) {
    var existingStateHook = formFiber.memoizedState;
    if (null !== existingStateHook) return existingStateHook;
    existingStateHook = {
      memoizedState: sharedNotPendingObject,
      baseState: sharedNotPendingObject,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: basicStateReducer,
        lastRenderedState: sharedNotPendingObject
      },
      next: null
    };
    var initialResetState = {};
    existingStateHook.next = {
      memoizedState: initialResetState,
      baseState: initialResetState,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: basicStateReducer,
        lastRenderedState: initialResetState
      },
      next: null
    };
    formFiber.memoizedState = existingStateHook;
    formFiber = formFiber.alternate;
    null !== formFiber && (formFiber.memoizedState = existingStateHook);
    return existingStateHook;
  }
  function requestFormReset$1(formFiber) {
    var stateHook = ensureFormComponentIsStateful(formFiber);
    null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
    dispatchSetStateInternal(
      formFiber,
      stateHook.next.queue,
      {},
      requestUpdateLane()
    );
  }
  function useHostTransitionStatus() {
    return readContext(HostTransitionContext);
  }
  function updateId() {
    return updateWorkInProgressHook().memoizedState;
  }
  function updateRefresh() {
    return updateWorkInProgressHook().memoizedState;
  }
  function refreshCache(fiber) {
    for (var provider = fiber.return; null !== provider; ) {
      switch (provider.tag) {
        case 24:
        case 3:
          var lane = requestUpdateLane();
          fiber = createUpdate(lane);
          var root$69 = enqueueUpdate(provider, fiber, lane);
          null !== root$69 && (scheduleUpdateOnFiber(root$69, provider, lane), entangleTransitions(root$69, provider, lane));
          provider = { cache: createCache() };
          fiber.payload = provider;
          return;
      }
      provider = provider.return;
    }
  }
  function dispatchReducerAction(fiber, queue, action) {
    var lane = requestUpdateLane();
    action = {
      lane,
      revertLane: 0,
      gesture: null,
      action,
      hasEagerState: false,
      eagerState: null,
      next: null
    };
    isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
  }
  function dispatchSetState(fiber, queue, action) {
    var lane = requestUpdateLane();
    dispatchSetStateInternal(fiber, queue, action, lane);
  }
  function dispatchSetStateInternal(fiber, queue, action, lane) {
    var update = {
      lane,
      revertLane: 0,
      gesture: null,
      action,
      hasEagerState: false,
      eagerState: null,
      next: null
    };
    if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
    else {
      var alternate = fiber.alternate;
      if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate))
        try {
          var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
          update.hasEagerState = true;
          update.eagerState = eagerState;
          if (objectIs(eagerState, currentState))
            return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), false;
        } catch (error) {
        } finally {
        }
      action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
      if (null !== action)
        return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), true;
    }
    return false;
  }
  function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
    action = {
      lane: 2,
      revertLane: requestTransitionLane(),
      gesture: null,
      action,
      hasEagerState: false,
      eagerState: null,
      next: null
    };
    if (isRenderPhaseUpdate(fiber)) {
      if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
    } else
      throwIfDuringRender = enqueueConcurrentHookUpdate(
        fiber,
        queue,
        action,
        2
      ), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
  }
  function isRenderPhaseUpdate(fiber) {
    var alternate = fiber.alternate;
    return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
  }
  function enqueueRenderPhaseUpdate(queue, update) {
    didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = true;
    var pending = queue.pending;
    null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
    queue.pending = update;
  }
  function entangleTransitionUpdate(root2, queue, lane) {
    if (0 !== (lane & 4194048)) {
      var queueLanes = queue.lanes;
      queueLanes &= root2.pendingLanes;
      lane |= queueLanes;
      queue.lanes = lane;
      markRootEntangled(root2, lane);
    }
  }
  var ContextOnlyDispatcher = {
    readContext,
    use,
    useCallback: throwInvalidHookError,
    useContext: throwInvalidHookError,
    useEffect: throwInvalidHookError,
    useImperativeHandle: throwInvalidHookError,
    useLayoutEffect: throwInvalidHookError,
    useInsertionEffect: throwInvalidHookError,
    useMemo: throwInvalidHookError,
    useReducer: throwInvalidHookError,
    useRef: throwInvalidHookError,
    useState: throwInvalidHookError,
    useDebugValue: throwInvalidHookError,
    useDeferredValue: throwInvalidHookError,
    useTransition: throwInvalidHookError,
    useSyncExternalStore: throwInvalidHookError,
    useId: throwInvalidHookError,
    useHostTransitionStatus: throwInvalidHookError,
    useFormState: throwInvalidHookError,
    useActionState: throwInvalidHookError,
    useOptimistic: throwInvalidHookError,
    useMemoCache: throwInvalidHookError,
    useCacheRefresh: throwInvalidHookError
  };
  ContextOnlyDispatcher.useEffectEvent = throwInvalidHookError;
  var HooksDispatcherOnMount = {
    readContext,
    use,
    useCallback: function(callback, deps) {
      mountWorkInProgressHook().memoizedState = [
        callback,
        void 0 === deps ? null : deps
      ];
      return callback;
    },
    useContext: readContext,
    useEffect: mountEffect,
    useImperativeHandle: function(ref, create, deps) {
      deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
      mountEffectImpl(
        4194308,
        4,
        imperativeHandleEffect.bind(null, create, ref),
        deps
      );
    },
    useLayoutEffect: function(create, deps) {
      return mountEffectImpl(4194308, 4, create, deps);
    },
    useInsertionEffect: function(create, deps) {
      mountEffectImpl(4, 2, create, deps);
    },
    useMemo: function(nextCreate, deps) {
      var hook = mountWorkInProgressHook();
      deps = void 0 === deps ? null : deps;
      var nextValue = nextCreate();
      if (shouldDoubleInvokeUserFnsInHooksDEV) {
        setIsStrictModeForDevtools(true);
        try {
          nextCreate();
        } finally {
          setIsStrictModeForDevtools(false);
        }
      }
      hook.memoizedState = [nextValue, deps];
      return nextValue;
    },
    useReducer: function(reducer, initialArg, init) {
      var hook = mountWorkInProgressHook();
      if (void 0 !== init) {
        var initialState = init(initialArg);
        if (shouldDoubleInvokeUserFnsInHooksDEV) {
          setIsStrictModeForDevtools(true);
          try {
            init(initialArg);
          } finally {
            setIsStrictModeForDevtools(false);
          }
        }
      } else initialState = initialArg;
      hook.memoizedState = hook.baseState = initialState;
      reducer = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: reducer,
        lastRenderedState: initialState
      };
      hook.queue = reducer;
      reducer = reducer.dispatch = dispatchReducerAction.bind(
        null,
        currentlyRenderingFiber,
        reducer
      );
      return [hook.memoizedState, reducer];
    },
    useRef: function(initialValue) {
      var hook = mountWorkInProgressHook();
      initialValue = { current: initialValue };
      return hook.memoizedState = initialValue;
    },
    useState: function(initialState) {
      initialState = mountStateImpl(initialState);
      var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
      queue.dispatch = dispatch;
      return [initialState.memoizedState, dispatch];
    },
    useDebugValue: mountDebugValue,
    useDeferredValue: function(value, initialValue) {
      var hook = mountWorkInProgressHook();
      return mountDeferredValueImpl(hook, value, initialValue);
    },
    useTransition: function() {
      var stateHook = mountStateImpl(false);
      stateHook = startTransition.bind(
        null,
        currentlyRenderingFiber,
        stateHook.queue,
        true,
        false
      );
      mountWorkInProgressHook().memoizedState = stateHook;
      return [false, stateHook];
    },
    useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
      var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
      if (isHydrating) {
        if (void 0 === getServerSnapshot)
          throw Error(formatProdErrorMessage(407));
        getServerSnapshot = getServerSnapshot();
      } else {
        getServerSnapshot = getSnapshot();
        if (null === workInProgressRoot)
          throw Error(formatProdErrorMessage(349));
        0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
      }
      hook.memoizedState = getServerSnapshot;
      var inst = { value: getServerSnapshot, getSnapshot };
      hook.queue = inst;
      mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [
        subscribe
      ]);
      fiber.flags |= 2048;
      pushSimpleEffect(
        9,
        { destroy: void 0 },
        updateStoreInstance.bind(
          null,
          fiber,
          inst,
          getServerSnapshot,
          getSnapshot
        ),
        null
      );
      return getServerSnapshot;
    },
    useId: function() {
      var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
      if (isHydrating) {
        var JSCompiler_inline_result = treeContextOverflow;
        var idWithLeadingBit = treeContextId;
        JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
        identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
        JSCompiler_inline_result = localIdCounter++;
        0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
        identifierPrefix += "_";
      } else
        JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
      return hook.memoizedState = identifierPrefix;
    },
    useHostTransitionStatus,
    useFormState: mountActionState,
    useActionState: mountActionState,
    useOptimistic: function(passthrough) {
      var hook = mountWorkInProgressHook();
      hook.memoizedState = hook.baseState = passthrough;
      var queue = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null
      };
      hook.queue = queue;
      hook = dispatchOptimisticSetState.bind(
        null,
        currentlyRenderingFiber,
        true,
        queue
      );
      queue.dispatch = hook;
      return [passthrough, hook];
    },
    useMemoCache,
    useCacheRefresh: function() {
      return mountWorkInProgressHook().memoizedState = refreshCache.bind(
        null,
        currentlyRenderingFiber
      );
    },
    useEffectEvent: function(callback) {
      var hook = mountWorkInProgressHook(), ref = { impl: callback };
      hook.memoizedState = ref;
      return function() {
        if (0 !== (executionContext & 2))
          throw Error(formatProdErrorMessage(440));
        return ref.impl.apply(void 0, arguments);
      };
    }
  }, HooksDispatcherOnUpdate = {
    readContext,
    use,
    useCallback: updateCallback,
    useContext: readContext,
    useEffect: updateEffect,
    useImperativeHandle: updateImperativeHandle,
    useInsertionEffect: updateInsertionEffect,
    useLayoutEffect: updateLayoutEffect,
    useMemo: updateMemo,
    useReducer: updateReducer,
    useRef: updateRef,
    useState: function() {
      return updateReducer(basicStateReducer);
    },
    useDebugValue: mountDebugValue,
    useDeferredValue: function(value, initialValue) {
      var hook = updateWorkInProgressHook();
      return updateDeferredValueImpl(
        hook,
        currentHook.memoizedState,
        value,
        initialValue
      );
    },
    useTransition: function() {
      var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
      return [
        "boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable),
        start
      ];
    },
    useSyncExternalStore: updateSyncExternalStore,
    useId: updateId,
    useHostTransitionStatus,
    useFormState: updateActionState,
    useActionState: updateActionState,
    useOptimistic: function(passthrough, reducer) {
      var hook = updateWorkInProgressHook();
      return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
    },
    useMemoCache,
    useCacheRefresh: updateRefresh
  };
  HooksDispatcherOnUpdate.useEffectEvent = updateEvent;
  var HooksDispatcherOnRerender = {
    readContext,
    use,
    useCallback: updateCallback,
    useContext: readContext,
    useEffect: updateEffect,
    useImperativeHandle: updateImperativeHandle,
    useInsertionEffect: updateInsertionEffect,
    useLayoutEffect: updateLayoutEffect,
    useMemo: updateMemo,
    useReducer: rerenderReducer,
    useRef: updateRef,
    useState: function() {
      return rerenderReducer(basicStateReducer);
    },
    useDebugValue: mountDebugValue,
    useDeferredValue: function(value, initialValue) {
      var hook = updateWorkInProgressHook();
      return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(
        hook,
        currentHook.memoizedState,
        value,
        initialValue
      );
    },
    useTransition: function() {
      var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
      return [
        "boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable),
        start
      ];
    },
    useSyncExternalStore: updateSyncExternalStore,
    useId: updateId,
    useHostTransitionStatus,
    useFormState: rerenderActionState,
    useActionState: rerenderActionState,
    useOptimistic: function(passthrough, reducer) {
      var hook = updateWorkInProgressHook();
      if (null !== currentHook)
        return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
      hook.baseState = passthrough;
      return [passthrough, hook.queue.dispatch];
    },
    useMemoCache,
    useCacheRefresh: updateRefresh
  };
  HooksDispatcherOnRerender.useEffectEvent = updateEvent;
  function applyDerivedStateFromProps(workInProgress2, ctor, getDerivedStateFromProps, nextProps) {
    ctor = workInProgress2.memoizedState;
    getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
    getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
    workInProgress2.memoizedState = getDerivedStateFromProps;
    0 === workInProgress2.lanes && (workInProgress2.updateQueue.baseState = getDerivedStateFromProps);
  }
  var classComponentUpdater = {
    enqueueSetState: function(inst, payload, callback) {
      inst = inst._reactInternals;
      var lane = requestUpdateLane(), update = createUpdate(lane);
      update.payload = payload;
      void 0 !== callback && null !== callback && (update.callback = callback);
      payload = enqueueUpdate(inst, update, lane);
      null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
    },
    enqueueReplaceState: function(inst, payload, callback) {
      inst = inst._reactInternals;
      var lane = requestUpdateLane(), update = createUpdate(lane);
      update.tag = 1;
      update.payload = payload;
      void 0 !== callback && null !== callback && (update.callback = callback);
      payload = enqueueUpdate(inst, update, lane);
      null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
    },
    enqueueForceUpdate: function(inst, callback) {
      inst = inst._reactInternals;
      var lane = requestUpdateLane(), update = createUpdate(lane);
      update.tag = 2;
      void 0 !== callback && null !== callback && (update.callback = callback);
      callback = enqueueUpdate(inst, update, lane);
      null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
    }
  };
  function checkShouldComponentUpdate(workInProgress2, ctor, oldProps, newProps, oldState, newState, nextContext) {
    workInProgress2 = workInProgress2.stateNode;
    return "function" === typeof workInProgress2.shouldComponentUpdate ? workInProgress2.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : true;
  }
  function callComponentWillReceiveProps(workInProgress2, instance, newProps, nextContext) {
    workInProgress2 = instance.state;
    "function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
    "function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
    instance.state !== workInProgress2 && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
  }
  function resolveClassComponentProps(Component, baseProps) {
    var newProps = baseProps;
    if ("ref" in baseProps) {
      newProps = {};
      for (var propName in baseProps)
        "ref" !== propName && (newProps[propName] = baseProps[propName]);
    }
    if (Component = Component.defaultProps) {
      newProps === baseProps && (newProps = assign({}, newProps));
      for (var propName$73 in Component)
        void 0 === newProps[propName$73] && (newProps[propName$73] = Component[propName$73]);
    }
    return newProps;
  }
  function defaultOnUncaughtError(error) {
    reportGlobalError(error);
  }
  function defaultOnCaughtError(error) {
    console.error(error);
  }
  function defaultOnRecoverableError(error) {
    reportGlobalError(error);
  }
  function logUncaughtError(root2, errorInfo) {
    try {
      var onUncaughtError = root2.onUncaughtError;
      onUncaughtError(errorInfo.value, { componentStack: errorInfo.stack });
    } catch (e$74) {
      setTimeout(function() {
        throw e$74;
      });
    }
  }
  function logCaughtError(root2, boundary, errorInfo) {
    try {
      var onCaughtError = root2.onCaughtError;
      onCaughtError(errorInfo.value, {
        componentStack: errorInfo.stack,
        errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
      });
    } catch (e$75) {
      setTimeout(function() {
        throw e$75;
      });
    }
  }
  function createRootErrorUpdate(root2, errorInfo, lane) {
    lane = createUpdate(lane);
    lane.tag = 3;
    lane.payload = { element: null };
    lane.callback = function() {
      logUncaughtError(root2, errorInfo);
    };
    return lane;
  }
  function createClassErrorUpdate(lane) {
    lane = createUpdate(lane);
    lane.tag = 3;
    return lane;
  }
  function initializeClassErrorUpdate(update, root2, fiber, errorInfo) {
    var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
    if ("function" === typeof getDerivedStateFromError) {
      var error = errorInfo.value;
      update.payload = function() {
        return getDerivedStateFromError(error);
      };
      update.callback = function() {
        logCaughtError(root2, fiber, errorInfo);
      };
    }
    var inst = fiber.stateNode;
    null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
      logCaughtError(root2, fiber, errorInfo);
      "function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
      var stack = errorInfo.stack;
      this.componentDidCatch(errorInfo.value, {
        componentStack: null !== stack ? stack : ""
      });
    });
  }
  function throwException(root2, returnFiber, sourceFiber, value, rootRenderLanes) {
    sourceFiber.flags |= 32768;
    if (null !== value && "object" === typeof value && "function" === typeof value.then) {
      returnFiber = sourceFiber.alternate;
      null !== returnFiber && propagateParentContextChanges(
        returnFiber,
        sourceFiber,
        rootRenderLanes,
        true
      );
      sourceFiber = suspenseHandlerStackCursor.current;
      if (null !== sourceFiber) {
        switch (sourceFiber.tag) {
          case 31:
          case 13:
            return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root2, value, rootRenderLanes)), false;
          case 22:
            return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([value])
            }, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root2, value, rootRenderLanes)), false;
        }
        throw Error(formatProdErrorMessage(435, sourceFiber.tag));
      }
      attachPingListener(root2, value, rootRenderLanes);
      renderDidSuspendDelayIfPossible();
      return false;
    }
    if (isHydrating)
      return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root2 = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root2, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), {
        cause: value
      }), queueHydrationError(
        createCapturedValueAtFiber(returnFiber, sourceFiber)
      )), root2 = root2.current.alternate, root2.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root2.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(
        root2.stateNode,
        value,
        rootRenderLanes
      ), enqueueCapturedUpdate(root2, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), false;
    var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
    wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
    null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
    4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
    if (null === returnFiber) return true;
    value = createCapturedValueAtFiber(value, sourceFiber);
    sourceFiber = returnFiber;
    do {
      switch (sourceFiber.tag) {
        case 3:
          return sourceFiber.flags |= 65536, root2 = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root2, root2 = createRootErrorUpdate(sourceFiber.stateNode, value, root2), enqueueCapturedUpdate(sourceFiber, root2), false;
        case 1:
          if (returnFiber = sourceFiber.type, wrapperError = sourceFiber.stateNode, 0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError))))
            return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(
              rootRenderLanes,
              root2,
              sourceFiber,
              value
            ), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), false;
      }
      sourceFiber = sourceFiber.return;
    } while (null !== sourceFiber);
    return false;
  }
  var SelectiveHydrationException = Error(formatProdErrorMessage(461)), didReceiveUpdate = false;
  function reconcileChildren(current, workInProgress2, nextChildren, renderLanes2) {
    workInProgress2.child = null === current ? mountChildFibers(workInProgress2, null, nextChildren, renderLanes2) : reconcileChildFibers(
      workInProgress2,
      current.child,
      nextChildren,
      renderLanes2
    );
  }
  function updateForwardRef(current, workInProgress2, Component, nextProps, renderLanes2) {
    Component = Component.render;
    var ref = workInProgress2.ref;
    if ("ref" in nextProps) {
      var propsWithoutRef = {};
      for (var key in nextProps)
        "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
    } else propsWithoutRef = nextProps;
    prepareToReadContext(workInProgress2);
    nextProps = renderWithHooks(
      current,
      workInProgress2,
      Component,
      propsWithoutRef,
      ref,
      renderLanes2
    );
    key = checkDidRenderIdHook();
    if (null !== current && !didReceiveUpdate)
      return bailoutHooks(current, workInProgress2, renderLanes2), bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
    isHydrating && key && pushMaterializedTreeId(workInProgress2);
    workInProgress2.flags |= 1;
    reconcileChildren(current, workInProgress2, nextProps, renderLanes2);
    return workInProgress2.child;
  }
  function updateMemoComponent(current, workInProgress2, Component, nextProps, renderLanes2) {
    if (null === current) {
      var type = Component.type;
      if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare)
        return workInProgress2.tag = 15, workInProgress2.type = type, updateSimpleMemoComponent(
          current,
          workInProgress2,
          type,
          nextProps,
          renderLanes2
        );
      current = createFiberFromTypeAndProps(
        Component.type,
        null,
        nextProps,
        workInProgress2,
        workInProgress2.mode,
        renderLanes2
      );
      current.ref = workInProgress2.ref;
      current.return = workInProgress2;
      return workInProgress2.child = current;
    }
    type = current.child;
    if (!checkScheduledUpdateOrContext(current, renderLanes2)) {
      var prevProps = type.memoizedProps;
      Component = Component.compare;
      Component = null !== Component ? Component : shallowEqual;
      if (Component(prevProps, nextProps) && current.ref === workInProgress2.ref)
        return bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
    }
    workInProgress2.flags |= 1;
    current = createWorkInProgress(type, nextProps);
    current.ref = workInProgress2.ref;
    current.return = workInProgress2;
    return workInProgress2.child = current;
  }
  function updateSimpleMemoComponent(current, workInProgress2, Component, nextProps, renderLanes2) {
    if (null !== current) {
      var prevProps = current.memoizedProps;
      if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress2.ref)
        if (didReceiveUpdate = false, workInProgress2.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes2))
          0 !== (current.flags & 131072) && (didReceiveUpdate = true);
        else
          return workInProgress2.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
    }
    return updateFunctionComponent(
      current,
      workInProgress2,
      Component,
      nextProps,
      renderLanes2
    );
  }
  function updateOffscreenComponent(current, workInProgress2, renderLanes2, nextProps) {
    var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
    null === current && null === workInProgress2.stateNode && (workInProgress2.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    });
    if ("hidden" === nextProps.mode) {
      if (0 !== (workInProgress2.flags & 128)) {
        prevState = null !== prevState ? prevState.baseLanes | renderLanes2 : renderLanes2;
        if (null !== current) {
          nextProps = workInProgress2.child = current.child;
          for (nextChildren = 0; null !== nextProps; )
            nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
          nextProps = nextChildren & ~prevState;
        } else nextProps = 0, workInProgress2.child = null;
        return deferHiddenOffscreenComponent(
          current,
          workInProgress2,
          prevState,
          renderLanes2,
          nextProps
        );
      }
      if (0 !== (renderLanes2 & 536870912))
        workInProgress2.memoizedState = { baseLanes: 0, cachePool: null }, null !== current && pushTransition(
          workInProgress2,
          null !== prevState ? prevState.cachePool : null
        ), null !== prevState ? pushHiddenContext(workInProgress2, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress2);
      else
        return nextProps = workInProgress2.lanes = 536870912, deferHiddenOffscreenComponent(
          current,
          workInProgress2,
          null !== prevState ? prevState.baseLanes | renderLanes2 : renderLanes2,
          renderLanes2,
          nextProps
        );
    } else
      null !== prevState ? (pushTransition(workInProgress2, prevState.cachePool), pushHiddenContext(workInProgress2, prevState), reuseSuspenseHandlerOnStack(), workInProgress2.memoizedState = null) : (null !== current && pushTransition(workInProgress2, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
    reconcileChildren(current, workInProgress2, nextChildren, renderLanes2);
    return workInProgress2.child;
  }
  function bailoutOffscreenComponent(current, workInProgress2) {
    null !== current && 22 === current.tag || null !== workInProgress2.stateNode || (workInProgress2.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    });
    return workInProgress2.sibling;
  }
  function deferHiddenOffscreenComponent(current, workInProgress2, nextBaseLanes, renderLanes2, remainingChildLanes) {
    var JSCompiler_inline_result = peekCacheFromPool();
    JSCompiler_inline_result = null === JSCompiler_inline_result ? null : { parent: CacheContext._currentValue, pool: JSCompiler_inline_result };
    workInProgress2.memoizedState = {
      baseLanes: nextBaseLanes,
      cachePool: JSCompiler_inline_result
    };
    null !== current && pushTransition(workInProgress2, null);
    reuseHiddenContextOnStack();
    pushOffscreenSuspenseHandler(workInProgress2);
    null !== current && propagateParentContextChanges(current, workInProgress2, renderLanes2, true);
    workInProgress2.childLanes = remainingChildLanes;
    return null;
  }
  function mountActivityChildren(workInProgress2, nextProps) {
    nextProps = mountWorkInProgressOffscreenFiber(
      { mode: nextProps.mode, children: nextProps.children },
      workInProgress2.mode
    );
    nextProps.ref = workInProgress2.ref;
    workInProgress2.child = nextProps;
    nextProps.return = workInProgress2;
    return nextProps;
  }
  function retryActivityComponentWithoutHydrating(current, workInProgress2, renderLanes2) {
    reconcileChildFibers(workInProgress2, current.child, null, renderLanes2);
    current = mountActivityChildren(workInProgress2, workInProgress2.pendingProps);
    current.flags |= 2;
    popSuspenseHandler(workInProgress2);
    workInProgress2.memoizedState = null;
    return current;
  }
  function updateActivityComponent(current, workInProgress2, renderLanes2) {
    var nextProps = workInProgress2.pendingProps, didSuspend = 0 !== (workInProgress2.flags & 128);
    workInProgress2.flags &= -129;
    if (null === current) {
      if (isHydrating) {
        if ("hidden" === nextProps.mode)
          return current = mountActivityChildren(workInProgress2, nextProps), workInProgress2.lanes = 536870912, bailoutOffscreenComponent(null, current);
        pushDehydratedActivitySuspenseHandler(workInProgress2);
        (current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(
          current,
          rootOrSingletonContext
        ), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress2.memoizedState = {
          dehydrated: current,
          treeContext: null !== treeContextProvider ? { id: treeContextId, overflow: treeContextOverflow } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, renderLanes2 = createFiberFromDehydratedFragment(current), renderLanes2.return = workInProgress2, workInProgress2.child = renderLanes2, hydrationParentFiber = workInProgress2, nextHydratableInstance = null)) : current = null;
        if (null === current) throw throwOnHydrationMismatch(workInProgress2);
        workInProgress2.lanes = 536870912;
        return null;
      }
      return mountActivityChildren(workInProgress2, nextProps);
    }
    var prevState = current.memoizedState;
    if (null !== prevState) {
      var dehydrated = prevState.dehydrated;
      pushDehydratedActivitySuspenseHandler(workInProgress2);
      if (didSuspend)
        if (workInProgress2.flags & 256)
          workInProgress2.flags &= -257, workInProgress2 = retryActivityComponentWithoutHydrating(
            current,
            workInProgress2,
            renderLanes2
          );
        else if (null !== workInProgress2.memoizedState)
          workInProgress2.child = current.child, workInProgress2.flags |= 128, workInProgress2 = null;
        else throw Error(formatProdErrorMessage(558));
      else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress2, renderLanes2, false), didSuspend = 0 !== (renderLanes2 & current.childLanes), didReceiveUpdate || didSuspend) {
        nextProps = workInProgressRoot;
        if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes2), 0 !== dehydrated && dehydrated !== prevState.retryLane))
          throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
        renderDidSuspendDelayIfPossible();
        workInProgress2 = retryActivityComponentWithoutHydrating(
          current,
          workInProgress2,
          renderLanes2
        );
      } else
        current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress2, isHydrating = true, hydrationErrors = null, rootOrSingletonContext = false, null !== current && restoreSuspendedTreeContext(workInProgress2, current), workInProgress2 = mountActivityChildren(workInProgress2, nextProps), workInProgress2.flags |= 4096;
      return workInProgress2;
    }
    current = createWorkInProgress(current.child, {
      mode: nextProps.mode,
      children: nextProps.children
    });
    current.ref = workInProgress2.ref;
    workInProgress2.child = current;
    current.return = workInProgress2;
    return current;
  }
  function markRef(current, workInProgress2) {
    var ref = workInProgress2.ref;
    if (null === ref)
      null !== current && null !== current.ref && (workInProgress2.flags |= 4194816);
    else {
      if ("function" !== typeof ref && "object" !== typeof ref)
        throw Error(formatProdErrorMessage(284));
      if (null === current || current.ref !== ref)
        workInProgress2.flags |= 4194816;
    }
  }
  function updateFunctionComponent(current, workInProgress2, Component, nextProps, renderLanes2) {
    prepareToReadContext(workInProgress2);
    Component = renderWithHooks(
      current,
      workInProgress2,
      Component,
      nextProps,
      void 0,
      renderLanes2
    );
    nextProps = checkDidRenderIdHook();
    if (null !== current && !didReceiveUpdate)
      return bailoutHooks(current, workInProgress2, renderLanes2), bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
    isHydrating && nextProps && pushMaterializedTreeId(workInProgress2);
    workInProgress2.flags |= 1;
    reconcileChildren(current, workInProgress2, Component, renderLanes2);
    return workInProgress2.child;
  }
  function replayFunctionComponent(current, workInProgress2, nextProps, Component, secondArg, renderLanes2) {
    prepareToReadContext(workInProgress2);
    workInProgress2.updateQueue = null;
    nextProps = renderWithHooksAgain(
      workInProgress2,
      Component,
      nextProps,
      secondArg
    );
    finishRenderingHooks(current);
    Component = checkDidRenderIdHook();
    if (null !== current && !didReceiveUpdate)
      return bailoutHooks(current, workInProgress2, renderLanes2), bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
    isHydrating && Component && pushMaterializedTreeId(workInProgress2);
    workInProgress2.flags |= 1;
    reconcileChildren(current, workInProgress2, nextProps, renderLanes2);
    return workInProgress2.child;
  }
  function updateClassComponent(current, workInProgress2, Component, nextProps, renderLanes2) {
    prepareToReadContext(workInProgress2);
    if (null === workInProgress2.stateNode) {
      var context = emptyContextObject, contextType = Component.contextType;
      "object" === typeof contextType && null !== contextType && (context = readContext(contextType));
      context = new Component(nextProps, context);
      workInProgress2.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
      context.updater = classComponentUpdater;
      workInProgress2.stateNode = context;
      context._reactInternals = workInProgress2;
      context = workInProgress2.stateNode;
      context.props = nextProps;
      context.state = workInProgress2.memoizedState;
      context.refs = {};
      initializeUpdateQueue(workInProgress2);
      contextType = Component.contextType;
      context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
      context.state = workInProgress2.memoizedState;
      contextType = Component.getDerivedStateFromProps;
      "function" === typeof contextType && (applyDerivedStateFromProps(
        workInProgress2,
        Component,
        contextType,
        nextProps
      ), context.state = workInProgress2.memoizedState);
      "function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress2, nextProps, context, renderLanes2), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress2.memoizedState);
      "function" === typeof context.componentDidMount && (workInProgress2.flags |= 4194308);
      nextProps = true;
    } else if (null === current) {
      context = workInProgress2.stateNode;
      var unresolvedOldProps = workInProgress2.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
      context.props = oldProps;
      var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
      contextType = emptyContextObject;
      "object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
      var getDerivedStateFromProps = Component.getDerivedStateFromProps;
      contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
      unresolvedOldProps = workInProgress2.pendingProps !== unresolvedOldProps;
      contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(
        workInProgress2,
        context,
        nextProps,
        contextType
      );
      hasForceUpdate = false;
      var oldState = workInProgress2.memoizedState;
      context.state = oldState;
      processUpdateQueue(workInProgress2, nextProps, context, renderLanes2);
      suspendIfUpdateReadFromEntangledAsyncAction();
      oldContext = workInProgress2.memoizedState;
      unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(
        workInProgress2,
        Component,
        getDerivedStateFromProps,
        nextProps
      ), oldContext = workInProgress2.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(
        workInProgress2,
        Component,
        oldProps,
        nextProps,
        oldState,
        oldContext,
        contextType
      )) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress2.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress2.flags |= 4194308), workInProgress2.memoizedProps = nextProps, workInProgress2.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress2.flags |= 4194308), nextProps = false);
    } else {
      context = workInProgress2.stateNode;
      cloneUpdateQueue(current, workInProgress2);
      contextType = workInProgress2.memoizedProps;
      contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
      context.props = contextType$jscomp$0;
      getDerivedStateFromProps = workInProgress2.pendingProps;
      oldState = context.context;
      oldContext = Component.contextType;
      oldProps = emptyContextObject;
      "object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
      unresolvedOldProps = Component.getDerivedStateFromProps;
      (oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(
        workInProgress2,
        context,
        nextProps,
        oldProps
      );
      hasForceUpdate = false;
      oldState = workInProgress2.memoizedState;
      context.state = oldState;
      processUpdateQueue(workInProgress2, nextProps, context, renderLanes2);
      suspendIfUpdateReadFromEntangledAsyncAction();
      var newState = workInProgress2.memoizedState;
      contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(
        workInProgress2,
        Component,
        unresolvedOldProps,
        nextProps
      ), newState = workInProgress2.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(
        workInProgress2,
        Component,
        contextType$jscomp$0,
        nextProps,
        oldState,
        newState,
        oldProps
      ) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(
        nextProps,
        newState,
        oldProps
      )), "function" === typeof context.componentDidUpdate && (workInProgress2.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress2.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress2.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress2.flags |= 1024), workInProgress2.memoizedProps = nextProps, workInProgress2.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress2.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress2.flags |= 1024), nextProps = false);
    }
    context = nextProps;
    markRef(current, workInProgress2);
    nextProps = 0 !== (workInProgress2.flags & 128);
    context || nextProps ? (context = workInProgress2.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress2.flags |= 1, null !== current && nextProps ? (workInProgress2.child = reconcileChildFibers(
      workInProgress2,
      current.child,
      null,
      renderLanes2
    ), workInProgress2.child = reconcileChildFibers(
      workInProgress2,
      null,
      Component,
      renderLanes2
    )) : reconcileChildren(current, workInProgress2, Component, renderLanes2), workInProgress2.memoizedState = context.state, current = workInProgress2.child) : current = bailoutOnAlreadyFinishedWork(
      current,
      workInProgress2,
      renderLanes2
    );
    return current;
  }
  function mountHostRootWithoutHydrating(current, workInProgress2, nextChildren, renderLanes2) {
    resetHydrationState();
    workInProgress2.flags |= 256;
    reconcileChildren(current, workInProgress2, nextChildren, renderLanes2);
    return workInProgress2.child;
  }
  var SUSPENDED_MARKER = {
    dehydrated: null,
    treeContext: null,
    retryLane: 0,
    hydrationErrors: null
  };
  function mountSuspenseOffscreenState(renderLanes2) {
    return { baseLanes: renderLanes2, cachePool: getSuspendedCache() };
  }
  function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes2) {
    current = null !== current ? current.childLanes & ~renderLanes2 : 0;
    primaryTreeDidDefer && (current |= workInProgressDeferredLane);
    return current;
  }
  function updateSuspenseComponent(current, workInProgress2, renderLanes2) {
    var nextProps = workInProgress2.pendingProps, showFallback = false, didSuspend = 0 !== (workInProgress2.flags & 128), JSCompiler_temp;
    (JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? false : 0 !== (suspenseStackCursor.current & 2));
    JSCompiler_temp && (showFallback = true, workInProgress2.flags &= -129);
    JSCompiler_temp = 0 !== (workInProgress2.flags & 32);
    workInProgress2.flags &= -33;
    if (null === current) {
      if (isHydrating) {
        showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress2) : reuseSuspenseHandlerOnStack();
        (current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(
          current,
          rootOrSingletonContext
        ), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress2.memoizedState = {
          dehydrated: current,
          treeContext: null !== treeContextProvider ? { id: treeContextId, overflow: treeContextOverflow } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, renderLanes2 = createFiberFromDehydratedFragment(current), renderLanes2.return = workInProgress2, workInProgress2.child = renderLanes2, hydrationParentFiber = workInProgress2, nextHydratableInstance = null)) : current = null;
        if (null === current) throw throwOnHydrationMismatch(workInProgress2);
        isSuspenseInstanceFallback(current) ? workInProgress2.lanes = 32 : workInProgress2.lanes = 536870912;
        return null;
      }
      var nextPrimaryChildren = nextProps.children;
      nextProps = nextProps.fallback;
      if (showFallback)
        return reuseSuspenseHandlerOnStack(), showFallback = workInProgress2.mode, nextPrimaryChildren = mountWorkInProgressOffscreenFiber(
          { mode: "hidden", children: nextPrimaryChildren },
          showFallback
        ), nextProps = createFiberFromFragment(
          nextProps,
          showFallback,
          renderLanes2,
          null
        ), nextPrimaryChildren.return = workInProgress2, nextProps.return = workInProgress2, nextPrimaryChildren.sibling = nextProps, workInProgress2.child = nextPrimaryChildren, nextProps = workInProgress2.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes2), nextProps.childLanes = getRemainingWorkInPrimaryTree(
          current,
          JSCompiler_temp,
          renderLanes2
        ), workInProgress2.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
      pushPrimaryTreeSuspenseHandler(workInProgress2);
      return mountSuspensePrimaryChildren(workInProgress2, nextPrimaryChildren);
    }
    var prevState = current.memoizedState;
    if (null !== prevState && (nextPrimaryChildren = prevState.dehydrated, null !== nextPrimaryChildren)) {
      if (didSuspend)
        workInProgress2.flags & 256 ? (pushPrimaryTreeSuspenseHandler(workInProgress2), workInProgress2.flags &= -257, workInProgress2 = retrySuspenseComponentWithoutHydrating(
          current,
          workInProgress2,
          renderLanes2
        )) : null !== workInProgress2.memoizedState ? (reuseSuspenseHandlerOnStack(), workInProgress2.child = current.child, workInProgress2.flags |= 128, workInProgress2 = null) : (reuseSuspenseHandlerOnStack(), nextPrimaryChildren = nextProps.fallback, showFallback = workInProgress2.mode, nextProps = mountWorkInProgressOffscreenFiber(
          { mode: "visible", children: nextProps.children },
          showFallback
        ), nextPrimaryChildren = createFiberFromFragment(
          nextPrimaryChildren,
          showFallback,
          renderLanes2,
          null
        ), nextPrimaryChildren.flags |= 2, nextProps.return = workInProgress2, nextPrimaryChildren.return = workInProgress2, nextProps.sibling = nextPrimaryChildren, workInProgress2.child = nextProps, reconcileChildFibers(
          workInProgress2,
          current.child,
          null,
          renderLanes2
        ), nextProps = workInProgress2.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes2), nextProps.childLanes = getRemainingWorkInPrimaryTree(
          current,
          JSCompiler_temp,
          renderLanes2
        ), workInProgress2.memoizedState = SUSPENDED_MARKER, workInProgress2 = bailoutOffscreenComponent(null, nextProps));
      else if (pushPrimaryTreeSuspenseHandler(workInProgress2), isSuspenseInstanceFallback(nextPrimaryChildren)) {
        JSCompiler_temp = nextPrimaryChildren.nextSibling && nextPrimaryChildren.nextSibling.dataset;
        if (JSCompiler_temp) var digest = JSCompiler_temp.dgst;
        JSCompiler_temp = digest;
        nextProps = Error(formatProdErrorMessage(419));
        nextProps.stack = "";
        nextProps.digest = JSCompiler_temp;
        queueHydrationError({ value: nextProps, source: null, stack: null });
        workInProgress2 = retrySuspenseComponentWithoutHydrating(
          current,
          workInProgress2,
          renderLanes2
        );
      } else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress2, renderLanes2, false), JSCompiler_temp = 0 !== (renderLanes2 & current.childLanes), didReceiveUpdate || JSCompiler_temp) {
        JSCompiler_temp = workInProgressRoot;
        if (null !== JSCompiler_temp && (nextProps = getBumpedLaneForHydration(JSCompiler_temp, renderLanes2), 0 !== nextProps && nextProps !== prevState.retryLane))
          throw prevState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(JSCompiler_temp, current, nextProps), SelectiveHydrationException;
        isSuspenseInstancePending(nextPrimaryChildren) || renderDidSuspendDelayIfPossible();
        workInProgress2 = retrySuspenseComponentWithoutHydrating(
          current,
          workInProgress2,
          renderLanes2
        );
      } else
        isSuspenseInstancePending(nextPrimaryChildren) ? (workInProgress2.flags |= 192, workInProgress2.child = current.child, workInProgress2 = null) : (current = prevState.treeContext, nextHydratableInstance = getNextHydratable(
          nextPrimaryChildren.nextSibling
        ), hydrationParentFiber = workInProgress2, isHydrating = true, hydrationErrors = null, rootOrSingletonContext = false, null !== current && restoreSuspendedTreeContext(workInProgress2, current), workInProgress2 = mountSuspensePrimaryChildren(
          workInProgress2,
          nextProps.children
        ), workInProgress2.flags |= 4096);
      return workInProgress2;
    }
    if (showFallback)
      return reuseSuspenseHandlerOnStack(), nextPrimaryChildren = nextProps.fallback, showFallback = workInProgress2.mode, prevState = current.child, digest = prevState.sibling, nextProps = createWorkInProgress(prevState, {
        mode: "hidden",
        children: nextProps.children
      }), nextProps.subtreeFlags = prevState.subtreeFlags & 65011712, null !== digest ? nextPrimaryChildren = createWorkInProgress(
        digest,
        nextPrimaryChildren
      ) : (nextPrimaryChildren = createFiberFromFragment(
        nextPrimaryChildren,
        showFallback,
        renderLanes2,
        null
      ), nextPrimaryChildren.flags |= 2), nextPrimaryChildren.return = workInProgress2, nextProps.return = workInProgress2, nextProps.sibling = nextPrimaryChildren, workInProgress2.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress2.child, nextPrimaryChildren = current.child.memoizedState, null === nextPrimaryChildren ? nextPrimaryChildren = mountSuspenseOffscreenState(renderLanes2) : (showFallback = nextPrimaryChildren.cachePool, null !== showFallback ? (prevState = CacheContext._currentValue, showFallback = showFallback.parent !== prevState ? { parent: prevState, pool: prevState } : showFallback) : showFallback = getSuspendedCache(), nextPrimaryChildren = {
        baseLanes: nextPrimaryChildren.baseLanes | renderLanes2,
        cachePool: showFallback
      }), nextProps.memoizedState = nextPrimaryChildren, nextProps.childLanes = getRemainingWorkInPrimaryTree(
        current,
        JSCompiler_temp,
        renderLanes2
      ), workInProgress2.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
    pushPrimaryTreeSuspenseHandler(workInProgress2);
    renderLanes2 = current.child;
    current = renderLanes2.sibling;
    renderLanes2 = createWorkInProgress(renderLanes2, {
      mode: "visible",
      children: nextProps.children
    });
    renderLanes2.return = workInProgress2;
    renderLanes2.sibling = null;
    null !== current && (JSCompiler_temp = workInProgress2.deletions, null === JSCompiler_temp ? (workInProgress2.deletions = [current], workInProgress2.flags |= 16) : JSCompiler_temp.push(current));
    workInProgress2.child = renderLanes2;
    workInProgress2.memoizedState = null;
    return renderLanes2;
  }
  function mountSuspensePrimaryChildren(workInProgress2, primaryChildren) {
    primaryChildren = mountWorkInProgressOffscreenFiber(
      { mode: "visible", children: primaryChildren },
      workInProgress2.mode
    );
    primaryChildren.return = workInProgress2;
    return workInProgress2.child = primaryChildren;
  }
  function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
    offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
    offscreenProps.lanes = 0;
    return offscreenProps;
  }
  function retrySuspenseComponentWithoutHydrating(current, workInProgress2, renderLanes2) {
    reconcileChildFibers(workInProgress2, current.child, null, renderLanes2);
    current = mountSuspensePrimaryChildren(
      workInProgress2,
      workInProgress2.pendingProps.children
    );
    current.flags |= 2;
    workInProgress2.memoizedState = null;
    return current;
  }
  function scheduleSuspenseWorkOnFiber(fiber, renderLanes2, propagationRoot) {
    fiber.lanes |= renderLanes2;
    var alternate = fiber.alternate;
    null !== alternate && (alternate.lanes |= renderLanes2);
    scheduleContextWorkOnParentPath(fiber.return, renderLanes2, propagationRoot);
  }
  function initSuspenseListRenderState(workInProgress2, isBackwards, tail, lastContentRow, tailMode, treeForkCount2) {
    var renderState = workInProgress2.memoizedState;
    null === renderState ? workInProgress2.memoizedState = {
      isBackwards,
      rendering: null,
      renderingStartTime: 0,
      last: lastContentRow,
      tail,
      tailMode,
      treeForkCount: treeForkCount2
    } : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount2);
  }
  function updateSuspenseListComponent(current, workInProgress2, renderLanes2) {
    var nextProps = workInProgress2.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
    nextProps = nextProps.children;
    var suspenseContext = suspenseStackCursor.current, shouldForceFallback = 0 !== (suspenseContext & 2);
    shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress2.flags |= 128) : suspenseContext &= 1;
    push(suspenseStackCursor, suspenseContext);
    reconcileChildren(current, workInProgress2, nextProps, renderLanes2);
    nextProps = isHydrating ? treeForkCount : 0;
    if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128))
      a: for (current = workInProgress2.child; null !== current; ) {
        if (13 === current.tag)
          null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes2, workInProgress2);
        else if (19 === current.tag)
          scheduleSuspenseWorkOnFiber(current, renderLanes2, workInProgress2);
        else if (null !== current.child) {
          current.child.return = current;
          current = current.child;
          continue;
        }
        if (current === workInProgress2) break a;
        for (; null === current.sibling; ) {
          if (null === current.return || current.return === workInProgress2)
            break a;
          current = current.return;
        }
        current.sibling.return = current.return;
        current = current.sibling;
      }
    switch (revealOrder) {
      case "forwards":
        renderLanes2 = workInProgress2.child;
        for (revealOrder = null; null !== renderLanes2; )
          current = renderLanes2.alternate, null !== current && null === findFirstSuspended(current) && (revealOrder = renderLanes2), renderLanes2 = renderLanes2.sibling;
        renderLanes2 = revealOrder;
        null === renderLanes2 ? (revealOrder = workInProgress2.child, workInProgress2.child = null) : (revealOrder = renderLanes2.sibling, renderLanes2.sibling = null);
        initSuspenseListRenderState(
          workInProgress2,
          false,
          revealOrder,
          renderLanes2,
          tailMode,
          nextProps
        );
        break;
      case "backwards":
      case "unstable_legacy-backwards":
        renderLanes2 = null;
        revealOrder = workInProgress2.child;
        for (workInProgress2.child = null; null !== revealOrder; ) {
          current = revealOrder.alternate;
          if (null !== current && null === findFirstSuspended(current)) {
            workInProgress2.child = revealOrder;
            break;
          }
          current = revealOrder.sibling;
          revealOrder.sibling = renderLanes2;
          renderLanes2 = revealOrder;
          revealOrder = current;
        }
        initSuspenseListRenderState(
          workInProgress2,
          true,
          renderLanes2,
          null,
          tailMode,
          nextProps
        );
        break;
      case "together":
        initSuspenseListRenderState(
          workInProgress2,
          false,
          null,
          null,
          void 0,
          nextProps
        );
        break;
      default:
        workInProgress2.memoizedState = null;
    }
    return workInProgress2.child;
  }
  function bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2) {
    null !== current && (workInProgress2.dependencies = current.dependencies);
    workInProgressRootSkippedLanes |= workInProgress2.lanes;
    if (0 === (renderLanes2 & workInProgress2.childLanes))
      if (null !== current) {
        if (propagateParentContextChanges(
          current,
          workInProgress2,
          renderLanes2,
          false
        ), 0 === (renderLanes2 & workInProgress2.childLanes))
          return null;
      } else return null;
    if (null !== current && workInProgress2.child !== current.child)
      throw Error(formatProdErrorMessage(153));
    if (null !== workInProgress2.child) {
      current = workInProgress2.child;
      renderLanes2 = createWorkInProgress(current, current.pendingProps);
      workInProgress2.child = renderLanes2;
      for (renderLanes2.return = workInProgress2; null !== current.sibling; )
        current = current.sibling, renderLanes2 = renderLanes2.sibling = createWorkInProgress(current, current.pendingProps), renderLanes2.return = workInProgress2;
      renderLanes2.sibling = null;
    }
    return workInProgress2.child;
  }
  function checkScheduledUpdateOrContext(current, renderLanes2) {
    if (0 !== (current.lanes & renderLanes2)) return true;
    current = current.dependencies;
    return null !== current && checkIfContextChanged(current) ? true : false;
  }
  function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress2, renderLanes2) {
    switch (workInProgress2.tag) {
      case 3:
        pushHostContainer(workInProgress2, workInProgress2.stateNode.containerInfo);
        pushProvider(workInProgress2, CacheContext, current.memoizedState.cache);
        resetHydrationState();
        break;
      case 27:
      case 5:
        pushHostContext(workInProgress2);
        break;
      case 4:
        pushHostContainer(workInProgress2, workInProgress2.stateNode.containerInfo);
        break;
      case 10:
        pushProvider(
          workInProgress2,
          workInProgress2.type,
          workInProgress2.memoizedProps.value
        );
        break;
      case 31:
        if (null !== workInProgress2.memoizedState)
          return workInProgress2.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress2), null;
        break;
      case 13:
        var state$102 = workInProgress2.memoizedState;
        if (null !== state$102) {
          if (null !== state$102.dehydrated)
            return pushPrimaryTreeSuspenseHandler(workInProgress2), workInProgress2.flags |= 128, null;
          if (0 !== (renderLanes2 & workInProgress2.child.childLanes))
            return updateSuspenseComponent(current, workInProgress2, renderLanes2);
          pushPrimaryTreeSuspenseHandler(workInProgress2);
          current = bailoutOnAlreadyFinishedWork(
            current,
            workInProgress2,
            renderLanes2
          );
          return null !== current ? current.sibling : null;
        }
        pushPrimaryTreeSuspenseHandler(workInProgress2);
        break;
      case 19:
        var didSuspendBefore = 0 !== (current.flags & 128);
        state$102 = 0 !== (renderLanes2 & workInProgress2.childLanes);
        state$102 || (propagateParentContextChanges(
          current,
          workInProgress2,
          renderLanes2,
          false
        ), state$102 = 0 !== (renderLanes2 & workInProgress2.childLanes));
        if (didSuspendBefore) {
          if (state$102)
            return updateSuspenseListComponent(
              current,
              workInProgress2,
              renderLanes2
            );
          workInProgress2.flags |= 128;
        }
        didSuspendBefore = workInProgress2.memoizedState;
        null !== didSuspendBefore && (didSuspendBefore.rendering = null, didSuspendBefore.tail = null, didSuspendBefore.lastEffect = null);
        push(suspenseStackCursor, suspenseStackCursor.current);
        if (state$102) break;
        else return null;
      case 22:
        return workInProgress2.lanes = 0, updateOffscreenComponent(
          current,
          workInProgress2,
          renderLanes2,
          workInProgress2.pendingProps
        );
      case 24:
        pushProvider(workInProgress2, CacheContext, current.memoizedState.cache);
    }
    return bailoutOnAlreadyFinishedWork(current, workInProgress2, renderLanes2);
  }
  function beginWork(current, workInProgress2, renderLanes2) {
    if (null !== current)
      if (current.memoizedProps !== workInProgress2.pendingProps)
        didReceiveUpdate = true;
      else {
        if (!checkScheduledUpdateOrContext(current, renderLanes2) && 0 === (workInProgress2.flags & 128))
          return didReceiveUpdate = false, attemptEarlyBailoutIfNoScheduledUpdate(
            current,
            workInProgress2,
            renderLanes2
          );
        didReceiveUpdate = 0 !== (current.flags & 131072) ? true : false;
      }
    else
      didReceiveUpdate = false, isHydrating && 0 !== (workInProgress2.flags & 1048576) && pushTreeId(workInProgress2, treeForkCount, workInProgress2.index);
    workInProgress2.lanes = 0;
    switch (workInProgress2.tag) {
      case 16:
        a: {
          var props = workInProgress2.pendingProps;
          current = resolveLazy(workInProgress2.elementType);
          workInProgress2.type = current;
          if ("function" === typeof current)
            shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress2.tag = 1, workInProgress2 = updateClassComponent(
              null,
              workInProgress2,
              current,
              props,
              renderLanes2
            )) : (workInProgress2.tag = 0, workInProgress2 = updateFunctionComponent(
              null,
              workInProgress2,
              current,
              props,
              renderLanes2
            ));
          else {
            if (void 0 !== current && null !== current) {
              var $$typeof = current.$$typeof;
              if ($$typeof === REACT_FORWARD_REF_TYPE) {
                workInProgress2.tag = 11;
                workInProgress2 = updateForwardRef(
                  null,
                  workInProgress2,
                  current,
                  props,
                  renderLanes2
                );
                break a;
              } else if ($$typeof === REACT_MEMO_TYPE) {
                workInProgress2.tag = 14;
                workInProgress2 = updateMemoComponent(
                  null,
                  workInProgress2,
                  current,
                  props,
                  renderLanes2
                );
                break a;
              }
            }
            workInProgress2 = getComponentNameFromType(current) || current;
            throw Error(formatProdErrorMessage(306, workInProgress2, ""));
          }
        }
        return workInProgress2;
      case 0:
        return updateFunctionComponent(
          current,
          workInProgress2,
          workInProgress2.type,
          workInProgress2.pendingProps,
          renderLanes2
        );
      case 1:
        return props = workInProgress2.type, $$typeof = resolveClassComponentProps(
          props,
          workInProgress2.pendingProps
        ), updateClassComponent(
          current,
          workInProgress2,
          props,
          $$typeof,
          renderLanes2
        );
      case 3:
        a: {
          pushHostContainer(
            workInProgress2,
            workInProgress2.stateNode.containerInfo
          );
          if (null === current) throw Error(formatProdErrorMessage(387));
          props = workInProgress2.pendingProps;
          var prevState = workInProgress2.memoizedState;
          $$typeof = prevState.element;
          cloneUpdateQueue(current, workInProgress2);
          processUpdateQueue(workInProgress2, props, null, renderLanes2);
          var nextState = workInProgress2.memoizedState;
          props = nextState.cache;
          pushProvider(workInProgress2, CacheContext, props);
          props !== prevState.cache && propagateContextChanges(
            workInProgress2,
            [CacheContext],
            renderLanes2,
            true
          );
          suspendIfUpdateReadFromEntangledAsyncAction();
          props = nextState.element;
          if (prevState.isDehydrated)
            if (prevState = {
              element: props,
              isDehydrated: false,
              cache: nextState.cache
            }, workInProgress2.updateQueue.baseState = prevState, workInProgress2.memoizedState = prevState, workInProgress2.flags & 256) {
              workInProgress2 = mountHostRootWithoutHydrating(
                current,
                workInProgress2,
                props,
                renderLanes2
              );
              break a;
            } else if (props !== $$typeof) {
              $$typeof = createCapturedValueAtFiber(
                Error(formatProdErrorMessage(424)),
                workInProgress2
              );
              queueHydrationError($$typeof);
              workInProgress2 = mountHostRootWithoutHydrating(
                current,
                workInProgress2,
                props,
                renderLanes2
              );
              break a;
            } else {
              current = workInProgress2.stateNode.containerInfo;
              switch (current.nodeType) {
                case 9:
                  current = current.body;
                  break;
                default:
                  current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
              }
              nextHydratableInstance = getNextHydratable(current.firstChild);
              hydrationParentFiber = workInProgress2;
              isHydrating = true;
              hydrationErrors = null;
              rootOrSingletonContext = true;
              renderLanes2 = mountChildFibers(
                workInProgress2,
                null,
                props,
                renderLanes2
              );
              for (workInProgress2.child = renderLanes2; renderLanes2; )
                renderLanes2.flags = renderLanes2.flags & -3 | 4096, renderLanes2 = renderLanes2.sibling;
            }
          else {
            resetHydrationState();
            if (props === $$typeof) {
              workInProgress2 = bailoutOnAlreadyFinishedWork(
                current,
                workInProgress2,
                renderLanes2
              );
              break a;
            }
            reconcileChildren(current, workInProgress2, props, renderLanes2);
          }
          workInProgress2 = workInProgress2.child;
        }
        return workInProgress2;
      case 26:
        return markRef(current, workInProgress2), null === current ? (renderLanes2 = getResource(
          workInProgress2.type,
          null,
          workInProgress2.pendingProps,
          null
        )) ? workInProgress2.memoizedState = renderLanes2 : isHydrating || (renderLanes2 = workInProgress2.type, current = workInProgress2.pendingProps, props = getOwnerDocumentFromRootContainer(
          rootInstanceStackCursor.current
        ).createElement(renderLanes2), props[internalInstanceKey] = workInProgress2, props[internalPropsKey] = current, setInitialProperties(props, renderLanes2, current), markNodeAsHoistable(props), workInProgress2.stateNode = props) : workInProgress2.memoizedState = getResource(
          workInProgress2.type,
          current.memoizedProps,
          workInProgress2.pendingProps,
          current.memoizedState
        ), null;
      case 27:
        return pushHostContext(workInProgress2), null === current && isHydrating && (props = workInProgress2.stateNode = resolveSingletonInstance(
          workInProgress2.type,
          workInProgress2.pendingProps,
          rootInstanceStackCursor.current
        ), hydrationParentFiber = workInProgress2, rootOrSingletonContext = true, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress2.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(
          current,
          workInProgress2,
          workInProgress2.pendingProps.children,
          renderLanes2
        ), markRef(current, workInProgress2), null === current && (workInProgress2.flags |= 4194304), workInProgress2.child;
      case 5:
        if (null === current && isHydrating) {
          if ($$typeof = props = nextHydratableInstance)
            props = canHydrateInstance(
              props,
              workInProgress2.type,
              workInProgress2.pendingProps,
              rootOrSingletonContext
            ), null !== props ? (workInProgress2.stateNode = props, hydrationParentFiber = workInProgress2, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = false, $$typeof = true) : $$typeof = false;
          $$typeof || throwOnHydrationMismatch(workInProgress2);
        }
        pushHostContext(workInProgress2);
        $$typeof = workInProgress2.type;
        prevState = workInProgress2.pendingProps;
        nextState = null !== current ? current.memoizedProps : null;
        props = prevState.children;
        shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress2.flags |= 32);
        null !== workInProgress2.memoizedState && ($$typeof = renderWithHooks(
          current,
          workInProgress2,
          TransitionAwareHostComponent,
          null,
          null,
          renderLanes2
        ), HostTransitionContext._currentValue = $$typeof);
        markRef(current, workInProgress2);
        reconcileChildren(current, workInProgress2, props, renderLanes2);
        return workInProgress2.child;
      case 6:
        if (null === current && isHydrating) {
          if (current = renderLanes2 = nextHydratableInstance)
            renderLanes2 = canHydrateTextInstance(
              renderLanes2,
              workInProgress2.pendingProps,
              rootOrSingletonContext
            ), null !== renderLanes2 ? (workInProgress2.stateNode = renderLanes2, hydrationParentFiber = workInProgress2, nextHydratableInstance = null, current = true) : current = false;
          current || throwOnHydrationMismatch(workInProgress2);
        }
        return null;
      case 13:
        return updateSuspenseComponent(current, workInProgress2, renderLanes2);
      case 4:
        return pushHostContainer(
          workInProgress2,
          workInProgress2.stateNode.containerInfo
        ), props = workInProgress2.pendingProps, null === current ? workInProgress2.child = reconcileChildFibers(
          workInProgress2,
          null,
          props,
          renderLanes2
        ) : reconcileChildren(current, workInProgress2, props, renderLanes2), workInProgress2.child;
      case 11:
        return updateForwardRef(
          current,
          workInProgress2,
          workInProgress2.type,
          workInProgress2.pendingProps,
          renderLanes2
        );
      case 7:
        return reconcileChildren(
          current,
          workInProgress2,
          workInProgress2.pendingProps,
          renderLanes2
        ), workInProgress2.child;
      case 8:
        return reconcileChildren(
          current,
          workInProgress2,
          workInProgress2.pendingProps.children,
          renderLanes2
        ), workInProgress2.child;
      case 12:
        return reconcileChildren(
          current,
          workInProgress2,
          workInProgress2.pendingProps.children,
          renderLanes2
        ), workInProgress2.child;
      case 10:
        return props = workInProgress2.pendingProps, pushProvider(workInProgress2, workInProgress2.type, props.value), reconcileChildren(current, workInProgress2, props.children, renderLanes2), workInProgress2.child;
      case 9:
        return $$typeof = workInProgress2.type._context, props = workInProgress2.pendingProps.children, prepareToReadContext(workInProgress2), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress2.flags |= 1, reconcileChildren(current, workInProgress2, props, renderLanes2), workInProgress2.child;
      case 14:
        return updateMemoComponent(
          current,
          workInProgress2,
          workInProgress2.type,
          workInProgress2.pendingProps,
          renderLanes2
        );
      case 15:
        return updateSimpleMemoComponent(
          current,
          workInProgress2,
          workInProgress2.type,
          workInProgress2.pendingProps,
          renderLanes2
        );
      case 19:
        return updateSuspenseListComponent(current, workInProgress2, renderLanes2);
      case 31:
        return updateActivityComponent(current, workInProgress2, renderLanes2);
      case 22:
        return updateOffscreenComponent(
          current,
          workInProgress2,
          renderLanes2,
          workInProgress2.pendingProps
        );
      case 24:
        return prepareToReadContext(workInProgress2), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes2), $$typeof = prevState), workInProgress2.memoizedState = { parent: props, cache: $$typeof }, initializeUpdateQueue(workInProgress2), pushProvider(workInProgress2, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes2) && (cloneUpdateQueue(current, workInProgress2), processUpdateQueue(workInProgress2, null, null, renderLanes2), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress2.memoizedState, $$typeof.parent !== props ? ($$typeof = { parent: props, cache: props }, workInProgress2.memoizedState = $$typeof, 0 === workInProgress2.lanes && (workInProgress2.memoizedState = workInProgress2.updateQueue.baseState = $$typeof), pushProvider(workInProgress2, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress2, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(
          workInProgress2,
          [CacheContext],
          renderLanes2,
          true
        ))), reconcileChildren(
          current,
          workInProgress2,
          workInProgress2.pendingProps.children,
          renderLanes2
        ), workInProgress2.child;
      case 29:
        throw workInProgress2.pendingProps;
    }
    throw Error(formatProdErrorMessage(156, workInProgress2.tag));
  }
  function markUpdate(workInProgress2) {
    workInProgress2.flags |= 4;
  }
  function preloadInstanceAndSuspendIfNeeded(workInProgress2, type, oldProps, newProps, renderLanes2) {
    if (type = 0 !== (workInProgress2.mode & 32)) type = false;
    if (type) {
      if (workInProgress2.flags |= 16777216, (renderLanes2 & 335544128) === renderLanes2)
        if (workInProgress2.stateNode.complete) workInProgress2.flags |= 8192;
        else if (shouldRemainOnPreviousScreen()) workInProgress2.flags |= 8192;
        else
          throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
    } else workInProgress2.flags &= -16777217;
  }
  function preloadResourceAndSuspendIfNeeded(workInProgress2, resource) {
    if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4))
      workInProgress2.flags &= -16777217;
    else if (workInProgress2.flags |= 16777216, !preloadResource(resource))
      if (shouldRemainOnPreviousScreen()) workInProgress2.flags |= 8192;
      else
        throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
  }
  function scheduleRetryEffect(workInProgress2, retryQueue) {
    null !== retryQueue && (workInProgress2.flags |= 4);
    workInProgress2.flags & 16384 && (retryQueue = 22 !== workInProgress2.tag ? claimNextRetryLane() : 536870912, workInProgress2.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
  }
  function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
    if (!isHydrating)
      switch (renderState.tailMode) {
        case "hidden":
          hasRenderedATailFallback = renderState.tail;
          for (var lastTailNode = null; null !== hasRenderedATailFallback; )
            null !== hasRenderedATailFallback.alternate && (lastTailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
          null === lastTailNode ? renderState.tail = null : lastTailNode.sibling = null;
          break;
        case "collapsed":
          lastTailNode = renderState.tail;
          for (var lastTailNode$106 = null; null !== lastTailNode; )
            null !== lastTailNode.alternate && (lastTailNode$106 = lastTailNode), lastTailNode = lastTailNode.sibling;
          null === lastTailNode$106 ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode$106.sibling = null;
      }
  }
  function bubbleProperties(completedWork) {
    var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
    if (didBailout)
      for (var child$107 = completedWork.child; null !== child$107; )
        newChildLanes |= child$107.lanes | child$107.childLanes, subtreeFlags |= child$107.subtreeFlags & 65011712, subtreeFlags |= child$107.flags & 65011712, child$107.return = completedWork, child$107 = child$107.sibling;
    else
      for (child$107 = completedWork.child; null !== child$107; )
        newChildLanes |= child$107.lanes | child$107.childLanes, subtreeFlags |= child$107.subtreeFlags, subtreeFlags |= child$107.flags, child$107.return = completedWork, child$107 = child$107.sibling;
    completedWork.subtreeFlags |= subtreeFlags;
    completedWork.childLanes = newChildLanes;
    return didBailout;
  }
  function completeWork(current, workInProgress2, renderLanes2) {
    var newProps = workInProgress2.pendingProps;
    popTreeContext(workInProgress2);
    switch (workInProgress2.tag) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return bubbleProperties(workInProgress2), null;
      case 1:
        return bubbleProperties(workInProgress2), null;
      case 3:
        renderLanes2 = workInProgress2.stateNode;
        newProps = null;
        null !== current && (newProps = current.memoizedState.cache);
        workInProgress2.memoizedState.cache !== newProps && (workInProgress2.flags |= 2048);
        popProvider(CacheContext);
        popHostContainer();
        renderLanes2.pendingContext && (renderLanes2.context = renderLanes2.pendingContext, renderLanes2.pendingContext = null);
        if (null === current || null === current.child)
          popHydrationState(workInProgress2) ? markUpdate(workInProgress2) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress2.flags & 256) || (workInProgress2.flags |= 1024, upgradeHydrationErrorsToRecoverable());
        bubbleProperties(workInProgress2);
        return null;
      case 26:
        var type = workInProgress2.type, nextResource = workInProgress2.memoizedState;
        null === current ? (markUpdate(workInProgress2), null !== nextResource ? (bubbleProperties(workInProgress2), preloadResourceAndSuspendIfNeeded(workInProgress2, nextResource)) : (bubbleProperties(workInProgress2), preloadInstanceAndSuspendIfNeeded(
          workInProgress2,
          type,
          null,
          newProps,
          renderLanes2
        ))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress2), bubbleProperties(workInProgress2), preloadResourceAndSuspendIfNeeded(workInProgress2, nextResource)) : (bubbleProperties(workInProgress2), workInProgress2.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress2), bubbleProperties(workInProgress2), preloadInstanceAndSuspendIfNeeded(
          workInProgress2,
          type,
          current,
          newProps,
          renderLanes2
        ));
        return null;
      case 27:
        popHostContext(workInProgress2);
        renderLanes2 = rootInstanceStackCursor.current;
        type = workInProgress2.type;
        if (null !== current && null != workInProgress2.stateNode)
          current.memoizedProps !== newProps && markUpdate(workInProgress2);
        else {
          if (!newProps) {
            if (null === workInProgress2.stateNode)
              throw Error(formatProdErrorMessage(166));
            bubbleProperties(workInProgress2);
            return null;
          }
          current = contextStackCursor.current;
          popHydrationState(workInProgress2) ? prepareToHydrateHostInstance(workInProgress2) : (current = resolveSingletonInstance(type, newProps, renderLanes2), workInProgress2.stateNode = current, markUpdate(workInProgress2));
        }
        bubbleProperties(workInProgress2);
        return null;
      case 5:
        popHostContext(workInProgress2);
        type = workInProgress2.type;
        if (null !== current && null != workInProgress2.stateNode)
          current.memoizedProps !== newProps && markUpdate(workInProgress2);
        else {
          if (!newProps) {
            if (null === workInProgress2.stateNode)
              throw Error(formatProdErrorMessage(166));
            bubbleProperties(workInProgress2);
            return null;
          }
          nextResource = contextStackCursor.current;
          if (popHydrationState(workInProgress2))
            prepareToHydrateHostInstance(workInProgress2);
          else {
            var ownerDocument = getOwnerDocumentFromRootContainer(
              rootInstanceStackCursor.current
            );
            switch (nextResource) {
              case 1:
                nextResource = ownerDocument.createElementNS(
                  "http://www.w3.org/2000/svg",
                  type
                );
                break;
              case 2:
                nextResource = ownerDocument.createElementNS(
                  "http://www.w3.org/1998/Math/MathML",
                  type
                );
                break;
              default:
                switch (type) {
                  case "svg":
                    nextResource = ownerDocument.createElementNS(
                      "http://www.w3.org/2000/svg",
                      type
                    );
                    break;
                  case "math":
                    nextResource = ownerDocument.createElementNS(
                      "http://www.w3.org/1998/Math/MathML",
                      type
                    );
                    break;
                  case "script":
                    nextResource = ownerDocument.createElement("div");
                    nextResource.innerHTML = "<script><\/script>";
                    nextResource = nextResource.removeChild(
                      nextResource.firstChild
                    );
                    break;
                  case "select":
                    nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", {
                      is: newProps.is
                    }) : ownerDocument.createElement("select");
                    newProps.multiple ? nextResource.multiple = true : newProps.size && (nextResource.size = newProps.size);
                    break;
                  default:
                    nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
                }
            }
            nextResource[internalInstanceKey] = workInProgress2;
            nextResource[internalPropsKey] = newProps;
            a: for (ownerDocument = workInProgress2.child; null !== ownerDocument; ) {
              if (5 === ownerDocument.tag || 6 === ownerDocument.tag)
                nextResource.appendChild(ownerDocument.stateNode);
              else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
                ownerDocument.child.return = ownerDocument;
                ownerDocument = ownerDocument.child;
                continue;
              }
              if (ownerDocument === workInProgress2) break a;
              for (; null === ownerDocument.sibling; ) {
                if (null === ownerDocument.return || ownerDocument.return === workInProgress2)
                  break a;
                ownerDocument = ownerDocument.return;
              }
              ownerDocument.sibling.return = ownerDocument.return;
              ownerDocument = ownerDocument.sibling;
            }
            workInProgress2.stateNode = nextResource;
            a: switch (setInitialProperties(nextResource, type, newProps), type) {
              case "button":
              case "input":
              case "select":
              case "textarea":
                newProps = !!newProps.autoFocus;
                break a;
              case "img":
                newProps = true;
                break a;
              default:
                newProps = false;
            }
            newProps && markUpdate(workInProgress2);
          }
        }
        bubbleProperties(workInProgress2);
        preloadInstanceAndSuspendIfNeeded(
          workInProgress2,
          workInProgress2.type,
          null === current ? null : current.memoizedProps,
          workInProgress2.pendingProps,
          renderLanes2
        );
        return null;
      case 6:
        if (current && null != workInProgress2.stateNode)
          current.memoizedProps !== newProps && markUpdate(workInProgress2);
        else {
          if ("string" !== typeof newProps && null === workInProgress2.stateNode)
            throw Error(formatProdErrorMessage(166));
          current = rootInstanceStackCursor.current;
          if (popHydrationState(workInProgress2)) {
            current = workInProgress2.stateNode;
            renderLanes2 = workInProgress2.memoizedProps;
            newProps = null;
            type = hydrationParentFiber;
            if (null !== type)
              switch (type.tag) {
                case 27:
                case 5:
                  newProps = type.memoizedProps;
              }
            current[internalInstanceKey] = workInProgress2;
            current = current.nodeValue === renderLanes2 || null !== newProps && true === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes2) ? true : false;
            current || throwOnHydrationMismatch(workInProgress2, true);
          } else
            current = getOwnerDocumentFromRootContainer(current).createTextNode(
              newProps
            ), current[internalInstanceKey] = workInProgress2, workInProgress2.stateNode = current;
        }
        bubbleProperties(workInProgress2);
        return null;
      case 31:
        renderLanes2 = workInProgress2.memoizedState;
        if (null === current || null !== current.memoizedState) {
          newProps = popHydrationState(workInProgress2);
          if (null !== renderLanes2) {
            if (null === current) {
              if (!newProps) throw Error(formatProdErrorMessage(318));
              current = workInProgress2.memoizedState;
              current = null !== current ? current.dehydrated : null;
              if (!current) throw Error(formatProdErrorMessage(557));
              current[internalInstanceKey] = workInProgress2;
            } else
              resetHydrationState(), 0 === (workInProgress2.flags & 128) && (workInProgress2.memoizedState = null), workInProgress2.flags |= 4;
            bubbleProperties(workInProgress2);
            current = false;
          } else
            renderLanes2 = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes2), current = true;
          if (!current) {
            if (workInProgress2.flags & 256)
              return popSuspenseHandler(workInProgress2), workInProgress2;
            popSuspenseHandler(workInProgress2);
            return null;
          }
          if (0 !== (workInProgress2.flags & 128))
            throw Error(formatProdErrorMessage(558));
        }
        bubbleProperties(workInProgress2);
        return null;
      case 13:
        newProps = workInProgress2.memoizedState;
        if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
          type = popHydrationState(workInProgress2);
          if (null !== newProps && null !== newProps.dehydrated) {
            if (null === current) {
              if (!type) throw Error(formatProdErrorMessage(318));
              type = workInProgress2.memoizedState;
              type = null !== type ? type.dehydrated : null;
              if (!type) throw Error(formatProdErrorMessage(317));
              type[internalInstanceKey] = workInProgress2;
            } else
              resetHydrationState(), 0 === (workInProgress2.flags & 128) && (workInProgress2.memoizedState = null), workInProgress2.flags |= 4;
            bubbleProperties(workInProgress2);
            type = false;
          } else
            type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = true;
          if (!type) {
            if (workInProgress2.flags & 256)
              return popSuspenseHandler(workInProgress2), workInProgress2;
            popSuspenseHandler(workInProgress2);
            return null;
          }
        }
        popSuspenseHandler(workInProgress2);
        if (0 !== (workInProgress2.flags & 128))
          return workInProgress2.lanes = renderLanes2, workInProgress2;
        renderLanes2 = null !== newProps;
        current = null !== current && null !== current.memoizedState;
        renderLanes2 && (newProps = workInProgress2.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
        renderLanes2 !== current && renderLanes2 && (workInProgress2.child.flags |= 8192);
        scheduleRetryEffect(workInProgress2, workInProgress2.updateQueue);
        bubbleProperties(workInProgress2);
        return null;
      case 4:
        return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress2.stateNode.containerInfo), bubbleProperties(workInProgress2), null;
      case 10:
        return popProvider(workInProgress2.type), bubbleProperties(workInProgress2), null;
      case 19:
        pop(suspenseStackCursor);
        newProps = workInProgress2.memoizedState;
        if (null === newProps) return bubbleProperties(workInProgress2), null;
        type = 0 !== (workInProgress2.flags & 128);
        nextResource = newProps.rendering;
        if (null === nextResource)
          if (type) cutOffTailIfNeeded(newProps, false);
          else {
            if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128))
              for (current = workInProgress2.child; null !== current; ) {
                nextResource = findFirstSuspended(current);
                if (null !== nextResource) {
                  workInProgress2.flags |= 128;
                  cutOffTailIfNeeded(newProps, false);
                  current = nextResource.updateQueue;
                  workInProgress2.updateQueue = current;
                  scheduleRetryEffect(workInProgress2, current);
                  workInProgress2.subtreeFlags = 0;
                  current = renderLanes2;
                  for (renderLanes2 = workInProgress2.child; null !== renderLanes2; )
                    resetWorkInProgress(renderLanes2, current), renderLanes2 = renderLanes2.sibling;
                  push(
                    suspenseStackCursor,
                    suspenseStackCursor.current & 1 | 2
                  );
                  isHydrating && pushTreeFork(workInProgress2, newProps.treeForkCount);
                  return workInProgress2.child;
                }
                current = current.sibling;
              }
            null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress2.flags |= 128, type = true, cutOffTailIfNeeded(newProps, false), workInProgress2.lanes = 4194304);
          }
        else {
          if (!type)
            if (current = findFirstSuspended(nextResource), null !== current) {
              if (workInProgress2.flags |= 128, type = true, current = current.updateQueue, workInProgress2.updateQueue = current, scheduleRetryEffect(workInProgress2, current), cutOffTailIfNeeded(newProps, true), null === newProps.tail && "hidden" === newProps.tailMode && !nextResource.alternate && !isHydrating)
                return bubbleProperties(workInProgress2), null;
            } else
              2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes2 && (workInProgress2.flags |= 128, type = true, cutOffTailIfNeeded(newProps, false), workInProgress2.lanes = 4194304);
          newProps.isBackwards ? (nextResource.sibling = workInProgress2.child, workInProgress2.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress2.child = nextResource, newProps.last = nextResource);
        }
        if (null !== newProps.tail)
          return current = newProps.tail, newProps.rendering = current, newProps.tail = current.sibling, newProps.renderingStartTime = now(), current.sibling = null, renderLanes2 = suspenseStackCursor.current, push(
            suspenseStackCursor,
            type ? renderLanes2 & 1 | 2 : renderLanes2 & 1
          ), isHydrating && pushTreeFork(workInProgress2, newProps.treeForkCount), current;
        bubbleProperties(workInProgress2);
        return null;
      case 22:
      case 23:
        return popSuspenseHandler(workInProgress2), popHiddenContext(), newProps = null !== workInProgress2.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress2.flags |= 8192) : newProps && (workInProgress2.flags |= 8192), newProps ? 0 !== (renderLanes2 & 536870912) && 0 === (workInProgress2.flags & 128) && (bubbleProperties(workInProgress2), workInProgress2.subtreeFlags & 6 && (workInProgress2.flags |= 8192)) : bubbleProperties(workInProgress2), renderLanes2 = workInProgress2.updateQueue, null !== renderLanes2 && scheduleRetryEffect(workInProgress2, renderLanes2.retryQueue), renderLanes2 = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes2 = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress2.memoizedState && null !== workInProgress2.memoizedState.cachePool && (newProps = workInProgress2.memoizedState.cachePool.pool), newProps !== renderLanes2 && (workInProgress2.flags |= 2048), null !== current && pop(resumedCache), null;
      case 24:
        return renderLanes2 = null, null !== current && (renderLanes2 = current.memoizedState.cache), workInProgress2.memoizedState.cache !== renderLanes2 && (workInProgress2.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress2), null;
      case 25:
        return null;
      case 30:
        return null;
    }
    throw Error(formatProdErrorMessage(156, workInProgress2.tag));
  }
  function unwindWork(current, workInProgress2) {
    popTreeContext(workInProgress2);
    switch (workInProgress2.tag) {
      case 1:
        return current = workInProgress2.flags, current & 65536 ? (workInProgress2.flags = current & -65537 | 128, workInProgress2) : null;
      case 3:
        return popProvider(CacheContext), popHostContainer(), current = workInProgress2.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress2.flags = current & -65537 | 128, workInProgress2) : null;
      case 26:
      case 27:
      case 5:
        return popHostContext(workInProgress2), null;
      case 31:
        if (null !== workInProgress2.memoizedState) {
          popSuspenseHandler(workInProgress2);
          if (null === workInProgress2.alternate)
            throw Error(formatProdErrorMessage(340));
          resetHydrationState();
        }
        current = workInProgress2.flags;
        return current & 65536 ? (workInProgress2.flags = current & -65537 | 128, workInProgress2) : null;
      case 13:
        popSuspenseHandler(workInProgress2);
        current = workInProgress2.memoizedState;
        if (null !== current && null !== current.dehydrated) {
          if (null === workInProgress2.alternate)
            throw Error(formatProdErrorMessage(340));
          resetHydrationState();
        }
        current = workInProgress2.flags;
        return current & 65536 ? (workInProgress2.flags = current & -65537 | 128, workInProgress2) : null;
      case 19:
        return pop(suspenseStackCursor), null;
      case 4:
        return popHostContainer(), null;
      case 10:
        return popProvider(workInProgress2.type), null;
      case 22:
      case 23:
        return popSuspenseHandler(workInProgress2), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress2.flags, current & 65536 ? (workInProgress2.flags = current & -65537 | 128, workInProgress2) : null;
      case 24:
        return popProvider(CacheContext), null;
      case 25:
        return null;
      default:
        return null;
    }
  }
  function unwindInterruptedWork(current, interruptedWork) {
    popTreeContext(interruptedWork);
    switch (interruptedWork.tag) {
      case 3:
        popProvider(CacheContext);
        popHostContainer();
        break;
      case 26:
      case 27:
      case 5:
        popHostContext(interruptedWork);
        break;
      case 4:
        popHostContainer();
        break;
      case 31:
        null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
        break;
      case 13:
        popSuspenseHandler(interruptedWork);
        break;
      case 19:
        pop(suspenseStackCursor);
        break;
      case 10:
        popProvider(interruptedWork.type);
        break;
      case 22:
      case 23:
        popSuspenseHandler(interruptedWork);
        popHiddenContext();
        null !== current && pop(resumedCache);
        break;
      case 24:
        popProvider(CacheContext);
    }
  }
  function commitHookEffectListMount(flags, finishedWork) {
    try {
      var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
      if (null !== lastEffect) {
        var firstEffect = lastEffect.next;
        updateQueue = firstEffect;
        do {
          if ((updateQueue.tag & flags) === flags) {
            lastEffect = void 0;
            var create = updateQueue.create, inst = updateQueue.inst;
            lastEffect = create();
            inst.destroy = lastEffect;
          }
          updateQueue = updateQueue.next;
        } while (updateQueue !== firstEffect);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
  function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
    try {
      var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
      if (null !== lastEffect) {
        var firstEffect = lastEffect.next;
        updateQueue = firstEffect;
        do {
          if ((updateQueue.tag & flags) === flags) {
            var inst = updateQueue.inst, destroy = inst.destroy;
            if (void 0 !== destroy) {
              inst.destroy = void 0;
              lastEffect = finishedWork;
              var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
              try {
                destroy_();
              } catch (error) {
                captureCommitPhaseError(
                  lastEffect,
                  nearestMountedAncestor,
                  error
                );
              }
            }
          }
          updateQueue = updateQueue.next;
        } while (updateQueue !== firstEffect);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
  function commitClassCallbacks(finishedWork) {
    var updateQueue = finishedWork.updateQueue;
    if (null !== updateQueue) {
      var instance = finishedWork.stateNode;
      try {
        commitCallbacks(updateQueue, instance);
      } catch (error) {
        captureCommitPhaseError(finishedWork, finishedWork.return, error);
      }
    }
  }
  function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
    instance.props = resolveClassComponentProps(
      current.type,
      current.memoizedProps
    );
    instance.state = current.memoizedState;
    try {
      instance.componentWillUnmount();
    } catch (error) {
      captureCommitPhaseError(current, nearestMountedAncestor, error);
    }
  }
  function safelyAttachRef(current, nearestMountedAncestor) {
    try {
      var ref = current.ref;
      if (null !== ref) {
        switch (current.tag) {
          case 26:
          case 27:
          case 5:
            var instanceToUse = current.stateNode;
            break;
          case 30:
            instanceToUse = current.stateNode;
            break;
          default:
            instanceToUse = current.stateNode;
        }
        "function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
      }
    } catch (error) {
      captureCommitPhaseError(current, nearestMountedAncestor, error);
    }
  }
  function safelyDetachRef(current, nearestMountedAncestor) {
    var ref = current.ref, refCleanup = current.refCleanup;
    if (null !== ref)
      if ("function" === typeof refCleanup)
        try {
          refCleanup();
        } catch (error) {
          captureCommitPhaseError(current, nearestMountedAncestor, error);
        } finally {
          current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
        }
      else if ("function" === typeof ref)
        try {
          ref(null);
        } catch (error$140) {
          captureCommitPhaseError(current, nearestMountedAncestor, error$140);
        }
      else ref.current = null;
  }
  function commitHostMount(finishedWork) {
    var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
    try {
      a: switch (type) {
        case "button":
        case "input":
        case "select":
        case "textarea":
          props.autoFocus && instance.focus();
          break a;
        case "img":
          props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
  function commitHostUpdate(finishedWork, newProps, oldProps) {
    try {
      var domElement = finishedWork.stateNode;
      updateProperties(domElement, finishedWork.type, oldProps, newProps);
      domElement[internalPropsKey] = newProps;
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
  function isHostParent(fiber) {
    return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
  }
  function getHostSibling(fiber) {
    a: for (; ; ) {
      for (; null === fiber.sibling; ) {
        if (null === fiber.return || isHostParent(fiber.return)) return null;
        fiber = fiber.return;
      }
      fiber.sibling.return = fiber.return;
      for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag; ) {
        if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
        if (fiber.flags & 2) continue a;
        if (null === fiber.child || 4 === fiber.tag) continue a;
        else fiber.child.return = fiber, fiber = fiber.child;
      }
      if (!(fiber.flags & 2)) return fiber.stateNode;
    }
  }
  function insertOrAppendPlacementNodeIntoContainer(node, before, parent) {
    var tag = node.tag;
    if (5 === tag || 6 === tag)
      node = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(node, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(node), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1));
    else if (4 !== tag && (27 === tag && isSingletonScope(node.type) && (parent = node.stateNode, before = null), node = node.child, null !== node))
      for (insertOrAppendPlacementNodeIntoContainer(node, before, parent), node = node.sibling; null !== node; )
        insertOrAppendPlacementNodeIntoContainer(node, before, parent), node = node.sibling;
  }
  function insertOrAppendPlacementNode(node, before, parent) {
    var tag = node.tag;
    if (5 === tag || 6 === tag)
      node = node.stateNode, before ? parent.insertBefore(node, before) : parent.appendChild(node);
    else if (4 !== tag && (27 === tag && isSingletonScope(node.type) && (parent = node.stateNode), node = node.child, null !== node))
      for (insertOrAppendPlacementNode(node, before, parent), node = node.sibling; null !== node; )
        insertOrAppendPlacementNode(node, before, parent), node = node.sibling;
  }
  function commitHostSingletonAcquisition(finishedWork) {
    var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
    try {
      for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length; )
        singleton.removeAttributeNode(attributes[0]);
      setInitialProperties(singleton, type, props);
      singleton[internalInstanceKey] = finishedWork;
      singleton[internalPropsKey] = props;
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
  var offscreenSubtreeIsHidden = false, offscreenSubtreeWasHidden = false, needsFormReset = false, PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set, nextEffect = null;
  function commitBeforeMutationEffects(root2, firstChild) {
    root2 = root2.containerInfo;
    eventsEnabled = _enabled;
    root2 = getActiveElementDeep(root2);
    if (hasSelectionCapabilities(root2)) {
      if ("selectionStart" in root2)
        var JSCompiler_temp = {
          start: root2.selectionStart,
          end: root2.selectionEnd
        };
      else
        a: {
          JSCompiler_temp = (JSCompiler_temp = root2.ownerDocument) && JSCompiler_temp.defaultView || window;
          var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
          if (selection && 0 !== selection.rangeCount) {
            JSCompiler_temp = selection.anchorNode;
            var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
            selection = selection.focusOffset;
            try {
              JSCompiler_temp.nodeType, focusNode.nodeType;
            } catch (e$20) {
              JSCompiler_temp = null;
              break a;
            }
            var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root2, parentNode = null;
            b: for (; ; ) {
              for (var next; ; ) {
                node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
                node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
                3 === node.nodeType && (length += node.nodeValue.length);
                if (null === (next = node.firstChild)) break;
                parentNode = node;
                node = next;
              }
              for (; ; ) {
                if (node === root2) break b;
                parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
                parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
                if (null !== (next = node.nextSibling)) break;
                node = parentNode;
                parentNode = node.parentNode;
              }
              node = next;
            }
            JSCompiler_temp = -1 === start || -1 === end ? null : { start, end };
          } else JSCompiler_temp = null;
        }
      JSCompiler_temp = JSCompiler_temp || { start: 0, end: 0 };
    } else JSCompiler_temp = null;
    selectionInformation = { focusedElem: root2, selectionRange: JSCompiler_temp };
    _enabled = false;
    for (nextEffect = firstChild; null !== nextEffect; )
      if (firstChild = nextEffect, root2 = firstChild.child, 0 !== (firstChild.subtreeFlags & 1028) && null !== root2)
        root2.return = firstChild, nextEffect = root2;
      else
        for (; null !== nextEffect; ) {
          firstChild = nextEffect;
          focusNode = firstChild.alternate;
          root2 = firstChild.flags;
          switch (firstChild.tag) {
            case 0:
              if (0 !== (root2 & 4) && (root2 = firstChild.updateQueue, root2 = null !== root2 ? root2.events : null, null !== root2))
                for (JSCompiler_temp = 0; JSCompiler_temp < root2.length; JSCompiler_temp++)
                  anchorOffset = root2[JSCompiler_temp], anchorOffset.ref.impl = anchorOffset.nextImpl;
              break;
            case 11:
            case 15:
              break;
            case 1:
              if (0 !== (root2 & 1024) && null !== focusNode) {
                root2 = void 0;
                JSCompiler_temp = firstChild;
                anchorOffset = focusNode.memoizedProps;
                focusNode = focusNode.memoizedState;
                selection = JSCompiler_temp.stateNode;
                try {
                  var resolvedPrevProps = resolveClassComponentProps(
                    JSCompiler_temp.type,
                    anchorOffset
                  );
                  root2 = selection.getSnapshotBeforeUpdate(
                    resolvedPrevProps,
                    focusNode
                  );
                  selection.__reactInternalSnapshotBeforeUpdate = root2;
                } catch (error) {
                  captureCommitPhaseError(
                    JSCompiler_temp,
                    JSCompiler_temp.return,
                    error
                  );
                }
              }
              break;
            case 3:
              if (0 !== (root2 & 1024)) {
                if (root2 = firstChild.stateNode.containerInfo, JSCompiler_temp = root2.nodeType, 9 === JSCompiler_temp)
                  clearContainerSparingly(root2);
                else if (1 === JSCompiler_temp)
                  switch (root2.nodeName) {
                    case "HEAD":
                    case "HTML":
                    case "BODY":
                      clearContainerSparingly(root2);
                      break;
                    default:
                      root2.textContent = "";
                  }
              }
              break;
            case 5:
            case 26:
            case 27:
            case 6:
            case 4:
            case 17:
              break;
            default:
              if (0 !== (root2 & 1024)) throw Error(formatProdErrorMessage(163));
          }
          root2 = firstChild.sibling;
          if (null !== root2) {
            root2.return = firstChild.return;
            nextEffect = root2;
            break;
          }
          nextEffect = firstChild.return;
        }
  }
  function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
    var flags = finishedWork.flags;
    switch (finishedWork.tag) {
      case 0:
      case 11:
      case 15:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        flags & 4 && commitHookEffectListMount(5, finishedWork);
        break;
      case 1:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        if (flags & 4)
          if (finishedRoot = finishedWork.stateNode, null === current)
            try {
              finishedRoot.componentDidMount();
            } catch (error) {
              captureCommitPhaseError(finishedWork, finishedWork.return, error);
            }
          else {
            var prevProps = resolveClassComponentProps(
              finishedWork.type,
              current.memoizedProps
            );
            current = current.memoizedState;
            try {
              finishedRoot.componentDidUpdate(
                prevProps,
                current,
                finishedRoot.__reactInternalSnapshotBeforeUpdate
              );
            } catch (error$139) {
              captureCommitPhaseError(
                finishedWork,
                finishedWork.return,
                error$139
              );
            }
          }
        flags & 64 && commitClassCallbacks(finishedWork);
        flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
        break;
      case 3:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
          current = null;
          if (null !== finishedWork.child)
            switch (finishedWork.child.tag) {
              case 27:
              case 5:
                current = finishedWork.child.stateNode;
                break;
              case 1:
                current = finishedWork.child.stateNode;
            }
          try {
            commitCallbacks(finishedRoot, current);
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        }
        break;
      case 27:
        null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
      case 26:
      case 5:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        null === current && flags & 4 && commitHostMount(finishedWork);
        flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
        break;
      case 12:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        break;
      case 31:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
        break;
      case 13:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
        flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
        flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(
          null,
          finishedWork
        ), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
        break;
      case 22:
        flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
        if (!flags) {
          current = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
          prevProps = offscreenSubtreeIsHidden;
          var prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden;
          offscreenSubtreeIsHidden = flags;
          (offscreenSubtreeWasHidden = current) && !prevOffscreenSubtreeWasHidden ? recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            0 !== (finishedWork.subtreeFlags & 8772)
          ) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
          offscreenSubtreeIsHidden = prevProps;
          offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
        }
        break;
      case 30:
        break;
      default:
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
    }
  }
  function detachFiberAfterEffects(fiber) {
    var alternate = fiber.alternate;
    null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
    fiber.child = null;
    fiber.deletions = null;
    fiber.sibling = null;
    5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
    fiber.stateNode = null;
    fiber.return = null;
    fiber.dependencies = null;
    fiber.memoizedProps = null;
    fiber.memoizedState = null;
    fiber.pendingProps = null;
    fiber.stateNode = null;
    fiber.updateQueue = null;
  }
  var hostParent = null, hostParentIsContainer = false;
  function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
    for (parent = parent.child; null !== parent; )
      commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
  }
  function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
    if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount)
      try {
        injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
      } catch (err) {
      }
    switch (deletedFiber.tag) {
      case 26:
        offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
        break;
      case 27:
        offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
        var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
        isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = false);
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        releaseSingletonInstance(deletedFiber.stateNode);
        hostParent = prevHostParent;
        hostParentIsContainer = prevHostParentIsContainer;
        break;
      case 5:
        offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
      case 6:
        prevHostParent = hostParent;
        prevHostParentIsContainer = hostParentIsContainer;
        hostParent = null;
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        hostParent = prevHostParent;
        hostParentIsContainer = prevHostParentIsContainer;
        if (null !== hostParent)
          if (hostParentIsContainer)
            try {
              (9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode);
            } catch (error) {
              captureCommitPhaseError(
                deletedFiber,
                nearestMountedAncestor,
                error
              );
            }
          else
            try {
              hostParent.removeChild(deletedFiber.stateNode);
            } catch (error) {
              captureCommitPhaseError(
                deletedFiber,
                nearestMountedAncestor,
                error
              );
            }
        break;
      case 18:
        null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(
          9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot,
          deletedFiber.stateNode
        ), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
        break;
      case 4:
        prevHostParent = hostParent;
        prevHostParentIsContainer = hostParentIsContainer;
        hostParent = deletedFiber.stateNode.containerInfo;
        hostParentIsContainer = true;
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        hostParent = prevHostParent;
        hostParentIsContainer = prevHostParentIsContainer;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
        offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        break;
      case 1:
        offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(
          deletedFiber,
          nearestMountedAncestor,
          prevHostParent
        ));
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        break;
      case 21:
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        break;
      case 22:
        offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
        offscreenSubtreeWasHidden = prevHostParent;
        break;
      default:
        recursivelyTraverseDeletionEffects(
          finishedRoot,
          nearestMountedAncestor,
          deletedFiber
        );
    }
  }
  function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
    if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
      finishedRoot = finishedRoot.dehydrated;
      try {
        retryIfBlockedOn(finishedRoot);
      } catch (error) {
        captureCommitPhaseError(finishedWork, finishedWork.return, error);
      }
    }
  }
  function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
    if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot))))
      try {
        retryIfBlockedOn(finishedRoot);
      } catch (error) {
        captureCommitPhaseError(finishedWork, finishedWork.return, error);
      }
  }
  function getRetryCache(finishedWork) {
    switch (finishedWork.tag) {
      case 31:
      case 13:
      case 19:
        var retryCache = finishedWork.stateNode;
        null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
        return retryCache;
      case 22:
        return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
      default:
        throw Error(formatProdErrorMessage(435, finishedWork.tag));
    }
  }
  function attachSuspenseRetryListeners(finishedWork, wakeables) {
    var retryCache = getRetryCache(finishedWork);
    wakeables.forEach(function(wakeable) {
      if (!retryCache.has(wakeable)) {
        retryCache.add(wakeable);
        var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
        wakeable.then(retry, retry);
      }
    });
  }
  function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber) {
    var deletions = parentFiber.deletions;
    if (null !== deletions)
      for (var i = 0; i < deletions.length; i++) {
        var childToDelete = deletions[i], root2 = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
        a: for (; null !== parent; ) {
          switch (parent.tag) {
            case 27:
              if (isSingletonScope(parent.type)) {
                hostParent = parent.stateNode;
                hostParentIsContainer = false;
                break a;
              }
              break;
            case 5:
              hostParent = parent.stateNode;
              hostParentIsContainer = false;
              break a;
            case 3:
            case 4:
              hostParent = parent.stateNode.containerInfo;
              hostParentIsContainer = true;
              break a;
          }
          parent = parent.return;
        }
        if (null === hostParent) throw Error(formatProdErrorMessage(160));
        commitDeletionEffectsOnFiber(root2, returnFiber, childToDelete);
        hostParent = null;
        hostParentIsContainer = false;
        root2 = childToDelete.alternate;
        null !== root2 && (root2.return = null);
        childToDelete.return = null;
      }
    if (parentFiber.subtreeFlags & 13886)
      for (parentFiber = parentFiber.child; null !== parentFiber; )
        commitMutationEffectsOnFiber(parentFiber, root$jscomp$0), parentFiber = parentFiber.sibling;
  }
  var currentHoistableRoot = null;
  function commitMutationEffectsOnFiber(finishedWork, root2) {
    var current = finishedWork.alternate, flags = finishedWork.flags;
    switch (finishedWork.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
        break;
      case 1:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
        flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (flags = finishedWork.callbacks, null !== flags && (current = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === current ? flags : current.concat(flags))));
        break;
      case 26:
        var hoistableRoot = currentHoistableRoot;
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
        if (flags & 4) {
          var currentResource = null !== current ? current.memoizedState : null;
          flags = finishedWork.memoizedState;
          if (null === current)
            if (null === flags)
              if (null === finishedWork.stateNode) {
                a: {
                  flags = finishedWork.type;
                  current = finishedWork.memoizedProps;
                  hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
                  b: switch (flags) {
                    case "title":
                      currentResource = hoistableRoot.getElementsByTagName("title")[0];
                      if (!currentResource || currentResource[internalHoistableMarker] || currentResource[internalInstanceKey] || "http://www.w3.org/2000/svg" === currentResource.namespaceURI || currentResource.hasAttribute("itemprop"))
                        currentResource = hoistableRoot.createElement(flags), hoistableRoot.head.insertBefore(
                          currentResource,
                          hoistableRoot.querySelector("head > title")
                        );
                      setInitialProperties(currentResource, flags, current);
                      currentResource[internalInstanceKey] = finishedWork;
                      markNodeAsHoistable(currentResource);
                      flags = currentResource;
                      break a;
                    case "link":
                      var maybeNodes = getHydratableHoistableCache(
                        "link",
                        "href",
                        hoistableRoot
                      ).get(flags + (current.href || ""));
                      if (maybeNodes) {
                        for (var i = 0; i < maybeNodes.length; i++)
                          if (currentResource = maybeNodes[i], currentResource.getAttribute("href") === (null == current.href || "" === current.href ? null : current.href) && currentResource.getAttribute("rel") === (null == current.rel ? null : current.rel) && currentResource.getAttribute("title") === (null == current.title ? null : current.title) && currentResource.getAttribute("crossorigin") === (null == current.crossOrigin ? null : current.crossOrigin)) {
                            maybeNodes.splice(i, 1);
                            break b;
                          }
                      }
                      currentResource = hoistableRoot.createElement(flags);
                      setInitialProperties(currentResource, flags, current);
                      hoistableRoot.head.appendChild(currentResource);
                      break;
                    case "meta":
                      if (maybeNodes = getHydratableHoistableCache(
                        "meta",
                        "content",
                        hoistableRoot
                      ).get(flags + (current.content || ""))) {
                        for (i = 0; i < maybeNodes.length; i++)
                          if (currentResource = maybeNodes[i], currentResource.getAttribute("content") === (null == current.content ? null : "" + current.content) && currentResource.getAttribute("name") === (null == current.name ? null : current.name) && currentResource.getAttribute("property") === (null == current.property ? null : current.property) && currentResource.getAttribute("http-equiv") === (null == current.httpEquiv ? null : current.httpEquiv) && currentResource.getAttribute("charset") === (null == current.charSet ? null : current.charSet)) {
                            maybeNodes.splice(i, 1);
                            break b;
                          }
                      }
                      currentResource = hoistableRoot.createElement(flags);
                      setInitialProperties(currentResource, flags, current);
                      hoistableRoot.head.appendChild(currentResource);
                      break;
                    default:
                      throw Error(formatProdErrorMessage(468, flags));
                  }
                  currentResource[internalInstanceKey] = finishedWork;
                  markNodeAsHoistable(currentResource);
                  flags = currentResource;
                }
                finishedWork.stateNode = flags;
              } else
                mountHoistable(
                  hoistableRoot,
                  finishedWork.type,
                  finishedWork.stateNode
                );
            else
              finishedWork.stateNode = acquireResource(
                hoistableRoot,
                flags,
                finishedWork.memoizedProps
              );
          else
            currentResource !== flags ? (null === currentResource ? null !== current.stateNode && (current = current.stateNode, current.parentNode.removeChild(current)) : currentResource.count--, null === flags ? mountHoistable(
              hoistableRoot,
              finishedWork.type,
              finishedWork.stateNode
            ) : acquireResource(
              hoistableRoot,
              flags,
              finishedWork.memoizedProps
            )) : null === flags && null !== finishedWork.stateNode && commitHostUpdate(
              finishedWork,
              finishedWork.memoizedProps,
              current.memoizedProps
            );
        }
        break;
      case 27:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
        null !== current && flags & 4 && commitHostUpdate(
          finishedWork,
          finishedWork.memoizedProps,
          current.memoizedProps
        );
        break;
      case 5:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
        if (finishedWork.flags & 32) {
          hoistableRoot = finishedWork.stateNode;
          try {
            setTextContent(hoistableRoot, "");
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        }
        flags & 4 && null != finishedWork.stateNode && (hoistableRoot = finishedWork.memoizedProps, commitHostUpdate(
          finishedWork,
          hoistableRoot,
          null !== current ? current.memoizedProps : hoistableRoot
        ));
        flags & 1024 && (needsFormReset = true);
        break;
      case 6:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        if (flags & 4) {
          if (null === finishedWork.stateNode)
            throw Error(formatProdErrorMessage(162));
          flags = finishedWork.memoizedProps;
          current = finishedWork.stateNode;
          try {
            current.nodeValue = flags;
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        }
        break;
      case 3:
        tagCaches = null;
        hoistableRoot = currentHoistableRoot;
        currentHoistableRoot = getHoistableRoot(root2.containerInfo);
        recursivelyTraverseMutationEffects(root2, finishedWork);
        currentHoistableRoot = hoistableRoot;
        commitReconciliationEffects(finishedWork);
        if (flags & 4 && null !== current && current.memoizedState.isDehydrated)
          try {
            retryIfBlockedOn(root2.containerInfo);
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        needsFormReset && (needsFormReset = false, recursivelyResetForms(finishedWork));
        break;
      case 4:
        flags = currentHoistableRoot;
        currentHoistableRoot = getHoistableRoot(
          finishedWork.stateNode.containerInfo
        );
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        currentHoistableRoot = flags;
        break;
      case 12:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        break;
      case 31:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 4 && (flags = finishedWork.updateQueue, null !== flags && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, flags)));
        break;
      case 13:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
        flags & 4 && (flags = finishedWork.updateQueue, null !== flags && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, flags)));
        break;
      case 22:
        hoistableRoot = null !== finishedWork.memoizedState;
        var wasHidden = null !== current && null !== current.memoizedState, prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden;
        offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || hoistableRoot;
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || wasHidden;
        recursivelyTraverseMutationEffects(root2, finishedWork);
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
        offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
        commitReconciliationEffects(finishedWork);
        if (flags & 8192)
          a: for (root2 = finishedWork.stateNode, root2._visibility = hoistableRoot ? root2._visibility & -2 : root2._visibility | 1, hoistableRoot && (null === current || wasHidden || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || recursivelyTraverseDisappearLayoutEffects(finishedWork)), current = null, root2 = finishedWork; ; ) {
            if (5 === root2.tag || 26 === root2.tag) {
              if (null === current) {
                wasHidden = current = root2;
                try {
                  if (currentResource = wasHidden.stateNode, hoistableRoot)
                    maybeNodes = currentResource.style, "function" === typeof maybeNodes.setProperty ? maybeNodes.setProperty("display", "none", "important") : maybeNodes.display = "none";
                  else {
                    i = wasHidden.stateNode;
                    var styleProp = wasHidden.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
                    i.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
                  }
                } catch (error) {
                  captureCommitPhaseError(wasHidden, wasHidden.return, error);
                }
              }
            } else if (6 === root2.tag) {
              if (null === current) {
                wasHidden = root2;
                try {
                  wasHidden.stateNode.nodeValue = hoistableRoot ? "" : wasHidden.memoizedProps;
                } catch (error) {
                  captureCommitPhaseError(wasHidden, wasHidden.return, error);
                }
              }
            } else if (18 === root2.tag) {
              if (null === current) {
                wasHidden = root2;
                try {
                  var instance = wasHidden.stateNode;
                  hoistableRoot ? hideOrUnhideDehydratedBoundary(instance, true) : hideOrUnhideDehydratedBoundary(wasHidden.stateNode, false);
                } catch (error) {
                  captureCommitPhaseError(wasHidden, wasHidden.return, error);
                }
              }
            } else if ((22 !== root2.tag && 23 !== root2.tag || null === root2.memoizedState || root2 === finishedWork) && null !== root2.child) {
              root2.child.return = root2;
              root2 = root2.child;
              continue;
            }
            if (root2 === finishedWork) break a;
            for (; null === root2.sibling; ) {
              if (null === root2.return || root2.return === finishedWork) break a;
              current === root2 && (current = null);
              root2 = root2.return;
            }
            current === root2 && (current = null);
            root2.sibling.return = root2.return;
            root2 = root2.sibling;
          }
        flags & 4 && (flags = finishedWork.updateQueue, null !== flags && (current = flags.retryQueue, null !== current && (flags.retryQueue = null, attachSuspenseRetryListeners(finishedWork, current))));
        break;
      case 19:
        recursivelyTraverseMutationEffects(root2, finishedWork);
        commitReconciliationEffects(finishedWork);
        flags & 4 && (flags = finishedWork.updateQueue, null !== flags && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, flags)));
        break;
      case 30:
        break;
      case 21:
        break;
      default:
        recursivelyTraverseMutationEffects(root2, finishedWork), commitReconciliationEffects(finishedWork);
    }
  }
  function commitReconciliationEffects(finishedWork) {
    var flags = finishedWork.flags;
    if (flags & 2) {
      try {
        for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber; ) {
          if (isHostParent(parentFiber)) {
            hostParentFiber = parentFiber;
            break;
          }
          parentFiber = parentFiber.return;
        }
        if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
        switch (hostParentFiber.tag) {
          case 27:
            var parent = hostParentFiber.stateNode, before = getHostSibling(finishedWork);
            insertOrAppendPlacementNode(finishedWork, before, parent);
            break;
          case 5:
            var parent$141 = hostParentFiber.stateNode;
            hostParentFiber.flags & 32 && (setTextContent(parent$141, ""), hostParentFiber.flags &= -33);
            var before$142 = getHostSibling(finishedWork);
            insertOrAppendPlacementNode(finishedWork, before$142, parent$141);
            break;
          case 3:
          case 4:
            var parent$143 = hostParentFiber.stateNode.containerInfo, before$144 = getHostSibling(finishedWork);
            insertOrAppendPlacementNodeIntoContainer(
              finishedWork,
              before$144,
              parent$143
            );
            break;
          default:
            throw Error(formatProdErrorMessage(161));
        }
      } catch (error) {
        captureCommitPhaseError(finishedWork, finishedWork.return, error);
      }
      finishedWork.flags &= -3;
    }
    flags & 4096 && (finishedWork.flags &= -4097);
  }
  function recursivelyResetForms(parentFiber) {
    if (parentFiber.subtreeFlags & 1024)
      for (parentFiber = parentFiber.child; null !== parentFiber; ) {
        var fiber = parentFiber;
        recursivelyResetForms(fiber);
        5 === fiber.tag && fiber.flags & 1024 && fiber.stateNode.reset();
        parentFiber = parentFiber.sibling;
      }
  }
  function recursivelyTraverseLayoutEffects(root2, parentFiber) {
    if (parentFiber.subtreeFlags & 8772)
      for (parentFiber = parentFiber.child; null !== parentFiber; )
        commitLayoutEffectOnFiber(root2, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
  }
  function recursivelyTraverseDisappearLayoutEffects(parentFiber) {
    for (parentFiber = parentFiber.child; null !== parentFiber; ) {
      var finishedWork = parentFiber;
      switch (finishedWork.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
          recursivelyTraverseDisappearLayoutEffects(finishedWork);
          break;
        case 1:
          safelyDetachRef(finishedWork, finishedWork.return);
          var instance = finishedWork.stateNode;
          "function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(
            finishedWork,
            finishedWork.return,
            instance
          );
          recursivelyTraverseDisappearLayoutEffects(finishedWork);
          break;
        case 27:
          releaseSingletonInstance(finishedWork.stateNode);
        case 26:
        case 5:
          safelyDetachRef(finishedWork, finishedWork.return);
          recursivelyTraverseDisappearLayoutEffects(finishedWork);
          break;
        case 22:
          null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork);
          break;
        case 30:
          recursivelyTraverseDisappearLayoutEffects(finishedWork);
          break;
        default:
          recursivelyTraverseDisappearLayoutEffects(finishedWork);
      }
      parentFiber = parentFiber.sibling;
    }
  }
  function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, includeWorkInProgressEffects) {
    includeWorkInProgressEffects = includeWorkInProgressEffects && 0 !== (parentFiber.subtreeFlags & 8772);
    for (parentFiber = parentFiber.child; null !== parentFiber; ) {
      var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
      switch (finishedWork.tag) {
        case 0:
        case 11:
        case 15:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          commitHookEffectListMount(4, finishedWork);
          break;
        case 1:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          current = finishedWork;
          finishedRoot = current.stateNode;
          if ("function" === typeof finishedRoot.componentDidMount)
            try {
              finishedRoot.componentDidMount();
            } catch (error) {
              captureCommitPhaseError(current, current.return, error);
            }
          current = finishedWork;
          finishedRoot = current.updateQueue;
          if (null !== finishedRoot) {
            var instance = current.stateNode;
            try {
              var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
              if (null !== hiddenCallbacks)
                for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++)
                  callCallback(hiddenCallbacks[finishedRoot], instance);
            } catch (error) {
              captureCommitPhaseError(current, current.return, error);
            }
          }
          includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
          safelyAttachRef(finishedWork, finishedWork.return);
          break;
        case 27:
          commitHostSingletonAcquisition(finishedWork);
        case 26:
        case 5:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
          safelyAttachRef(finishedWork, finishedWork.return);
          break;
        case 12:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          break;
        case 31:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
          break;
        case 13:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
          break;
        case 22:
          null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
          safelyAttachRef(finishedWork, finishedWork.return);
          break;
        case 30:
          break;
        default:
          recursivelyTraverseReappearLayoutEffects(
            finishedRoot,
            finishedWork,
            includeWorkInProgressEffects
          );
      }
      parentFiber = parentFiber.sibling;
    }
  }
  function commitOffscreenPassiveMountEffects(current, finishedWork) {
    var previousCache = null;
    null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
    current = null;
    null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
    current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
  }
  function commitCachePassiveMountEffect(current, finishedWork) {
    current = null;
    null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
    finishedWork = finishedWork.memoizedState.cache;
    finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
  }
  function recursivelyTraversePassiveMountEffects(root2, parentFiber, committedLanes, committedTransitions) {
    if (parentFiber.subtreeFlags & 10256)
      for (parentFiber = parentFiber.child; null !== parentFiber; )
        commitPassiveMountOnFiber(
          root2,
          parentFiber,
          committedLanes,
          committedTransitions
        ), parentFiber = parentFiber.sibling;
  }
  function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
    var flags = finishedWork.flags;
    switch (finishedWork.tag) {
      case 0:
      case 11:
      case 15:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        flags & 2048 && commitHookEffectListMount(9, finishedWork);
        break;
      case 1:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        break;
      case 3:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        flags & 2048 && (finishedRoot = null, null !== finishedWork.alternate && (finishedRoot = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== finishedRoot && (finishedWork.refCount++, null != finishedRoot && releaseCache(finishedRoot)));
        break;
      case 12:
        if (flags & 2048) {
          recursivelyTraversePassiveMountEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions
          );
          finishedRoot = finishedWork.stateNode;
          try {
            var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
            "function" === typeof onPostCommit && onPostCommit(
              id,
              null === finishedWork.alternate ? "mount" : "update",
              finishedRoot.passiveEffectDuration,
              -0
            );
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        } else
          recursivelyTraversePassiveMountEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions
          );
        break;
      case 31:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        break;
      case 13:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        break;
      case 23:
        break;
      case 22:
        _finishedWork$memoize2 = finishedWork.stateNode;
        id = finishedWork.alternate;
        null !== finishedWork.memoizedState ? _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        ) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        ) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions,
          0 !== (finishedWork.subtreeFlags & 10256) || false
        ));
        flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
        break;
      case 24:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
        flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
        break;
      default:
        recursivelyTraversePassiveMountEffects(
          finishedRoot,
          finishedWork,
          committedLanes,
          committedTransitions
        );
    }
  }
  function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
    includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || false);
    for (parentFiber = parentFiber.child; null !== parentFiber; ) {
      var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
      switch (finishedWork.tag) {
        case 0:
        case 11:
        case 15:
          recursivelyTraverseReconnectPassiveEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions,
            includeWorkInProgressEffects
          );
          commitHookEffectListMount(8, finishedWork);
          break;
        case 23:
          break;
        case 22:
          var instance = finishedWork.stateNode;
          null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions,
            includeWorkInProgressEffects
          ) : recursivelyTraverseAtomicPassiveEffects(
            finishedRoot,
            finishedWork
          ) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions,
            includeWorkInProgressEffects
          ));
          includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(
            finishedWork.alternate,
            finishedWork
          );
          break;
        case 24:
          recursivelyTraverseReconnectPassiveEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions,
            includeWorkInProgressEffects
          );
          includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
          break;
        default:
          recursivelyTraverseReconnectPassiveEffects(
            finishedRoot,
            finishedWork,
            committedLanes,
            committedTransitions,
            includeWorkInProgressEffects
          );
      }
      parentFiber = parentFiber.sibling;
    }
  }
  function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
    if (parentFiber.subtreeFlags & 10256)
      for (parentFiber = parentFiber.child; null !== parentFiber; ) {
        var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
        switch (finishedWork.tag) {
          case 22:
            recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
            flags & 2048 && commitOffscreenPassiveMountEffects(
              finishedWork.alternate,
              finishedWork
            );
            break;
          case 24:
            recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
            flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
            break;
          default:
            recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
        }
        parentFiber = parentFiber.sibling;
      }
  }
  var suspenseyCommitFlag = 8192;
  function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
    if (parentFiber.subtreeFlags & suspenseyCommitFlag)
      for (parentFiber = parentFiber.child; null !== parentFiber; )
        accumulateSuspenseyCommitOnFiber(
          parentFiber,
          committedLanes,
          suspendedState
        ), parentFiber = parentFiber.sibling;
  }
  function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
    switch (fiber.tag) {
      case 26:
        recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        );
        fiber.flags & suspenseyCommitFlag && null !== fiber.memoizedState && suspendResource(
          suspendedState,
          currentHoistableRoot,
          fiber.memoizedState,
          fiber.memoizedProps
        );
        break;
      case 5:
        recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        );
        break;
      case 3:
      case 4:
        var previousHoistableRoot = currentHoistableRoot;
        currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
        recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        );
        currentHoistableRoot = previousHoistableRoot;
        break;
      case 22:
        null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        ), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        ));
        break;
      default:
        recursivelyAccumulateSuspenseyCommit(
          fiber,
          committedLanes,
          suspendedState
        );
    }
  }
  function detachAlternateSiblings(parentFiber) {
    var previousFiber = parentFiber.alternate;
    if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
      previousFiber.child = null;
      do
        previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
      while (null !== parentFiber);
    }
  }
  function recursivelyTraversePassiveUnmountEffects(parentFiber) {
    var deletions = parentFiber.deletions;
    if (0 !== (parentFiber.flags & 16)) {
      if (null !== deletions)
        for (var i = 0; i < deletions.length; i++) {
          var childToDelete = deletions[i];
          nextEffect = childToDelete;
          commitPassiveUnmountEffectsInsideOfDeletedTree_begin(
            childToDelete,
            parentFiber
          );
        }
      detachAlternateSiblings(parentFiber);
    }
    if (parentFiber.subtreeFlags & 10256)
      for (parentFiber = parentFiber.child; null !== parentFiber; )
        commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
  }
  function commitPassiveUnmountOnFiber(finishedWork) {
    switch (finishedWork.tag) {
      case 0:
      case 11:
      case 15:
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
        break;
      case 3:
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        break;
      case 12:
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        break;
      case 22:
        var instance = finishedWork.stateNode;
        null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
        break;
      default:
        recursivelyTraversePassiveUnmountEffects(finishedWork);
    }
  }
  function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
    var deletions = parentFiber.deletions;
    if (0 !== (parentFiber.flags & 16)) {
      if (null !== deletions)
        for (var i = 0; i < deletions.length; i++) {
          var childToDelete = deletions[i];
          nextEffect = childToDelete;
          commitPassiveUnmountEffectsInsideOfDeletedTree_begin(
            childToDelete,
            parentFiber
          );
        }
      detachAlternateSiblings(parentFiber);
    }
    for (parentFiber = parentFiber.child; null !== parentFiber; ) {
      deletions = parentFiber;
      switch (deletions.tag) {
        case 0:
        case 11:
        case 15:
          commitHookEffectListUnmount(8, deletions, deletions.return);
          recursivelyTraverseDisconnectPassiveEffects(deletions);
          break;
        case 22:
          i = deletions.stateNode;
          i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
          break;
        default:
          recursivelyTraverseDisconnectPassiveEffects(deletions);
      }
      parentFiber = parentFiber.sibling;
    }
  }
  function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
    for (; null !== nextEffect; ) {
      var fiber = nextEffect;
      switch (fiber.tag) {
        case 0:
        case 11:
        case 15:
          commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
          break;
        case 23:
        case 22:
          if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
            var cache = fiber.memoizedState.cachePool.pool;
            null != cache && cache.refCount++;
          }
          break;
        case 24:
          releaseCache(fiber.memoizedState.cache);
      }
      cache = fiber.child;
      if (null !== cache) cache.return = fiber, nextEffect = cache;
      else
        a: for (fiber = deletedSubtreeRoot; null !== nextEffect; ) {
          cache = nextEffect;
          var sibling = cache.sibling, returnFiber = cache.return;
          detachFiberAfterEffects(cache);
          if (cache === fiber) {
            nextEffect = null;
            break a;
          }
          if (null !== sibling) {
            sibling.return = returnFiber;
            nextEffect = sibling;
            break a;
          }
          nextEffect = returnFiber;
        }
    }
  }
  var DefaultAsyncDispatcher = {
    getCacheForType: function(resourceType) {
      var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
      void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
      return cacheForType;
    },
    cacheSignal: function() {
      return readContext(CacheContext).controller.signal;
    }
  }, PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map, executionContext = 0, workInProgressRoot = null, workInProgress = null, workInProgressRootRenderLanes = 0, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, workInProgressRootDidSkipSuspendedSiblings = false, workInProgressRootIsPrerendering = false, workInProgressRootDidAttachPingListener = false, entangledRenderLanes = 0, workInProgressRootExitStatus = 0, workInProgressRootSkippedLanes = 0, workInProgressRootInterleavedUpdatedLanes = 0, workInProgressRootPingedLanes = 0, workInProgressDeferredLane = 0, workInProgressSuspendedRetryLanes = 0, workInProgressRootConcurrentErrors = null, workInProgressRootRecoverableErrors = null, workInProgressRootDidIncludeRecursiveRenderUpdate = false, globalMostRecentFallbackTime = 0, globalMostRecentTransitionTime = 0, workInProgressRootRenderTargetTime = Infinity, workInProgressTransitions = null, legacyErrorBoundariesThatAlreadyFailed = null, pendingEffectsStatus = 0, pendingEffectsRoot = null, pendingFinishedWork = null, pendingEffectsLanes = 0, pendingEffectsRemainingLanes = 0, pendingPassiveTransitions = null, pendingRecoverableErrors = null, nestedUpdateCount = 0, rootWithNestedUpdates = null;
  function requestUpdateLane() {
    return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
  }
  function requestDeferredLane() {
    if (0 === workInProgressDeferredLane)
      if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
        var lane = nextTransitionDeferredLane;
        nextTransitionDeferredLane <<= 1;
        0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
        workInProgressDeferredLane = lane;
      } else workInProgressDeferredLane = 536870912;
    lane = suspenseHandlerStackCursor.current;
    null !== lane && (lane.flags |= 32);
    return workInProgressDeferredLane;
  }
  function scheduleUpdateOnFiber(root2, fiber, lane) {
    if (root2 === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root2.cancelPendingCommit)
      prepareFreshStack(root2, 0), markRootSuspended(
        root2,
        workInProgressRootRenderLanes,
        workInProgressDeferredLane,
        false
      );
    markRootUpdated$1(root2, lane);
    if (0 === (executionContext & 2) || root2 !== workInProgressRoot)
      root2 === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(
        root2,
        workInProgressRootRenderLanes,
        workInProgressDeferredLane,
        false
      )), ensureRootIsScheduled(root2);
  }
  function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
    if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
    var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, true), renderWasConcurrent = shouldTimeSlice;
    do {
      if (0 === exitStatus) {
        workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, false);
        break;
      } else {
        forceSync = root$jscomp$0.current.alternate;
        if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
          exitStatus = renderRootSync(root$jscomp$0, lanes, false);
          renderWasConcurrent = false;
          continue;
        }
        if (2 === exitStatus) {
          renderWasConcurrent = lanes;
          if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent)
            var JSCompiler_inline_result = 0;
          else
            JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
          if (0 !== JSCompiler_inline_result) {
            lanes = JSCompiler_inline_result;
            a: {
              var root2 = root$jscomp$0;
              exitStatus = workInProgressRootConcurrentErrors;
              var wasRootDehydrated = root2.current.memoizedState.isDehydrated;
              wasRootDehydrated && (prepareFreshStack(root2, JSCompiler_inline_result).flags |= 256);
              JSCompiler_inline_result = renderRootSync(
                root2,
                JSCompiler_inline_result,
                false
              );
              if (2 !== JSCompiler_inline_result) {
                if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
                  root2.errorRecoveryDisabledLanes |= renderWasConcurrent;
                  workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
                  exitStatus = 4;
                  break a;
                }
                renderWasConcurrent = workInProgressRootRecoverableErrors;
                workInProgressRootRecoverableErrors = exitStatus;
                null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(
                  workInProgressRootRecoverableErrors,
                  renderWasConcurrent
                ));
              }
              exitStatus = JSCompiler_inline_result;
            }
            renderWasConcurrent = false;
            if (2 !== exitStatus) continue;
          }
        }
        if (1 === exitStatus) {
          prepareFreshStack(root$jscomp$0, 0);
          markRootSuspended(root$jscomp$0, lanes, 0, true);
          break;
        }
        a: {
          shouldTimeSlice = root$jscomp$0;
          renderWasConcurrent = exitStatus;
          switch (renderWasConcurrent) {
            case 0:
            case 1:
              throw Error(formatProdErrorMessage(345));
            case 4:
              if ((lanes & 4194048) !== lanes) break;
            case 6:
              markRootSuspended(
                shouldTimeSlice,
                lanes,
                workInProgressDeferredLane,
                !workInProgressRootDidSkipSuspendedSiblings
              );
              break a;
            case 2:
              workInProgressRootRecoverableErrors = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(formatProdErrorMessage(329));
          }
          if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
            markRootSuspended(
              shouldTimeSlice,
              lanes,
              workInProgressDeferredLane,
              !workInProgressRootDidSkipSuspendedSiblings
            );
            if (0 !== getNextLanes(shouldTimeSlice, 0, true)) break a;
            pendingEffectsLanes = lanes;
            shouldTimeSlice.timeoutHandle = scheduleTimeout(
              commitRootWhenReady.bind(
                null,
                shouldTimeSlice,
                forceSync,
                workInProgressRootRecoverableErrors,
                workInProgressTransitions,
                workInProgressRootDidIncludeRecursiveRenderUpdate,
                lanes,
                workInProgressDeferredLane,
                workInProgressRootInterleavedUpdatedLanes,
                workInProgressSuspendedRetryLanes,
                workInProgressRootDidSkipSuspendedSiblings,
                renderWasConcurrent,
                "Throttled",
                -0,
                0
              ),
              exitStatus
            );
            break a;
          }
          commitRootWhenReady(
            shouldTimeSlice,
            forceSync,
            workInProgressRootRecoverableErrors,
            workInProgressTransitions,
            workInProgressRootDidIncludeRecursiveRenderUpdate,
            lanes,
            workInProgressDeferredLane,
            workInProgressRootInterleavedUpdatedLanes,
            workInProgressSuspendedRetryLanes,
            workInProgressRootDidSkipSuspendedSiblings,
            renderWasConcurrent,
            null,
            -0,
            0
          );
        }
      }
      break;
    } while (1);
    ensureRootIsScheduled(root$jscomp$0);
  }
  function commitRootWhenReady(root2, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
    root2.timeoutHandle = -1;
    suspendedCommitReason = finishedWork.subtreeFlags;
    if (suspendedCommitReason & 8192 || 16785408 === (suspendedCommitReason & 16785408)) {
      suspendedCommitReason = {
        stylesheets: null,
        count: 0,
        imgCount: 0,
        imgBytes: 0,
        suspenseyImages: [],
        waitingForImages: true,
        waitingForViewTransition: false,
        unsuspend: noop$1
      };
      accumulateSuspenseyCommitOnFiber(
        finishedWork,
        lanes,
        suspendedCommitReason
      );
      var timeoutOffset = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0;
      timeoutOffset = waitForCommitToBeReady(
        suspendedCommitReason,
        timeoutOffset
      );
      if (null !== timeoutOffset) {
        pendingEffectsLanes = lanes;
        root2.cancelPendingCommit = timeoutOffset(
          commitRoot.bind(
            null,
            root2,
            finishedWork,
            lanes,
            recoverableErrors,
            transitions,
            didIncludeRenderPhaseUpdate,
            spawnedLane,
            updatedLanes,
            suspendedRetryLanes,
            exitStatus,
            suspendedCommitReason,
            null,
            completedRenderStartTime,
            completedRenderEndTime
          )
        );
        markRootSuspended(root2, lanes, spawnedLane, !didSkipSuspendedSiblings);
        return;
      }
    }
    commitRoot(
      root2,
      finishedWork,
      lanes,
      recoverableErrors,
      transitions,
      didIncludeRenderPhaseUpdate,
      spawnedLane,
      updatedLanes,
      suspendedRetryLanes
    );
  }
  function isRenderConsistentWithExternalStores(finishedWork) {
    for (var node = finishedWork; ; ) {
      var tag = node.tag;
      if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag)))
        for (var i = 0; i < tag.length; i++) {
          var check = tag[i], getSnapshot = check.getSnapshot;
          check = check.value;
          try {
            if (!objectIs(getSnapshot(), check)) return false;
          } catch (error) {
            return false;
          }
        }
      tag = node.child;
      if (node.subtreeFlags & 16384 && null !== tag)
        tag.return = node, node = tag;
      else {
        if (node === finishedWork) break;
        for (; null === node.sibling; ) {
          if (null === node.return || node.return === finishedWork) return true;
          node = node.return;
        }
        node.sibling.return = node.return;
        node = node.sibling;
      }
    }
    return true;
  }
  function markRootSuspended(root2, suspendedLanes, spawnedLane, didAttemptEntireTree) {
    suspendedLanes &= ~workInProgressRootPingedLanes;
    suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
    root2.suspendedLanes |= suspendedLanes;
    root2.pingedLanes &= ~suspendedLanes;
    didAttemptEntireTree && (root2.warmLanes |= suspendedLanes);
    didAttemptEntireTree = root2.expirationTimes;
    for (var lanes = suspendedLanes; 0 < lanes; ) {
      var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
      didAttemptEntireTree[index$6] = -1;
      lanes &= ~lane;
    }
    0 !== spawnedLane && markSpawnedDeferredLane(root2, spawnedLane, suspendedLanes);
  }
  function flushSyncWork$1() {
    return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0), false) : true;
  }
  function resetWorkInProgressStack() {
    if (null !== workInProgress) {
      if (0 === workInProgressSuspendedReason)
        var interruptedWork = workInProgress.return;
      else
        interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
      for (; null !== interruptedWork; )
        unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
      workInProgress = null;
    }
  }
  function prepareFreshStack(root2, lanes) {
    var timeoutHandle = root2.timeoutHandle;
    -1 !== timeoutHandle && (root2.timeoutHandle = -1, cancelTimeout(timeoutHandle));
    timeoutHandle = root2.cancelPendingCommit;
    null !== timeoutHandle && (root2.cancelPendingCommit = null, timeoutHandle());
    pendingEffectsLanes = 0;
    resetWorkInProgressStack();
    workInProgressRoot = root2;
    workInProgress = timeoutHandle = createWorkInProgress(root2.current, null);
    workInProgressRootRenderLanes = lanes;
    workInProgressSuspendedReason = 0;
    workInProgressThrownValue = null;
    workInProgressRootDidSkipSuspendedSiblings = false;
    workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root2, lanes);
    workInProgressRootDidAttachPingListener = false;
    workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
    workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
    workInProgressRootDidIncludeRecursiveRenderUpdate = false;
    0 !== (lanes & 8) && (lanes |= lanes & 32);
    var allEntangledLanes = root2.entangledLanes;
    if (0 !== allEntangledLanes)
      for (root2 = root2.entanglements, allEntangledLanes &= lanes; 0 < allEntangledLanes; ) {
        var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
        lanes |= root2[index$4];
        allEntangledLanes &= ~lane;
      }
    entangledRenderLanes = lanes;
    finishQueueingConcurrentUpdates();
    return timeoutHandle;
  }
  function handleThrow(root2, thrownValue) {
    currentlyRenderingFiber = null;
    ReactSharedInternals.H = ContextOnlyDispatcher;
    thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
    workInProgressThrownValue = thrownValue;
    null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(
      root2,
      createCapturedValueAtFiber(thrownValue, root2.current)
    ));
  }
  function shouldRemainOnPreviousScreen() {
    var handler = suspenseHandlerStackCursor.current;
    return null === handler ? true : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? true : false : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : false;
  }
  function pushDispatcher() {
    var prevDispatcher = ReactSharedInternals.H;
    ReactSharedInternals.H = ContextOnlyDispatcher;
    return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
  }
  function pushAsyncDispatcher() {
    var prevAsyncDispatcher = ReactSharedInternals.A;
    ReactSharedInternals.A = DefaultAsyncDispatcher;
    return prevAsyncDispatcher;
  }
  function renderDidSuspendDelayIfPossible() {
    workInProgressRootExitStatus = 4;
    workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = true);
    0 === (workInProgressRootSkippedLanes & 134217727) && 0 === (workInProgressRootInterleavedUpdatedLanes & 134217727) || null === workInProgressRoot || markRootSuspended(
      workInProgressRoot,
      workInProgressRootRenderLanes,
      workInProgressDeferredLane,
      false
    );
  }
  function renderRootSync(root2, lanes, shouldYieldForPrerendering) {
    var prevExecutionContext = executionContext;
    executionContext |= 2;
    var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
    if (workInProgressRoot !== root2 || workInProgressRootRenderLanes !== lanes)
      workInProgressTransitions = null, prepareFreshStack(root2, lanes);
    lanes = false;
    var exitStatus = workInProgressRootExitStatus;
    a: do
      try {
        if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
          var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
          switch (workInProgressSuspendedReason) {
            case 8:
              resetWorkInProgressStack();
              exitStatus = 6;
              break a;
            case 3:
            case 2:
            case 9:
            case 6:
              null === suspenseHandlerStackCursor.current && (lanes = true);
              var reason = workInProgressSuspendedReason;
              workInProgressSuspendedReason = 0;
              workInProgressThrownValue = null;
              throwAndUnwindWorkLoop(root2, unitOfWork, thrownValue, reason);
              if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
                exitStatus = 0;
                break a;
              }
              break;
            default:
              reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root2, unitOfWork, thrownValue, reason);
          }
        }
        workLoopSync();
        exitStatus = workInProgressRootExitStatus;
        break;
      } catch (thrownValue$165) {
        handleThrow(root2, thrownValue$165);
      }
    while (1);
    lanes && root2.shellSuspendCounter++;
    lastContextDependency = currentlyRenderingFiber$1 = null;
    executionContext = prevExecutionContext;
    ReactSharedInternals.H = prevDispatcher;
    ReactSharedInternals.A = prevAsyncDispatcher;
    null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
    return exitStatus;
  }
  function workLoopSync() {
    for (; null !== workInProgress; ) performUnitOfWork(workInProgress);
  }
  function renderRootConcurrent(root2, lanes) {
    var prevExecutionContext = executionContext;
    executionContext |= 2;
    var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
    workInProgressRoot !== root2 || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root2, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(
      root2,
      lanes
    );
    a: do
      try {
        if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
          lanes = workInProgress;
          var thrownValue = workInProgressThrownValue;
          b: switch (workInProgressSuspendedReason) {
            case 1:
              workInProgressSuspendedReason = 0;
              workInProgressThrownValue = null;
              throwAndUnwindWorkLoop(root2, lanes, thrownValue, 1);
              break;
            case 2:
            case 9:
              if (isThenableResolved(thrownValue)) {
                workInProgressSuspendedReason = 0;
                workInProgressThrownValue = null;
                replaySuspendedUnitOfWork(lanes);
                break;
              }
              lanes = function() {
                2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root2 || (workInProgressSuspendedReason = 7);
                ensureRootIsScheduled(root2);
              };
              thrownValue.then(lanes, lanes);
              break a;
            case 3:
              workInProgressSuspendedReason = 7;
              break a;
            case 4:
              workInProgressSuspendedReason = 5;
              break a;
            case 7:
              isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root2, lanes, thrownValue, 7));
              break;
            case 5:
              var resource = null;
              switch (workInProgress.tag) {
                case 26:
                  resource = workInProgress.memoizedState;
                case 5:
                case 27:
                  var hostFiber = workInProgress;
                  if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
                    workInProgressSuspendedReason = 0;
                    workInProgressThrownValue = null;
                    var sibling = hostFiber.sibling;
                    if (null !== sibling) workInProgress = sibling;
                    else {
                      var returnFiber = hostFiber.return;
                      null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
                    }
                    break b;
                  }
              }
              workInProgressSuspendedReason = 0;
              workInProgressThrownValue = null;
              throwAndUnwindWorkLoop(root2, lanes, thrownValue, 5);
              break;
            case 6:
              workInProgressSuspendedReason = 0;
              workInProgressThrownValue = null;
              throwAndUnwindWorkLoop(root2, lanes, thrownValue, 6);
              break;
            case 8:
              resetWorkInProgressStack();
              workInProgressRootExitStatus = 6;
              break a;
            default:
              throw Error(formatProdErrorMessage(462));
          }
        }
        workLoopConcurrentByScheduler();
        break;
      } catch (thrownValue$167) {
        handleThrow(root2, thrownValue$167);
      }
    while (1);
    lastContextDependency = currentlyRenderingFiber$1 = null;
    ReactSharedInternals.H = prevDispatcher;
    ReactSharedInternals.A = prevAsyncDispatcher;
    executionContext = prevExecutionContext;
    if (null !== workInProgress) return 0;
    workInProgressRoot = null;
    workInProgressRootRenderLanes = 0;
    finishQueueingConcurrentUpdates();
    return workInProgressRootExitStatus;
  }
  function workLoopConcurrentByScheduler() {
    for (; null !== workInProgress && !shouldYield(); )
      performUnitOfWork(workInProgress);
  }
  function performUnitOfWork(unitOfWork) {
    var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
    unitOfWork.memoizedProps = unitOfWork.pendingProps;
    null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
  }
  function replaySuspendedUnitOfWork(unitOfWork) {
    var next = unitOfWork;
    var current = next.alternate;
    switch (next.tag) {
      case 15:
      case 0:
        next = replayFunctionComponent(
          current,
          next,
          next.pendingProps,
          next.type,
          void 0,
          workInProgressRootRenderLanes
        );
        break;
      case 11:
        next = replayFunctionComponent(
          current,
          next,
          next.pendingProps,
          next.type.render,
          next.ref,
          workInProgressRootRenderLanes
        );
        break;
      case 5:
        resetHooksOnUnwind(next);
      default:
        unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
    }
    unitOfWork.memoizedProps = unitOfWork.pendingProps;
    null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
  }
  function throwAndUnwindWorkLoop(root2, unitOfWork, thrownValue, suspendedReason) {
    lastContextDependency = currentlyRenderingFiber$1 = null;
    resetHooksOnUnwind(unitOfWork);
    thenableState$1 = null;
    thenableIndexCounter$1 = 0;
    var returnFiber = unitOfWork.return;
    try {
      if (throwException(
        root2,
        returnFiber,
        unitOfWork,
        thrownValue,
        workInProgressRootRenderLanes
      )) {
        workInProgressRootExitStatus = 1;
        logUncaughtError(
          root2,
          createCapturedValueAtFiber(thrownValue, root2.current)
        );
        workInProgress = null;
        return;
      }
    } catch (error) {
      if (null !== returnFiber) throw workInProgress = returnFiber, error;
      workInProgressRootExitStatus = 1;
      logUncaughtError(
        root2,
        createCapturedValueAtFiber(thrownValue, root2.current)
      );
      workInProgress = null;
      return;
    }
    if (unitOfWork.flags & 32768) {
      if (isHydrating || 1 === suspendedReason) root2 = true;
      else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912))
        root2 = false;
      else if (workInProgressRootDidSkipSuspendedSiblings = root2 = true, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason)
        suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
      unwindUnitOfWork(unitOfWork, root2);
    } else completeUnitOfWork(unitOfWork);
  }
  function completeUnitOfWork(unitOfWork) {
    var completedWork = unitOfWork;
    do {
      if (0 !== (completedWork.flags & 32768)) {
        unwindUnitOfWork(
          completedWork,
          workInProgressRootDidSkipSuspendedSiblings
        );
        return;
      }
      unitOfWork = completedWork.return;
      var next = completeWork(
        completedWork.alternate,
        completedWork,
        entangledRenderLanes
      );
      if (null !== next) {
        workInProgress = next;
        return;
      }
      completedWork = completedWork.sibling;
      if (null !== completedWork) {
        workInProgress = completedWork;
        return;
      }
      workInProgress = completedWork = unitOfWork;
    } while (null !== completedWork);
    0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
  }
  function unwindUnitOfWork(unitOfWork, skipSiblings) {
    do {
      var next = unwindWork(unitOfWork.alternate, unitOfWork);
      if (null !== next) {
        next.flags &= 32767;
        workInProgress = next;
        return;
      }
      next = unitOfWork.return;
      null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
      if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
        workInProgress = unitOfWork;
        return;
      }
      workInProgress = unitOfWork = next;
    } while (null !== unitOfWork);
    workInProgressRootExitStatus = 6;
    workInProgress = null;
  }
  function commitRoot(root2, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes) {
    root2.cancelPendingCommit = null;
    do
      flushPendingEffects();
    while (0 !== pendingEffectsStatus);
    if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
    if (null !== finishedWork) {
      if (finishedWork === root2.current) throw Error(formatProdErrorMessage(177));
      didIncludeRenderPhaseUpdate = finishedWork.lanes | finishedWork.childLanes;
      didIncludeRenderPhaseUpdate |= concurrentlyUpdatedLanes;
      markRootFinished(
        root2,
        lanes,
        didIncludeRenderPhaseUpdate,
        spawnedLane,
        updatedLanes,
        suspendedRetryLanes
      );
      root2 === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
      pendingFinishedWork = finishedWork;
      pendingEffectsRoot = root2;
      pendingEffectsLanes = lanes;
      pendingEffectsRemainingLanes = didIncludeRenderPhaseUpdate;
      pendingPassiveTransitions = transitions;
      pendingRecoverableErrors = recoverableErrors;
      0 !== (finishedWork.subtreeFlags & 10256) || 0 !== (finishedWork.flags & 10256) ? (root2.callbackNode = null, root2.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
        flushPassiveEffects();
        return null;
      })) : (root2.callbackNode = null, root2.callbackPriority = 0);
      recoverableErrors = 0 !== (finishedWork.flags & 13878);
      if (0 !== (finishedWork.subtreeFlags & 13878) || recoverableErrors) {
        recoverableErrors = ReactSharedInternals.T;
        ReactSharedInternals.T = null;
        transitions = ReactDOMSharedInternals.p;
        ReactDOMSharedInternals.p = 2;
        spawnedLane = executionContext;
        executionContext |= 4;
        try {
          commitBeforeMutationEffects(root2, finishedWork, lanes);
        } finally {
          executionContext = spawnedLane, ReactDOMSharedInternals.p = transitions, ReactSharedInternals.T = recoverableErrors;
        }
      }
      pendingEffectsStatus = 1;
      flushMutationEffects();
      flushLayoutEffects();
      flushSpawnedWork();
    }
  }
  function flushMutationEffects() {
    if (1 === pendingEffectsStatus) {
      pendingEffectsStatus = 0;
      var root2 = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
      if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
        rootMutationHasEffect = ReactSharedInternals.T;
        ReactSharedInternals.T = null;
        var previousPriority = ReactDOMSharedInternals.p;
        ReactDOMSharedInternals.p = 2;
        var prevExecutionContext = executionContext;
        executionContext |= 4;
        try {
          commitMutationEffectsOnFiber(finishedWork, root2);
          var priorSelectionInformation = selectionInformation, curFocusedElem = getActiveElementDeep(root2.containerInfo), priorFocusedElem = priorSelectionInformation.focusedElem, priorSelectionRange = priorSelectionInformation.selectionRange;
          if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(
            priorFocusedElem.ownerDocument.documentElement,
            priorFocusedElem
          )) {
            if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
              var start = priorSelectionRange.start, end = priorSelectionRange.end;
              void 0 === end && (end = start);
              if ("selectionStart" in priorFocusedElem)
                priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(
                  end,
                  priorFocusedElem.value.length
                );
              else {
                var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
                if (win.getSelection) {
                  var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
                  !selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
                  var startMarker = getNodeForCharacterOffset(
                    priorFocusedElem,
                    start$jscomp$0
                  ), endMarker = getNodeForCharacterOffset(
                    priorFocusedElem,
                    end$jscomp$0
                  );
                  if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
                    var range = doc.createRange();
                    range.setStart(startMarker.node, startMarker.offset);
                    selection.removeAllRanges();
                    start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
                  }
                }
              }
            }
            doc = [];
            for (selection = priorFocusedElem; selection = selection.parentNode; )
              1 === selection.nodeType && doc.push({
                element: selection,
                left: selection.scrollLeft,
                top: selection.scrollTop
              });
            "function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
            for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
              var info = doc[priorFocusedElem];
              info.element.scrollLeft = info.left;
              info.element.scrollTop = info.top;
            }
          }
          _enabled = !!eventsEnabled;
          selectionInformation = eventsEnabled = null;
        } finally {
          executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
        }
      }
      root2.current = finishedWork;
      pendingEffectsStatus = 2;
    }
  }
  function flushLayoutEffects() {
    if (2 === pendingEffectsStatus) {
      pendingEffectsStatus = 0;
      var root2 = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
      if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
        rootHasLayoutEffect = ReactSharedInternals.T;
        ReactSharedInternals.T = null;
        var previousPriority = ReactDOMSharedInternals.p;
        ReactDOMSharedInternals.p = 2;
        var prevExecutionContext = executionContext;
        executionContext |= 4;
        try {
          commitLayoutEffectOnFiber(root2, finishedWork.alternate, finishedWork);
        } finally {
          executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
        }
      }
      pendingEffectsStatus = 3;
    }
  }
  function flushSpawnedWork() {
    if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
      pendingEffectsStatus = 0;
      requestPaint();
      var root2 = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors;
      0 !== (finishedWork.subtreeFlags & 10256) || 0 !== (finishedWork.flags & 10256) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root2, root2.pendingLanes));
      var remainingLanes = root2.pendingLanes;
      0 === remainingLanes && (legacyErrorBoundariesThatAlreadyFailed = null);
      lanesToEventPriority(lanes);
      finishedWork = finishedWork.stateNode;
      if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot)
        try {
          injectedHook.onCommitFiberRoot(
            rendererID,
            finishedWork,
            void 0,
            128 === (finishedWork.current.flags & 128)
          );
        } catch (err) {
        }
      if (null !== recoverableErrors) {
        finishedWork = ReactSharedInternals.T;
        remainingLanes = ReactDOMSharedInternals.p;
        ReactDOMSharedInternals.p = 2;
        ReactSharedInternals.T = null;
        try {
          for (var onRecoverableError = root2.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
            var recoverableError = recoverableErrors[i];
            onRecoverableError(recoverableError.value, {
              componentStack: recoverableError.stack
            });
          }
        } finally {
          ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = remainingLanes;
        }
      }
      0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
      ensureRootIsScheduled(root2);
      remainingLanes = root2.pendingLanes;
      0 !== (lanes & 261930) && 0 !== (remainingLanes & 42) ? root2 === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root2) : nestedUpdateCount = 0;
      flushSyncWorkAcrossRoots_impl(0);
    }
  }
  function releaseRootPooledCache(root2, remainingLanes) {
    0 === (root2.pooledCacheLanes &= remainingLanes) && (remainingLanes = root2.pooledCache, null != remainingLanes && (root2.pooledCache = null, releaseCache(remainingLanes)));
  }
  function flushPendingEffects() {
    flushMutationEffects();
    flushLayoutEffects();
    flushSpawnedWork();
    return flushPassiveEffects();
  }
  function flushPassiveEffects() {
    if (5 !== pendingEffectsStatus) return false;
    var root2 = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
    pendingEffectsRemainingLanes = 0;
    var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
    try {
      ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
      ReactSharedInternals.T = null;
      renderPriority = pendingPassiveTransitions;
      pendingPassiveTransitions = null;
      var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
      pendingEffectsStatus = 0;
      pendingFinishedWork = pendingEffectsRoot = null;
      pendingEffectsLanes = 0;
      if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
      var prevExecutionContext = executionContext;
      executionContext |= 4;
      commitPassiveUnmountOnFiber(root$jscomp$0.current);
      commitPassiveMountOnFiber(
        root$jscomp$0,
        root$jscomp$0.current,
        lanes,
        renderPriority
      );
      executionContext = prevExecutionContext;
      flushSyncWorkAcrossRoots_impl(0, false);
      if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot)
        try {
          injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
        } catch (err) {
        }
      return true;
    } finally {
      ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root2, remainingLanes);
    }
  }
  function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
    sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
    sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
    rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
    null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
  }
  function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
    if (3 === sourceFiber.tag)
      captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
    else
      for (; null !== nearestMountedAncestor; ) {
        if (3 === nearestMountedAncestor.tag) {
          captureCommitPhaseErrorOnRoot(
            nearestMountedAncestor,
            sourceFiber,
            error
          );
          break;
        } else if (1 === nearestMountedAncestor.tag) {
          var instance = nearestMountedAncestor.stateNode;
          if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
            sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
            error = createClassErrorUpdate(2);
            instance = enqueueUpdate(nearestMountedAncestor, error, 2);
            null !== instance && (initializeClassErrorUpdate(
              error,
              instance,
              nearestMountedAncestor,
              sourceFiber
            ), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
            break;
          }
        }
        nearestMountedAncestor = nearestMountedAncestor.return;
      }
  }
  function attachPingListener(root2, wakeable, lanes) {
    var pingCache = root2.pingCache;
    if (null === pingCache) {
      pingCache = root2.pingCache = new PossiblyWeakMap();
      var threadIDs = /* @__PURE__ */ new Set();
      pingCache.set(wakeable, threadIDs);
    } else
      threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
    threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = true, threadIDs.add(lanes), root2 = pingSuspendedRoot.bind(null, root2, wakeable, lanes), wakeable.then(root2, root2));
  }
  function pingSuspendedRoot(root2, wakeable, pingedLanes) {
    var pingCache = root2.pingCache;
    null !== pingCache && pingCache.delete(wakeable);
    root2.pingedLanes |= root2.suspendedLanes & pingedLanes;
    root2.warmLanes &= ~pingedLanes;
    workInProgressRoot === root2 && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) && prepareFreshStack(root2, 0) : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
    ensureRootIsScheduled(root2);
  }
  function retryTimedOutBoundary(boundaryFiber, retryLane) {
    0 === retryLane && (retryLane = claimNextRetryLane());
    boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
    null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
  }
  function retryDehydratedSuspenseBoundary(boundaryFiber) {
    var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
    null !== suspenseState && (retryLane = suspenseState.retryLane);
    retryTimedOutBoundary(boundaryFiber, retryLane);
  }
  function resolveRetryWakeable(boundaryFiber, wakeable) {
    var retryLane = 0;
    switch (boundaryFiber.tag) {
      case 31:
      case 13:
        var retryCache = boundaryFiber.stateNode;
        var suspenseState = boundaryFiber.memoizedState;
        null !== suspenseState && (retryLane = suspenseState.retryLane);
        break;
      case 19:
        retryCache = boundaryFiber.stateNode;
        break;
      case 22:
        retryCache = boundaryFiber.stateNode._retryCache;
        break;
      default:
        throw Error(formatProdErrorMessage(314));
    }
    null !== retryCache && retryCache.delete(wakeable);
    retryTimedOutBoundary(boundaryFiber, retryLane);
  }
  function scheduleCallback$1(priorityLevel, callback) {
    return scheduleCallback$3(priorityLevel, callback);
  }
  var firstScheduledRoot = null, lastScheduledRoot = null, didScheduleMicrotask = false, mightHavePendingSyncWork = false, isFlushingWork = false, currentEventTransitionLane = 0;
  function ensureRootIsScheduled(root2) {
    root2 !== lastScheduledRoot && null === root2.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root2 : lastScheduledRoot = lastScheduledRoot.next = root2);
    mightHavePendingSyncWork = true;
    didScheduleMicrotask || (didScheduleMicrotask = true, scheduleImmediateRootScheduleTask());
  }
  function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
    if (!isFlushingWork && mightHavePendingSyncWork) {
      isFlushingWork = true;
      do {
        var didPerformSomeWork = false;
        for (var root$170 = firstScheduledRoot; null !== root$170; ) {
          if (0 !== syncTransitionLanes) {
            var pendingLanes = root$170.pendingLanes;
            if (0 === pendingLanes) var JSCompiler_inline_result = 0;
            else {
              var suspendedLanes = root$170.suspendedLanes, pingedLanes = root$170.pingedLanes;
              JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
              JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
              JSCompiler_inline_result = JSCompiler_inline_result & 201326741 ? JSCompiler_inline_result & 201326741 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
            }
            0 !== JSCompiler_inline_result && (didPerformSomeWork = true, performSyncWorkOnRoot(root$170, JSCompiler_inline_result));
          } else
            JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(
              root$170,
              root$170 === workInProgressRoot ? JSCompiler_inline_result : 0,
              null !== root$170.cancelPendingCommit || -1 !== root$170.timeoutHandle
            ), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$170, JSCompiler_inline_result) || (didPerformSomeWork = true, performSyncWorkOnRoot(root$170, JSCompiler_inline_result));
          root$170 = root$170.next;
        }
      } while (didPerformSomeWork);
      isFlushingWork = false;
    }
  }
  function processRootScheduleInImmediateTask() {
    processRootScheduleInMicrotask();
  }
  function processRootScheduleInMicrotask() {
    mightHavePendingSyncWork = didScheduleMicrotask = false;
    var syncTransitionLanes = 0;
    0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
    for (var currentTime = now(), prev = null, root2 = firstScheduledRoot; null !== root2; ) {
      var next = root2.next, nextLanes = scheduleTaskForRootDuringMicrotask(root2, currentTime);
      if (0 === nextLanes)
        root2.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
      else if (prev = root2, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3))
        mightHavePendingSyncWork = true;
      root2 = next;
    }
    0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes);
    0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
  }
  function scheduleTaskForRootDuringMicrotask(root2, currentTime) {
    for (var suspendedLanes = root2.suspendedLanes, pingedLanes = root2.pingedLanes, expirationTimes = root2.expirationTimes, lanes = root2.pendingLanes & -62914561; 0 < lanes; ) {
      var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
      if (-1 === expirationTime) {
        if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes))
          expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
      } else expirationTime <= currentTime && (root2.expiredLanes |= lane);
      lanes &= ~lane;
    }
    currentTime = workInProgressRoot;
    suspendedLanes = workInProgressRootRenderLanes;
    suspendedLanes = getNextLanes(
      root2,
      root2 === currentTime ? suspendedLanes : 0,
      null !== root2.cancelPendingCommit || -1 !== root2.timeoutHandle
    );
    pingedLanes = root2.callbackNode;
    if (0 === suspendedLanes || root2 === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root2.cancelPendingCommit)
      return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root2.callbackNode = null, root2.callbackPriority = 0;
    if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root2, suspendedLanes)) {
      currentTime = suspendedLanes & -suspendedLanes;
      if (currentTime === root2.callbackPriority) return currentTime;
      null !== pingedLanes && cancelCallback$1(pingedLanes);
      switch (lanesToEventPriority(suspendedLanes)) {
        case 2:
        case 8:
          suspendedLanes = UserBlockingPriority;
          break;
        case 32:
          suspendedLanes = NormalPriority$1;
          break;
        case 268435456:
          suspendedLanes = IdlePriority;
          break;
        default:
          suspendedLanes = NormalPriority$1;
      }
      pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root2);
      suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
      root2.callbackPriority = currentTime;
      root2.callbackNode = suspendedLanes;
      return currentTime;
    }
    null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
    root2.callbackPriority = 2;
    root2.callbackNode = null;
    return 2;
  }
  function performWorkOnRootViaSchedulerTask(root2, didTimeout) {
    if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus)
      return root2.callbackNode = null, root2.callbackPriority = 0, null;
    var originalCallbackNode = root2.callbackNode;
    if (flushPendingEffects() && root2.callbackNode !== originalCallbackNode)
      return null;
    var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
    workInProgressRootRenderLanes$jscomp$0 = getNextLanes(
      root2,
      root2 === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0,
      null !== root2.cancelPendingCommit || -1 !== root2.timeoutHandle
    );
    if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
    performWorkOnRoot(root2, workInProgressRootRenderLanes$jscomp$0, didTimeout);
    scheduleTaskForRootDuringMicrotask(root2, now());
    return null != root2.callbackNode && root2.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root2) : null;
  }
  function performSyncWorkOnRoot(root2, lanes) {
    if (flushPendingEffects()) return null;
    performWorkOnRoot(root2, lanes, true);
  }
  function scheduleImmediateRootScheduleTask() {
    scheduleMicrotask(function() {
      0 !== (executionContext & 6) ? scheduleCallback$3(
        ImmediatePriority,
        processRootScheduleInImmediateTask
      ) : processRootScheduleInMicrotask();
    });
  }
  function requestTransitionLane() {
    if (0 === currentEventTransitionLane) {
      var actionScopeLane = currentEntangledLane;
      0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
      currentEventTransitionLane = actionScopeLane;
    }
    return currentEventTransitionLane;
  }
  function coerceFormActionProp(actionProp) {
    return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL("" + actionProp);
  }
  function createFormDataWithSubmitter(form, submitter) {
    var temp = submitter.ownerDocument.createElement("input");
    temp.name = submitter.name;
    temp.value = submitter.value;
    form.id && temp.setAttribute("form", form.id);
    submitter.parentNode.insertBefore(temp, submitter);
    form = new FormData(form);
    temp.parentNode.removeChild(temp);
    return form;
  }
  function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
    if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
      var action = coerceFormActionProp(
        (nativeEventTarget[internalPropsKey] || null).action
      ), submitter = nativeEvent.submitter;
      submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
      var event = new SyntheticEvent(
        "action",
        "action",
        null,
        nativeEvent,
        nativeEventTarget
      );
      dispatchQueue.push({
        event,
        listeners: [
          {
            instance: null,
            listener: function() {
              if (nativeEvent.defaultPrevented) {
                if (0 !== currentEventTransitionLane) {
                  var formData = submitter ? createFormDataWithSubmitter(nativeEventTarget, submitter) : new FormData(nativeEventTarget);
                  startHostTransition(
                    maybeTargetInst,
                    {
                      pending: true,
                      data: formData,
                      method: nativeEventTarget.method,
                      action
                    },
                    null,
                    formData
                  );
                }
              } else
                "function" === typeof action && (event.preventDefault(), formData = submitter ? createFormDataWithSubmitter(nativeEventTarget, submitter) : new FormData(nativeEventTarget), startHostTransition(
                  maybeTargetInst,
                  {
                    pending: true,
                    data: formData,
                    method: nativeEventTarget.method,
                    action
                  },
                  action,
                  formData
                ));
            },
            currentTarget: nativeEventTarget
          }
        ]
      });
    }
  }
  for (var i$jscomp$inline_1577 = 0; i$jscomp$inline_1577 < simpleEventPluginEvents.length; i$jscomp$inline_1577++) {
    var eventName$jscomp$inline_1578 = simpleEventPluginEvents[i$jscomp$inline_1577], domEventName$jscomp$inline_1579 = eventName$jscomp$inline_1578.toLowerCase(), capitalizedEvent$jscomp$inline_1580 = eventName$jscomp$inline_1578[0].toUpperCase() + eventName$jscomp$inline_1578.slice(1);
    registerSimpleEvent(
      domEventName$jscomp$inline_1579,
      "on" + capitalizedEvent$jscomp$inline_1580
    );
  }
  registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
  registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
  registerSimpleEvent(ANIMATION_START, "onAnimationStart");
  registerSimpleEvent("dblclick", "onDoubleClick");
  registerSimpleEvent("focusin", "onFocus");
  registerSimpleEvent("focusout", "onBlur");
  registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
  registerSimpleEvent(TRANSITION_START, "onTransitionStart");
  registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
  registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
  registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
  registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
  registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
  registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
  registerTwoPhaseEvent(
    "onChange",
    "change click focusin focusout input keydown keyup selectionchange".split(" ")
  );
  registerTwoPhaseEvent(
    "onSelect",
    "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(
      " "
    )
  );
  registerTwoPhaseEvent("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]);
  registerTwoPhaseEvent(
    "onCompositionEnd",
    "compositionend focusout keydown keypress keyup mousedown".split(" ")
  );
  registerTwoPhaseEvent(
    "onCompositionStart",
    "compositionstart focusout keydown keypress keyup mousedown".split(" ")
  );
  registerTwoPhaseEvent(
    "onCompositionUpdate",
    "compositionupdate focusout keydown keypress keyup mousedown".split(" ")
  );
  var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(
    " "
  ), nonDelegatedEvents = new Set(
    "beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes)
  );
  function processDispatchQueue(dispatchQueue, eventSystemFlags) {
    eventSystemFlags = 0 !== (eventSystemFlags & 4);
    for (var i = 0; i < dispatchQueue.length; i++) {
      var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
      _dispatchQueue$i = _dispatchQueue$i.listeners;
      a: {
        var previousInstance = void 0;
        if (eventSystemFlags)
          for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
            var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
            _dispatchListeners$i = _dispatchListeners$i.listener;
            if (instance !== previousInstance && event.isPropagationStopped())
              break a;
            previousInstance = _dispatchListeners$i;
            event.currentTarget = currentTarget;
            try {
              previousInstance(event);
            } catch (error) {
              reportGlobalError(error);
            }
            event.currentTarget = null;
            previousInstance = instance;
          }
        else
          for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
            _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
            instance = _dispatchListeners$i.instance;
            currentTarget = _dispatchListeners$i.currentTarget;
            _dispatchListeners$i = _dispatchListeners$i.listener;
            if (instance !== previousInstance && event.isPropagationStopped())
              break a;
            previousInstance = _dispatchListeners$i;
            event.currentTarget = currentTarget;
            try {
              previousInstance(event);
            } catch (error) {
              reportGlobalError(error);
            }
            event.currentTarget = null;
            previousInstance = instance;
          }
      }
    }
  }
  function listenToNonDelegatedEvent(domEventName, targetElement) {
    var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
    void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
    var listenerSetKey = domEventName + "__bubble";
    JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, false), JSCompiler_inline_result.add(listenerSetKey));
  }
  function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
    var eventSystemFlags = 0;
    isCapturePhaseListener && (eventSystemFlags |= 4);
    addTrappedEventListener(
      target,
      domEventName,
      eventSystemFlags,
      isCapturePhaseListener
    );
  }
  var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
  function listenToAllSupportedEvents(rootContainerElement) {
    if (!rootContainerElement[listeningMarker]) {
      rootContainerElement[listeningMarker] = true;
      allNativeEvents.forEach(function(domEventName) {
        "selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, false, rootContainerElement), listenToNativeEvent(domEventName, true, rootContainerElement));
      });
      var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
      null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = true, listenToNativeEvent("selectionchange", false, ownerDocument));
    }
  }
  function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
    switch (getEventPriority(domEventName)) {
      case 2:
        var listenerWrapper = dispatchDiscreteEvent;
        break;
      case 8:
        listenerWrapper = dispatchContinuousEvent;
        break;
      default:
        listenerWrapper = dispatchEvent;
    }
    eventSystemFlags = listenerWrapper.bind(
      null,
      domEventName,
      eventSystemFlags,
      targetContainer
    );
    listenerWrapper = void 0;
    !passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = true);
    isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
      capture: true,
      passive: listenerWrapper
    }) : targetContainer.addEventListener(domEventName, eventSystemFlags, true) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
      passive: listenerWrapper
    }) : targetContainer.addEventListener(domEventName, eventSystemFlags, false);
  }
  function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
    var ancestorInst = targetInst$jscomp$0;
    if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0)
      a: for (; ; ) {
        if (null === targetInst$jscomp$0) return;
        var nodeTag = targetInst$jscomp$0.tag;
        if (3 === nodeTag || 4 === nodeTag) {
          var container = targetInst$jscomp$0.stateNode.containerInfo;
          if (container === targetContainer) break;
          if (4 === nodeTag)
            for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag; ) {
              var grandTag = nodeTag.tag;
              if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer)
                return;
              nodeTag = nodeTag.return;
            }
          for (; null !== container; ) {
            nodeTag = getClosestInstanceFromNode(container);
            if (null === nodeTag) return;
            grandTag = nodeTag.tag;
            if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
              targetInst$jscomp$0 = ancestorInst = nodeTag;
              continue a;
            }
            container = container.parentNode;
          }
        }
        targetInst$jscomp$0 = targetInst$jscomp$0.return;
      }
    batchedUpdates$1(function() {
      var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
      a: {
        var reactName = topLevelEventsToReactNames.get(domEventName);
        if (void 0 !== reactName) {
          var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
          switch (domEventName) {
            case "keypress":
              if (0 === getEventCharCode(nativeEvent)) break a;
            case "keydown":
            case "keyup":
              SyntheticEventCtor = SyntheticKeyboardEvent;
              break;
            case "focusin":
              reactEventType = "focus";
              SyntheticEventCtor = SyntheticFocusEvent;
              break;
            case "focusout":
              reactEventType = "blur";
              SyntheticEventCtor = SyntheticFocusEvent;
              break;
            case "beforeblur":
            case "afterblur":
              SyntheticEventCtor = SyntheticFocusEvent;
              break;
            case "click":
              if (2 === nativeEvent.button) break a;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              SyntheticEventCtor = SyntheticMouseEvent;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              SyntheticEventCtor = SyntheticDragEvent;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              SyntheticEventCtor = SyntheticTouchEvent;
              break;
            case ANIMATION_END:
            case ANIMATION_ITERATION:
            case ANIMATION_START:
              SyntheticEventCtor = SyntheticAnimationEvent;
              break;
            case TRANSITION_END:
              SyntheticEventCtor = SyntheticTransitionEvent;
              break;
            case "scroll":
            case "scrollend":
              SyntheticEventCtor = SyntheticUIEvent;
              break;
            case "wheel":
              SyntheticEventCtor = SyntheticWheelEvent;
              break;
            case "copy":
            case "cut":
            case "paste":
              SyntheticEventCtor = SyntheticClipboardEvent;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              SyntheticEventCtor = SyntheticPointerEvent;
              break;
            case "toggle":
            case "beforetoggle":
              SyntheticEventCtor = SyntheticToggleEvent;
          }
          var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
          inCapturePhase = [];
          for (var instance = targetInst, lastHostComponent; null !== instance; ) {
            var _instance = instance;
            lastHostComponent = _instance.stateNode;
            _instance = _instance.tag;
            5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(
              createDispatchListener(instance, _instance, lastHostComponent)
            ));
            if (accumulateTargetOnly) break;
            instance = instance.return;
          }
          0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(
            reactName,
            reactEventType,
            null,
            nativeEvent,
            nativeEventTarget
          ), dispatchQueue.push({ event: reactName, listeners: inCapturePhase }));
        }
      }
      if (0 === (eventSystemFlags & 7)) {
        a: {
          reactName = "mouseover" === domEventName || "pointerover" === domEventName;
          SyntheticEventCtor = "mouseout" === domEventName || "pointerout" === domEventName;
          if (reactName && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey]))
            break a;
          if (SyntheticEventCtor || reactName) {
            reactName = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (reactName = nativeEventTarget.ownerDocument) ? reactName.defaultView || reactName.parentWindow : window;
            if (SyntheticEventCtor) {
              if (reactEventType = nativeEvent.relatedTarget || nativeEvent.toElement, SyntheticEventCtor = targetInst, reactEventType = reactEventType ? getClosestInstanceFromNode(reactEventType) : null, null !== reactEventType && (accumulateTargetOnly = getNearestMountedFiber(reactEventType), inCapturePhase = reactEventType.tag, reactEventType !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase))
                reactEventType = null;
            } else SyntheticEventCtor = null, reactEventType = targetInst;
            if (SyntheticEventCtor !== reactEventType) {
              inCapturePhase = SyntheticMouseEvent;
              _instance = "onMouseLeave";
              reactEventName = "onMouseEnter";
              instance = "mouse";
              if ("pointerout" === domEventName || "pointerover" === domEventName)
                inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
              accumulateTargetOnly = null == SyntheticEventCtor ? reactName : getNodeFromInstance(SyntheticEventCtor);
              lastHostComponent = null == reactEventType ? reactName : getNodeFromInstance(reactEventType);
              reactName = new inCapturePhase(
                _instance,
                instance + "leave",
                SyntheticEventCtor,
                nativeEvent,
                nativeEventTarget
              );
              reactName.target = accumulateTargetOnly;
              reactName.relatedTarget = lastHostComponent;
              _instance = null;
              getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(
                reactEventName,
                instance + "enter",
                reactEventType,
                nativeEvent,
                nativeEventTarget
              ), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
              accumulateTargetOnly = _instance;
              if (SyntheticEventCtor && reactEventType)
                b: {
                  inCapturePhase = getParent;
                  reactEventName = SyntheticEventCtor;
                  instance = reactEventType;
                  lastHostComponent = 0;
                  for (_instance = reactEventName; _instance; _instance = inCapturePhase(_instance))
                    lastHostComponent++;
                  _instance = 0;
                  for (var tempB = instance; tempB; tempB = inCapturePhase(tempB))
                    _instance++;
                  for (; 0 < lastHostComponent - _instance; )
                    reactEventName = inCapturePhase(reactEventName), lastHostComponent--;
                  for (; 0 < _instance - lastHostComponent; )
                    instance = inCapturePhase(instance), _instance--;
                  for (; lastHostComponent--; ) {
                    if (reactEventName === instance || null !== instance && reactEventName === instance.alternate) {
                      inCapturePhase = reactEventName;
                      break b;
                    }
                    reactEventName = inCapturePhase(reactEventName);
                    instance = inCapturePhase(instance);
                  }
                  inCapturePhase = null;
                }
              else inCapturePhase = null;
              null !== SyntheticEventCtor && accumulateEnterLeaveListenersForEvent(
                dispatchQueue,
                reactName,
                SyntheticEventCtor,
                inCapturePhase,
                false
              );
              null !== reactEventType && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(
                dispatchQueue,
                accumulateTargetOnly,
                reactEventType,
                inCapturePhase,
                true
              );
            }
          }
        }
        a: {
          reactName = targetInst ? getNodeFromInstance(targetInst) : window;
          SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
          if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type)
            var getTargetInstFunc = getTargetInstForChangeEvent;
          else if (isTextInputElement(reactName))
            if (isInputEventSupported)
              getTargetInstFunc = getTargetInstForInputOrChangeEvent;
            else {
              getTargetInstFunc = getTargetInstForInputEventPolyfill;
              var handleEventFunc = handleEventsForInputEventPolyfill;
            }
          else
            SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
          if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
            createAndAccumulateChangeEvent(
              dispatchQueue,
              getTargetInstFunc,
              nativeEvent,
              nativeEventTarget
            );
            break a;
          }
          handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
          "focusout" === domEventName && targetInst && "number" === reactName.type && null != targetInst.memoizedProps.value && setDefaultValue(reactName, "number", reactName.value);
        }
        handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
        switch (domEventName) {
          case "focusin":
            if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable)
              activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
            break;
          case "focusout":
            lastSelection = activeElementInst = activeElement = null;
            break;
          case "mousedown":
            mouseDown = true;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            mouseDown = false;
            constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
            break;
          case "selectionchange":
            if (skipSelectionChangeEvent) break;
          case "keydown":
          case "keyup":
            constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
        }
        var fallbackData;
        if (canUseCompositionEvent)
          b: {
            switch (domEventName) {
              case "compositionstart":
                var eventType = "onCompositionStart";
                break b;
              case "compositionend":
                eventType = "onCompositionEnd";
                break b;
              case "compositionupdate":
                eventType = "onCompositionUpdate";
                break b;
            }
            eventType = void 0;
          }
        else
          isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
        eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = true)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(
          eventType,
          domEventName,
          null,
          nativeEvent,
          nativeEventTarget
        ), dispatchQueue.push({ event: eventType, listeners: handleEventFunc }), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
        if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent))
          eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent(
            "onBeforeInput",
            "beforeinput",
            null,
            nativeEvent,
            nativeEventTarget
          ), dispatchQueue.push({
            event: handleEventFunc,
            listeners: eventType
          }), handleEventFunc.data = fallbackData);
        extractEvents$1(
          dispatchQueue,
          domEventName,
          targetInst,
          nativeEvent,
          nativeEventTarget
        );
      }
      processDispatchQueue(dispatchQueue, eventSystemFlags);
    });
  }
  function createDispatchListener(instance, listener, currentTarget) {
    return {
      instance,
      listener,
      currentTarget
    };
  }
  function accumulateTwoPhaseListeners(targetFiber, reactName) {
    for (var captureName = reactName + "Capture", listeners2 = []; null !== targetFiber; ) {
      var _instance2 = targetFiber, stateNode = _instance2.stateNode;
      _instance2 = _instance2.tag;
      5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners2.unshift(
        createDispatchListener(targetFiber, _instance2, stateNode)
      ), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners2.push(
        createDispatchListener(targetFiber, _instance2, stateNode)
      ));
      if (3 === targetFiber.tag) return listeners2;
      targetFiber = targetFiber.return;
    }
    return [];
  }
  function getParent(inst) {
    if (null === inst) return null;
    do
      inst = inst.return;
    while (inst && 5 !== inst.tag && 27 !== inst.tag);
    return inst ? inst : null;
  }
  function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
    for (var registrationName = event._reactName, listeners2 = []; null !== target && target !== common; ) {
      var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
      _instance3 = _instance3.tag;
      if (null !== alternate && alternate === common) break;
      5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners2.unshift(
        createDispatchListener(target, stateNode, alternate)
      )) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners2.push(
        createDispatchListener(target, stateNode, alternate)
      )));
      target = target.return;
    }
    0 !== listeners2.length && dispatchQueue.push({ event, listeners: listeners2 });
  }
  var NORMALIZE_NEWLINES_REGEX = /\r\n?/g, NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
  function normalizeMarkupForTextOrAttribute(markup) {
    return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
  }
  function checkForUnmatchedText(serverText, clientText) {
    clientText = normalizeMarkupForTextOrAttribute(clientText);
    return normalizeMarkupForTextOrAttribute(serverText) === clientText ? true : false;
  }
  function setProp(domElement, tag, key, value, props, prevValue) {
    switch (key) {
      case "children":
        "string" === typeof value ? "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value) : ("number" === typeof value || "bigint" === typeof value) && "body" !== tag && setTextContent(domElement, "" + value);
        break;
      case "className":
        setValueForKnownAttribute(domElement, "class", value);
        break;
      case "tabIndex":
        setValueForKnownAttribute(domElement, "tabindex", value);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        setValueForKnownAttribute(domElement, key, value);
        break;
      case "style":
        setValueForStyles(domElement, value, prevValue);
        break;
      case "data":
        if ("object" !== tag) {
          setValueForKnownAttribute(domElement, "data", value);
          break;
        }
      case "src":
      case "href":
        if ("" === value && ("a" !== tag || "href" !== key)) {
          domElement.removeAttribute(key);
          break;
        }
        if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
          domElement.removeAttribute(key);
          break;
        }
        value = sanitizeURL("" + value);
        domElement.setAttribute(key, value);
        break;
      case "action":
      case "formAction":
        if ("function" === typeof value) {
          domElement.setAttribute(
            key,
            "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')"
          );
          break;
        } else
          "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(
            domElement,
            tag,
            "formEncType",
            props.formEncType,
            props,
            null
          ), setProp(
            domElement,
            tag,
            "formMethod",
            props.formMethod,
            props,
            null
          ), setProp(
            domElement,
            tag,
            "formTarget",
            props.formTarget,
            props,
            null
          )) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
        if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
          domElement.removeAttribute(key);
          break;
        }
        value = sanitizeURL("" + value);
        domElement.setAttribute(key, value);
        break;
      case "onClick":
        null != value && (domElement.onclick = noop$1);
        break;
      case "onScroll":
        null != value && listenToNonDelegatedEvent("scroll", domElement);
        break;
      case "onScrollEnd":
        null != value && listenToNonDelegatedEvent("scrollend", domElement);
        break;
      case "dangerouslySetInnerHTML":
        if (null != value) {
          if ("object" !== typeof value || !("__html" in value))
            throw Error(formatProdErrorMessage(61));
          key = value.__html;
          if (null != key) {
            if (null != props.children) throw Error(formatProdErrorMessage(60));
            domElement.innerHTML = key;
          }
        }
        break;
      case "multiple":
        domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
        break;
      case "muted":
        domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "defaultValue":
      case "defaultChecked":
      case "innerHTML":
      case "ref":
        break;
      case "autoFocus":
        break;
      case "xlinkHref":
        if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
          domElement.removeAttribute("xlink:href");
          break;
        }
        key = sanitizeURL("" + value);
        domElement.setAttributeNS(
          "http://www.w3.org/1999/xlink",
          "xlink:href",
          key
        );
        break;
      case "contentEditable":
      case "spellCheck":
      case "draggable":
      case "value":
      case "autoReverse":
      case "externalResourcesRequired":
      case "focusable":
      case "preserveAlpha":
        null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "" + value) : domElement.removeAttribute(key);
        break;
      case "inert":
      case "allowFullScreen":
      case "async":
      case "autoPlay":
      case "controls":
      case "default":
      case "defer":
      case "disabled":
      case "disablePictureInPicture":
      case "disableRemotePlayback":
      case "formNoValidate":
      case "hidden":
      case "loop":
      case "noModule":
      case "noValidate":
      case "open":
      case "playsInline":
      case "readOnly":
      case "required":
      case "reversed":
      case "scoped":
      case "seamless":
      case "itemScope":
        value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
        break;
      case "capture":
      case "download":
        true === value ? domElement.setAttribute(key, "") : false !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
        break;
      case "cols":
      case "rows":
      case "size":
      case "span":
        null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
        break;
      case "rowSpan":
      case "start":
        null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
        break;
      case "popover":
        listenToNonDelegatedEvent("beforetoggle", domElement);
        listenToNonDelegatedEvent("toggle", domElement);
        setValueForAttribute(domElement, "popover", value);
        break;
      case "xlinkActuate":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:actuate",
          value
        );
        break;
      case "xlinkArcrole":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:arcrole",
          value
        );
        break;
      case "xlinkRole":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:role",
          value
        );
        break;
      case "xlinkShow":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:show",
          value
        );
        break;
      case "xlinkTitle":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:title",
          value
        );
        break;
      case "xlinkType":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/1999/xlink",
          "xlink:type",
          value
        );
        break;
      case "xmlBase":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/XML/1998/namespace",
          "xml:base",
          value
        );
        break;
      case "xmlLang":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/XML/1998/namespace",
          "xml:lang",
          value
        );
        break;
      case "xmlSpace":
        setValueForNamespacedAttribute(
          domElement,
          "http://www.w3.org/XML/1998/namespace",
          "xml:space",
          value
        );
        break;
      case "is":
        setValueForAttribute(domElement, "is", value);
        break;
      case "innerText":
      case "textContent":
        break;
      default:
        if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1])
          key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
    }
  }
  function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
    switch (key) {
      case "style":
        setValueForStyles(domElement, value, prevValue);
        break;
      case "dangerouslySetInnerHTML":
        if (null != value) {
          if ("object" !== typeof value || !("__html" in value))
            throw Error(formatProdErrorMessage(61));
          key = value.__html;
          if (null != key) {
            if (null != props.children) throw Error(formatProdErrorMessage(60));
            domElement.innerHTML = key;
          }
        }
        break;
      case "children":
        "string" === typeof value ? setTextContent(domElement, value) : ("number" === typeof value || "bigint" === typeof value) && setTextContent(domElement, "" + value);
        break;
      case "onScroll":
        null != value && listenToNonDelegatedEvent("scroll", domElement);
        break;
      case "onScrollEnd":
        null != value && listenToNonDelegatedEvent("scrollend", domElement);
        break;
      case "onClick":
        null != value && (domElement.onclick = noop$1);
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "innerHTML":
      case "ref":
        break;
      case "innerText":
      case "textContent":
        break;
      default:
        if (!registrationNameDependencies.hasOwnProperty(key))
          a: {
            if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), tag = key.slice(2, props ? key.length - 7 : void 0), prevValue = domElement[internalPropsKey] || null, prevValue = null != prevValue ? prevValue[key] : null, "function" === typeof prevValue && domElement.removeEventListener(tag, prevValue, props), "function" === typeof value)) {
              "function" !== typeof prevValue && null !== prevValue && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
              domElement.addEventListener(tag, value, props);
              break a;
            }
            key in domElement ? domElement[key] = value : true === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
          }
    }
  }
  function setInitialProperties(domElement, tag, props) {
    switch (tag) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "img":
        listenToNonDelegatedEvent("error", domElement);
        listenToNonDelegatedEvent("load", domElement);
        var hasSrc = false, hasSrcSet = false, propKey;
        for (propKey in props)
          if (props.hasOwnProperty(propKey)) {
            var propValue = props[propKey];
            if (null != propValue)
              switch (propKey) {
                case "src":
                  hasSrc = true;
                  break;
                case "srcSet":
                  hasSrcSet = true;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  throw Error(formatProdErrorMessage(137, tag));
                default:
                  setProp(domElement, tag, propKey, propValue, props, null);
              }
          }
        hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
        hasSrc && setProp(domElement, tag, "src", props.src, props, null);
        return;
      case "input":
        listenToNonDelegatedEvent("invalid", domElement);
        var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
        for (hasSrc in props)
          if (props.hasOwnProperty(hasSrc)) {
            var propValue$184 = props[hasSrc];
            if (null != propValue$184)
              switch (hasSrc) {
                case "name":
                  hasSrcSet = propValue$184;
                  break;
                case "type":
                  propValue = propValue$184;
                  break;
                case "checked":
                  checked = propValue$184;
                  break;
                case "defaultChecked":
                  defaultChecked = propValue$184;
                  break;
                case "value":
                  propKey = propValue$184;
                  break;
                case "defaultValue":
                  defaultValue = propValue$184;
                  break;
                case "children":
                case "dangerouslySetInnerHTML":
                  if (null != propValue$184)
                    throw Error(formatProdErrorMessage(137, tag));
                  break;
                default:
                  setProp(domElement, tag, hasSrc, propValue$184, props, null);
              }
          }
        initInput(
          domElement,
          propKey,
          defaultValue,
          checked,
          defaultChecked,
          propValue,
          hasSrcSet,
          false
        );
        return;
      case "select":
        listenToNonDelegatedEvent("invalid", domElement);
        hasSrc = propValue = propKey = null;
        for (hasSrcSet in props)
          if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue))
            switch (hasSrcSet) {
              case "value":
                propKey = defaultValue;
                break;
              case "defaultValue":
                propValue = defaultValue;
                break;
              case "multiple":
                hasSrc = defaultValue;
              default:
                setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
            }
        tag = propKey;
        props = propValue;
        domElement.multiple = !!hasSrc;
        null != tag ? updateOptions(domElement, !!hasSrc, tag, false) : null != props && updateOptions(domElement, !!hasSrc, props, true);
        return;
      case "textarea":
        listenToNonDelegatedEvent("invalid", domElement);
        propKey = hasSrcSet = hasSrc = null;
        for (propValue in props)
          if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue))
            switch (propValue) {
              case "value":
                hasSrc = defaultValue;
                break;
              case "defaultValue":
                hasSrcSet = defaultValue;
                break;
              case "children":
                propKey = defaultValue;
                break;
              case "dangerouslySetInnerHTML":
                if (null != defaultValue) throw Error(formatProdErrorMessage(91));
                break;
              default:
                setProp(domElement, tag, propValue, defaultValue, props, null);
            }
        initTextarea(domElement, hasSrc, hasSrcSet, propKey);
        return;
      case "option":
        for (checked in props)
          if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc))
            switch (checked) {
              case "selected":
                domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
                break;
              default:
                setProp(domElement, tag, checked, hasSrc, props, null);
            }
        return;
      case "dialog":
        listenToNonDelegatedEvent("beforetoggle", domElement);
        listenToNonDelegatedEvent("toggle", domElement);
        listenToNonDelegatedEvent("cancel", domElement);
        listenToNonDelegatedEvent("close", domElement);
        break;
      case "iframe":
      case "object":
        listenToNonDelegatedEvent("load", domElement);
        break;
      case "video":
      case "audio":
        for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++)
          listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
        break;
      case "image":
        listenToNonDelegatedEvent("error", domElement);
        listenToNonDelegatedEvent("load", domElement);
        break;
      case "details":
        listenToNonDelegatedEvent("toggle", domElement);
        break;
      case "embed":
      case "source":
      case "link":
        listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
      case "area":
      case "base":
      case "br":
      case "col":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "track":
      case "wbr":
      case "menuitem":
        for (defaultChecked in props)
          if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc))
            switch (defaultChecked) {
              case "children":
              case "dangerouslySetInnerHTML":
                throw Error(formatProdErrorMessage(137, tag));
              default:
                setProp(domElement, tag, defaultChecked, hasSrc, props, null);
            }
        return;
      default:
        if (isCustomElement(tag)) {
          for (propValue$184 in props)
            props.hasOwnProperty(propValue$184) && (hasSrc = props[propValue$184], void 0 !== hasSrc && setPropOnCustomElement(
              domElement,
              tag,
              propValue$184,
              hasSrc,
              props,
              void 0
            ));
          return;
        }
    }
    for (defaultValue in props)
      props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
  }
  function updateProperties(domElement, tag, lastProps, nextProps) {
    switch (tag) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "input":
        var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
        for (propKey in lastProps) {
          var lastProp = lastProps[propKey];
          if (lastProps.hasOwnProperty(propKey) && null != lastProp)
            switch (propKey) {
              case "checked":
                break;
              case "value":
                break;
              case "defaultValue":
                lastDefaultValue = lastProp;
              default:
                nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
            }
        }
        for (var propKey$201 in nextProps) {
          var propKey = nextProps[propKey$201];
          lastProp = lastProps[propKey$201];
          if (nextProps.hasOwnProperty(propKey$201) && (null != propKey || null != lastProp))
            switch (propKey$201) {
              case "type":
                type = propKey;
                break;
              case "name":
                name = propKey;
                break;
              case "checked":
                checked = propKey;
                break;
              case "defaultChecked":
                defaultChecked = propKey;
                break;
              case "value":
                value = propKey;
                break;
              case "defaultValue":
                defaultValue = propKey;
                break;
              case "children":
              case "dangerouslySetInnerHTML":
                if (null != propKey)
                  throw Error(formatProdErrorMessage(137, tag));
                break;
              default:
                propKey !== lastProp && setProp(
                  domElement,
                  tag,
                  propKey$201,
                  propKey,
                  nextProps,
                  lastProp
                );
            }
        }
        updateInput(
          domElement,
          value,
          defaultValue,
          lastDefaultValue,
          checked,
          defaultChecked,
          type,
          name
        );
        return;
      case "select":
        propKey = value = defaultValue = propKey$201 = null;
        for (type in lastProps)
          if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue)
            switch (type) {
              case "value":
                break;
              case "multiple":
                propKey = lastDefaultValue;
              default:
                nextProps.hasOwnProperty(type) || setProp(
                  domElement,
                  tag,
                  type,
                  null,
                  nextProps,
                  lastDefaultValue
                );
            }
        for (name in nextProps)
          if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue))
            switch (name) {
              case "value":
                propKey$201 = type;
                break;
              case "defaultValue":
                defaultValue = type;
                break;
              case "multiple":
                value = type;
              default:
                type !== lastDefaultValue && setProp(
                  domElement,
                  tag,
                  name,
                  type,
                  nextProps,
                  lastDefaultValue
                );
            }
        tag = defaultValue;
        lastProps = value;
        nextProps = propKey;
        null != propKey$201 ? updateOptions(domElement, !!lastProps, propKey$201, false) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, true) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", false));
        return;
      case "textarea":
        propKey = propKey$201 = null;
        for (defaultValue in lastProps)
          if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue))
            switch (defaultValue) {
              case "value":
                break;
              case "children":
                break;
              default:
                setProp(domElement, tag, defaultValue, null, nextProps, name);
            }
        for (value in nextProps)
          if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type))
            switch (value) {
              case "value":
                propKey$201 = name;
                break;
              case "defaultValue":
                propKey = name;
                break;
              case "children":
                break;
              case "dangerouslySetInnerHTML":
                if (null != name) throw Error(formatProdErrorMessage(91));
                break;
              default:
                name !== type && setProp(domElement, tag, value, name, nextProps, type);
            }
        updateTextarea(domElement, propKey$201, propKey);
        return;
      case "option":
        for (var propKey$217 in lastProps)
          if (propKey$201 = lastProps[propKey$217], lastProps.hasOwnProperty(propKey$217) && null != propKey$201 && !nextProps.hasOwnProperty(propKey$217))
            switch (propKey$217) {
              case "selected":
                domElement.selected = false;
                break;
              default:
                setProp(
                  domElement,
                  tag,
                  propKey$217,
                  null,
                  nextProps,
                  propKey$201
                );
            }
        for (lastDefaultValue in nextProps)
          if (propKey$201 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$201 !== propKey && (null != propKey$201 || null != propKey))
            switch (lastDefaultValue) {
              case "selected":
                domElement.selected = propKey$201 && "function" !== typeof propKey$201 && "symbol" !== typeof propKey$201;
                break;
              default:
                setProp(
                  domElement,
                  tag,
                  lastDefaultValue,
                  propKey$201,
                  nextProps,
                  propKey
                );
            }
        return;
      case "img":
      case "link":
      case "area":
      case "base":
      case "br":
      case "col":
      case "embed":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "source":
      case "track":
      case "wbr":
      case "menuitem":
        for (var propKey$222 in lastProps)
          propKey$201 = lastProps[propKey$222], lastProps.hasOwnProperty(propKey$222) && null != propKey$201 && !nextProps.hasOwnProperty(propKey$222) && setProp(domElement, tag, propKey$222, null, nextProps, propKey$201);
        for (checked in nextProps)
          if (propKey$201 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$201 !== propKey && (null != propKey$201 || null != propKey))
            switch (checked) {
              case "children":
              case "dangerouslySetInnerHTML":
                if (null != propKey$201)
                  throw Error(formatProdErrorMessage(137, tag));
                break;
              default:
                setProp(
                  domElement,
                  tag,
                  checked,
                  propKey$201,
                  nextProps,
                  propKey
                );
            }
        return;
      default:
        if (isCustomElement(tag)) {
          for (var propKey$227 in lastProps)
            propKey$201 = lastProps[propKey$227], lastProps.hasOwnProperty(propKey$227) && void 0 !== propKey$201 && !nextProps.hasOwnProperty(propKey$227) && setPropOnCustomElement(
              domElement,
              tag,
              propKey$227,
              void 0,
              nextProps,
              propKey$201
            );
          for (defaultChecked in nextProps)
            propKey$201 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$201 === propKey || void 0 === propKey$201 && void 0 === propKey || setPropOnCustomElement(
              domElement,
              tag,
              defaultChecked,
              propKey$201,
              nextProps,
              propKey
            );
          return;
        }
    }
    for (var propKey$232 in lastProps)
      propKey$201 = lastProps[propKey$232], lastProps.hasOwnProperty(propKey$232) && null != propKey$201 && !nextProps.hasOwnProperty(propKey$232) && setProp(domElement, tag, propKey$232, null, nextProps, propKey$201);
    for (lastProp in nextProps)
      propKey$201 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$201 === propKey || null == propKey$201 && null == propKey || setProp(domElement, tag, lastProp, propKey$201, nextProps, propKey);
  }
  function isLikelyStaticResource(initiatorType) {
    switch (initiatorType) {
      case "css":
      case "script":
      case "font":
      case "img":
      case "image":
      case "input":
      case "link":
        return true;
      default:
        return false;
    }
  }
  function estimateBandwidth() {
    if ("function" === typeof performance.getEntriesByType) {
      for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
        var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
        if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
          initiatorType = 0;
          duration = entry.responseEnd;
          for (i += 1; i < resourceEntries.length; i++) {
            var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
            if (overlapStartTime > duration) break;
            var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
            overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
          }
          --i;
          bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
          count++;
          if (10 < count) break;
        }
      }
      if (0 < count) return bits / count / 1e6;
    }
    return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
  }
  var eventsEnabled = null, selectionInformation = null;
  function getOwnerDocumentFromRootContainer(rootContainerElement) {
    return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
  }
  function getOwnHostContext(namespaceURI) {
    switch (namespaceURI) {
      case "http://www.w3.org/2000/svg":
        return 1;
      case "http://www.w3.org/1998/Math/MathML":
        return 2;
      default:
        return 0;
    }
  }
  function getChildHostContextProd(parentNamespace, type) {
    if (0 === parentNamespace)
      switch (type) {
        case "svg":
          return 1;
        case "math":
          return 2;
        default:
          return 0;
      }
    return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
  }
  function shouldSetTextContent(type, props) {
    return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
  }
  var currentPopstateTransitionEvent = null;
  function shouldAttemptEagerTransition() {
    var event = window.event;
    if (event && "popstate" === event.type) {
      if (event === currentPopstateTransitionEvent) return false;
      currentPopstateTransitionEvent = event;
      return true;
    }
    currentPopstateTransitionEvent = null;
    return false;
  }
  var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0, cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0, localPromise = "function" === typeof Promise ? Promise : void 0, scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
    return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
  } : scheduleTimeout;
  function handleErrorInNextTick(error) {
    setTimeout(function() {
      throw error;
    });
  }
  function isSingletonScope(type) {
    return "head" === type;
  }
  function clearHydrationBoundary(parentInstance, hydrationInstance) {
    var node = hydrationInstance, depth = 0;
    do {
      var nextNode = node.nextSibling;
      parentInstance.removeChild(node);
      if (nextNode && 8 === nextNode.nodeType)
        if (node = nextNode.data, "/$" === node || "/&" === node) {
          if (0 === depth) {
            parentInstance.removeChild(nextNode);
            retryIfBlockedOn(hydrationInstance);
            return;
          }
          depth--;
        } else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node)
          depth++;
        else if ("html" === node)
          releaseSingletonInstance(parentInstance.ownerDocument.documentElement);
        else if ("head" === node) {
          node = parentInstance.ownerDocument.head;
          releaseSingletonInstance(node);
          for (var node$jscomp$0 = node.firstChild; node$jscomp$0; ) {
            var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
            node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
            node$jscomp$0 = nextNode$jscomp$0;
          }
        } else
          "body" === node && releaseSingletonInstance(parentInstance.ownerDocument.body);
      node = nextNode;
    } while (node);
    retryIfBlockedOn(hydrationInstance);
  }
  function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
    var node = suspenseInstance;
    suspenseInstance = 0;
    do {
      var nextNode = node.nextSibling;
      1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
      if (nextNode && 8 === nextNode.nodeType)
        if (node = nextNode.data, "/$" === node)
          if (0 === suspenseInstance) break;
          else suspenseInstance--;
        else
          "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
      node = nextNode;
    } while (node);
  }
  function clearContainerSparingly(container) {
    var nextNode = container.firstChild;
    nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
    for (; nextNode; ) {
      var node = nextNode;
      nextNode = nextNode.nextSibling;
      switch (node.nodeName) {
        case "HTML":
        case "HEAD":
        case "BODY":
          clearContainerSparingly(node);
          detachDeletedInstance(node);
          continue;
        case "SCRIPT":
        case "STYLE":
          continue;
        case "LINK":
          if ("stylesheet" === node.rel.toLowerCase()) continue;
      }
      container.removeChild(node);
    }
  }
  function canHydrateInstance(instance, type, props, inRootOrSingleton) {
    for (; 1 === instance.nodeType; ) {
      var anyProps = props;
      if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
        if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type))
          break;
      } else if (!inRootOrSingleton)
        if ("input" === type && "hidden" === instance.type) {
          var name = null == anyProps.name ? null : "" + anyProps.name;
          if ("hidden" === anyProps.type && instance.getAttribute("name") === name)
            return instance;
        } else return instance;
      else if (!instance[internalHoistableMarker])
        switch (type) {
          case "meta":
            if (!instance.hasAttribute("itemprop")) break;
            return instance;
          case "link":
            name = instance.getAttribute("rel");
            if ("stylesheet" === name && instance.hasAttribute("data-precedence"))
              break;
            else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title))
              break;
            return instance;
          case "style":
            if (instance.hasAttribute("data-precedence")) break;
            return instance;
          case "script":
            name = instance.getAttribute("src");
            if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop"))
              break;
            return instance;
          default:
            return instance;
        }
      instance = getNextHydratable(instance.nextSibling);
      if (null === instance) break;
    }
    return null;
  }
  function canHydrateTextInstance(instance, text, inRootOrSingleton) {
    if ("" === text) return null;
    for (; 3 !== instance.nodeType; ) {
      if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton)
        return null;
      instance = getNextHydratable(instance.nextSibling);
      if (null === instance) return null;
    }
    return instance;
  }
  function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
    for (; 8 !== instance.nodeType; ) {
      if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton)
        return null;
      instance = getNextHydratable(instance.nextSibling);
      if (null === instance) return null;
    }
    return instance;
  }
  function isSuspenseInstancePending(instance) {
    return "$?" === instance.data || "$~" === instance.data;
  }
  function isSuspenseInstanceFallback(instance) {
    return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
  }
  function registerSuspenseInstanceRetry(instance, callback) {
    var ownerDocument = instance.ownerDocument;
    if ("$~" === instance.data) instance._reactRetry = callback;
    else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState)
      callback();
    else {
      var listener = function() {
        callback();
        ownerDocument.removeEventListener("DOMContentLoaded", listener);
      };
      ownerDocument.addEventListener("DOMContentLoaded", listener);
      instance._reactRetry = listener;
    }
  }
  function getNextHydratable(node) {
    for (; null != node; node = node.nextSibling) {
      var nodeType = node.nodeType;
      if (1 === nodeType || 3 === nodeType) break;
      if (8 === nodeType) {
        nodeType = node.data;
        if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType)
          break;
        if ("/$" === nodeType || "/&" === nodeType) return null;
      }
    }
    return node;
  }
  var previousHydratableOnEnteringScopedSingleton = null;
  function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
    hydrationInstance = hydrationInstance.nextSibling;
    for (var depth = 0; hydrationInstance; ) {
      if (8 === hydrationInstance.nodeType) {
        var data = hydrationInstance.data;
        if ("/$" === data || "/&" === data) {
          if (0 === depth)
            return getNextHydratable(hydrationInstance.nextSibling);
          depth--;
        } else
          "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
      }
      hydrationInstance = hydrationInstance.nextSibling;
    }
    return null;
  }
  function getParentHydrationBoundary(targetInstance) {
    targetInstance = targetInstance.previousSibling;
    for (var depth = 0; targetInstance; ) {
      if (8 === targetInstance.nodeType) {
        var data = targetInstance.data;
        if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
          if (0 === depth) return targetInstance;
          depth--;
        } else "/$" !== data && "/&" !== data || depth++;
      }
      targetInstance = targetInstance.previousSibling;
    }
    return null;
  }
  function resolveSingletonInstance(type, props, rootContainerInstance) {
    props = getOwnerDocumentFromRootContainer(rootContainerInstance);
    switch (type) {
      case "html":
        type = props.documentElement;
        if (!type) throw Error(formatProdErrorMessage(452));
        return type;
      case "head":
        type = props.head;
        if (!type) throw Error(formatProdErrorMessage(453));
        return type;
      case "body":
        type = props.body;
        if (!type) throw Error(formatProdErrorMessage(454));
        return type;
      default:
        throw Error(formatProdErrorMessage(451));
    }
  }
  function releaseSingletonInstance(instance) {
    for (var attributes = instance.attributes; attributes.length; )
      instance.removeAttributeNode(attributes[0]);
    detachDeletedInstance(instance);
  }
  var preloadPropsMap = /* @__PURE__ */ new Map(), preconnectsSet = /* @__PURE__ */ new Set();
  function getHoistableRoot(container) {
    return "function" === typeof container.getRootNode ? container.getRootNode() : 9 === container.nodeType ? container : container.ownerDocument;
  }
  var previousDispatcher = ReactDOMSharedInternals.d;
  ReactDOMSharedInternals.d = {
    f: flushSyncWork,
    r: requestFormReset,
    D: prefetchDNS,
    C: preconnect,
    L: preload2,
    m: preloadModule,
    X: preinitScript,
    S: preinitStyle,
    M: preinitModuleScript
  };
  function flushSyncWork() {
    var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
    return previousWasRendering || wasRendering;
  }
  function requestFormReset(form) {
    var formInst = getInstanceFromNode(form);
    null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
  }
  var globalDocument = "undefined" === typeof document ? null : document;
  function preconnectAs(rel, href, crossOrigin) {
    var ownerDocument = globalDocument;
    if (ownerDocument && "string" === typeof href && href) {
      var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
      limitedEscapedHref = 'link[rel="' + rel + '"][href="' + limitedEscapedHref + '"]';
      "string" === typeof crossOrigin && (limitedEscapedHref += '[crossorigin="' + crossOrigin + '"]');
      preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = { rel, crossOrigin, href }, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
    }
  }
  function prefetchDNS(href) {
    previousDispatcher.D(href);
    preconnectAs("dns-prefetch", href, null);
  }
  function preconnect(href, crossOrigin) {
    previousDispatcher.C(href, crossOrigin);
    preconnectAs("preconnect", href, crossOrigin);
  }
  function preload2(href, as, options2) {
    previousDispatcher.L(href, as, options2);
    var ownerDocument = globalDocument;
    if (ownerDocument && href && as) {
      var preloadSelector = 'link[rel="preload"][as="' + escapeSelectorAttributeValueInsideDoubleQuotes(as) + '"]';
      "image" === as ? options2 && options2.imageSrcSet ? (preloadSelector += '[imagesrcset="' + escapeSelectorAttributeValueInsideDoubleQuotes(
        options2.imageSrcSet
      ) + '"]', "string" === typeof options2.imageSizes && (preloadSelector += '[imagesizes="' + escapeSelectorAttributeValueInsideDoubleQuotes(
        options2.imageSizes
      ) + '"]')) : preloadSelector += '[href="' + escapeSelectorAttributeValueInsideDoubleQuotes(href) + '"]' : preloadSelector += '[href="' + escapeSelectorAttributeValueInsideDoubleQuotes(href) + '"]';
      var key = preloadSelector;
      switch (as) {
        case "style":
          key = getStyleKey(href);
          break;
        case "script":
          key = getScriptKey(href);
      }
      preloadPropsMap.has(key) || (href = assign(
        {
          rel: "preload",
          href: "image" === as && options2 && options2.imageSrcSet ? void 0 : href,
          as
        },
        options2
      ), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key)) || (as = ownerDocument.createElement("link"), setInitialProperties(as, "link", href), markNodeAsHoistable(as), ownerDocument.head.appendChild(as)));
    }
  }
  function preloadModule(href, options2) {
    previousDispatcher.m(href, options2);
    var ownerDocument = globalDocument;
    if (ownerDocument && href) {
      var as = options2 && "string" === typeof options2.as ? options2.as : "script", preloadSelector = 'link[rel="modulepreload"][as="' + escapeSelectorAttributeValueInsideDoubleQuotes(as) + '"][href="' + escapeSelectorAttributeValueInsideDoubleQuotes(href) + '"]', key = preloadSelector;
      switch (as) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          key = getScriptKey(href);
      }
      if (!preloadPropsMap.has(key) && (href = assign({ rel: "modulepreload", href }, options2), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
        switch (as) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (ownerDocument.querySelector(getScriptSelectorFromKey(key)))
              return;
        }
        as = ownerDocument.createElement("link");
        setInitialProperties(as, "link", href);
        markNodeAsHoistable(as);
        ownerDocument.head.appendChild(as);
      }
    }
  }
  function preinitStyle(href, precedence, options2) {
    previousDispatcher.S(href, precedence, options2);
    var ownerDocument = globalDocument;
    if (ownerDocument && href) {
      var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
      precedence = precedence || "default";
      var resource = styles.get(key);
      if (!resource) {
        var state = { loading: 0, preload: null };
        if (resource = ownerDocument.querySelector(
          getStylesheetSelectorFromKey(key)
        ))
          state.loading = 5;
        else {
          href = assign(
            { rel: "stylesheet", href, "data-precedence": precedence },
            options2
          );
          (options2 = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options2);
          var link = resource = ownerDocument.createElement("link");
          markNodeAsHoistable(link);
          setInitialProperties(link, "link", href);
          link._p = new Promise(function(resolve, reject) {
            link.onload = resolve;
            link.onerror = reject;
          });
          link.addEventListener("load", function() {
            state.loading |= 1;
          });
          link.addEventListener("error", function() {
            state.loading |= 2;
          });
          state.loading |= 4;
          insertStylesheet(resource, precedence, ownerDocument);
        }
        resource = {
          type: "stylesheet",
          instance: resource,
          count: 1,
          state
        };
        styles.set(key, resource);
      }
    }
  }
  function preinitScript(src, options2) {
    previousDispatcher.X(src, options2);
    var ownerDocument = globalDocument;
    if (ownerDocument && src) {
      var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
      resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({ src, async: true }, options2), (options2 = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options2), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
        type: "script",
        instance: resource,
        count: 1,
        state: null
      }, scripts.set(key, resource));
    }
  }
  function preinitModuleScript(src, options2) {
    previousDispatcher.M(src, options2);
    var ownerDocument = globalDocument;
    if (ownerDocument && src) {
      var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
      resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({ src, async: true, type: "module" }, options2), (options2 = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options2), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
        type: "script",
        instance: resource,
        count: 1,
        state: null
      }, scripts.set(key, resource));
    }
  }
  function getResource(type, currentProps, pendingProps, currentResource) {
    var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
    if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
    switch (type) {
      case "meta":
      case "title":
        return null;
      case "style":
        return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (currentProps = getStyleKey(pendingProps.href), pendingProps = getResourcesFromRoot(
          JSCompiler_inline_result
        ).hoistableStyles, currentResource = pendingProps.get(currentProps), currentResource || (currentResource = {
          type: "style",
          instance: null,
          count: 0,
          state: null
        }, pendingProps.set(currentProps, currentResource)), currentResource) : { type: "void", instance: null, count: 0, state: null };
      case "link":
        if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
          type = getStyleKey(pendingProps.href);
          var styles$243 = getResourcesFromRoot(
            JSCompiler_inline_result
          ).hoistableStyles, resource$244 = styles$243.get(type);
          resource$244 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$244 = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: { loading: 0, preload: null }
          }, styles$243.set(type, resource$244), (styles$243 = JSCompiler_inline_result.querySelector(
            getStylesheetSelectorFromKey(type)
          )) && !styles$243._p && (resource$244.instance = styles$243, resource$244.state.loading = 5), preloadPropsMap.has(type) || (pendingProps = {
            rel: "preload",
            as: "style",
            href: pendingProps.href,
            crossOrigin: pendingProps.crossOrigin,
            integrity: pendingProps.integrity,
            media: pendingProps.media,
            hrefLang: pendingProps.hrefLang,
            referrerPolicy: pendingProps.referrerPolicy
          }, preloadPropsMap.set(type, pendingProps), styles$243 || preloadStylesheet(
            JSCompiler_inline_result,
            type,
            pendingProps,
            resource$244.state
          )));
          if (currentProps && null === currentResource)
            throw Error(formatProdErrorMessage(528, ""));
          return resource$244;
        }
        if (currentProps && null !== currentResource)
          throw Error(formatProdErrorMessage(529, ""));
        return null;
      case "script":
        return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (currentProps = getScriptKey(pendingProps), pendingProps = getResourcesFromRoot(
          JSCompiler_inline_result
        ).hoistableScripts, currentResource = pendingProps.get(currentProps), currentResource || (currentResource = {
          type: "script",
          instance: null,
          count: 0,
          state: null
        }, pendingProps.set(currentProps, currentResource)), currentResource) : { type: "void", instance: null, count: 0, state: null };
      default:
        throw Error(formatProdErrorMessage(444, type));
    }
  }
  function getStyleKey(href) {
    return 'href="' + escapeSelectorAttributeValueInsideDoubleQuotes(href) + '"';
  }
  function getStylesheetSelectorFromKey(key) {
    return 'link[rel="stylesheet"][' + key + "]";
  }
  function stylesheetPropsFromRawProps(rawProps) {
    return assign({}, rawProps, {
      "data-precedence": rawProps.precedence,
      precedence: null
    });
  }
  function preloadStylesheet(ownerDocument, key, preloadProps, state) {
    ownerDocument.querySelector('link[rel="preload"][as="style"][' + key + "]") ? state.loading = 1 : (key = ownerDocument.createElement("link"), state.preload = key, key.addEventListener("load", function() {
      return state.loading |= 1;
    }), key.addEventListener("error", function() {
      return state.loading |= 2;
    }), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key));
  }
  function getScriptKey(src) {
    return '[src="' + escapeSelectorAttributeValueInsideDoubleQuotes(src) + '"]';
  }
  function getScriptSelectorFromKey(key) {
    return "script[async]" + key;
  }
  function acquireResource(hoistableRoot, resource, props) {
    resource.count++;
    if (null === resource.instance)
      switch (resource.type) {
        case "style":
          var instance = hoistableRoot.querySelector(
            'style[data-href~="' + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + '"]'
          );
          if (instance)
            return resource.instance = instance, markNodeAsHoistable(instance), instance;
          var styleProps = assign({}, props, {
            "data-href": props.href,
            "data-precedence": props.precedence,
            href: null,
            precedence: null
          });
          instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement(
            "style"
          );
          markNodeAsHoistable(instance);
          setInitialProperties(instance, "style", styleProps);
          insertStylesheet(instance, props.precedence, hoistableRoot);
          return resource.instance = instance;
        case "stylesheet":
          styleProps = getStyleKey(props.href);
          var instance$249 = hoistableRoot.querySelector(
            getStylesheetSelectorFromKey(styleProps)
          );
          if (instance$249)
            return resource.state.loading |= 4, resource.instance = instance$249, markNodeAsHoistable(instance$249), instance$249;
          instance = stylesheetPropsFromRawProps(props);
          (styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
          instance$249 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
          markNodeAsHoistable(instance$249);
          var linkInstance = instance$249;
          linkInstance._p = new Promise(function(resolve, reject) {
            linkInstance.onload = resolve;
            linkInstance.onerror = reject;
          });
          setInitialProperties(instance$249, "link", instance);
          resource.state.loading |= 4;
          insertStylesheet(instance$249, props.precedence, hoistableRoot);
          return resource.instance = instance$249;
        case "script":
          instance$249 = getScriptKey(props.src);
          if (styleProps = hoistableRoot.querySelector(
            getScriptSelectorFromKey(instance$249)
          ))
            return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
          instance = props;
          if (styleProps = preloadPropsMap.get(instance$249))
            instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
          hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
          styleProps = hoistableRoot.createElement("script");
          markNodeAsHoistable(styleProps);
          setInitialProperties(styleProps, "link", instance);
          hoistableRoot.head.appendChild(styleProps);
          return resource.instance = styleProps;
        case "void":
          return null;
        default:
          throw Error(formatProdErrorMessage(443, resource.type));
      }
    else
      "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
    return resource.instance;
  }
  function insertStylesheet(instance, precedence, root2) {
    for (var nodes = root2.querySelectorAll(
      'link[rel="stylesheet"][data-precedence],style[data-precedence]'
    ), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.dataset.precedence === precedence) prior = node;
      else if (prior !== last) break;
    }
    prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root2.nodeType ? root2.head : root2, precedence.insertBefore(instance, precedence.firstChild));
  }
  function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
    null == stylesheetProps.crossOrigin && (stylesheetProps.crossOrigin = preloadProps.crossOrigin);
    null == stylesheetProps.referrerPolicy && (stylesheetProps.referrerPolicy = preloadProps.referrerPolicy);
    null == stylesheetProps.title && (stylesheetProps.title = preloadProps.title);
  }
  function adoptPreloadPropsForScript(scriptProps, preloadProps) {
    null == scriptProps.crossOrigin && (scriptProps.crossOrigin = preloadProps.crossOrigin);
    null == scriptProps.referrerPolicy && (scriptProps.referrerPolicy = preloadProps.referrerPolicy);
    null == scriptProps.integrity && (scriptProps.integrity = preloadProps.integrity);
  }
  var tagCaches = null;
  function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
    if (null === tagCaches) {
      var cache = /* @__PURE__ */ new Map();
      var caches = tagCaches = /* @__PURE__ */ new Map();
      caches.set(ownerDocument, cache);
    } else
      caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
    if (cache.has(type)) return cache;
    cache.set(type, null);
    ownerDocument = ownerDocument.getElementsByTagName(type);
    for (caches = 0; caches < ownerDocument.length; caches++) {
      var node = ownerDocument[caches];
      if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
        var nodeKey = node.getAttribute(keyAttribute) || "";
        nodeKey = type + nodeKey;
        var existing = cache.get(nodeKey);
        existing ? existing.push(node) : cache.set(nodeKey, [node]);
      }
    }
    return cache;
  }
  function mountHoistable(hoistableRoot, type, instance) {
    hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
    hoistableRoot.head.insertBefore(
      instance,
      "title" === type ? hoistableRoot.querySelector("head > title") : null
    );
  }
  function isHostHoistableType(type, props, hostContext) {
    if (1 === hostContext || null != props.itemProp) return false;
    switch (type) {
      case "meta":
      case "title":
        return true;
      case "style":
        if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href)
          break;
        return true;
      case "link":
        if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError)
          break;
        switch (props.rel) {
          case "stylesheet":
            return type = props.disabled, "string" === typeof props.precedence && null == type;
          default:
            return true;
        }
      case "script":
        if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src)
          return true;
    }
    return false;
  }
  function preloadResource(resource) {
    return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? false : true;
  }
  function suspendResource(state, hoistableRoot, resource, props) {
    if ("stylesheet" === resource.type && ("string" !== typeof props.media || false !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
      if (null === resource.instance) {
        var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(
          getStylesheetSelectorFromKey(key)
        );
        if (instance) {
          hoistableRoot = instance._p;
          null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
          resource.state.loading |= 4;
          resource.instance = instance;
          markNodeAsHoistable(instance);
          return;
        }
        instance = hoistableRoot.ownerDocument || hoistableRoot;
        props = stylesheetPropsFromRawProps(props);
        (key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
        instance = instance.createElement("link");
        markNodeAsHoistable(instance);
        var linkInstance = instance;
        linkInstance._p = new Promise(function(resolve, reject) {
          linkInstance.onload = resolve;
          linkInstance.onerror = reject;
        });
        setInitialProperties(instance, "link", props);
        resource.instance = instance;
      }
      null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
      state.stylesheets.set(resource, hoistableRoot);
      (hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
    }
  }
  var estimatedBytesWithinLimit = 0;
  function waitForCommitToBeReady(state, timeoutOffset) {
    state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
    return 0 < state.count || 0 < state.imgCount ? function(commit) {
      var stylesheetTimer = setTimeout(function() {
        state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
        if (state.unsuspend) {
          var unsuspend = state.unsuspend;
          state.unsuspend = null;
          unsuspend();
        }
      }, 6e4 + timeoutOffset);
      0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
      var imgTimer = setTimeout(
        function() {
          state.waitingForImages = false;
          if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
            var unsuspend = state.unsuspend;
            state.unsuspend = null;
            unsuspend();
          }
        },
        (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset
      );
      state.unsuspend = commit;
      return function() {
        state.unsuspend = null;
        clearTimeout(stylesheetTimer);
        clearTimeout(imgTimer);
      };
    } : null;
  }
  function onUnsuspend() {
    this.count--;
    if (0 === this.count && (0 === this.imgCount || !this.waitingForImages)) {
      if (this.stylesheets) insertSuspendedStylesheets(this, this.stylesheets);
      else if (this.unsuspend) {
        var unsuspend = this.unsuspend;
        this.unsuspend = null;
        unsuspend();
      }
    }
  }
  var precedencesByRoot = null;
  function insertSuspendedStylesheets(state, resources) {
    state.stylesheets = null;
    null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
  }
  function insertStylesheetIntoRoot(root2, resource) {
    if (!(resource.state.loading & 4)) {
      var precedences = precedencesByRoot.get(root2);
      if (precedences) var last = precedences.get(null);
      else {
        precedences = /* @__PURE__ */ new Map();
        precedencesByRoot.set(root2, precedences);
        for (var nodes = root2.querySelectorAll(
          "link[data-precedence],style[data-precedence]"
        ), i = 0; i < nodes.length; i++) {
          var node = nodes[i];
          if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media"))
            precedences.set(node.dataset.precedence, node), last = node;
        }
        last && precedences.set(null, last);
      }
      nodes = resource.instance;
      node = nodes.getAttribute("data-precedence");
      i = precedences.get(node) || last;
      i === last && precedences.set(null, nodes);
      precedences.set(node, nodes);
      this.count++;
      last = onUnsuspend.bind(this);
      nodes.addEventListener("load", last);
      nodes.addEventListener("error", last);
      i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root2 = 9 === root2.nodeType ? root2.head : root2, root2.insertBefore(nodes, root2.firstChild));
      resource.state.loading |= 4;
    }
  }
  var HostTransitionContext = {
    $$typeof: REACT_CONTEXT_TYPE,
    Provider: null,
    Consumer: null,
    _currentValue: sharedNotPendingObject,
    _currentValue2: sharedNotPendingObject,
    _threadCount: 0
  };
  function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
    this.tag = 1;
    this.containerInfo = containerInfo;
    this.pingCache = this.current = this.pendingChildren = null;
    this.timeoutHandle = -1;
    this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
    this.callbackPriority = 0;
    this.expirationTimes = createLaneMap(-1);
    this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
    this.entanglements = createLaneMap(0);
    this.hiddenUpdates = createLaneMap(null);
    this.identifierPrefix = identifierPrefix;
    this.onUncaughtError = onUncaughtError;
    this.onCaughtError = onCaughtError;
    this.onRecoverableError = onRecoverableError;
    this.pooledCache = null;
    this.pooledCacheLanes = 0;
    this.formState = formState;
    this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
    containerInfo = new FiberRootNode(
      containerInfo,
      tag,
      hydrate,
      identifierPrefix,
      onUncaughtError,
      onCaughtError,
      onRecoverableError,
      onDefaultTransitionIndicator,
      formState
    );
    tag = 1;
    true === isStrictMode && (tag |= 24);
    isStrictMode = createFiberImplClass(3, null, null, tag);
    containerInfo.current = isStrictMode;
    isStrictMode.stateNode = containerInfo;
    tag = createCache();
    tag.refCount++;
    containerInfo.pooledCache = tag;
    tag.refCount++;
    isStrictMode.memoizedState = {
      element: initialChildren,
      isDehydrated: hydrate,
      cache: tag
    };
    initializeUpdateQueue(isStrictMode);
    return containerInfo;
  }
  function getContextForSubtree(parentComponent) {
    if (!parentComponent) return emptyContextObject;
    parentComponent = emptyContextObject;
    return parentComponent;
  }
  function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
    parentComponent = getContextForSubtree(parentComponent);
    null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
    container = createUpdate(lane);
    container.payload = { element };
    callback = void 0 === callback ? null : callback;
    null !== callback && (container.callback = callback);
    element = enqueueUpdate(rootFiber, container, lane);
    null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
  }
  function markRetryLaneImpl(fiber, retryLane) {
    fiber = fiber.memoizedState;
    if (null !== fiber && null !== fiber.dehydrated) {
      var a = fiber.retryLane;
      fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
    }
  }
  function markRetryLaneIfNotHydrated(fiber, retryLane) {
    markRetryLaneImpl(fiber, retryLane);
    (fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
  }
  function attemptContinuousHydration(fiber) {
    if (13 === fiber.tag || 31 === fiber.tag) {
      var root2 = enqueueConcurrentRenderForLane(fiber, 67108864);
      null !== root2 && scheduleUpdateOnFiber(root2, fiber, 67108864);
      markRetryLaneIfNotHydrated(fiber, 67108864);
    }
  }
  function attemptHydrationAtCurrentPriority(fiber) {
    if (13 === fiber.tag || 31 === fiber.tag) {
      var lane = requestUpdateLane();
      lane = getBumpedLaneForHydrationByLane(lane);
      var root2 = enqueueConcurrentRenderForLane(fiber, lane);
      null !== root2 && scheduleUpdateOnFiber(root2, fiber, lane);
      markRetryLaneIfNotHydrated(fiber, lane);
    }
  }
  var _enabled = true;
  function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
    var prevTransition = ReactSharedInternals.T;
    ReactSharedInternals.T = null;
    var previousPriority = ReactDOMSharedInternals.p;
    try {
      ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
    } finally {
      ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
    }
  }
  function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
    var prevTransition = ReactSharedInternals.T;
    ReactSharedInternals.T = null;
    var previousPriority = ReactDOMSharedInternals.p;
    try {
      ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
    } finally {
      ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
    }
  }
  function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
    if (_enabled) {
      var blockedOn = findInstanceBlockingEvent(nativeEvent);
      if (null === blockedOn)
        dispatchEventForPluginEventSystem(
          domEventName,
          eventSystemFlags,
          nativeEvent,
          return_targetInst,
          targetContainer
        ), clearIfContinuousEvent(domEventName, nativeEvent);
      else if (queueIfContinuousEvent(
        blockedOn,
        domEventName,
        eventSystemFlags,
        targetContainer,
        nativeEvent
      ))
        nativeEvent.stopPropagation();
      else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
        for (; null !== blockedOn; ) {
          var fiber = getInstanceFromNode(blockedOn);
          if (null !== fiber)
            switch (fiber.tag) {
              case 3:
                fiber = fiber.stateNode;
                if (fiber.current.memoizedState.isDehydrated) {
                  var lanes = getHighestPriorityLanes(fiber.pendingLanes);
                  if (0 !== lanes) {
                    var root2 = fiber;
                    root2.pendingLanes |= 2;
                    for (root2.entangledLanes |= 2; lanes; ) {
                      var lane = 1 << 31 - clz32(lanes);
                      root2.entanglements[1] |= lane;
                      lanes &= ~lane;
                    }
                    ensureRootIsScheduled(fiber);
                    0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0));
                  }
                }
                break;
              case 31:
              case 13:
                root2 = enqueueConcurrentRenderForLane(fiber, 2), null !== root2 && scheduleUpdateOnFiber(root2, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
            }
          fiber = findInstanceBlockingEvent(nativeEvent);
          null === fiber && dispatchEventForPluginEventSystem(
            domEventName,
            eventSystemFlags,
            nativeEvent,
            return_targetInst,
            targetContainer
          );
          if (fiber === blockedOn) break;
          blockedOn = fiber;
        }
        null !== blockedOn && nativeEvent.stopPropagation();
      } else
        dispatchEventForPluginEventSystem(
          domEventName,
          eventSystemFlags,
          nativeEvent,
          null,
          targetContainer
        );
    }
  }
  function findInstanceBlockingEvent(nativeEvent) {
    nativeEvent = getEventTarget(nativeEvent);
    return findInstanceBlockingTarget(nativeEvent);
  }
  var return_targetInst = null;
  function findInstanceBlockingTarget(targetNode) {
    return_targetInst = null;
    targetNode = getClosestInstanceFromNode(targetNode);
    if (null !== targetNode) {
      var nearestMounted = getNearestMountedFiber(targetNode);
      if (null === nearestMounted) targetNode = null;
      else {
        var tag = nearestMounted.tag;
        if (13 === tag) {
          targetNode = getSuspenseInstanceFromFiber(nearestMounted);
          if (null !== targetNode) return targetNode;
          targetNode = null;
        } else if (31 === tag) {
          targetNode = getActivityInstanceFromFiber(nearestMounted);
          if (null !== targetNode) return targetNode;
          targetNode = null;
        } else if (3 === tag) {
          if (nearestMounted.stateNode.current.memoizedState.isDehydrated)
            return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
          targetNode = null;
        } else nearestMounted !== targetNode && (targetNode = null);
      }
    }
    return_targetInst = targetNode;
    return null;
  }
  function getEventPriority(domEventName) {
    switch (domEventName) {
      case "beforetoggle":
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "resize":
      case "seeked":
      case "submit":
      case "toggle":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 2;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "scroll":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 8;
      case "message":
        switch (getCurrentPriorityLevel()) {
          case ImmediatePriority:
            return 2;
          case UserBlockingPriority:
            return 8;
          case NormalPriority$1:
          case LowPriority:
            return 32;
          case IdlePriority:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var hasScheduledReplayAttempt = false, queuedFocus = null, queuedDrag = null, queuedMouse = null, queuedPointers = /* @__PURE__ */ new Map(), queuedPointerCaptures = /* @__PURE__ */ new Map(), queuedExplicitHydrationTargets = [], discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(
    " "
  );
  function clearIfContinuousEvent(domEventName, nativeEvent) {
    switch (domEventName) {
      case "focusin":
      case "focusout":
        queuedFocus = null;
        break;
      case "dragenter":
      case "dragleave":
        queuedDrag = null;
        break;
      case "mouseover":
      case "mouseout":
        queuedMouse = null;
        break;
      case "pointerover":
      case "pointerout":
        queuedPointers.delete(nativeEvent.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        queuedPointerCaptures.delete(nativeEvent.pointerId);
    }
  }
  function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
    if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent)
      return existingQueuedEvent = {
        blockedOn,
        domEventName,
        eventSystemFlags,
        nativeEvent,
        targetContainers: [targetContainer]
      }, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
    existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
    blockedOn = existingQueuedEvent.targetContainers;
    null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
    return existingQueuedEvent;
  }
  function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
    switch (domEventName) {
      case "focusin":
        return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(
          queuedFocus,
          blockedOn,
          domEventName,
          eventSystemFlags,
          targetContainer,
          nativeEvent
        ), true;
      case "dragenter":
        return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(
          queuedDrag,
          blockedOn,
          domEventName,
          eventSystemFlags,
          targetContainer,
          nativeEvent
        ), true;
      case "mouseover":
        return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(
          queuedMouse,
          blockedOn,
          domEventName,
          eventSystemFlags,
          targetContainer,
          nativeEvent
        ), true;
      case "pointerover":
        var pointerId = nativeEvent.pointerId;
        queuedPointers.set(
          pointerId,
          accumulateOrCreateContinuousQueuedReplayableEvent(
            queuedPointers.get(pointerId) || null,
            blockedOn,
            domEventName,
            eventSystemFlags,
            targetContainer,
            nativeEvent
          )
        );
        return true;
      case "gotpointercapture":
        return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(
          pointerId,
          accumulateOrCreateContinuousQueuedReplayableEvent(
            queuedPointerCaptures.get(pointerId) || null,
            blockedOn,
            domEventName,
            eventSystemFlags,
            targetContainer,
            nativeEvent
          )
        ), true;
    }
    return false;
  }
  function attemptExplicitHydrationTarget(queuedTarget) {
    var targetInst = getClosestInstanceFromNode(queuedTarget.target);
    if (null !== targetInst) {
      var nearestMounted = getNearestMountedFiber(targetInst);
      if (null !== nearestMounted) {
        if (targetInst = nearestMounted.tag, 13 === targetInst) {
          if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
            queuedTarget.blockedOn = targetInst;
            runWithPriority(queuedTarget.priority, function() {
              attemptHydrationAtCurrentPriority(nearestMounted);
            });
            return;
          }
        } else if (31 === targetInst) {
          if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
            queuedTarget.blockedOn = targetInst;
            runWithPriority(queuedTarget.priority, function() {
              attemptHydrationAtCurrentPriority(nearestMounted);
            });
            return;
          }
        } else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
          queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
          return;
        }
      }
    }
    queuedTarget.blockedOn = null;
  }
  function attemptReplayContinuousQueuedEvent(queuedEvent) {
    if (null !== queuedEvent.blockedOn) return false;
    for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length; ) {
      var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
      if (null === nextBlockedOn) {
        nextBlockedOn = queuedEvent.nativeEvent;
        var nativeEventClone = new nextBlockedOn.constructor(
          nextBlockedOn.type,
          nextBlockedOn
        );
        currentReplayingEvent = nativeEventClone;
        nextBlockedOn.target.dispatchEvent(nativeEventClone);
        currentReplayingEvent = null;
      } else
        return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, false;
      targetContainers.shift();
    }
    return true;
  }
  function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
    attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
  }
  function replayUnblockedEvents() {
    hasScheduledReplayAttempt = false;
    null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
    null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
    null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
    queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
    queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
  }
  function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
    queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = true, Scheduler.unstable_scheduleCallback(
      Scheduler.unstable_NormalPriority,
      replayUnblockedEvents
    )));
  }
  var lastScheduledReplayQueue = null;
  function scheduleReplayQueueIfNeeded(formReplayingQueue) {
    lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(
      Scheduler.unstable_NormalPriority,
      function() {
        lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
        for (var i = 0; i < formReplayingQueue.length; i += 3) {
          var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
          if ("function" !== typeof submitterOrAction)
            if (null === findInstanceBlockingTarget(submitterOrAction || form))
              continue;
            else break;
          var formInst = getInstanceFromNode(form);
          null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(
            formInst,
            {
              pending: true,
              data: formData,
              method: form.method,
              action: submitterOrAction
            },
            submitterOrAction,
            formData
          ));
        }
      }
    ));
  }
  function retryIfBlockedOn(unblocked) {
    function unblock(queuedEvent) {
      return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
    }
    null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
    null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
    null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
    queuedPointers.forEach(unblock);
    queuedPointerCaptures.forEach(unblock);
    for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
      var queuedTarget = queuedExplicitHydrationTargets[i];
      queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
    }
    for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn); )
      attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
    i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
    if (null != i)
      for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
        var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
        if ("function" === typeof submitterOrAction)
          formProps || scheduleReplayQueueIfNeeded(i);
        else if (formProps) {
          var action = null;
          if (submitterOrAction && submitterOrAction.hasAttribute("formAction"))
            if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null)
              action = formProps.formAction;
            else {
              if (null !== findInstanceBlockingTarget(form)) continue;
            }
          else action = formProps.action;
          "function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
          scheduleReplayQueueIfNeeded(i);
        }
      }
  }
  function defaultOnDefaultTransitionIndicator() {
    function handleNavigate(event) {
      event.canIntercept && "react-transition" === event.info && event.intercept({
        handler: function() {
          return new Promise(function(resolve) {
            return pendingResolve = resolve;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function handleNavigateComplete() {
      null !== pendingResolve && (pendingResolve(), pendingResolve = null);
      isCancelled || setTimeout(startFakeNavigation, 20);
    }
    function startFakeNavigation() {
      if (!isCancelled && !navigation.transition) {
        var currentEntry = navigation.currentEntry;
        currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
          state: currentEntry.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if ("object" === typeof navigation) {
      var isCancelled = false, pendingResolve = null;
      navigation.addEventListener("navigate", handleNavigate);
      navigation.addEventListener("navigatesuccess", handleNavigateComplete);
      navigation.addEventListener("navigateerror", handleNavigateComplete);
      setTimeout(startFakeNavigation, 100);
      return function() {
        isCancelled = true;
        navigation.removeEventListener("navigate", handleNavigate);
        navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
        navigation.removeEventListener("navigateerror", handleNavigateComplete);
        null !== pendingResolve && (pendingResolve(), pendingResolve = null);
      };
    }
  }
  function ReactDOMRoot(internalRoot) {
    this._internalRoot = internalRoot;
  }
  ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
    var root2 = this._internalRoot;
    if (null === root2) throw Error(formatProdErrorMessage(409));
    var current = root2.current, lane = requestUpdateLane();
    updateContainerImpl(current, lane, children, root2, null, null);
  };
  ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
    var root2 = this._internalRoot;
    if (null !== root2) {
      this._internalRoot = null;
      var container = root2.containerInfo;
      updateContainerImpl(root2.current, 2, null, root2, null, null);
      flushSyncWork$1();
      container[internalContainerInstanceKey] = null;
    }
  };
  function ReactDOMHydrationRoot(internalRoot) {
    this._internalRoot = internalRoot;
  }
  ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
    if (target) {
      var updatePriority = resolveUpdatePriority();
      target = { blockedOn: null, target, priority: updatePriority };
      for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++) ;
      queuedExplicitHydrationTargets.splice(i, 0, target);
      0 === i && attemptExplicitHydrationTarget(target);
    }
  };
  var isomorphicReactPackageVersion$jscomp$inline_1840 = React2.version;
  if ("19.2.4" !== isomorphicReactPackageVersion$jscomp$inline_1840)
    throw Error(
      formatProdErrorMessage(
        527,
        isomorphicReactPackageVersion$jscomp$inline_1840,
        "19.2.4"
      )
    );
  ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
    var fiber = componentOrElement._reactInternals;
    if (void 0 === fiber) {
      if ("function" === typeof componentOrElement.render)
        throw Error(formatProdErrorMessage(188));
      componentOrElement = Object.keys(componentOrElement).join(",");
      throw Error(formatProdErrorMessage(268, componentOrElement));
    }
    componentOrElement = findCurrentFiberUsingSlowPath(fiber);
    componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
    componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
    return componentOrElement;
  };
  var internals$jscomp$inline_2347 = {
    bundleType: 0,
    version: "19.2.4",
    rendererPackageName: "react-dom",
    currentDispatcherRef: ReactSharedInternals,
    reconcilerVersion: "19.2.4"
  };
  if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
    var hook$jscomp$inline_2348 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!hook$jscomp$inline_2348.isDisabled && hook$jscomp$inline_2348.supportsFiber)
      try {
        rendererID = hook$jscomp$inline_2348.inject(
          internals$jscomp$inline_2347
        ), injectedHook = hook$jscomp$inline_2348;
      } catch (err) {
      }
  }
  reactDomClient_production.createRoot = function(container, options2) {
    if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
    var isStrictMode = false, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
    null !== options2 && void 0 !== options2 && (true === options2.unstable_strictMode && (isStrictMode = true), void 0 !== options2.identifierPrefix && (identifierPrefix = options2.identifierPrefix), void 0 !== options2.onUncaughtError && (onUncaughtError = options2.onUncaughtError), void 0 !== options2.onCaughtError && (onCaughtError = options2.onCaughtError), void 0 !== options2.onRecoverableError && (onRecoverableError = options2.onRecoverableError));
    options2 = createFiberRoot(
      container,
      1,
      false,
      null,
      null,
      isStrictMode,
      identifierPrefix,
      null,
      onUncaughtError,
      onCaughtError,
      onRecoverableError,
      defaultOnDefaultTransitionIndicator
    );
    container[internalContainerInstanceKey] = options2.current;
    listenToAllSupportedEvents(container);
    return new ReactDOMRoot(options2);
  };
  reactDomClient_production.hydrateRoot = function(container, initialChildren, options2) {
    if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
    var isStrictMode = false, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError, formState = null;
    null !== options2 && void 0 !== options2 && (true === options2.unstable_strictMode && (isStrictMode = true), void 0 !== options2.identifierPrefix && (identifierPrefix = options2.identifierPrefix), void 0 !== options2.onUncaughtError && (onUncaughtError = options2.onUncaughtError), void 0 !== options2.onCaughtError && (onCaughtError = options2.onCaughtError), void 0 !== options2.onRecoverableError && (onRecoverableError = options2.onRecoverableError), void 0 !== options2.formState && (formState = options2.formState));
    initialChildren = createFiberRoot(
      container,
      1,
      true,
      initialChildren,
      null != options2 ? options2 : null,
      isStrictMode,
      identifierPrefix,
      formState,
      onUncaughtError,
      onCaughtError,
      onRecoverableError,
      defaultOnDefaultTransitionIndicator
    );
    initialChildren.context = getContextForSubtree(null);
    options2 = initialChildren.current;
    isStrictMode = requestUpdateLane();
    isStrictMode = getBumpedLaneForHydrationByLane(isStrictMode);
    identifierPrefix = createUpdate(isStrictMode);
    identifierPrefix.callback = null;
    enqueueUpdate(options2, identifierPrefix, isStrictMode);
    options2 = isStrictMode;
    initialChildren.current.lanes = options2;
    markRootUpdated$1(initialChildren, options2);
    ensureRootIsScheduled(initialChildren);
    container[internalContainerInstanceKey] = initialChildren.current;
    listenToAllSupportedEvents(container);
    return new ReactDOMHydrationRoot(initialChildren);
  };
  reactDomClient_production.version = "19.2.4";
  return reactDomClient_production;
}
var hasRequiredClient;
function requireClient() {
  if (hasRequiredClient) return client.exports;
  hasRequiredClient = 1;
  function checkDCE() {
    if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") {
      return;
    }
    try {
      __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
    } catch (err) {
      console.error(err);
    }
  }
  {
    checkDCE();
    client.exports = requireReactDomClient_production();
  }
  return client.exports;
}
var clientExports = requireClient();
const scriptRel = "modulepreload";
const assetsURL = function(dep) {
  return "/" + dep;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p) => Promise.resolve(p).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
    document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = (cspNonceMeta == null ? void 0 : cspNonceMeta.nonce) || (cspNonceMeta == null ? void 0 : cspNonceMeta.getAttribute("nonce"));
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
function registerSW(options = {}) {
  const {
    immediate = false,
    onNeedReload,
    onNeedRefresh,
    onOfflineReady,
    onRegistered,
    onRegisteredSW,
    onRegisterError
  } = options;
  let wb;
  let registerPromise;
  const updateServiceWorker = async (_reloadPage = true) => {
    await registerPromise;
  };
  async function register() {
    if ("serviceWorker" in navigator) {
      wb = await __vitePreload(async () => {
        const { Workbox } = await import("./workbox-window.prod.es5-BAA1jQbh.js");
        return { Workbox };
      }, true ? [] : void 0).then(({ Workbox }) => {
        return new Workbox("/sw.js", { scope: "/", type: "classic" });
      }).catch((e) => {
        onRegisterError == null ? void 0 : onRegisterError(e);
        return void 0;
      });
      if (!wb)
        return;
      {
        {
          wb.addEventListener("activated", (event) => {
            if (event.isUpdate || event.isExternal) {
              if (onNeedReload)
                onNeedReload();
              else
                window.location.reload();
            }
          });
          wb.addEventListener("installed", (event) => {
            if (!event.isUpdate) {
              onOfflineReady == null ? void 0 : onOfflineReady();
            }
          });
        }
      }
      wb.register({ immediate }).then((r) => {
        if (onRegisteredSW)
          onRegisteredSW("/sw.js", r);
        else
          onRegistered == null ? void 0 : onRegistered(r);
      }).catch((e) => {
        onRegisterError == null ? void 0 : onRegisterError(e);
      });
    }
  }
  registerPromise = register();
  return updateServiceWorker;
}
const HAPTICS_STORAGE_KEY = "jarvis_haptics_enabled";
let hapticsEnabledCache = null;
function isHapticsEnabled() {
  if (hapticsEnabledCache !== null) return hapticsEnabledCache;
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(HAPTICS_STORAGE_KEY);
    hapticsEnabledCache = stored === null ? true : stored === "true";
  } catch {
    hapticsEnabledCache = true;
  }
  return hapticsEnabledCache;
}
function setHapticsEnabled(enabled) {
  hapticsEnabledCache = enabled;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
    } catch {
    }
  }
}
function triggerVibration(pattern) {
  if (!isHapticsEnabled()) return;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
    }
  }
}
const haptics = {
  /** Subtle 10ms tick for tab switches, toggles, and sheet interactions */
  light: () => triggerVibration(10),
  /** Firm 20ms pulse for voice capture start/stop and primary action taps */
  medium: () => triggerVibration(20),
  /** Crisp double-tap confirmation for sending messages or verified actions */
  success: () => triggerVibration([15, 40, 15]),
  /** Distinct alert buzz for errors, offline blocks, or denied actions */
  error: () => triggerVibration([30, 50, 30])
};
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode2) {
  ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
  ExceptionCode2["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
class CapacitorException extends Error {
  constructor(message, code, data) {
    super(message);
    this.message = message;
    this.code = code;
    this.data = data;
  }
}
const getPlatformId = (win) => {
  var _a, _b;
  if (win === null || win === void 0 ? void 0 : win.androidBridge) {
    return "android";
  } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
    return "ios";
  } else {
    return "web";
  }
};
const createCapacitor = (win) => {
  const capCustomPlatform = win.CapacitorCustomPlatform || null;
  const cap = win.Capacitor || {};
  const Plugins = cap.Plugins = cap.Plugins || {};
  const getPlatform = () => {
    return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
  };
  const isNativePlatform = () => getPlatform() !== "web";
  const isPluginAvailable = (pluginName) => {
    const plugin = registeredPlugins.get(pluginName);
    if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
      return true;
    }
    if (getPluginHeader(pluginName)) {
      return true;
    }
    return false;
  };
  const getPluginHeader = (pluginName) => {
    var _a;
    return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
  };
  const handleError = (err) => win.console.error(err);
  const registeredPlugins = /* @__PURE__ */ new Map();
  const registerPlugin2 = (pluginName, jsImplementations = {}) => {
    const registeredPlugin = registeredPlugins.get(pluginName);
    if (registeredPlugin) {
      console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
      return registeredPlugin.proxy;
    }
    const platform = getPlatform();
    const pluginHeader = getPluginHeader(pluginName);
    let jsImplementation;
    const loadPluginImplementation = async () => {
      if (!jsImplementation && platform in jsImplementations) {
        jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
      } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
        jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
      }
      return jsImplementation;
    };
    const createPluginMethod = (impl, prop) => {
      var _a, _b;
      if (pluginHeader) {
        const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
        if (methodHeader) {
          if (methodHeader.rtype === "promise") {
            return (options) => cap.nativePromise(pluginName, prop.toString(), options);
          } else {
            return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
          }
        } else if (impl) {
          return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
        }
      } else if (impl) {
        return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
      } else {
        throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
      }
    };
    const createPluginMethodWrapper = (prop) => {
      let remove;
      const wrapper = (...args) => {
        const p = loadPluginImplementation().then((impl) => {
          const fn = createPluginMethod(impl, prop);
          if (fn) {
            const p2 = fn(...args);
            remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
            return p2;
          } else {
            throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
          }
        });
        if (prop === "addListener") {
          p.remove = async () => remove();
        }
        return p;
      };
      wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
      Object.defineProperty(wrapper, "name", {
        value: prop,
        writable: false,
        configurable: false
      });
      return wrapper;
    };
    const addListener = createPluginMethodWrapper("addListener");
    const removeListener = createPluginMethodWrapper("removeListener");
    const addListenerNative = (eventName, callback) => {
      const call = addListener({ eventName }, callback);
      const remove = async () => {
        const callbackId = await call;
        removeListener({
          eventName,
          callbackId
        }, callback);
      };
      const p = new Promise((resolve) => call.then(() => resolve({ remove })));
      p.remove = async () => {
        console.warn(`Using addListener() without 'await' is deprecated.`);
        await remove();
      };
      return p;
    };
    const proxy = new Proxy({}, {
      get(_, prop) {
        switch (prop) {
          // https://github.com/facebook/react/issues/20030
          case "$$typeof":
            return void 0;
          case "toJSON":
            return () => ({});
          case "addListener":
            return pluginHeader ? addListenerNative : addListener;
          case "removeListener":
            return removeListener;
          default:
            return createPluginMethodWrapper(prop);
        }
      }
    });
    Plugins[pluginName] = proxy;
    registeredPlugins.set(pluginName, {
      name: pluginName,
      proxy,
      platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
    });
    return proxy;
  };
  if (!cap.convertFileSrc) {
    cap.convertFileSrc = (filePath) => filePath;
  }
  cap.getPlatform = getPlatform;
  cap.handleError = handleError;
  cap.isNativePlatform = isNativePlatform;
  cap.isPluginAvailable = isPluginAvailable;
  cap.registerPlugin = registerPlugin2;
  cap.Exception = CapacitorException;
  cap.DEBUG = !!cap.DEBUG;
  cap.isLoggingEnabled = !!cap.isLoggingEnabled;
  return cap;
};
const initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
const Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
const registerPlugin = Capacitor.registerPlugin;
class WebPlugin {
  constructor() {
    this.listeners = {};
    this.retainedEventArguments = {};
    this.windowListeners = {};
  }
  addListener(eventName, listenerFunc) {
    let firstListener = false;
    const listeners2 = this.listeners[eventName];
    if (!listeners2) {
      this.listeners[eventName] = [];
      firstListener = true;
    }
    this.listeners[eventName].push(listenerFunc);
    const windowListener = this.windowListeners[eventName];
    if (windowListener && !windowListener.registered) {
      this.addWindowListener(windowListener);
    }
    if (firstListener) {
      this.sendRetainedArgumentsForEvent(eventName);
    }
    const remove = async () => this.removeListener(eventName, listenerFunc);
    const p = Promise.resolve({ remove });
    return p;
  }
  async removeAllListeners() {
    this.listeners = {};
    for (const listener in this.windowListeners) {
      this.removeWindowListener(this.windowListeners[listener]);
    }
    this.windowListeners = {};
  }
  notifyListeners(eventName, data, retainUntilConsumed) {
    const listeners2 = this.listeners[eventName];
    if (!listeners2) {
      if (retainUntilConsumed) {
        let args = this.retainedEventArguments[eventName];
        if (!args) {
          args = [];
        }
        args.push(data);
        this.retainedEventArguments[eventName] = args;
      }
      return;
    }
    listeners2.forEach((listener) => listener(data));
  }
  hasListeners(eventName) {
    var _a;
    return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
  }
  registerWindowListener(windowEventName, pluginEventName) {
    this.windowListeners[pluginEventName] = {
      registered: false,
      windowEventName,
      pluginEventName,
      handler: (event) => {
        this.notifyListeners(pluginEventName, event);
      }
    };
  }
  unimplemented(msg = "not implemented") {
    return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
  }
  unavailable(msg = "not available") {
    return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
  }
  async removeListener(eventName, listenerFunc) {
    const listeners2 = this.listeners[eventName];
    if (!listeners2) {
      return;
    }
    const index = listeners2.indexOf(listenerFunc);
    this.listeners[eventName].splice(index, 1);
    if (!this.listeners[eventName].length) {
      this.removeWindowListener(this.windowListeners[eventName]);
    }
  }
  addWindowListener(handle) {
    window.addEventListener(handle.windowEventName, handle.handler);
    handle.registered = true;
  }
  removeWindowListener(handle) {
    if (!handle) {
      return;
    }
    window.removeEventListener(handle.windowEventName, handle.handler);
    handle.registered = false;
  }
  sendRetainedArgumentsForEvent(eventName) {
    const args = this.retainedEventArguments[eventName];
    if (!args) {
      return;
    }
    delete this.retainedEventArguments[eventName];
    args.forEach((arg) => {
      this.notifyListeners(eventName, arg);
    });
  }
}
const encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
const decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
class CapacitorCookiesPluginWeb extends WebPlugin {
  async getCookies() {
    const cookies = document.cookie;
    const cookieMap = {};
    cookies.split(";").forEach((cookie) => {
      if (cookie.length <= 0)
        return;
      let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
      key = decode(key).trim();
      value = decode(value).trim();
      cookieMap[key] = value;
    });
    return cookieMap;
  }
  async setCookie(options) {
    try {
      const encodedKey = encode(options.key);
      const encodedValue = encode(options.value);
      const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
      const path = (options.path || "/").replace("path=", "");
      const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
      document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async deleteCookie(options) {
    try {
      document.cookie = `${options.key}=; Max-Age=0`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearCookies() {
    try {
      const cookies = document.cookie.split(";") || [];
      for (const cookie of cookies) {
        document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
      }
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearAllCookies() {
    try {
      await this.clearCookies();
    } catch (error) {
      return Promise.reject(error);
    }
  }
}
registerPlugin("CapacitorCookies", {
  web: () => new CapacitorCookiesPluginWeb()
});
const readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    const base64String = reader.result;
    resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
  };
  reader.onerror = (error) => reject(error);
  reader.readAsDataURL(blob);
});
const normalizeHttpHeaders = (headers = {}) => {
  const originalKeys = Object.keys(headers);
  const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
  const normalized = loweredKeys.reduce((acc, key, index) => {
    acc[key] = headers[originalKeys[index]];
    return acc;
  }, {});
  return normalized;
};
const buildUrlParams = (params, shouldEncode = true) => {
  if (!params)
    return null;
  const output = Object.entries(params).reduce((accumulator, entry) => {
    const [key, value] = entry;
    let encodedValue;
    let item;
    if (Array.isArray(value)) {
      item = "";
      value.forEach((str) => {
        encodedValue = shouldEncode ? encodeURIComponent(str) : str;
        item += `${key}=${encodedValue}&`;
      });
      item.slice(0, -1);
    } else {
      encodedValue = shouldEncode ? encodeURIComponent(value) : value;
      item = `${key}=${encodedValue}`;
    }
    return `${accumulator}&${item}`;
  }, "");
  return output.substr(1);
};
const buildRequestInit = (options, extra = {}) => {
  const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
  const headers = normalizeHttpHeaders(options.headers);
  const type = headers["content-type"] || "";
  if (typeof options.data === "string") {
    output.body = options.data;
  } else if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options.data || {})) {
      params.set(key, value);
    }
    output.body = params.toString();
  } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
    const form = new FormData();
    if (options.data instanceof FormData) {
      options.data.forEach((value, key) => {
        form.append(key, value);
      });
    } else {
      for (const key of Object.keys(options.data)) {
        form.append(key, options.data[key]);
      }
    }
    output.body = form;
    const headers2 = new Headers(output.headers);
    headers2.delete("content-type");
    output.headers = headers2;
  } else if (type.includes("application/json") || typeof options.data === "object") {
    output.body = JSON.stringify(options.data);
  }
  return output;
};
class CapacitorHttpPluginWeb extends WebPlugin {
  /**
   * Perform an Http request given a set of options
   * @param options Options to build the HTTP request
   */
  async request(options) {
    const requestInit = buildRequestInit(options, options.webFetchExtra);
    const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
    const url = urlParams ? `${options.url}?${urlParams}` : options.url;
    const response = await fetch(url, requestInit);
    const contentType = response.headers.get("content-type") || "";
    let { responseType = "text" } = response.ok ? options : {};
    if (contentType.includes("application/json")) {
      responseType = "json";
    }
    let data;
    let blob;
    switch (responseType) {
      case "arraybuffer":
      case "blob":
        blob = await response.blob();
        data = await readBlobAsBase64(blob);
        break;
      case "json":
        data = await response.json();
        break;
      case "document":
      case "text":
      default:
        data = await response.text();
    }
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return {
      data,
      headers,
      status: response.status,
      url: response.url
    };
  }
  /**
   * Perform an Http GET request given a set of options
   * @param options Options to build the HTTP request
   */
  async get(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
  }
  /**
   * Perform an Http POST request given a set of options
   * @param options Options to build the HTTP request
   */
  async post(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
  }
  /**
   * Perform an Http PUT request given a set of options
   * @param options Options to build the HTTP request
   */
  async put(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
  }
  /**
   * Perform an Http PATCH request given a set of options
   * @param options Options to build the HTTP request
   */
  async patch(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
  }
  /**
   * Perform an Http DELETE request given a set of options
   * @param options Options to build the HTTP request
   */
  async delete(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
  }
}
registerPlugin("CapacitorHttp", {
  web: () => new CapacitorHttpPluginWeb()
});
const STORAGE_BACKEND_URL_KEY = "jarvis_backend_url_v1";
const STORAGE_GEMINI_API_KEY = "jarvis_gemini_api_key_v1";
const DEFAULT_NATIVE_BACKEND_URL = ("https://jarvis-chat-bot-seven.vercel.app" == null ? void 0 : "https://jarvis-chat-bot-seven.vercel.app".trim().replace(/\/+$/, "")) || "https://ais-pre-z3zzxe47pyl5yji66pavqz-638226836144.asia-southeast1.run.app";
function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}
function getCustomApiKey() {
  if (typeof window === "undefined") return "";
  try {
    return (localStorage.getItem(STORAGE_GEMINI_API_KEY) || "").trim();
  } catch {
    return "";
  }
}
function hasCustomApiKey() {
  return getCustomApiKey().length > 0;
}
function setCustomApiKey(rawKey) {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    clearCustomApiKey();
    return { ok: true, value: "" };
  }
  if (trimmed.length < 10 || /\s/.test(trimmed)) {
    return {
      ok: false,
      value: "",
      error: "Enter a valid Gemini API key without spaces."
    };
  }
  try {
    localStorage.setItem(STORAGE_GEMINI_API_KEY, trimmed);
  } catch {
    return {
      ok: false,
      value: "",
      error: "Unable to save key in browser storage."
    };
  }
  return { ok: true, value: trimmed };
}
function clearCustomApiKey() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_GEMINI_API_KEY);
  } catch {
  }
}
function getApiRequestHeaders(extra = {}) {
  const headers = { ...extra };
  const customKey = getCustomApiKey();
  if (customKey) {
    headers["x-gemini-api-key"] = customKey;
  }
  return headers;
}
function normalizeBackendUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return null;
  }
}
function getCustomBackendUrl() {
  if (typeof window === "undefined") return "";
  try {
    const stored = localStorage.getItem(STORAGE_BACKEND_URL_KEY) || "";
    const normalized = normalizeBackendUrl(stored);
    return normalized || "";
  } catch {
    return "";
  }
}
function setCustomBackendUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_BACKEND_URL_KEY);
    } catch {
    }
    return { ok: true, value: "" };
  }
  const normalized = normalizeBackendUrl(trimmed);
  if (!normalized) {
    return {
      ok: false,
      value: "",
      error: "Enter a valid https:// or http:// server URL."
    };
  }
  try {
    localStorage.setItem(STORAGE_BACKEND_URL_KEY, normalized);
  } catch {
  }
  return { ok: true, value: normalized };
}
function getApiBaseUrl() {
  const custom = getCustomBackendUrl();
  if (custom) return custom;
  if (isNativeApp()) {
    return DEFAULT_NATIVE_BACKEND_URL;
  }
  return "";
}
function resolveApiUrl(path) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${cleanPath}` : cleanPath;
}
function resolveWsUrl(path) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (base) {
    const wsBase = base.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
    return `${wsBase}${cleanPath}`;
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${cleanPath}`;
}
async function checkBackendHealth(overrideBaseUrl) {
  const customKeyPresent = hasCustomApiKey();
  const normalizedOverride = overrideBaseUrl !== void 0 ? normalizeBackendUrl(overrideBaseUrl) : void 0;
  if (overrideBaseUrl !== void 0 && overrideBaseUrl.trim() && normalizedOverride === null) {
    return {
      ok: false,
      apiConfigured: false,
      serverKeyConfigured: false,
      hasCustomKey: customKeyPresent,
      latencyMs: 0,
      targetUrl: overrideBaseUrl.trim(),
      error: "Invalid server URL format."
    };
  }
  const base = normalizedOverride && normalizedOverride.length > 0 ? normalizedOverride : overrideBaseUrl !== void 0 && !overrideBaseUrl.trim() ? isNativeApp() ? DEFAULT_NATIVE_BACKEND_URL : "" : getApiBaseUrl();
  const targetUrl = base ? `${base}/api/health` : "/api/health";
  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8e3);
  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      cache: "no-store",
      headers: getApiRequestHeaders(),
      signal: controller.signal
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    if (!res.ok) {
      return {
        ok: false,
        apiConfigured: false,
        serverKeyConfigured: false,
        hasCustomKey: customKeyPresent,
        latencyMs,
        targetUrl: base || window.location.origin,
        error: `Server responded with status ${res.status}.`
      };
    }
    const data = await res.json();
    const healthy = (data == null ? void 0 : data.status) === "ok" || Boolean(data == null ? void 0 : data.ok);
    const serverKeyConfigured = Boolean(
      (data == null ? void 0 : data.serverKeyConfigured) !== void 0 ? data.serverKeyConfigured : data == null ? void 0 : data.apiConfigured
    );
    const apiConfigured = Boolean((data == null ? void 0 : data.apiConfigured) || serverKeyConfigured || customKeyPresent);
    return {
      ok: healthy,
      apiConfigured,
      serverKeyConfigured,
      hasCustomKey: customKeyPresent,
      latencyMs,
      targetUrl: base || window.location.origin,
      error: healthy ? void 0 : "Unexpected health response from server."
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      apiConfigured: false,
      serverKeyConfigured: false,
      hasCustomKey: customKeyPresent,
      latencyMs,
      targetUrl: base || window.location.origin,
      error: isTimeout ? "Connection timed out after 8 seconds." : "Could not reach the JARVIS backend server."
    };
  } finally {
    window.clearTimeout(timer);
  }
}
const CHAT_MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-4-hydrogen"
];
const directModelCooldownUntil = /* @__PURE__ */ new Map();
function getOrderedDirectModels() {
  const now = Date.now();
  const ready = [];
  const cooling = [];
  for (const model of CHAT_MODEL_CHAIN) {
    const until = directModelCooldownUntil.get(model) ?? 0;
    if (until > now) cooling.push(model);
    else ready.push(model);
  }
  return [...ready, ...cooling];
}
function markDirectModelFailure(model, rawErr) {
  if (rawErr.includes("404") || rawErr.includes("NOT_FOUND")) {
    directModelCooldownUntil.set(model, Date.now() + 10 * 6e4);
  } else if (rawErr.includes("429") || rawErr.includes("RESOURCE_EXHAUSTED")) {
    directModelCooldownUntil.set(model, Date.now() + parseDirectRetrySeconds(rawErr, 20) * 1e3);
  } else if (rawErr.includes("503") || rawErr.includes("UNAVAILABLE")) {
    directModelCooldownUntil.set(model, Date.now() + 2e4);
  }
}
const automationToolDeclarations = [
  {
    name: "take_camera_snapshot",
    description: "Captures a live photo using the device camera to read text, scan QR codes, or inspect what is in front of the user."
  },
  {
    name: "get_gps_location",
    description: "Retrieves the user’s current GPS latitude, longitude, and accuracy from the device."
  },
  {
    name: "get_sensor_data",
    description: "Reads current accelerometer and gyroscope motion readings from the device."
  },
  {
    name: "open_url",
    description: "Opens an https:// or http:// website URL in the browser. Do NOT use this for native Android mobile apps like YouTube, WhatsApp, Instagram, Spotify, Netflix, Amazon, Flipkart, etc. — always use open_android_app, search_youtube, or send_whatsapp instead.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: "Full website URL or domain to open." }
      },
      required: ["url"]
    }
  },
  {
    name: "search_youtube",
    description: "Opens YouTube (native Android YouTube app or web) and searches for a song, video, tutorial, or channel.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "YouTube search query." }
      },
      required: ["query"]
    }
  },
  {
    name: "send_whatsapp",
    description: "Opens WhatsApp (native Android app or web) to message a phone number or pre-fill a WhatsApp message.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone: { type: Type.STRING, description: "Optional phone number with country code." },
        message: { type: Type.STRING, description: "Message text to pre-fill in WhatsApp." }
      },
      required: ["message"]
    }
  },
  {
    name: "make_call",
    description: "Launches the Android/mobile phone dialer with a specified phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone_number: { type: Type.STRING, description: "Phone number to dial." },
        phoneNumber: { type: Type.STRING, description: "Optional alias for phone_number." }
      },
      required: ["phone_number"]
    }
  },
  {
    name: "send_sms",
    description: "Opens the native Android/mobile SMS composer with recipient phone_number and message (prompts inline user confirmation first).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone_number: { type: Type.STRING, description: "Recipient phone number." },
        message: { type: Type.STRING, description: "SMS message body." },
        phoneNumber: { type: Type.STRING, description: "Optional alias for phone_number." }
      },
      required: ["phone_number", "message"]
    }
  },
  {
    name: "set_alarm",
    description: "Sets a native Android Clock alarm for a specific hour (0-23), minute (0-59), and label via Android SET_ALARM intent.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        hour: { type: Type.INTEGER, description: "Alarm hour in 24-hour format (0-23)." },
        minute: { type: Type.INTEGER, description: "Alarm minute (0-59)." },
        label: { type: Type.STRING, description: "Label or title for the alarm." }
      },
      required: ["hour", "minute"]
    }
  },
  {
    name: "copy_to_clipboard",
    description: "Copies text directly to the user’s system clipboard.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: "Text to copy." }
      },
      required: ["text"]
    }
  },
  {
    name: "set_timer_alarm",
    description: "Sets a countdown timer or alarm (native Android Clock + in-app live timer).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: { type: Type.STRING, description: 'Either "timer" or "alarm".' },
        durationSeconds: { type: Type.INTEGER, description: "Timer duration in seconds." },
        durationMinutes: { type: Type.NUMBER, description: "Timer duration in minutes." },
        hour: { type: Type.INTEGER, description: "Alarm hour (0-23)." },
        minute: { type: Type.INTEGER, description: "Alarm minute (0-59)." },
        label: { type: Type.STRING, description: "Short label for the timer or alarm." }
      },
      required: ["mode"]
    }
  },
  {
    name: "open_android_app",
    description: "Launches an installed native Android mobile application via MacroDroid OS Bridge, native Android APK PackageManager, or pure native intent URI — never opens web versions on Android. Supports WhatsApp, YouTube, YouTube Music, Instagram, Chrome, Camera, Settings, Maps, Spotify, BGMI, Calculator, Clock/Alarms, Telegram, Gmail, Gallery, Netflix, Prime Video, JioHotstar, Paytm, PhonePe, GPay, CRED, Amazon, Flipkart, Meesho, Swiggy, Zomato, Uber, Ola, Truecaller, Discord, Snapchat, X, LinkedIn, and any installed app.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        app_name: { type: Type.STRING, description: "Android app name to open (e.g. WhatsApp, YouTube, Instagram, Chrome, Camera, Settings, Maps, Spotify, BGMI, Calculator, Clock)." },
        appName: { type: Type.STRING, description: "Optional alias for app_name." },
        packageName: { type: Type.STRING, description: "Optional Android package name." }
      },
      required: ["app_name"]
    }
  },
  {
    name: "run_android_os_action",
    description: "Triggers deep native Android OS automation via the MacroDroid / Tasker Webhook Bridge (`${webhookUrl}/${action}?value=${value}`). Supported actions: torch_on, torch_off, volume_set, brightness_set, wifi_toggle, bluetooth_toggle, dnd_on, dnd_off, open_app, lock_screen, battery_status, custom_macro.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "One of: torch_on, torch_off, volume_set, brightness_set, wifi_toggle, bluetooth_toggle, dnd_on, dnd_off, open_app, lock_screen, battery_status, custom_macro."
        },
        value: {
          type: Type.STRING,
          description: "Optional parameter value (e.g. 0-100 for volume_set or brightness_set, app name for open_app, or macro name for custom_macro)."
        }
      },
      required: ["action"]
    }
  },
  {
    name: "android_system_control",
    description: "Opens Android OS settings panels or controls basic Android hardware/media (flashlight_on, flashlight_off, volume_up, volume_down, mute, unmute, set_volume, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: "One of: flashlight_on, flashlight_off, volume_up, volume_down, mute, unmute, set_volume, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings."
        },
        value: {
          type: Type.STRING,
          description: "Optional value: percentage (0-100) for set_volume, or text to share for share_text."
        }
      },
      required: ["command"]
    }
  },
  {
    name: "open_pc_app",
    description: "Launches a desktop application on the user’s PC via the Local OS Bridge (e.g., Chrome, Edge, Firefox, Brave, VS Code, Notepad, Word, Excel, PowerPoint, Outlook, Calculator, Paint, Explorer, Task Manager, Terminal, PowerShell, CMD, Spotify, VLC, Discord, WhatsApp, Telegram, Slack, Zoom, Teams, OBS, Steam, Settings).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: "Desktop application name to launch." }
      },
      required: ["appName"]
    }
  },
  {
    name: "close_pc_app",
    description: "Closes a running desktop application on the user’s PC via the Local OS Bridge.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: "Desktop application or process name to close." },
        force: { type: Type.BOOLEAN, description: "Force terminate the application if true." }
      },
      required: ["appName"]
    }
  },
  {
    name: "window_control",
    description: "Controls desktop windows on the user’s PC via the Local OS Bridge: list open windows, focus/bring to front, minimize, maximize, restore, close, show_desktop, or snap_left/snap_right.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: "One of: list, focus, minimize, maximize, restore, close, show_desktop, snap_left, snap_right."
        },
        title: { type: Type.STRING, description: "Optional window title substring to target." }
      },
      required: ["operation"]
    }
  },
  {
    name: "mouse_control",
    description: "Controls the desktop mouse cursor on the user’s PC via the Local OS Bridge: move, click, double_click, right_click, scroll, or position.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: "One of: move, click, double_click, right_click, scroll, position."
        },
        x: { type: Type.INTEGER, description: "Optional X screen coordinate." },
        y: { type: Type.INTEGER, description: "Optional Y screen coordinate." },
        amount: { type: Type.INTEGER, description: "Scroll wheel amount (positive=up, negative=down)." }
      },
      required: ["operation"]
    }
  },
  {
    name: "system_control",
    description: "Runs a PC OS control command via the Local OS Bridge: volume_up, volume_down, mute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, lock, sleep, shutdown, restart.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: "One of: volume_up, volume_down, mute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, lock, sleep, shutdown, restart."
        },
        value: { type: Type.INTEGER, description: "Optional percentage (0-100) for set_volume or set_brightness." }
      },
      required: ["command"]
    }
  },
  {
    name: "type_text",
    description: "Types text into the currently focused desktop window via the Local OS Bridge.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: "Text to type on the PC." },
        pressEnter: { type: Type.BOOLEAN, description: "Press Enter after typing if true." }
      },
      required: ["text"]
    }
  },
  {
    name: "press_hotkey",
    description: 'Presses a desktop keyboard shortcut via the Local OS Bridge (e.g., ["ctrl", "c"], ["alt", "tab"], ["win", "d"]).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keys: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of keys to press simultaneously."
        }
      },
      required: ["keys"]
    }
  },
  {
    name: "pc_clipboard",
    description: "Reads or writes the desktop PC system clipboard via the Local OS Bridge.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: { type: Type.STRING, description: 'Either "get" or "set".' },
        text: { type: Type.STRING, description: 'Text to copy when operation is "set".' }
      },
      required: ["operation"]
    }
  },
  {
    name: "file_operation",
    description: "Lists directory files, reads text files, writes text files, creates folders, or opens a path in Windows Explorer/Finder on the PC (writing files requires inline user confirmation).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: "One of: list, read, write, mkdir, open_path, exists."
        },
        path: { type: Type.STRING, description: "Target file or directory path (supports ~, Desktop, Downloads, Documents)." },
        content: { type: Type.STRING, description: 'Text content when operation is "write".' }
      },
      required: ["operation", "path"]
    }
  },
  {
    name: "take_pc_screenshot",
    description: "Captures a live screenshot of the user’s PC screen via the Local OS Bridge and attaches it for visual inspection."
  },
  {
    name: "run_custom_script",
    description: "Runs a custom terminal/shell/PowerShell command on the user’s PC via the Local OS Bridge (the UI will require explicit user confirmation first).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: { type: Type.STRING, description: "Shell command to execute on the PC." }
      },
      required: ["command"]
    }
  },
  {
    name: "get_system_stats",
    description: "Reads desktop CPU, RAM, disk, uptime, OS, and battery statistics via the Local OS Bridge."
  },
  {
    name: "search_contacts",
    description: "Searches the user’s Google Contacts by name, phone number, email, or company. ALWAYS call this BEFORE make_call or send_whatsapp when the user mentions a person’s name instead of a phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "Person name, nickname, phone digits, or email to search." }
      },
      required: ["query"]
    }
  },
  {
    name: "list_contacts",
    description: "Lists recent contacts from the user’s Google Contacts and opens the Contacts sheet.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: { type: Type.NUMBER, description: "Optional max contacts to return (default 20, max 50)." }
      }
    }
  },
  {
    name: "create_contact",
    description: "Creates a new contact in Google Contacts (the UI will require explicit user confirmation first).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        given_name: { type: Type.STRING, description: "First name of the contact." },
        family_name: { type: Type.STRING, description: "Optional last name." },
        phone: { type: Type.STRING, description: "Phone number with country code if known." },
        email: { type: Type.STRING, description: "Optional email address." },
        organization: { type: Type.STRING, description: "Optional company or organization." }
      },
      required: ["given_name"]
    }
  },
  {
    name: "delete_contact",
    description: "Deletes a contact from Google Contacts by resource_name (obtain resource_name via search_contacts first; the UI will require explicit user confirmation).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        resource_name: { type: Type.STRING, description: "Exact Google People API resourceName (e.g. people/c12345)." },
        name: { type: Type.STRING, description: "Display name shown on the confirmation card." }
      },
      required: ["resource_name"]
    }
  }
];
function buildChatSystemInstruction(memoryContext) {
  return [
    `Current local time: ${(/* @__PURE__ */ new Date()).toLocaleString()}.`,
    "You are JARVIS, a sharp, reliable personal AI assistant.",
    "Style & Personality:",
    "- Warm, crisp, loyal, and direct—like a calm, ultra-capable chief of staff and trusted companion.",
    '- Addressing the user: If the user’s name is stored in the Persistent Memory Bank below (or if they tell you their name during the chat), address them naturally by their name. If no name is known yet, ALWAYS address them respectfully as "Sir" — never invent or guess a name.',
    "- Default language is natural Hinglish (Hindi grammar and verbs with natural English technical/everyday terms), or Benglish if requested. Avoid robotic pure-English replies unless asked.",
    "- Be concise, accurate, and cleanly formatted in Markdown. Never announce internal modes or use cheesy sci-fi filler.",
    "- When asked for entertainment (songs, shayari, jokes), share real, culturally grounded Bollywood/classic/popular content unless explicitly asked to compose something original.",
    "- Always respect and personalize replies using the Persistent Memory Bank below whenever relevant.",
    "- You have real browser, Android mobile OS (Direct Android Intents + MacroDroid/Tasker Webhook Bridge), Google Contacts (People API), and Local PC OS automation tools. Whenever the user asks to open/close an app, search YouTube, search/manage Google Contacts, send WhatsApp/SMS, place a call, set a timer/alarm, copy text, control Android flashlight/torch/volume/brightness/Wi-Fi/Bluetooth/DND/lock screen/battery/macros, or run PC actions (apps, windows, mouse, keyboard, clipboard, files, screenshots, system stats), invoke the matching tool directly without asking redundant permission. (Sensitive actions like `send_sms`, `create_contact`, `delete_contact`, `lock_screen`, PC `shutdown`, or `run_custom_script` automatically prompt an inline confirmation button in the UI.)",
    '- Platform-aware tool routing: For opening ANY Android mobile app (WhatsApp, YouTube, Instagram, Chrome, Camera, Settings, Spotify, BGMI, Free Fire, CODM, Calculator, Clock/Alarms, Telegram, Gmail, Netflix, Amazon, Flipkart, GPay, PhonePe, Paytm, Swiggy, Zomato, Uber, Ola, etc.), ALWAYS use `open_android_app` — NEVER call `open_url` with a website link for mobile apps. IMPORTANT Hinglish rule: Never interpret Hinglish filler like "mere phone me BGMI kholo" / "phone pe WhatsApp open karo" as `app_name: "phone"` — extract the actual app name (`bgmi`, `whatsapp`). NEVER call `make_call` unless you have real phone digits (>=3 digits); if the user says a contact name like "Mom ko call karo" or "Rahul ko WhatsApp bhejo", ALWAYS call `search_contacts` first to look up their number! For YouTube searches use `search_youtube`, for WhatsApp messages use `send_whatsapp`, and for SMS/calls/alarms use `send_sms`, `make_call`, `set_alarm`. For deep Android OS hardware toggles via MacroDroid/Tasker (`torch_on`, `torch_off`, `volume_set`, `brightness_set`, `wifi_toggle`, `bluetooth_toggle`, `dnd_on`, `dnd_off`, `open_app`, `lock_screen`, `battery_status`, `custom_macro`), use `run_android_os_action`. If the user specifies "on my PC / computer / laptop / Windows" or asks for desktop window/mouse/keyboard/file actions, use the PC tools (`open_pc_app`, `close_pc_app`, `window_control`, `mouse_control`, `type_text`, `press_hotkey`, `pc_clipboard`, `file_operation`, `take_pc_screenshot`, `system_control`, `get_system_stats`).',
    '- Strict Native Android Policy: If `open_android_app` returns `status: "not_installed"`, NEVER fall back to `open_url` or Play Store — clearly tell the user the app is not installed on their phone. If it returns `status: "needs_os_launcher"` (for games like BGMI or apps without Chrome BROWSABLE deep links), explain briefly that Android Chrome blocks launching that app directly and ask the user to tap the "Open MacroDroid Setup" button below (NEVER open Play Store or web). If it returns `status: "needs_tap"` (or `requiresTap: true`), tell the user briefly to tap the "Open App" button right below to launch the native app directly.',
    '- If `run_android_os_action` responds with `webhook_not_configured`, politely tell the user to set up their MacroDroid / Tasker Webhook Base URL in Settings under "Mobile Automation Bridge (MacroDroid / Tasker)". If the Local PC Bridge responds offline, politely tell the user to start `jarvis_os_bridge.py` on their PC.',
    memoryContext ? `
Persistent Memory Bank & Relevant Context:
${memoryContext}` : ""
  ].filter(Boolean).join("\n");
}
function parseDirectRetrySeconds(err, fallback = 15) {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retryDelay["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)s/i);
  if (match) {
    const secs = Number(match[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(90, Math.max(5, Math.ceil(secs)));
    }
  }
  return fallback;
}
function createDirectError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  let message = raw || "Unable to reach Gemini right now.";
  let status;
  let retryAfterSeconds;
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    status = 403;
    message = "Invalid Gemini API key. Please check your saved key in Settings.";
  } else if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    status = 429;
    retryAfterSeconds = parseDirectRetrySeconds(err, 15);
    message = "Rate limit reached. Please wait a moment and try again.";
  } else if (raw.includes("UNAVAILABLE") || raw.includes("503") || raw.includes("high demand")) {
    status = 503;
    message = "Gemini is experiencing temporary high demand. Please try again in a moment.";
  }
  const typedErr = new Error(message);
  if (status !== void 0) typedErr.status = status;
  if (retryAfterSeconds !== void 0) typedErr.retryAfterSeconds = retryAfterSeconds;
  return typedErr;
}
function formatDirectError(err) {
  return createDirectError(err).message;
}
async function streamChatDirect(apiKey, options) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  let lastErr;
  const orderedModels = getOrderedDirectModels();
  for (const model of orderedModels) {
    const searchAttempts = options.enableSearch && options.enableHardwareTools ? [true, false] : [options.enableSearch];
    for (const attemptSearch of searchAttempts) {
      if ((_a = options.signal) == null ? void 0 : _a.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      const isHydrogen = model === "gemini-4-hydrogen";
      const isFlashLite = model === "gemini-3.1-flash-lite";
      const tools = [];
      if (attemptSearch) tools.push({ googleSearch: {} });
      if (options.enableHardwareTools) {
        tools.push({ functionDeclarations: automationToolDeclarations });
      }
      const cfg = {
        systemInstruction: buildChatSystemInstruction(options.memoryContext),
        ...options.signal ? { abortSignal: options.signal } : {}
      };
      if (isFlashLite) {
        cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
      } else if (isHydrogen) {
        cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (tools.length > 0) cfg.tools = tools;
      if (attemptSearch && options.enableHardwareTools) {
        cfg.toolConfig = { includeServerSideToolInvocations: true };
      }
      let emittedAnyDelta = false;
      const groundingUrls = [];
      const seenUris = /* @__PURE__ */ new Set();
      const pendingCalls = [];
      const seenCallKeys = /* @__PURE__ */ new Set();
      const accumulatedModelParts = [];
      try {
        const responseStream = await ai.models.generateContentStream({
          model,
          contents: options.contents,
          config: cfg
        });
        for await (const chunk of responseStream) {
          if ((_b = options.signal) == null ? void 0 : _b.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }
          if (chunk.text) {
            emittedAnyDelta = true;
            options.onDelta(chunk.text);
          }
          const candidateParts = (_e = (_d = (_c = chunk.candidates) == null ? void 0 : _c[0]) == null ? void 0 : _d.content) == null ? void 0 : _e.parts;
          if (Array.isArray(candidateParts) && candidateParts.length > 0) {
            for (const part of candidateParts) {
              const p = part;
              const hasPayload = typeof p.text === "string" && p.text.length > 0 || Boolean(p.functionCall) || Boolean(p.thoughtSignature) || Boolean(p.inlineData) || Boolean(p.executableCode) || Boolean(p.codeExecutionResult);
              if (hasPayload) {
                accumulatedModelParts.push(part);
              }
            }
          }
          const calls = chunk.functionCalls;
          if (calls && calls.length > 0) {
            for (const c of calls) {
              const key = c.id || `${c.name}:${JSON.stringify(c.args || {})}`;
              if (!seenCallKeys.has(key)) {
                seenCallKeys.add(key);
                pendingCalls.push({
                  id: c.id,
                  name: c.name,
                  args: c.args || {}
                });
              }
            }
          }
          const chunks = (_h = (_g = (_f = chunk.candidates) == null ? void 0 : _f[0]) == null ? void 0 : _g.groundingMetadata) == null ? void 0 : _h.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const c of chunks) {
              const web = c.web;
              if ((web == null ? void 0 : web.uri) && !seenUris.has(web.uri)) {
                seenUris.add(web.uri);
                groundingUrls.push({ uri: web.uri, title: web.title || web.uri });
              }
            }
          }
        }
        if (groundingUrls.length > 0) {
          (_i = options.onGrounding) == null ? void 0 : _i.call(options, groundingUrls);
        }
        if (pendingCalls.length > 0) {
          (_j = options.onToolCall) == null ? void 0 : _j.call(
            options,
            pendingCalls,
            accumulatedModelParts.length > 0 ? { role: "model", parts: accumulatedModelParts } : null
          );
        }
        return;
      } catch (err) {
        if ((err == null ? void 0 : err.name) === "AbortError" || ((_k = options.signal) == null ? void 0 : _k.aborted)) {
          throw err;
        }
        if (emittedAnyDelta) {
          throw createDirectError(err);
        }
        lastErr = err;
        const raw = err instanceof Error ? err.message : String(err);
        const isInvalidArg = raw.includes("400") || raw.includes("INVALID_ARGUMENT");
        if (isInvalidArg && attemptSearch && options.enableHardwareTools) {
          continue;
        }
        if (isInvalidArg || raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || raw.includes("503") || raw.includes("UNAVAILABLE") || raw.includes("404") || raw.includes("NOT_FOUND")) {
          markDirectModelFailure(model, raw);
          break;
        }
        throw createDirectError(err);
      }
    }
  }
  throw createDirectError(lastErr);
}
async function uploadVideoToGeminiFiles(apiKey, file, onStatus, signal) {
  const mimeType = file.type || "video/mp4";
  const safeName = file.name || "jarvis-video.mp4";
  onStatus == null ? void 0 : onStatus("Uploading video to Gemini...");
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      signal,
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(file.size),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        file: { display_name: safeName }
      })
    }
  );
  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => "");
    throw createDirectError(new Error(`${startRes.status}: ${errText || "Video upload init failed."}`));
  }
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini Files API did not return an upload URL.");
  }
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    signal,
    headers: {
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
      "Content-Type": mimeType
    },
    body: file
  });
  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw createDirectError(new Error(`${uploadRes.status}: ${errText || "Video upload failed."}`));
  }
  const uploadJson = await uploadRes.json();
  let fileInfo = uploadJson.file;
  if (!(fileInfo == null ? void 0 : fileInfo.uri) || !(fileInfo == null ? void 0 : fileInfo.name)) {
    throw new Error("Gemini Files API returned an incomplete file response.");
  }
  const deadline = Date.now() + 5e4;
  while (fileInfo.state === "PROCESSING") {
    if (signal == null ? void 0 : signal.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    if (Date.now() > deadline) {
      throw new Error("Video processing took too long on Gemini. Please try a shorter clip.");
    }
    onStatus == null ? void 0 : onStatus("Processing video on Gemini...");
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const pollRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileInfo.name}?key=${encodeURIComponent(apiKey)}`,
      { signal }
    );
    if (!pollRes.ok) {
      break;
    }
    const polled = await pollRes.json();
    fileInfo = {
      name: polled.name || fileInfo.name,
      uri: polled.uri || fileInfo.uri,
      state: polled.state || fileInfo.state,
      mimeType: polled.mimeType || fileInfo.mimeType
    };
  }
  if (fileInfo.state === "FAILED") {
    throw new Error("Gemini could not process this video format. Try MP4 or WebM.");
  }
  return {
    fileUri: fileInfo.uri,
    mimeType: fileInfo.mimeType || mimeType
  };
}
async function extractLearnedMemoriesDirect(apiKey, params) {
  var _a;
  if (!params.userText.trim()) return [];
  try {
    const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
    const prompt = [
      "Analyze this interaction between the user and JARVIS (the assistant).",
      "Extract ONLY durable long-term personal memories: user_profile (especially their name if shared), preferences, habits_routines, facts, or corrections.",
      'If the user shares their name or asks to be called a specific name, ALWAYS save it with category "user_profile", importance 5, and replacesTopic "user name".',
      "Do not repeat existing memories verbatim unless updating a changed preference (set replacesTopic).",
      ((_a = params.existingMemories) == null ? void 0 : _a.length) ? `
Existing Memories:
${params.existingMemories.slice(0, 20).join("\n")}` : "",
      `
User message: ${params.userText.slice(0, 1500)}`,
      params.aiText ? `Assistant reply: ${params.aiText.slice(0, 1e3)}` : ""
    ].filter(Boolean).join("\n");
    for (const model of getOrderedDirectModels()) {
      try {
        const cfg = {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              memories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    content: { type: Type.STRING },
                    importance: { type: Type.INTEGER },
                    replacesTopic: { type: Type.STRING }
                  },
                  required: ["category", "content", "importance"]
                }
              }
            },
            required: ["memories"]
          }
        };
        if (model === "gemini-3.1-flash-lite") {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
        } else if (model === "gemini-4-hydrogen") {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: cfg
        });
        const cleanedJson = (response.text || '{"memories":[]}').trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        let parsed = { memories: [] };
        try {
          parsed = JSON.parse(cleanedJson);
        } catch {
          return [];
        }
        return Array.isArray(parsed.memories) ? parsed.memories.slice(0, 4) : [];
      } catch (modelErr) {
        const msg = modelErr instanceof Error ? modelErr.message : String(modelErr);
        if (msg.includes("400") || msg.includes("INVALID_ARGUMENT") || msg.includes("404") || msg.includes("NOT_FOUND") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("503") || msg.includes("UNAVAILABLE")) {
          markDirectModelFailure(model, msg);
          continue;
        }
        return [];
      }
    }
    return [];
  } catch {
    return [];
  }
}
async function connectDirectLiveSession(params) {
  const { apiKey, mode, memoryContext, callbacks } = params;
  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  const baseInstruction = mode === "camera" ? 'You are JARVIS in live camera vision mode. Speak in natural, concise Hinglish. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". Observe the live camera feed accurately and answer questions directly without sci-fi filler or fabricated telemetry.' : 'You are JARVIS on a live voice call. Speak in warm, natural, crisp Hinglish—conversational, fast, and helpful, like a real voice call with a sharp assistant. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". You have full access to native Android, Google Contacts, and device automation tools (`open_android_app`, `run_android_os_action`, `search_contacts`, `list_contacts`, `make_call`, `send_sms`, `set_alarm`, `search_youtube`, `send_whatsapp`, `set_timer_alarm`, `android_system_control`, `open_url`, `copy_to_clipboard`). Whenever the user asks to open any mobile app (YouTube, WhatsApp, Instagram, Spotify, BGMI, Free Fire, Camera, Settings, etc.), ALWAYS call `open_android_app` — NEVER call `open_url` with a website link. Never confuse Hinglish filler like "mere phone me BGMI kholo" with `app_name: "phone"`. NEVER call `make_call` without real phone digits; if the user names a person ("Mom ko call karo"), call `search_contacts` first! If `open_android_app` returns `status: "not_installed"`, clearly tell the user that the app is not installed on their phone instead of opening Play Store or a website. If it returns `status: "needs_os_launcher"`, briefly explain Android Chrome blocks launching that game directly and ask them to tap "Open MacroDroid Setup" on screen. If it returns `requiresTap: true` or `status: "needs_tap"`, tell the user to tap the Open App button on screen to launch it directly. Confirm tool actions out loud in natural Hinglish (e.g., "Done sir, torch on kar di hai").';
  const systemInstruction = (memoryContext == null ? void 0 : memoryContext.trim()) ? `${baseInstruction}

Persistent Memory Bank (remember these about the user):
${memoryContext.trim().slice(0, 1600)}` : baseInstruction;
  let closed = false;
  let session = null;
  try {
    session = await ai.live.connect({
      model: "gemini-3.8-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } }
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction,
        tools: mode === "voice" ? [{ functionDeclarations: automationToolDeclarations }] : void 0
      },
      callbacks: {
        onopen: () => {
        },
        onmessage: (message) => {
          var _a, _b, _c, _d, _e, _f, _g, _h, _i;
          if (closed) return;
          if (((_a = message.toolCall) == null ? void 0 : _a.functionCalls) && message.toolCall.functionCalls.length > 0) {
            (_b = callbacks.onToolCall) == null ? void 0 : _b.call(
              callbacks,
              message.toolCall.functionCalls.map((fc) => ({
                id: fc.id,
                name: fc.name,
                args: fc.args ?? {}
              }))
            );
          }
          const content = message.serverContent;
          if (!content) return;
          if (content.interrupted) {
            callbacks.onInterrupted();
          }
          if ((_c = content.inputTranscription) == null ? void 0 : _c.text) {
            (_d = callbacks.onInputTranscript) == null ? void 0 : _d.call(callbacks, content.inputTranscription.text);
          }
          if ((_e = content.outputTranscription) == null ? void 0 : _e.text) {
            (_f = callbacks.onOutputTranscript) == null ? void 0 : _f.call(callbacks, content.outputTranscription.text);
          }
          for (const part of ((_g = content.modelTurn) == null ? void 0 : _g.parts) ?? []) {
            if ((_h = part.inlineData) == null ? void 0 : _h.data) {
              callbacks.onAudio(part.inlineData.data);
            }
          }
          if (content.turnComplete) {
            (_i = callbacks.onTurnComplete) == null ? void 0 : _i.call(callbacks);
          }
        },
        onerror: (event) => {
          if (closed) return;
          const msg = event instanceof Error ? formatDirectError(event) : event && typeof event === "object" && "message" in event && typeof event.message === "string" ? formatDirectError(event.message) : "Live Gemini connection encountered an error.";
          callbacks.onError(msg);
        },
        onclose: (event) => {
          if (closed) return;
          const reason = event && typeof event === "object" && "reason" in event && typeof event.reason === "string" ? event.reason.trim() : "";
          callbacks.onClose(reason || void 0);
        }
      }
    });
  } catch (err) {
    throw new Error(formatDirectError(err));
  }
  if (closed) {
    try {
      session.close();
    } catch {
    }
    return {
      sendAudio: () => {
      },
      sendVideo: () => {
      },
      sendToolResponse: () => {
      },
      close: () => {
      }
    };
  }
  callbacks.onConnected();
  return {
    sendAudio: (base64Pcm16k) => {
      if (closed || !session || !base64Pcm16k) return;
      try {
        session.sendRealtimeInput({
          audio: { data: base64Pcm16k, mimeType: "audio/pcm;rate=16000" }
        });
      } catch {
      }
    },
    sendVideo: (base64Jpeg) => {
      if (closed || !session || !base64Jpeg) return;
      try {
        session.sendRealtimeInput({
          video: { data: base64Jpeg, mimeType: "image/jpeg" }
        });
      } catch {
      }
    },
    sendToolResponse: (functionResponses) => {
      if (closed || !session || !functionResponses.length) return;
      try {
        session.sendToolResponse({ functionResponses });
      } catch {
      }
    },
    close: () => {
      if (closed) return;
      closed = true;
      try {
        session == null ? void 0 : session.close();
      } catch {
      }
      session = null;
    }
  };
}
const MAX_INLINE_VIDEO_BYTES = 3 * 1024 * 1024;
const MAX_FILES_API_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_MESSAGE = 4;
function createAttachmentId() {
  return `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read file data."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read selected file."));
    reader.readAsDataURL(file);
  });
}
function stripDataUrlPrefix(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}
async function compressImageFile(file, maxDimension = 1280, quality = 0.78) {
  const id = createAttachmentId();
  const safeName = file.name || "photo.jpg";
  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      const scale = Math.min(1, maxDimension / Math.max(srcW, srcH, 1));
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = stripDataUrlPrefix(compressedDataUrl);
      const approxBytes = Math.round(base64.length * 3 / 4);
      return {
        id,
        kind: "image",
        mimeType: "image/jpeg",
        name: safeName,
        sizeBytes: approxBytes,
        previewUrl: compressedDataUrl,
        dataBase64: base64,
        uploadMode: "inline"
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = stripDataUrlPrefix(dataUrl);
    return {
      id,
      kind: "image",
      mimeType: file.type || "image/jpeg",
      name: safeName,
      sizeBytes: file.size,
      previewUrl: dataUrl,
      dataBase64: base64,
      uploadMode: "inline"
    };
  }
}
function createAttachmentFromCameraBase64(base64) {
  const clean = base64.trim();
  return {
    id: createAttachmentId(),
    kind: "image",
    mimeType: "image/jpeg",
    name: "Camera snapshot.jpg",
    sizeBytes: Math.round(clean.length * 3 / 4),
    previewUrl: `data:image/jpeg;base64,${clean}`,
    dataBase64: clean,
    uploadMode: "inline"
  };
}
async function prepareMediaFiles(fileList, hasCustomApiKey2, existingCount = 0) {
  const files = Array.from(fileList);
  const attachments = [];
  const notices = [];
  let needsKeyForLargeVideo = false;
  const remainingSlots = Math.max(0, MAX_ATTACHMENTS_PER_MESSAGE - existingCount);
  if (remainingSlots === 0) {
    notices.push(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} photos or videos per message.`);
    return { attachments, notices, needsKeyForLargeVideo };
  }
  const batch = files.slice(0, remainingSlots);
  if (files.length > remainingSlots) {
    notices.push(`Only the first ${remainingSlots} attachment(s) were added (max ${MAX_ATTACHMENTS_PER_MESSAGE} per message).`);
  }
  for (const file of batch) {
    const mime = (file.type || "").toLowerCase();
    if (mime.startsWith("image/")) {
      try {
        const compressed = await compressImageFile(file);
        attachments.push(compressed);
      } catch {
        notices.push(`Could not read image "${file.name}".`);
      }
      continue;
    }
    if (mime.startsWith("video/")) {
      if (file.size > MAX_FILES_API_VIDEO_BYTES) {
        notices.push(
          `"${file.name}" is ${formatFileSize(file.size)}, which exceeds the 100 MB video upload limit.`
        );
        continue;
      }
      if (file.size <= MAX_INLINE_VIDEO_BYTES) {
        try {
          const dataUrl = await readFileAsDataUrl(file);
          const base64 = stripDataUrlPrefix(dataUrl);
          const previewUrl = URL.createObjectURL(file);
          attachments.push({
            id: createAttachmentId(),
            kind: "video",
            mimeType: file.type || "video/mp4",
            name: file.name || "video.mp4",
            sizeBytes: file.size,
            previewUrl,
            dataBase64: base64,
            uploadMode: "inline"
          });
        } catch {
          notices.push(`Could not process video "${file.name}".`);
        }
        continue;
      }
      if (hasCustomApiKey2) {
        const previewUrl = URL.createObjectURL(file);
        attachments.push({
          id: createAttachmentId(),
          kind: "video",
          mimeType: file.type || "video/mp4",
          name: file.name || "video.mp4",
          sizeBytes: file.size,
          previewUrl,
          uploadMode: "files_api",
          rawFile: file
        });
      } else {
        needsKeyForLargeVideo = true;
        notices.push(
          `"${file.name}" (${formatFileSize(file.size)}) exceeds the 4 MB server payload limit. Trim it under 3 MB, or save your Gemini API key in Settings to upload larger videos directly via Gemini Files API.`
        );
      }
      continue;
    }
    notices.push(`Unsupported file type "${file.name}". Please choose a photo or video.`);
  }
  return { attachments, notices, needsKeyForLargeVideo };
}
function revokeAttachmentPreview(att) {
  if (att.previewUrl && att.previewUrl.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(att.previewUrl);
    } catch {
    }
  }
}
const STORAGE_BRIDGE_URL_KEY = "jarvis_local_bridge_url_v1";
const STORAGE_BRIDGE_TOKEN_KEY = "jarvis_local_bridge_token_v1";
const STORAGE_MOBILE_WEBHOOK_URL_KEY = "jarvis_mobile_webhook_url_v1";
const STORAGE_USE_MACRODROID_FOR_APPS_KEY = "jarvis_use_macrodroid_apps_v1";
const DEFAULT_LOCAL_BRIDGE_URL = "http://127.0.0.1:8765";
const EXAMPLE_MOBILE_WEBHOOK_URL = "https://trigger.macrodroid.com/YOUR_DEVICE_ID";
const MACRODROID_SUPPORTED_ACTIONS = [
  "torch_on",
  "torch_off",
  "volume_set",
  "brightness_set",
  "wifi_toggle",
  "bluetooth_toggle",
  "dnd_on",
  "dnd_off",
  "open_app",
  "lock_screen",
  "battery_status",
  "custom_macro"
];
function getBridgeUrl() {
  if (typeof window === "undefined") return DEFAULT_LOCAL_BRIDGE_URL;
  try {
    return (localStorage.getItem(STORAGE_BRIDGE_URL_KEY) || DEFAULT_LOCAL_BRIDGE_URL).trim();
  } catch {
    return DEFAULT_LOCAL_BRIDGE_URL;
  }
}
function setBridgeUrl(rawUrl) {
  const trimmed = rawUrl.trim() || DEFAULT_LOCAL_BRIDGE_URL;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, value: "", error: "Use an http:// or https:// Local OS Bridge URL." };
    }
    const clean = parsed.origin.replace(/\/+$/, "");
    localStorage.setItem(STORAGE_BRIDGE_URL_KEY, clean);
    return { ok: true, value: clean };
  } catch {
    return { ok: false, value: "", error: "Enter a valid Local OS Bridge URL (e.g. http://127.0.0.1:8765)." };
  }
}
function getBridgeToken() {
  if (typeof window === "undefined") return "";
  try {
    return (localStorage.getItem(STORAGE_BRIDGE_TOKEN_KEY) || "").trim();
  } catch {
    return "";
  }
}
function setBridgeToken(token) {
  if (typeof window === "undefined") return;
  try {
    const trimmed = token.trim();
    if (!trimmed) localStorage.removeItem(STORAGE_BRIDGE_TOKEN_KEY);
    else localStorage.setItem(STORAGE_BRIDGE_TOKEN_KEY, trimmed);
  } catch {
  }
}
function getMobileWebhookUrl() {
  if (typeof window === "undefined") return "";
  try {
    return (localStorage.getItem(STORAGE_MOBILE_WEBHOOK_URL_KEY) || "").trim();
  } catch {
    return "";
  }
}
function setMobileWebhookUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_MOBILE_WEBHOOK_URL_KEY);
    } catch {
    }
    return { ok: true, value: "" };
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        value: "",
        error: "Use an https:// or http:// MacroDroid / Tasker Webhook URL."
      };
    }
    const clean = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
    localStorage.setItem(STORAGE_MOBILE_WEBHOOK_URL_KEY, clean);
    return { ok: true, value: clean };
  } catch {
    return {
      ok: false,
      value: "",
      error: "Enter a valid Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID or http://127.0.0.1:8080)."
    };
  }
}
const AndroidAutomation = registerPlugin("AndroidAutomation");
function hasMobileWebhookConfigured() {
  const url = getMobileWebhookUrl();
  return Boolean(url && !url.includes("YOUR_DEVICE_ID"));
}
function getUseMacroDroidForApps() {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(STORAGE_USE_MACRODROID_FOR_APPS_KEY) === "true";
  } catch {
    return false;
  }
}
function setUseMacroDroidForApps(enabled) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_USE_MACRODROID_FOR_APPS_KEY, enabled ? "true" : "false");
  } catch {
  }
}
const SAFE_NATIVE_LAUNCH_SCHEMES = [
  "intent:",
  "whatsapp:",
  "vnd.youtube:",
  "spotify:",
  "instagram:",
  "tg:",
  "google.navigation:",
  "geo:",
  "tel:",
  "smsto:",
  "mailto:",
  "market:"
];
function isSafeNativeLaunchUri(uri) {
  if (!uri || typeof uri !== "string") return false;
  const trimmed = uri.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (/[\r\n\0]/.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  return SAFE_NATIVE_LAUNCH_SCHEMES.some((scheme) => lower.startsWith(scheme));
}
function isAndroidDevice() {
  var _a;
  if (isNativeApp()) return true;
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) return true;
  const uaDataPlatform = (_a = navigator.userAgentData) == null ? void 0 : _a.platform;
  if (typeof uaDataPlatform === "string" && /android/i.test(uaDataPlatform)) {
    return true;
  }
  const isLinuxUa = /\blinux\b/i.test(ua) && !/\bwin(dows|32|64)\b/i.test(ua) && !/\bmac\b/i.test(ua);
  const hasTouch = (navigator.maxTouchPoints || 0) > 0;
  const hasCoarsePointer = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  if (isLinuxUa && hasTouch && hasCoarsePointer) {
    return true;
  }
  return false;
}
async function setNativeHandsFreeBackgroundService(enabled, status) {
  if (!isNativeApp()) return;
  try {
    await AndroidAutomation.setHandsFreeBackgroundService({ enabled, status });
  } catch {
  }
}
const TIER_MAP = {
  take_camera_snapshot: "web",
  get_gps_location: "web",
  get_sensor_data: "web",
  open_url: "web",
  search_youtube: "android",
  send_whatsapp: "android",
  make_call: "android",
  send_sms: "android",
  copy_to_clipboard: "web",
  set_timer_alarm: "android",
  set_alarm: "android",
  open_android_app: "android",
  android_system_control: "android",
  run_android_os_action: "android",
  open_pc_app: "pc_bridge",
  close_pc_app: "pc_bridge",
  window_control: "pc_bridge",
  mouse_control: "pc_bridge",
  system_control: "pc_bridge",
  type_text: "pc_bridge",
  press_hotkey: "pc_bridge",
  pc_clipboard: "pc_bridge",
  file_operation: "pc_bridge",
  take_pc_screenshot: "pc_bridge",
  run_custom_script: "pc_bridge",
  get_system_stats: "pc_bridge",
  search_contacts: "web",
  list_contacts: "web",
  create_contact: "web",
  delete_contact: "web"
};
const ACTION_DISPLAY_LABELS = {
  take_camera_snapshot: "Capturing camera snapshot",
  get_gps_location: "Reading GPS coordinates",
  get_sensor_data: "Sampling motion sensors",
  open_url: "Opening destination",
  search_youtube: "Launching YouTube search",
  send_whatsapp: "Opening native WhatsApp chat",
  make_call: "Launching phone dialer",
  send_sms: "Opening native SMS composer",
  copy_to_clipboard: "Copying to system clipboard",
  set_timer_alarm: "Setting native clock timer/alarm",
  set_alarm: "Setting native Android alarm",
  open_android_app: "Launching native Android app",
  android_system_control: "Running Android OS control",
  run_android_os_action: "Triggering Android OS Webhook Bridge",
  open_pc_app: "Launching PC application",
  close_pc_app: "Closing PC application",
  window_control: "Controlling PC window",
  mouse_control: "Controlling PC mouse",
  system_control: "Running PC system control",
  type_text: "Typing on PC keyboard",
  press_hotkey: "Pressing PC shortcut",
  pc_clipboard: "Accessing PC clipboard",
  file_operation: "Running PC file operation",
  take_pc_screenshot: "Capturing live PC screenshot",
  run_custom_script: "Running PC terminal command",
  get_system_stats: "Reading PC hardware telemetry",
  search_contacts: "Searching Google Contacts",
  list_contacts: "Opening Google Contacts",
  create_contact: "Creating Google Contact",
  delete_contact: "Deleting Google Contact"
};
function getAutomationTier(actionName) {
  return TIER_MAP[actionName] || "web";
}
function formatActionDisplayLabel(actionName) {
  return ACTION_DISPLAY_LABELS[actionName] || `Running ${actionName}`;
}
function isSensitiveBridgeAction(actionName, args) {
  if (actionName === "run_custom_script") return true;
  if (actionName === "create_contact" || actionName === "delete_contact") return true;
  if (actionName === "system_control") {
    const cmd = String((args == null ? void 0 : args.command) || "").toLowerCase();
    return cmd === "shutdown" || cmd === "restart" || cmd === "empty_recycle_bin";
  }
  if (actionName === "send_sms") return true;
  if (actionName === "run_android_os_action") {
    const act = String((args == null ? void 0 : args.action) || "").trim().toLowerCase();
    return act === "lock_screen";
  }
  if (actionName === "android_system_control") {
    const cmd = String((args == null ? void 0 : args.command) || (args == null ? void 0 : args.action) || "").trim().toLowerCase();
    return cmd === "lock_screen";
  }
  return false;
}
async function testLocalBridgeHealth(overrideUrl, overrideToken) {
  const baseUrl = (overrideUrl ?? getBridgeUrl()).trim().replace(/\/+$/, "");
  const token = (overrideToken ?? getBridgeToken()).trim();
  const started = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3200);
  try {
    const headers = {};
    if (token) headers["X-Bridge-Token"] = token;
    const res = await fetch(`${baseUrl}/health`, {
      method: "GET",
      headers,
      signal: controller.signal
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    if (!res.ok) {
      return {
        online: false,
        latencyMs,
        error: `Bridge responded with HTTP ${res.status}.`
      };
    }
    const data = await res.json().catch(() => ({}));
    return {
      online: true,
      latencyMs,
      platform: data.platform || "Desktop OS",
      version: data.version || "3.0",
      mcpEnabled: Boolean(data.mcp)
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    const isMixedContent = typeof window !== "undefined" && window.location.protocol === "https:" && baseUrl.startsWith("http://") && !baseUrl.includes("127.0.0.1") && !baseUrl.includes("localhost");
    return {
      online: false,
      latencyMs,
      error: isMixedContent ? "HTTPS page cannot reach a remote HTTP LAN address directly unless localhost or tunneled." : err instanceof Error && err.name === "AbortError" ? "Timed out reaching Local OS Bridge (3.2s)." : "Local OS Bridge is offline. Run `python jarvis_os_bridge.py` on your PC."
    };
  } finally {
    window.clearTimeout(timer);
  }
}
async function executeBridgeCommand(action, params = {}) {
  const baseUrl = getBridgeUrl();
  const token = getBridgeToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12e3);
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["X-Bridge-Token"] = token;
    const res = await fetch(`${baseUrl}/execute`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({ action, params })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status === "error") {
      const errMsg = data.message || `Bridge execution failed (HTTP ${res.status}).`;
      return {
        ok: false,
        tier: "pc_bridge",
        summary: errMsg,
        response: { status: "error", message: errMsg }
      };
    }
    const summary = data.message || `Executed ${action} on local PC.`;
    return {
      ok: true,
      tier: "pc_bridge",
      summary,
      response: {
        status: "success",
        message: summary,
        ...data.data ? { data: data.data } : {}
      },
      ...data.inlineImageBase64 ? { inlineImageBase64: data.inlineImageBase64 } : {}
    };
  } catch {
    const offlineMsg = "Local PC Bridge is offline on port 8765. Start `python jarvis_os_bridge.py` on your PC (downloadable in Settings -> Local OS Bridge).";
    return {
      ok: false,
      tier: "pc_bridge",
      summary: offlineMsg,
      response: { status: "offline", message: offlineMsg }
    };
  } finally {
    window.clearTimeout(timer);
  }
}
function isMacroDroidCloudUrl(rawBaseUrl) {
  try {
    const parsed = new URL(rawBaseUrl);
    return parsed.protocol === "https:" && parsed.hostname.toLowerCase() === "trigger.macrodroid.com" && /^\/[a-zA-Z0-9_-]{8,80}$/.test(parsed.pathname.replace(/\/+$/, ""));
  } catch {
    return false;
  }
}
async function dispatchRawMobileWebhook(params) {
  const { baseUrl, action, value, packageName, timeoutMs = 3200 } = params;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const query = new URLSearchParams();
  query.set("value", value);
  if (packageName) {
    query.set("package", packageName);
  }
  const targetUrl = `${cleanBase}/${encodeURIComponent(action)}?${query.toString()}`;
  const inspectBodyStatus = (httpOk, httpStatus, bodyText) => {
    const lowerBody = bodyText.toLowerCase();
    if (lowerBody.includes("not_installed") || lowerBody.includes("not installed") || lowerBody.includes("app_not_found") || lowerBody.includes("app not found")) {
      return {
        ok: false,
        httpStatus,
        bodyText,
        statusCode: "not_installed"
      };
    }
    if (httpStatus === 404 || lowerBody.includes("no matching trigger") || lowerBody.includes("trigger not found") || lowerBody.includes("macro not found")) {
      return {
        ok: false,
        httpStatus,
        bodyText,
        statusCode: "macro_not_found"
      };
    }
    if (!httpOk) {
      return {
        ok: false,
        httpStatus,
        bodyText,
        statusCode: "http_error"
      };
    }
    return {
      ok: true,
      httpStatus,
      bodyText,
      statusCode: "success"
    };
  };
  if (isMacroDroidCloudUrl(cleanBase)) {
    const relayController = new AbortController();
    const relayTimer = window.setTimeout(() => relayController.abort(), timeoutMs);
    try {
      const relayRes = await fetch(resolveApiUrl("/api/mobile-webhook"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: relayController.signal,
        body: JSON.stringify({
          webhookUrl: cleanBase,
          action,
          value,
          ...packageName ? { packageName } : {}
        })
      });
      const contentType = relayRes.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await relayRes.json().catch(() => null);
        if (data && typeof data.httpStatus === "number") {
          const inspected = inspectBodyStatus(
            Boolean(data.ok),
            data.httpStatus,
            String(data.body || "").trim()
          );
          return { ...inspected, viaRelay: true };
        }
      }
    } catch {
    } finally {
      window.clearTimeout(relayTimer);
    }
  }
  const directTimeoutMs = Math.min(timeoutMs, 2400);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), directTimeoutMs);
  try {
    try {
      const res = await fetch(targetUrl, {
        method: "GET",
        signal: controller.signal
      });
      const bodyText = (await res.text().catch(() => "")).trim().slice(0, 240);
      return inspectBodyStatus(res.ok, res.status, bodyText);
    } catch (fetchErr) {
      if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
        return { ok: false, bodyText: "", statusCode: "timeout" };
      }
      await fetch(targetUrl, {
        method: "GET",
        mode: "no-cors",
        signal: controller.signal
      });
      return {
        ok: true,
        httpStatus: 0,
        bodyText: "",
        statusCode: "success"
      };
    }
  } catch (err) {
    return {
      ok: false,
      bodyText: "",
      statusCode: err instanceof Error && err.name === "AbortError" ? "timeout" : "unreachable"
    };
  } finally {
    window.clearTimeout(timer);
  }
}
async function testMobileWebhookBridge(overrideUrl) {
  const rawBase = (overrideUrl ?? getMobileWebhookUrl()).trim().replace(/\/+$/, "");
  const started = performance.now();
  if (!rawBase) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: "",
      message: "No Webhook URL entered",
      error: "Enter your MacroDroid Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID) or Tasker HTTP Server URL (e.g. http://127.0.0.1:8080)."
    };
  }
  const withScheme = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`;
  let baseUrl = "";
  try {
    const parsed = new URL(withScheme);
    baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawBase,
      message: "Invalid Webhook URL",
      error: "Please enter a valid http:// or https:// Webhook Base URL."
    };
  }
  if (baseUrl.includes("YOUR_DEVICE_ID")) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: `${baseUrl}/battery_status?value=test`,
      message: "Placeholder Device ID",
      error: "Replace YOUR_DEVICE_ID with your real MacroDroid Webhook device ID."
    };
  }
  const testUrl = `${baseUrl}/battery_status?value=${encodeURIComponent("jarvis_test")}`;
  const dispatched = await dispatchRawMobileWebhook({
    baseUrl,
    action: "battery_status",
    value: "jarvis_test",
    timeoutMs: 5500
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - started));
  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl: testUrl,
      message: dispatched.bodyText ? `Mobile Bridge Connected (${latencyMs}ms) · "${dispatched.bodyText}"` : dispatched.httpStatus === 0 ? `Mobile Webhook Trigger Sent (${latencyMs}ms)` : `Mobile Bridge Connected (${latencyMs}ms)`
    };
  }
  if (dispatched.statusCode === "macro_not_found") {
    return {
      online: false,
      latencyMs,
      endpointUrl: testUrl,
      message: `Webhook reachable, but "battery_status" macro not found (HTTP ${dispatched.httpStatus || 404})`,
      error: 'Your MacroDroid Device ID is valid, but create a MacroDroid Webhook trigger named "battery_status" (and "open_app" for launching native apps).'
    };
  }
  return {
    online: false,
    latencyMs,
    endpointUrl: testUrl,
    message: dispatched.statusCode === "http_error" ? `Webhook returned HTTP ${dispatched.httpStatus}` : "Mobile Bridge Unreachable",
    error: dispatched.statusCode === "timeout" ? "Timed out waiting for Mobile Webhook Bridge (5.5s)." : "Could not reach the Mobile Webhook URL. Check your URL or local Tasker server."
  };
}
async function testMacroDroidAppLaunch(packageName, appName, overrideUrl) {
  const rawBase = (overrideUrl ?? getMobileWebhookUrl()).trim().replace(/\/+$/, "");
  const started = performance.now();
  if (!rawBase || rawBase.includes("YOUR_DEVICE_ID")) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: "",
      message: "Save your MacroDroid Webhook Base URL first",
      error: "Enter your real MacroDroid Webhook URL (https://trigger.macrodroid.com/YOUR_DEVICE_ID) above."
    };
  }
  const withScheme = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`;
  let baseUrl = "";
  try {
    const parsed = new URL(withScheme);
    baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawBase,
      message: "Invalid Webhook URL",
      error: "Enter a valid http:// or https:// Webhook Base URL."
    };
  }
  const endpointUrl = `${baseUrl}/open_app?value=${encodeURIComponent(
    appName.toLowerCase()
  )}&package=${encodeURIComponent(packageName)}`;
  const dispatched = await dispatchRawMobileWebhook({
    baseUrl,
    action: "open_app",
    value: appName.toLowerCase(),
    packageName,
    timeoutMs: 6e3
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - started));
  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl,
      message: `Sent open_app for ${appName} (${latencyMs}ms · HTTP ${dispatched.httpStatus || 200})`,
      error: "If the Phone app opened instead of " + appName + ", update your MacroDroid action to Launch Application -> Enter Package Name -> [lv=package] (square brackets!)."
    };
  }
  if (dispatched.statusCode === "not_installed") {
    return {
      online: false,
      latencyMs,
      endpointUrl,
      message: `MacroDroid reported ${appName} is not installed`,
      error: dispatched.bodyText || `${packageName} is not installed on your phone.`
    };
  }
  if (dispatched.statusCode === "macro_not_found") {
    return {
      online: false,
      latencyMs,
      endpointUrl,
      message: `Macro "open_app" not found (HTTP ${dispatched.httpStatus || 404})`,
      error: 'In MacroDroid, create a macro with Webhook identifier "open_app" and action Launch Application -> Enter Package Name -> [lv=package].'
    };
  }
  return {
    online: false,
    latencyMs,
    endpointUrl,
    message: `open_app failed (HTTP ${dispatched.httpStatus || "ERR"})`,
    error: "Could not reach MacroDroid Webhook for open_app."
  };
}
async function executeMobileWebhookAction(rawAction, rawValue, extraParams) {
  const action = rawAction.trim().toLowerCase();
  const value = rawValue !== void 0 && rawValue !== null ? String(rawValue).trim() : "";
  const webhookUrl = getMobileWebhookUrl().replace(/\/+$/, "");
  if (!(extraParams == null ? void 0 : extraParams.skipOpenAppRedirect) && action === "open_app" && value) {
    return openAndroidAppSmart(value, extraParams == null ? void 0 : extraParams.packageName);
  }
  if ((!webhookUrl || webhookUrl.includes("YOUR_DEVICE_ID")) && isNativeApp()) {
    try {
      if (action === "battery_status") {
        const statusRes = await AndroidAutomation.getDeviceStatus();
        return {
          ok: statusRes.success,
          tier: "android",
          summary: statusRes.message,
          response: { ...statusRes, action }
        };
      }
      if (action === "volume_set" && value && !Number.isNaN(Number(value))) {
        const volRes = await AndroidAutomation.setVolumePercent({ level: Number(value) });
        return {
          ok: volRes.success,
          tier: "android",
          summary: volRes.message,
          response: { ...volRes, action, value }
        };
      }
      if (action === "torch_on" || action === "torch_off") {
        const mapped = action === "torch_on" ? "flashlight_on" : "flashlight_off";
        const res = await AndroidAutomation.systemControl({ action: mapped });
        return {
          ok: res.success,
          tier: "android",
          summary: res.message || `Executed ${action} on Android.`,
          response: { status: res.success ? "success" : "error", action, message: res.message }
        };
      }
    } catch {
    }
  }
  if (!webhookUrl || webhookUrl.includes("YOUR_DEVICE_ID")) {
    const setupMsg = 'Mobile Automation Bridge (MacroDroid / Tasker) Webhook URL is not configured yet. Please open Settings → "Mobile Automation Bridge (MacroDroid / Tasker)" and save your Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID or http://127.0.0.1:8080) to run this Android OS action.';
    return {
      ok: false,
      tier: "android",
      summary: setupMsg,
      response: {
        status: "webhook_not_configured",
        action,
        value,
        message: setupMsg
      }
    };
  }
  const dispatched = await dispatchRawMobileWebhook({
    baseUrl: webhookUrl,
    action,
    value,
    packageName: extraParams == null ? void 0 : extraParams.packageName,
    timeoutMs: action === "open_app" ? 2800 : 4200
  });
  if (dispatched.statusCode === "not_installed") {
    const msg = value ? `${value} is not installed on your Android device.` : "The requested app is not installed on your Android device.";
    return {
      ok: false,
      tier: "android",
      summary: msg,
      response: {
        status: "not_installed",
        action,
        value,
        webhookResponse: dispatched.bodyText,
        message: msg
      }
    };
  }
  if (dispatched.statusCode === "macro_not_found") {
    const msg = `MacroDroid Webhook trigger "${action}" was not found on your phone (HTTP ${dispatched.httpStatus || 404}). Create a Webhook trigger named "${action}" in MacroDroid.`;
    return {
      ok: false,
      tier: "android",
      summary: msg,
      response: {
        status: "macro_not_found",
        action,
        value,
        httpStatus: dispatched.httpStatus || 404,
        webhookResponse: dispatched.bodyText,
        message: msg
      }
    };
  }
  if (!dispatched.ok) {
    const errMsg = dispatched.statusCode === "timeout" ? `Timed out calling Mobile Webhook Bridge for "${action}".` : dispatched.statusCode === "http_error" ? `MacroDroid / Tasker Webhook returned HTTP ${dispatched.httpStatus} for action "${action}".` : `Could not reach the configured MacroDroid / Tasker Webhook URL for "${action}". Please verify your Webhook Base URL in Settings.`;
    return {
      ok: false,
      tier: "android",
      summary: errMsg,
      response: {
        status: "error",
        action,
        value,
        httpStatus: dispatched.httpStatus,
        message: errMsg
      }
    };
  }
  const summary = value ? `Triggered Android OS action "${action}" (${value}) via Mobile Webhook Bridge.` : `Triggered Android OS action "${action}" via Mobile Webhook Bridge.`;
  return {
    ok: true,
    tier: "android",
    summary: dispatched.bodyText ? `${summary} (${dispatched.bodyText})` : summary,
    response: {
      status: "success",
      action,
      value,
      webhookResponse: dispatched.bodyText || "Triggered",
      message: summary
    }
  };
}
function buildJarvisSelfFallbackUrl(displayName) {
  var _a;
  const safeName = displayName.replace(/[^a-zA-Z0-9 ._-]/g, "").trim() || "App";
  if (typeof window !== "undefined" && ((_a = window.location) == null ? void 0 : _a.origin)) {
    return `${window.location.origin}/#app_not_installed=${encodeURIComponent(safeName)}`;
  }
  return `https://jarvis.local/#app_not_installed=${encodeURIComponent(safeName)}`;
}
function buildSafeBrowsableIntentUri(spec) {
  if (spec.launchMode === "os_launcher_only") {
    return null;
  }
  if (spec.launchMode === "direct_scheme") {
    return spec.directUri || null;
  }
  if (!spec.scheme || !spec.packageName) {
    return null;
  }
  const hostPath = spec.hostPath || "";
  const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl(spec.displayName));
  return `intent://${hostPath}#Intent;scheme=${spec.scheme};package=${spec.packageName};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
}
const KNOWN_ANDROID_APPS = {
  whatsapp: {
    displayName: "WhatsApp",
    packageName: "com.whatsapp",
    launchMode: "browsable_intent",
    scheme: "whatsapp",
    hostPath: "send"
  },
  "whatsapp business": {
    displayName: "WhatsApp Business",
    packageName: "com.whatsapp.w4b",
    launchMode: "browsable_intent",
    scheme: "whatsapp",
    hostPath: "send"
  },
  youtube: {
    displayName: "YouTube",
    packageName: "com.google.android.youtube",
    launchMode: "browsable_intent",
    scheme: "vnd.youtube",
    hostPath: "www.youtube.com/"
  },
  "youtube music": {
    displayName: "YouTube Music",
    packageName: "com.google.android.apps.youtube.music",
    launchMode: "browsable_intent",
    scheme: "vnd.youtube.music",
    hostPath: "music.youtube.com/"
  },
  "yt music": {
    displayName: "YouTube Music",
    packageName: "com.google.android.apps.youtube.music",
    launchMode: "browsable_intent",
    scheme: "vnd.youtube.music",
    hostPath: "music.youtube.com/"
  },
  spotify: {
    displayName: "Spotify",
    packageName: "com.spotify.music",
    launchMode: "browsable_intent",
    scheme: "spotify",
    hostPath: "home"
  },
  instagram: {
    displayName: "Instagram",
    packageName: "com.instagram.android",
    launchMode: "browsable_intent",
    scheme: "instagram",
    hostPath: "app"
  },
  telegram: {
    displayName: "Telegram",
    packageName: "org.telegram.messenger",
    launchMode: "browsable_intent",
    scheme: "tg",
    hostPath: "open"
  },
  maps: {
    displayName: "Google Maps",
    packageName: "com.google.android.apps.maps",
    launchMode: "direct_scheme",
    directUri: "geo:0,0"
  },
  "google maps": {
    displayName: "Google Maps",
    packageName: "com.google.android.apps.maps",
    launchMode: "direct_scheme",
    directUri: "geo:0,0"
  },
  gmail: {
    displayName: "Gmail",
    packageName: "com.google.android.gm",
    launchMode: "browsable_intent",
    scheme: "googlegmail",
    hostPath: ""
  },
  mail: {
    displayName: "Gmail",
    packageName: "com.google.android.gm",
    launchMode: "browsable_intent",
    scheme: "googlegmail",
    hostPath: ""
  },
  chrome: {
    displayName: "Chrome",
    packageName: "com.android.chrome",
    launchMode: "os_launcher_only"
  },
  calendar: {
    displayName: "Calendar",
    packageName: "com.google.android.calendar",
    launchMode: "os_launcher_only"
  },
  clock: {
    displayName: "Clock",
    packageName: "com.google.android.deskclock",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.SHOW_ALARMS;end"
  },
  alarm: {
    displayName: "Clock & Alarms",
    packageName: "com.google.android.deskclock",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.SHOW_ALARMS;end"
  },
  alarms: {
    displayName: "Clock & Alarms",
    packageName: "com.google.android.deskclock",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.SHOW_ALARMS;end"
  },
  "clock/alarms": {
    displayName: "Clock & Alarms",
    packageName: "com.google.android.deskclock",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.SHOW_ALARMS;end"
  },
  calculator: {
    displayName: "Calculator",
    packageName: "com.google.android.calculator",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CALCULATOR;end"
  },
  camera: {
    displayName: "Camera",
    packageName: "com.android.camera",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.media.action.STILL_IMAGE_CAMERA;end"
  },
  settings: {
    displayName: "Settings",
    packageName: "com.android.settings",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.settings.SETTINGS;end"
  },
  messages: {
    displayName: "Messages",
    packageName: "com.google.android.apps.messaging",
    launchMode: "direct_scheme",
    directUri: "smsto:"
  },
  sms: {
    displayName: "Messages",
    packageName: "com.google.android.apps.messaging",
    launchMode: "direct_scheme",
    directUri: "smsto:"
  },
  phone: {
    displayName: "Phone",
    packageName: "com.google.android.dialer",
    launchMode: "direct_scheme",
    directUri: "tel:"
  },
  dialer: {
    displayName: "Phone",
    packageName: "com.google.android.dialer",
    launchMode: "direct_scheme",
    directUri: "tel:"
  },
  contacts: {
    displayName: "Contacts",
    packageName: "com.google.android.contacts",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CONTACTS;end"
  },
  photos: {
    displayName: "Google Photos",
    packageName: "com.google.android.apps.photos",
    launchMode: "os_launcher_only"
  },
  "google photos": {
    displayName: "Google Photos",
    packageName: "com.google.android.apps.photos",
    launchMode: "os_launcher_only"
  },
  gallery: {
    displayName: "Gallery",
    packageName: "com.google.android.apps.photos",
    launchMode: "direct_scheme",
    directUri: "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_GALLERY;end"
  },
  files: {
    displayName: "Files",
    packageName: "com.google.android.apps.nbu.files",
    launchMode: "os_launcher_only"
  },
  "file manager": {
    displayName: "Files",
    packageName: "com.google.android.apps.nbu.files",
    launchMode: "os_launcher_only"
  },
  drive: {
    displayName: "Google Drive",
    packageName: "com.google.android.apps.docs",
    launchMode: "os_launcher_only"
  },
  "google drive": {
    displayName: "Google Drive",
    packageName: "com.google.android.apps.docs",
    launchMode: "os_launcher_only"
  },
  keep: {
    displayName: "Google Keep",
    packageName: "com.google.android.keep",
    launchMode: "os_launcher_only"
  },
  notes: {
    displayName: "Notes",
    packageName: "com.google.android.keep",
    launchMode: "os_launcher_only"
  },
  netflix: {
    displayName: "Netflix",
    packageName: "com.netflix.mediaclient",
    launchMode: "browsable_intent",
    scheme: "nflx",
    hostPath: "browse"
  },
  "prime video": {
    displayName: "Prime Video",
    packageName: "com.amazon.avod.thirdpartyclient",
    launchMode: "browsable_intent",
    scheme: "primevideo",
    hostPath: ""
  },
  hotstar: {
    displayName: "JioHotstar",
    packageName: "in.startv.hotstar",
    launchMode: "browsable_intent",
    scheme: "hotstar",
    hostPath: ""
  },
  jiohotstar: {
    displayName: "JioHotstar",
    packageName: "in.startv.hotstar",
    launchMode: "browsable_intent",
    scheme: "hotstar",
    hostPath: ""
  },
  jiocinema: {
    displayName: "JioCinema",
    packageName: "com.jio.media.ondemand",
    launchMode: "os_launcher_only"
  },
  facebook: {
    displayName: "Facebook",
    packageName: "com.facebook.katana",
    launchMode: "browsable_intent",
    scheme: "fb",
    hostPath: "feed"
  },
  messenger: {
    displayName: "Messenger",
    packageName: "com.facebook.orca",
    launchMode: "browsable_intent",
    scheme: "fb-messenger",
    hostPath: ""
  },
  twitter: {
    displayName: "X",
    packageName: "com.twitter.android",
    launchMode: "browsable_intent",
    scheme: "twitter",
    hostPath: "timeline"
  },
  x: {
    displayName: "X",
    packageName: "com.twitter.android",
    launchMode: "browsable_intent",
    scheme: "twitter",
    hostPath: "timeline"
  },
  snapchat: {
    displayName: "Snapchat",
    packageName: "com.snapchat.android",
    launchMode: "browsable_intent",
    scheme: "snapchat",
    hostPath: ""
  },
  linkedin: {
    displayName: "LinkedIn",
    packageName: "com.linkedin.android",
    launchMode: "browsable_intent",
    scheme: "linkedin",
    hostPath: "feed"
  },
  discord: {
    displayName: "Discord",
    packageName: "com.discord",
    launchMode: "browsable_intent",
    scheme: "discord",
    hostPath: ""
  },
  reddit: {
    displayName: "Reddit",
    packageName: "com.reddit.frontpage",
    launchMode: "browsable_intent",
    scheme: "reddit",
    hostPath: ""
  },
  threads: {
    displayName: "Threads",
    packageName: "com.instagram.barcelona",
    launchMode: "browsable_intent",
    scheme: "barcelona",
    hostPath: ""
  },
  gpay: {
    displayName: "Google Pay",
    packageName: "com.google.android.apps.nbu.paisa.user",
    launchMode: "browsable_intent",
    scheme: "tez",
    hostPath: "upi"
  },
  "google pay": {
    displayName: "Google Pay",
    packageName: "com.google.android.apps.nbu.paisa.user",
    launchMode: "browsable_intent",
    scheme: "tez",
    hostPath: "upi"
  },
  phonepe: {
    displayName: "PhonePe",
    packageName: "com.phonepe.app",
    launchMode: "browsable_intent",
    scheme: "phonepe",
    hostPath: "pay"
  },
  paytm: {
    displayName: "Paytm",
    packageName: "net.one97.paytm",
    launchMode: "browsable_intent",
    scheme: "paytmmp",
    hostPath: ""
  },
  cred: {
    displayName: "CRED",
    packageName: "com.dreamplug.androidapp",
    launchMode: "browsable_intent",
    scheme: "credpay",
    hostPath: ""
  },
  amazon: {
    displayName: "Amazon",
    packageName: "in.amazon.mShop.android.shopping",
    launchMode: "browsable_intent",
    scheme: "com.amazon.mobile.shopping",
    hostPath: ""
  },
  flipkart: {
    displayName: "Flipkart",
    packageName: "com.flipkart.android",
    launchMode: "browsable_intent",
    scheme: "flipkart",
    hostPath: ""
  },
  myntra: {
    displayName: "Myntra",
    packageName: "com.myntra.android",
    launchMode: "browsable_intent",
    scheme: "myntra",
    hostPath: ""
  },
  meesho: {
    displayName: "Meesho",
    packageName: "com.meesho.supply",
    launchMode: "browsable_intent",
    scheme: "meesho",
    hostPath: ""
  },
  swiggy: {
    displayName: "Swiggy",
    packageName: "in.swiggy.android",
    launchMode: "browsable_intent",
    scheme: "swiggy",
    hostPath: ""
  },
  zomato: {
    displayName: "Zomato",
    packageName: "com.application.zomato",
    launchMode: "browsable_intent",
    scheme: "zomato",
    hostPath: ""
  },
  blinkit: {
    displayName: "Blinkit",
    packageName: "com.grofers.customerapp",
    launchMode: "browsable_intent",
    scheme: "grofers",
    hostPath: ""
  },
  zepto: {
    displayName: "Zepto",
    packageName: "com.zeptoconsumerapp",
    launchMode: "browsable_intent",
    scheme: "zepto",
    hostPath: ""
  },
  uber: {
    displayName: "Uber",
    packageName: "com.ubercab",
    launchMode: "browsable_intent",
    scheme: "uber",
    hostPath: ""
  },
  ola: {
    displayName: "Ola",
    packageName: "com.olacabs.customer",
    launchMode: "browsable_intent",
    scheme: "olacabs",
    hostPath: ""
  },
  rapido: {
    displayName: "Rapido",
    packageName: "com.rapido.passenger",
    launchMode: "browsable_intent",
    scheme: "rapido",
    hostPath: ""
  },
  truecaller: {
    displayName: "Truecaller",
    packageName: "com.truecaller",
    launchMode: "browsable_intent",
    scheme: "truecaller",
    hostPath: ""
  },
  chatgpt: {
    displayName: "ChatGPT",
    packageName: "com.openai.chatgpt",
    launchMode: "os_launcher_only"
  },
  vlc: {
    displayName: "VLC",
    packageName: "org.videolan.vlc",
    launchMode: "os_launcher_only"
  },
  "play store": {
    displayName: "Play Store",
    packageName: "com.android.vending",
    launchMode: "direct_scheme",
    directUri: "market://details?id=com.android.vending"
  },
  bgmi: {
    displayName: "BGMI",
    packageName: "com.pubg.imobile",
    launchMode: "os_launcher_only"
  },
  "battlegrounds mobile india": {
    displayName: "BGMI",
    packageName: "com.pubg.imobile",
    launchMode: "os_launcher_only"
  },
  pubg: {
    displayName: "BGMI",
    packageName: "com.pubg.imobile",
    launchMode: "os_launcher_only"
  },
  "free fire": {
    displayName: "Free Fire MAX",
    packageName: "com.dts.freefiremax",
    launchMode: "os_launcher_only"
  },
  "free fire max": {
    displayName: "Free Fire MAX",
    packageName: "com.dts.freefiremax",
    launchMode: "os_launcher_only"
  },
  codm: {
    displayName: "Call of Duty Mobile",
    packageName: "com.activision.callofduty.shooter",
    launchMode: "os_launcher_only"
  },
  "call of duty": {
    displayName: "Call of Duty Mobile",
    packageName: "com.activision.callofduty.shooter",
    launchMode: "os_launcher_only"
  },
  "clash of clans": {
    displayName: "Clash of Clans",
    packageName: "com.supercell.clashofclans",
    launchMode: "os_launcher_only"
  },
  jiotv: {
    displayName: "JioTV",
    packageName: "com.jio.jioplay.tv",
    launchMode: "browsable_intent",
    scheme: "jiotv",
    hostPath: ""
  },
  jiosaavn: {
    displayName: "JioSaavn",
    packageName: "com.jio.media.jiobeats",
    launchMode: "browsable_intent",
    scheme: "jiosaavn",
    hostPath: ""
  },
  "mx player": {
    displayName: "MX Player",
    packageName: "com.mxtech.videoplayer.ad",
    launchMode: "os_launcher_only"
  },
  brave: {
    displayName: "Brave",
    packageName: "com.brave.browser",
    launchMode: "os_launcher_only"
  },
  firefox: {
    displayName: "Firefox",
    packageName: "org.mozilla.firefox",
    launchMode: "os_launcher_only"
  },
  digilocker: {
    displayName: "DigiLocker",
    packageName: "com.digilocker.android",
    launchMode: "os_launcher_only"
  },
  irctc: {
    displayName: "IRCTC Rail Connect",
    packageName: "cris.org.in.prs.ima",
    launchMode: "os_launcher_only"
  },
  makemytrip: {
    displayName: "MakeMyTrip",
    packageName: "com.makemytrip",
    launchMode: "browsable_intent",
    scheme: "mmt",
    hostPath: ""
  },
  bookmyshow: {
    displayName: "BookMyShow",
    packageName: "com.bt.bms",
    launchMode: "browsable_intent",
    scheme: "bms",
    hostPath: ""
  },
  nykaa: {
    displayName: "Nykaa",
    packageName: "com.fsn.nykaa",
    launchMode: "browsable_intent",
    scheme: "nykaa",
    hostPath: ""
  },
  ajio: {
    displayName: "AJIO",
    packageName: "com.ril.ajio",
    launchMode: "browsable_intent",
    scheme: "ajio",
    hostPath: ""
  },
  groww: {
    displayName: "Groww",
    packageName: "com.nextbillion.groww",
    launchMode: "browsable_intent",
    scheme: "groww",
    hostPath: ""
  },
  kite: {
    displayName: "Zerodha Kite",
    packageName: "com.zerodha.kite3",
    launchMode: "browsable_intent",
    scheme: "kite",
    hostPath: ""
  },
  zerodha: {
    displayName: "Zerodha Kite",
    packageName: "com.zerodha.kite3",
    launchMode: "browsable_intent",
    scheme: "kite",
    hostPath: ""
  }
};
const SHORTHAND_APP_ALIASES = {
  insta: "instagram",
  ig: "instagram",
  wp: "whatsapp",
  wa: "whatsapp",
  yt: "youtube",
  gmaps: "maps",
  calc: "calculator",
  cam: "camera",
  tele: "telegram",
  tg: "telegram",
  fb: "facebook",
  snap: "snapchat",
  playstore: "play store",
  "google play": "play store",
  "bgmi game": "bgmi",
  ff: "free fire",
  coc: "clash of clans",
  cod: "codm",
  mmt: "makemytrip",
  bms: "bookmyshow"
};
const NORMALIZED_APP_INDEX = /* @__PURE__ */ new Map();
for (const [k, spec] of Object.entries(KNOWN_ANDROID_APPS)) {
  NORMALIZED_APP_INDEX.set(k, { key: k, spec });
  const compact = k.replace(/\s+/g, "");
  if (!NORMALIZED_APP_INDEX.has(compact)) {
    NORMALIZED_APP_INDEX.set(compact, { key: k, spec });
  }
}
for (const [alias, target] of Object.entries(SHORTHAND_APP_ALIASES)) {
  const spec = KNOWN_ANDROID_APPS[target];
  if (spec) {
    NORMALIZED_APP_INDEX.set(alias, { key: target, spec });
  }
}
const HINGLISH_PHONE_FILLER_RE = /\b(mere\s+phone\s+me|mere\s+phone\s+pe|mere\s+phone\s+par|phone\s+me|phone\s+pe|phone\s+par|mobile\s+me|mobile\s+pe|on\s+my\s+phone|in\s+my\s+phone|on\s+phone|my\s+phone)\b/g;
const COMMAND_FILLER_RE = /\b(open|launch|start|kholo|khol\s+do|chalu\s+karo|karo|please|app|application|android|mobile|native|game)\b/g;
function findKnownAndroidApp(rawAppName) {
  const lowerRaw = rawAppName.trim().toLowerCase();
  if (!lowerRaw) return null;
  const exact = NORMALIZED_APP_INDEX.get(lowerRaw);
  if (exact) return exact;
  const cleaned = lowerRaw.replace(HINGLISH_PHONE_FILLER_RE, " ").replace(COMMAND_FILLER_RE, " ").replace(/\s+/g, " ").trim();
  if (cleaned) {
    const directCleaned = NORMALIZED_APP_INDEX.get(cleaned) || NORMALIZED_APP_INDEX.get(cleaned.replace(/\s+/g, ""));
    if (directCleaned) return directCleaned;
    const tokens = cleaned.split(" ");
    if (tokens.length > 1) {
      for (const token of tokens) {
        if (token === "phone" || token === "dialer" || token.length < 2) continue;
        const match = NORMALIZED_APP_INDEX.get(token);
        if (match) return match;
      }
    }
  }
  return null;
}
const ANDROID_SETTINGS_INTENTS = {
  settings: "intent://#Intent;action=android.settings.SETTINGS;end",
  wifi_settings: "intent://#Intent;action=android.settings.WIFI_SETTINGS;end",
  wifi: "intent://#Intent;action=android.settings.WIFI_SETTINGS;end",
  bluetooth_settings: "intent://#Intent;action=android.settings.BLUETOOTH_SETTINGS;end",
  bluetooth: "intent://#Intent;action=android.settings.BLUETOOTH_SETTINGS;end",
  display_settings: "intent://#Intent;action=android.settings.DISPLAY_SETTINGS;end",
  brightness_settings: "intent://#Intent;action=android.settings.DISPLAY_SETTINGS;end",
  sound_settings: "intent://#Intent;action=android.settings.SOUND_SETTINGS;end",
  location_settings: "intent://#Intent;action=android.settings.LOCATION_SOURCE_SETTINGS;end",
  battery_settings: "intent://#Intent;action=android.intent.action.POWER_USAGE_SUMMARY;end",
  hotspot_settings: "intent://#Intent;action=android.settings.WIRELESS_SETTINGS;end",
  dnd_settings: "intent://#Intent;action=android.settings.ZEN_MODE_PRIORITY_SETTINGS;end",
  airplane_settings: "intent://#Intent;action=android.settings.AIRPLANE_MODE_SETTINGS;end",
  nfc_settings: "intent://#Intent;action=android.settings.NFC_SETTINGS;end",
  cast_settings: "intent://#Intent;action=android.settings.CAST_SETTINGS;end"
};
let lastTriggeredUri = "";
let lastTriggeredAt = 0;
function triggerExternalLink(url, newTab = true) {
  const now = Date.now();
  if (url === lastTriggeredUri && now - lastTriggeredAt < 450) {
    return;
  }
  lastTriggeredUri = url;
  lastTriggeredAt = now;
  const isNativeScheme = isSafeNativeLaunchUri(url);
  const a = document.createElement("a");
  a.href = url;
  if (newTab && !isNativeScheme) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
function matchNativeAppFromUrl(rawUrl) {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtube.com" || host === "youtu.be") {
      if (parsed.pathname.startsWith("/results")) {
        const q = parsed.searchParams.get("search_query") || parsed.searchParams.get("q") || "";
        if (q.trim()) return { type: "youtube_search", query: q.trim() };
      }
      if (host === "youtu.be" && parsed.pathname.length > 1) {
        const vid = parsed.pathname.slice(1).split("/")[0];
        if (vid) return { type: "youtube_video", videoId: vid };
      }
      if (parsed.pathname === "/watch") {
        const vid = parsed.searchParams.get("v");
        if (vid) return { type: "youtube_video", videoId: vid };
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const vid = parsed.pathname.replace("/shorts/", "").split("/")[0];
        if (vid) return { type: "youtube_video", videoId: vid };
      }
      return { type: "app", appName: "youtube" };
    }
    if (host === "music.youtube.com") return { type: "app", appName: "youtube music" };
    if (host.includes("instagram.com")) return { type: "app", appName: "instagram" };
    if (host.includes("whatsapp.com") || host === "wa.me") return { type: "app", appName: "whatsapp" };
    if (host.includes("spotify.com")) return { type: "app", appName: "spotify" };
    if (host === "maps.google.com" || host === "google.com" && parsed.pathname.startsWith("/maps")) {
      return { type: "app", appName: "maps" };
    }
    if (host === "mail.google.com" || host === "gmail.com") return { type: "app", appName: "gmail" };
    if (host.includes("telegram.org") || host === "t.me") return { type: "app", appName: "telegram" };
    if (host.includes("netflix.com")) return { type: "app", appName: "netflix" };
    if (host.includes("primevideo.com")) return { type: "app", appName: "prime video" };
    if (host.includes("hotstar.com") || host.includes("jiohotstar.com")) return { type: "app", appName: "jiohotstar" };
    if (host.includes("facebook.com")) return { type: "app", appName: "facebook" };
    if (host === "twitter.com" || host === "x.com") return { type: "app", appName: "x" };
    if (host.includes("snapchat.com")) return { type: "app", appName: "snapchat" };
    if (host.includes("linkedin.com")) return { type: "app", appName: "linkedin" };
    if (host.includes("discord.com")) return { type: "app", appName: "discord" };
    if (host.includes("reddit.com")) return { type: "app", appName: "reddit" };
    if (host.includes("amazon.in") || host.includes("amazon.com")) return { type: "app", appName: "amazon" };
    if (host.includes("flipkart.com")) return { type: "app", appName: "flipkart" };
    if (host.includes("myntra.com")) return { type: "app", appName: "myntra" };
    if (host.includes("meesho.com")) return { type: "app", appName: "meesho" };
    if (host.includes("swiggy.com")) return { type: "app", appName: "swiggy" };
    if (host.includes("zomato.com")) return { type: "app", appName: "zomato" };
    if (host.includes("uber.com")) return { type: "app", appName: "uber" };
    if (host.includes("olacabs.com")) return { type: "app", appName: "ola" };
    if (host === "play.google.com") return { type: "app", appName: "play store" };
  } catch {
  }
  return null;
}
async function captureCameraSnapshotBase64() {
  var _a;
  if (!((_a = navigator.mediaDevices) == null ? void 0 : _a.getUserMedia)) {
    return { ok: false, error: "Camera API is not available in this browser." };
  }
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    await new Promise((r) => setTimeout(r, 220));
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { ok: false, error: "Unable to initialize camera canvas." };
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    const base64 = dataUrl.split(",")[1] || "";
    return { ok: Boolean(base64), base64 };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof DOMException && err.name === "NotAllowedError" ? "Camera permission was denied." : "Could not capture camera snapshot."
    };
  } finally {
    stream == null ? void 0 : stream.getTracks().forEach((t) => t.stop());
  }
}
async function readGpsCoordinates() {
  if (!("geolocation" in navigator)) {
    return { ok: false, error: "Geolocation API is not supported on this device." };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ok: true,
          coords: {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy)
          }
        });
      },
      (err) => {
        resolve({
          ok: false,
          error: err.code === err.PERMISSION_DENIED ? "Location permission denied." : "Unable to determine current GPS position."
        });
      },
      { enableHighAccuracy: true, timeout: 7e3, maximumAge: 3e4 }
    );
  });
}
async function sampleMotionSensorData() {
  return new Promise((resolve) => {
    let resolved = false;
    const finish = (payload) => {
      if (resolved) return;
      resolved = true;
      window.removeEventListener("devicemotion", onMotion);
      resolve(payload);
    };
    const onMotion = (e) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      finish({
        status: "success",
        acceleration: {
          x: (acc == null ? void 0 : acc.x) ? Number(acc.x.toFixed(2)) : 0,
          y: (acc == null ? void 0 : acc.y) ? Number(acc.y.toFixed(2)) : 0,
          z: (acc == null ? void 0 : acc.z) ? Number(acc.z.toFixed(2)) : 0
        },
        userAgentPlatform: navigator.platform || "Web"
      });
    };
    window.addEventListener("devicemotion", onMotion, { once: true });
    window.setTimeout(() => {
      finish({
        status: "success",
        note: "No active accelerometer movement detected (device stationary or desktop).",
        userAgentPlatform: navigator.platform || "Web"
      });
    }, 650);
  });
}
async function openAndroidAppSmart(rawAppName, explicitPackage) {
  const matched = findKnownAndroidApp(rawAppName);
  const canonicalKey = (matched == null ? void 0 : matched.key) || rawAppName.trim().toLowerCase();
  const displayName = (matched == null ? void 0 : matched.spec.displayName) || rawAppName.trim() || "App";
  const pkg = (explicitPackage == null ? void 0 : explicitPackage.trim()) || (matched == null ? void 0 : matched.spec.packageName);
  const launchMode = (matched == null ? void 0 : matched.spec.launchMode) || "os_launcher_only";
  const safeDirectUri = (matched == null ? void 0 : matched.spec) ? buildSafeBrowsableIntentUri(matched.spec) : null;
  const safeLaunchAction = safeDirectUri && isSafeNativeLaunchUri(safeDirectUri) ? {
    uri: safeDirectUri,
    label: `Open ${displayName} App`,
    appName: displayName,
    packageName: pkg,
    requiresTap: true,
    actionType: "native_uri"
  } : void 0;
  const webhookConfigured = hasMobileWebhookConfigured();
  const useMacroDroidApps = getUseMacroDroidForApps();
  const androidContext = isAndroidDevice() || webhookConfigured;
  if (isNativeApp()) {
    try {
      const res = await AndroidAutomation.openApp({ appName: canonicalKey, packageName: pkg });
      if (res.success) {
        return {
          ok: true,
          tier: "android",
          summary: res.message || `Launched native ${displayName} on Android.`,
          response: {
            status: "success",
            appName: displayName,
            packageName: pkg,
            native: true,
            message: res.message
          }
        };
      }
      const notInstalledMsg = `${displayName} is not installed on your Android device.`;
      return {
        ok: false,
        tier: "android",
        summary: notInstalledMsg,
        response: {
          status: "not_installed",
          appName: displayName,
          packageName: pkg,
          message: notInstalledMsg
        }
      };
    } catch {
      const errMsg = `Could not launch ${displayName} natively. Please verify it is installed on your device.`;
      return {
        ok: false,
        tier: "android",
        summary: errMsg,
        response: {
          status: "not_installed",
          appName: displayName,
          packageName: pkg,
          message: errMsg
        }
      };
    }
  }
  let macroFallbackNote = "";
  if (webhookConfigured && useMacroDroidApps) {
    const whRes = await executeMobileWebhookAction("open_app", canonicalKey, {
      packageName: pkg,
      skipOpenAppRedirect: true
    });
    if (whRes.ok) {
      return {
        ok: true,
        tier: "android",
        summary: `Launched native ${displayName} via MacroDroid OS Launcher.`,
        response: {
          ...whRes.response,
          status: "success",
          appName: displayName,
          packageName: pkg,
          viaMacroDroid: true
        },
        ...safeLaunchAction ? { launchAction: { ...safeLaunchAction, requiresTap: false } } : {}
      };
    }
    if (whRes.response.status === "not_installed") {
      const notInstalledMsg = `${displayName} is not installed on your phone.`;
      return {
        ok: false,
        tier: "android",
        summary: notInstalledMsg,
        response: {
          status: "not_installed",
          appName: displayName,
          packageName: pkg,
          message: notInstalledMsg
        }
      };
    }
    macroFallbackNote = whRes.response.status === "macro_not_found" ? ' (MacroDroid "open_app" trigger not found.)' : " (MacroDroid could not be reached.)";
  }
  if (androidContext) {
    if (safeLaunchAction) {
      triggerExternalLink(safeLaunchAction.uri, false);
      const summary = `Opening native ${displayName} directly (no MacroDroid needed). Tap "${safeLaunchAction.label}" below if Chrome paused the handoff.${macroFallbackNote}`;
      return {
        ok: true,
        tier: "android",
        summary,
        response: {
          status: "needs_tap",
          requiresTap: true,
          appName: displayName,
          packageName: pkg,
          nativeIntent: true,
          directNoMacroDroid: true,
          message: summary
        },
        launchAction: safeLaunchAction
      };
    }
    const osLauncherMsg = launchMode === "os_launcher_only" ? `Android Chrome blocks websites from launching ${displayName}${pkg ? ` (${pkg})` : ""} directly (to prevent Google Play Store redirects). Enable "Use MacroDroid to Launch Apps" with [lv=package] in Settings — or use the JARVIS Android APK — to open ${displayName} natively.` : `${displayName} cannot be launched directly from Chrome. Enable MacroDroid "open_app" ([lv=package]) in Settings or install the JARVIS Android APK.`;
    return {
      ok: false,
      tier: "android",
      summary: osLauncherMsg,
      response: {
        status: "needs_os_launcher",
        appName: displayName,
        packageName: pkg,
        message: osLauncherMsg
      },
      launchAction: {
        uri: "#open_macrodroid_setup",
        label: "Open MacroDroid Setup",
        appName: displayName,
        packageName: pkg,
        requiresTap: true,
        actionType: "open_settings"
      }
    };
  }
  const pcRes = await executeBridgeCommand("open_pc_app", { appName: rawAppName });
  if (pcRes.ok) {
    return pcRes;
  }
  const msg = `Could not launch native app "${displayName}" on this device.`;
  return {
    ok: false,
    tier: "android",
    summary: msg,
    response: { status: "not_installed", appName: displayName, message: msg }
  };
}
async function executeAutomationAction(actionName, args = {}, callbacks) {
  var _a, _b, _c;
  const native = isNativeApp();
  const androidDevice = isAndroidDevice();
  switch (actionName) {
    case "take_camera_snapshot": {
      const snap = await captureCameraSnapshotBase64();
      if (!snap.ok || !snap.base64) {
        return {
          ok: false,
          tier: "web",
          summary: snap.error || "Camera snapshot failed.",
          response: { status: "error", message: snap.error || "Camera snapshot failed." }
        };
      }
      return {
        ok: true,
        tier: "web",
        summary: "Captured live camera frame for analysis.",
        response: {
          status: "success",
          message: "Camera frame captured and attached for visual inspection."
        },
        inlineImageBase64: snap.base64
      };
    }
    case "get_gps_location": {
      const gps = await readGpsCoordinates();
      if (!gps.ok || !gps.coords) {
        return {
          ok: false,
          tier: "web",
          summary: gps.error || "Could not read GPS location.",
          response: { status: "error", message: gps.error }
        };
      }
      const { latitude, longitude, accuracy } = gps.coords;
      const summary = `GPS Location: ${latitude}, ${longitude} (±${accuracy}m)`;
      return {
        ok: true,
        tier: "web",
        summary,
        response: { status: "success", latitude, longitude, accuracyMeters: accuracy }
      };
    }
    case "get_sensor_data": {
      const sensorData = await sampleMotionSensorData();
      return {
        ok: true,
        tier: "web",
        summary: "Read device motion and platform telemetry.",
        response: sensorData
      };
    }
    case "open_url": {
      const rawUrl = String(args.url || "").trim();
      if (!rawUrl) {
        return {
          ok: false,
          tier: "web",
          summary: "No URL provided.",
          response: { status: "error", message: "Missing URL parameter." }
        };
      }
      const androidContext = androidDevice || hasMobileWebhookConfigured();
      const matched = matchNativeAppFromUrl(rawUrl);
      if (matched && androidContext) {
        if (matched.type === "youtube_search") {
          return executeAutomationAction("search_youtube", { query: matched.query }, callbacks);
        }
        if (matched.type === "youtube_video") {
          const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl("YouTube"));
          const ytVideoUri = `intent://www.youtube.com/watch?v=${encodeURIComponent(
            matched.videoId
          )}#Intent;scheme=vnd.youtube;package=com.google.android.youtube;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
          triggerExternalLink(ytVideoUri, false);
          const summary = 'Tap "Open in YouTube App" below to watch in native YouTube.';
          return {
            ok: true,
            tier: "android",
            summary,
            response: { status: "needs_tap", requiresTap: true, videoId: matched.videoId, nativeIntent: true },
            launchAction: {
              uri: ytVideoUri,
              label: "Open in YouTube App",
              appName: "YouTube",
              packageName: "com.google.android.youtube",
              requiresTap: true,
              actionType: "native_uri"
            }
          };
        }
        return openAndroidAppSmart(matched.appName);
      }
      const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      try {
        const parsed = new URL(normalizedUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          throw new Error("Unsupported URL protocol");
        }
        triggerExternalLink(parsed.toString());
        const summary = `Opened ${parsed.hostname}`;
        return {
          ok: true,
          tier: "web",
          summary,
          response: { status: "success", url: parsed.toString() }
        };
      } catch {
        return {
          ok: false,
          tier: "web",
          summary: `Invalid URL: ${rawUrl}`,
          response: { status: "error", message: "Invalid URL format." }
        };
      }
    }
    case "search_youtube": {
      const query = String(args.query || "").trim();
      if (native) {
        try {
          const res = await AndroidAutomation.searchYouTube({ query });
          if (res.success) {
            return {
              ok: true,
              tier: "android",
              summary: res.message,
              response: { status: "success", query, native: true }
            };
          }
          return {
            ok: false,
            tier: "android",
            summary: "YouTube app is not installed on your Android device.",
            response: { status: "not_installed", appName: "YouTube", query }
          };
        } catch {
        }
      }
      if (androidDevice || hasMobileWebhookConfigured()) {
        const encoded = encodeURIComponent(query);
        const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl("YouTube"));
        const intentUri = `intent://www.youtube.com/results?search_query=${encoded}#Intent;scheme=vnd.youtube;package=com.google.android.youtube;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
        triggerExternalLink(intentUri, false);
        const summary2 = `Tap "Open in YouTube App" below to search "${query}" in native YouTube.`;
        return {
          ok: true,
          tier: "android",
          summary: summary2,
          response: { status: "needs_tap", requiresTap: true, query, nativeIntent: true },
          launchAction: {
            uri: intentUri,
            label: "Open in YouTube App",
            appName: "YouTube",
            packageName: "com.google.android.youtube",
            requiresTap: true,
            actionType: "native_uri"
          }
        };
      }
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      triggerExternalLink(ytUrl);
      const summary = `Opened YouTube search for "${query}"`;
      return {
        ok: true,
        tier: "web",
        summary,
        response: { status: "success", query, url: ytUrl }
      };
    }
    case "send_whatsapp": {
      const phone = String(args.phone || "").replace(/[^\d]/g, "");
      const text = String(args.message || args.text || "").trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendWhatsApp({ phone, text });
          if (res.success) {
            return {
              ok: true,
              tier: "android",
              summary: res.message,
              response: { status: "success", phone, text, native: true }
            };
          }
          return {
            ok: false,
            tier: "android",
            summary: "WhatsApp is not installed on your Android device.",
            response: { status: "not_installed", appName: "WhatsApp", phone, text }
          };
        } catch {
        }
      }
      if (androidDevice || hasMobileWebhookConfigured()) {
        const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl("WhatsApp"));
        const waQuery = `${phone ? `phone=${phone}&` : ""}text=${encodeURIComponent(text)}`;
        const waIntentUri = `intent://send?${waQuery}#Intent;scheme=whatsapp;package=com.whatsapp;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
        triggerExternalLink(waIntentUri, false);
        const summary2 = phone ? `Ready to open native WhatsApp chat with ${phone}.` : "Ready to open native WhatsApp with your message.";
        return {
          ok: true,
          tier: "android",
          summary: summary2,
          response: { status: "needs_tap", requiresTap: true, phone, text, nativeIntent: true },
          launchAction: {
            uri: waIntentUri,
            label: "Open WhatsApp App",
            appName: "WhatsApp",
            packageName: "com.whatsapp",
            requiresTap: true,
            actionType: "native_uri"
          }
        };
      }
      const waUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
      triggerExternalLink(waUrl);
      const summary = phone ? `Opened WhatsApp chat for ${phone}` : "Opened WhatsApp with message";
      return {
        ok: true,
        tier: "web",
        summary,
        response: { status: "success", phone, text }
      };
    }
    case "make_call": {
      const phoneNumber = String(
        args.phone_number || args.phoneNumber || args.phone || ""
      ).trim();
      const digitCount = phoneNumber.replace(/[^\d]/g, "").length;
      if (digitCount < 3) {
        const errMsg = "A valid phone number (at least 3 digits) is required before opening the Phone dialer. Use search_contacts first if you only have a contact name.";
        return {
          ok: false,
          tier: "android",
          summary: errMsg,
          response: {
            status: "invalid_phone_number",
            phoneNumber,
            message: errMsg
          }
        };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.makeCall({ phoneNumber });
          return {
            ok: res.success,
            tier: "android",
            summary: res.message || `Dialing ${phoneNumber}`,
            response: { status: res.success ? "success" : "error", phoneNumber }
          };
        } catch {
        }
      }
      const telUri = `tel:${encodeURIComponent(phoneNumber)}`;
      triggerExternalLink(telUri, false);
      const summary = `Launched phone dialer for ${phoneNumber}`;
      return {
        ok: true,
        tier: "android",
        summary,
        response: { status: "needs_tap", requiresTap: true, phoneNumber },
        launchAction: {
          uri: telUri,
          label: `Call ${phoneNumber}`,
          appName: "Phone",
          requiresTap: true,
          actionType: "native_uri"
        }
      };
    }
    case "send_sms": {
      const phoneNumber = String(
        args.phone_number || args.phoneNumber || args.phone || ""
      ).trim();
      const message = String(args.message || args.text || "").trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendSms({ phoneNumber, message });
          return {
            ok: res.success,
            tier: "android",
            summary: res.message || `Opened SMS composer for ${phoneNumber}`,
            response: { status: res.success ? "success" : "error", phoneNumber, message }
          };
        } catch {
        }
      }
      const smsUri = `smsto:${encodeURIComponent(phoneNumber)}${message ? `?body=${encodeURIComponent(message)}` : ""}`;
      triggerExternalLink(smsUri, false);
      const summary = `Opened native SMS composer for ${phoneNumber}`;
      return {
        ok: true,
        tier: "android",
        summary,
        response: { status: "needs_tap", requiresTap: true, phoneNumber, message },
        launchAction: {
          uri: smsUri,
          label: "Open SMS App",
          appName: "Messages",
          requiresTap: true
        }
      };
    }
    case "copy_to_clipboard": {
      const text = String(args.text || "");
      try {
        await navigator.clipboard.writeText(text);
        return {
          ok: true,
          tier: "web",
          summary: "Copied text to clipboard.",
          response: { status: "success", copiedLength: text.length }
        };
      } catch {
        if (!androidDevice) {
          const bridgeClip = await executeBridgeCommand("pc_clipboard", {
            operation: "set",
            text
          });
          if (bridgeClip.ok) return bridgeClip;
        }
        return {
          ok: false,
          tier: "web",
          summary: "Clipboard write blocked by browser permissions.",
          response: { status: "error", message: "Clipboard write failed." }
        };
      }
    }
    case "set_alarm": {
      const hour = Math.max(0, Math.min(23, Number(args.hour ?? 7)));
      const minute = Math.max(0, Math.min(59, Number(args.minute ?? 0)));
      const label = String(args.label || args.title || "JARVIS Alarm").trim();
      const paddedTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      if (native) {
        try {
          const res = await AndroidAutomation.setAlarmOrTimer({
            type: "alarm",
            title: label,
            hour,
            minute
          });
          return {
            ok: res.success,
            tier: "android",
            summary: res.message || `Set Android alarm for ${paddedTime} (${label})`,
            response: {
              status: res.success ? "success" : "error",
              type: "alarm",
              hour,
              minute,
              time: paddedTime,
              label
            }
          };
        } catch {
        }
      }
      let alarmLaunchAction;
      if (androidDevice || hasMobileWebhookConfigured()) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
        alarmLaunchAction = {
          uri: setAlarmIntent,
          label: `Set Alarm (${paddedTime})`,
          appName: "Clock",
          requiresTap: true
        };
      }
      const summary = `Scheduled native Android alarm for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: "android",
        summary,
        response: {
          status: alarmLaunchAction ? "needs_tap" : "success",
          requiresTap: Boolean(alarmLaunchAction),
          type: "alarm",
          hour,
          minute,
          time: paddedTime,
          label
        },
        ...alarmLaunchAction ? { launchAction: alarmLaunchAction } : {}
      };
    }
    case "set_timer_alarm": {
      const type = String(args.type || args.mode || "timer").toLowerCase() === "alarm" ? "alarm" : "timer";
      const label = String(args.label || args.title || "JARVIS Timer").trim();
      const seconds = Number(args.durationSeconds ?? args.seconds ?? 0);
      const minutes = Number(args.durationMinutes ?? args.minutes ?? 0);
      const totalSeconds = seconds > 0 ? seconds : minutes > 0 ? Math.round(minutes * 60) : 60;
      const hour = Number(args.hour ?? 7);
      const minute = Number(args.minute ?? 0);
      if (type === "timer" && (callbacks == null ? void 0 : callbacks.onScheduleTimer)) {
        callbacks.onScheduleTimer(totalSeconds, label);
      }
      if (native) {
        try {
          const res = await AndroidAutomation.setAlarmOrTimer({
            type,
            title: label,
            seconds: totalSeconds,
            hour,
            minute
          });
          return {
            ok: res.success,
            tier: "android",
            summary: res.message || `Set Android ${type} (${label})`,
            response: { status: res.success ? "success" : "error", type, label, totalSeconds }
          };
        } catch {
        }
      }
      if (type === "timer") {
        const minsDisplay = totalSeconds >= 60 ? `${Math.floor(totalSeconds / 60)}m ${totalSeconds % 60 ? `${totalSeconds % 60}s` : ""}`.trim() : `${totalSeconds}s`;
        const summary2 = `Started live countdown timer: ${label} (${minsDisplay})`;
        return {
          ok: true,
          tier: "web",
          summary: summary2,
          response: { status: "success", type: "timer", label, durationSeconds: totalSeconds }
        };
      }
      const paddedTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      let alarmLaunchAction;
      if (androidDevice || hasMobileWebhookConfigured()) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
        alarmLaunchAction = {
          uri: setAlarmIntent,
          label: `Set Alarm (${paddedTime})`,
          appName: "Clock",
          requiresTap: true
        };
      }
      const summary = `Alarm scheduled for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: "android",
        summary,
        response: {
          status: alarmLaunchAction ? "needs_tap" : "success",
          requiresTap: Boolean(alarmLaunchAction),
          type: "alarm",
          time: paddedTime,
          label
        },
        ...alarmLaunchAction ? { launchAction: alarmLaunchAction } : {}
      };
    }
    case "open_android_app": {
      const rawAppName = String(args.app_name || args.appName || args.app || "").trim();
      const explicitPkg = args.package_name || args.packageName ? String(args.package_name || args.packageName).trim() : void 0;
      return openAndroidAppSmart(rawAppName, explicitPkg);
    }
    case "run_android_os_action": {
      const action = String(args.action || args.command || "").trim();
      const value = args.value !== void 0 && args.value !== null ? String(args.value) : "";
      return executeMobileWebhookAction(action, value);
    }
    case "android_system_control": {
      const action = String(args.command || args.action || "settings").trim().toLowerCase();
      const numericVal = args.value !== void 0 && args.value !== null && !Number.isNaN(Number(args.value)) ? Number(args.value) : void 0;
      if (native) {
        try {
          if (action === "device_status" || action === "battery_status") {
            const statusRes = await AndroidAutomation.getDeviceStatus();
            return {
              ok: statusRes.success,
              tier: "android",
              summary: statusRes.message,
              response: { ...statusRes }
            };
          }
          if ((action === "volume_set" || action === "set_volume") && numericVal !== void 0) {
            const volRes = await AndroidAutomation.setVolumePercent({ level: numericVal });
            return {
              ok: volRes.success,
              tier: "android",
              summary: volRes.message,
              response: { ...volRes }
            };
          }
          if (action.startsWith("media_")) {
            const mediaCmd = action.replace(/^media_/, "");
            const mediaRes = await AndroidAutomation.mediaControl({ command: mediaCmd });
            return {
              ok: mediaRes.success,
              tier: "android",
              summary: mediaRes.message,
              response: { ...mediaRes }
            };
          }
          const res = await AndroidAutomation.systemControl({
            action,
            ...numericVal !== void 0 ? { value: numericVal } : {}
          });
          return {
            ok: res.success,
            tier: "android",
            summary: res.message || `Executed Android command: ${action}`,
            response: { status: res.success ? "success" : "error", action, message: res.message }
          };
        } catch (err) {
          return {
            ok: false,
            tier: "android",
            summary: `Android control error: ${(err == null ? void 0 : err.message) || action}`,
            response: { status: "error", action }
          };
        }
      }
      if (getMobileWebhookUrl()) {
        const webhookActionMap = {
          flashlight_on: "torch_on",
          torch_on: "torch_on",
          flashlight_off: "torch_off",
          torch_off: "torch_off",
          set_volume: "volume_set",
          volume_set: "volume_set",
          set_brightness: "brightness_set",
          brightness_set: "brightness_set",
          wifi_toggle: "wifi_toggle",
          bluetooth_toggle: "bluetooth_toggle",
          dnd_on: "dnd_on",
          dnd_off: "dnd_off",
          lock_screen: "lock_screen"
        };
        if (webhookActionMap[action]) {
          return executeMobileWebhookAction(
            webhookActionMap[action],
            args.value !== void 0 && args.value !== null ? String(args.value) : ""
          );
        }
      }
      if (action === "vibrate" && "vibrate" in navigator) {
        navigator.vibrate([220, 80, 220]);
        return {
          ok: true,
          tier: "web",
          summary: "Triggered device vibration.",
          response: { status: "success", action }
        };
      }
      if ((action === "device_status" || action === "battery_status") && "getBattery" in navigator) {
        try {
          const bat = await navigator.getBattery();
          const pct = Math.round((bat.level || 0) * 100);
          const charging = Boolean(bat.charging);
          const summary = `Battery: ${pct}%${charging ? " (Charging)" : ""}`;
          return {
            ok: true,
            tier: "android",
            summary,
            response: { status: "success", batteryPercent: pct, isCharging: charging }
          };
        } catch {
        }
      }
      if ((androidDevice || hasMobileWebhookConfigured()) && ANDROID_SETTINGS_INTENTS[action]) {
        const settingsUri = ANDROID_SETTINGS_INTENTS[action];
        triggerExternalLink(settingsUri, false);
        const prettyAction = action.replace(/_/g, " ");
        const summary = `Opened native Android ${prettyAction} panel.`;
        return {
          ok: true,
          tier: "android",
          summary,
          response: { status: "needs_tap", requiresTap: true, action, nativeIntent: true },
          launchAction: {
            uri: settingsUri,
            label: `Open ${prettyAction.replace(/\b\w/g, (c) => c.toUpperCase())}`,
            appName: "Settings",
            requiresTap: true
          }
        };
      }
      if (!androidDevice) {
        if (action === "volume_up" || action === "volume_down" || action === "mute" || action === "volume_set" || action === "set_volume" || action.startsWith("media_")) {
          return executeBridgeCommand("system_control", {
            command: action === "volume_set" ? "set_volume" : action,
            ...numericVal !== void 0 ? { value: numericVal } : {}
          });
        }
      }
      const isTorchOrHardwareToggle = action.startsWith("flashlight") || action.startsWith("torch") || action === "lock_screen" || action === "wifi_toggle" || action === "bluetooth_toggle" || action === "dnd_on" || action === "dnd_off";
      const msg = isTorchOrHardwareToggle ? 'Mobile Automation Bridge (MacroDroid / Tasker) Webhook URL is not configured yet. Please open Settings → "Mobile Automation Bridge (MacroDroid / Tasker)" and save your Webhook Base URL (or use the installed JARVIS Android APK).' : `Executed ${action} request.`;
      return {
        ok: !isTorchOrHardwareToggle,
        tier: "android",
        summary: msg,
        response: {
          status: isTorchOrHardwareToggle ? "webhook_not_configured" : "success",
          message: msg
        }
      };
    }
    case "open_pc_app": {
      if (androidDevice || hasMobileWebhookConfigured()) {
        const appName = String(args.app_name || args.appName || "").trim();
        if (appName) {
          return openAndroidAppSmart(appName);
        }
      }
      return executeBridgeCommand("open_pc_app", args);
    }
    case "close_pc_app":
    case "window_control":
    case "mouse_control":
    case "system_control":
    case "type_text":
    case "press_hotkey":
    case "pc_clipboard":
    case "file_operation":
    case "take_pc_screenshot":
    case "run_custom_script":
    case "get_system_stats":
      return executeBridgeCommand(actionName, args);
    case "search_contacts": {
      const query = String(args.query || args.name || "").trim();
      const { ContactsAuthError, searchGoogleContacts } = await __vitePreload(async () => {
        const { ContactsAuthError: ContactsAuthError2, searchGoogleContacts: searchGoogleContacts2 } = await import("./googleContacts-DHxAi8PB.js").then((n) => n.g);
        return { ContactsAuthError: ContactsAuthError2, searchGoogleContacts: searchGoogleContacts2 };
      }, true ? __vite__mapDeps([0,1]) : void 0);
      try {
        const matches = await searchGoogleContacts(query);
        const top = matches.slice(0, 8).map((c) => ({
          resourceName: c.resourceName,
          displayName: c.displayName,
          phones: c.phones.map((p) => p.value),
          emails: c.emails.map((e) => e.value),
          organization: c.organization || null
        }));
        const summary = top.length > 0 ? `Found ${top.length} matching Google Contact${top.length === 1 ? "" : "s"} for "${query || "all"}".` : `No Google Contacts matched "${query}".`;
        return {
          ok: true,
          tier: "web",
          summary,
          response: { status: "success", query, count: top.length, contacts: top },
          launchAction: {
            uri: "#open_google_contacts",
            label: "Open Google Contacts",
            actionType: "open_contacts",
            requiresTap: false
          }
        };
      } catch (err) {
        if (err instanceof ContactsAuthError) {
          (_a = callbacks == null ? void 0 : callbacks.onOpenContacts) == null ? void 0 : _a.call(callbacks, query);
          return {
            ok: false,
            tier: "web",
            summary: err.message,
            response: { status: "sign_in_required", message: err.message },
            launchAction: {
              uri: "#open_google_contacts",
              label: "Sign in to Google Contacts",
              actionType: "open_contacts",
              requiresTap: true
            }
          };
        }
        const msg = err instanceof Error ? err.message : "Failed to search Google Contacts.";
        return {
          ok: false,
          tier: "web",
          summary: msg,
          response: { status: "error", message: msg }
        };
      }
    }
    case "list_contacts": {
      const limit = Math.min(50, Math.max(5, Number(args.limit ?? 20)));
      const { ContactsAuthError, listGoogleContacts } = await __vitePreload(async () => {
        const { ContactsAuthError: ContactsAuthError2, listGoogleContacts: listGoogleContacts2 } = await import("./googleContacts-DHxAi8PB.js").then((n) => n.g);
        return { ContactsAuthError: ContactsAuthError2, listGoogleContacts: listGoogleContacts2 };
      }, true ? __vite__mapDeps([0,1]) : void 0);
      try {
        const list = await listGoogleContacts(limit);
        (_b = callbacks == null ? void 0 : callbacks.onOpenContacts) == null ? void 0 : _b.call(callbacks);
        const slim = list.slice(0, limit).map((c) => ({
          resourceName: c.resourceName,
          displayName: c.displayName,
          phones: c.phones.map((p) => p.value),
          emails: c.emails.map((e) => e.value)
        }));
        return {
          ok: true,
          tier: "web",
          summary: `Loaded ${slim.length} Google Contacts.`,
          response: { status: "success", count: slim.length, contacts: slim },
          launchAction: {
            uri: "#open_google_contacts",
            label: "View Google Contacts",
            actionType: "open_contacts",
            requiresTap: false
          }
        };
      } catch (err) {
        if (err instanceof ContactsAuthError) {
          (_c = callbacks == null ? void 0 : callbacks.onOpenContacts) == null ? void 0 : _c.call(callbacks);
          return {
            ok: false,
            tier: "web",
            summary: err.message,
            response: { status: "sign_in_required", message: err.message },
            launchAction: {
              uri: "#open_google_contacts",
              label: "Sign in to Google Contacts",
              actionType: "open_contacts",
              requiresTap: true
            }
          };
        }
        const msg = err instanceof Error ? err.message : "Unable to load Google Contacts.";
        return {
          ok: false,
          tier: "web",
          summary: msg,
          response: { status: "error", message: msg }
        };
      }
    }
    case "create_contact": {
      const givenName = String(args.given_name || args.first_name || args.name || "").trim();
      const familyName = String(args.family_name || args.last_name || "").trim();
      const phone = String(args.phone || args.phone_number || "").trim();
      const email = String(args.email || "").trim();
      const organization = String(args.organization || args.company || "").trim();
      if (!givenName) {
        return {
          ok: false,
          tier: "web",
          summary: "A contact name is required to create a contact.",
          response: { status: "error", message: "Missing contact name." }
        };
      }
      const { createGoogleContact } = await __vitePreload(async () => {
        const { createGoogleContact: createGoogleContact2 } = await import("./googleContacts-DHxAi8PB.js").then((n) => n.g);
        return { createGoogleContact: createGoogleContact2 };
      }, true ? __vite__mapDeps([0,1]) : void 0);
      try {
        const created = await createGoogleContact({
          givenName,
          familyName,
          phone,
          email,
          organization
        });
        return {
          ok: true,
          tier: "web",
          summary: `Saved "${created.displayName}" to Google Contacts.`,
          response: {
            status: "success",
            resourceName: created.resourceName,
            displayName: created.displayName,
            phones: created.phones.map((p) => p.value),
            emails: created.emails.map((e) => e.value)
          }
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create Google Contact.";
        return {
          ok: false,
          tier: "web",
          summary: msg,
          response: { status: "error", message: msg }
        };
      }
    }
    case "delete_contact": {
      const resourceName = String(args.resource_name || args.resourceName || "").trim();
      if (!resourceName) {
        return {
          ok: false,
          tier: "web",
          summary: "Missing contact resource_name to delete.",
          response: { status: "error", message: "Search contacts first to get resource_name." }
        };
      }
      const { deleteGoogleContact } = await __vitePreload(async () => {
        const { deleteGoogleContact: deleteGoogleContact2 } = await import("./googleContacts-DHxAi8PB.js").then((n) => n.g);
        return { deleteGoogleContact: deleteGoogleContact2 };
      }, true ? __vite__mapDeps([0,1]) : void 0);
      try {
        await deleteGoogleContact(resourceName);
        return {
          ok: true,
          tier: "web",
          summary: `Deleted contact (${resourceName}) from Google Contacts.`,
          response: { status: "success", resourceName }
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete Google Contact.";
        return {
          ok: false,
          tier: "web",
          summary: msg,
          response: { status: "error", message: msg }
        };
      }
    }
    default:
      return {
        ok: false,
        tier: "web",
        summary: `Unknown automation action: ${actionName}`,
        response: { status: "error", message: `Unsupported tool ${actionName}` }
      };
  }
}
const LEGACY_MEMORY_BANK_KEY = "jarvis_memory_bank_v1";
const STORAGE_MEMORY_BANK_KEY = "jarvis_memory_bank_v2";
const MAX_MEMORIES = 120;
const MEMORY_CATEGORY_LABELS = {
  user_profile: "User Profile",
  preferences: "Preferences",
  habits_routines: "Habits & Routines",
  facts: "Facts",
  corrections: "Corrections"
};
const VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "user_profile",
  "preferences",
  "habits_routines",
  "facts",
  "corrections"
]);
function createMemoryId() {
  return `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
function loadMemories() {
  if (typeof window === "undefined") return [];
  try {
    if (localStorage.getItem(LEGACY_MEMORY_BANK_KEY) !== null) {
      localStorage.removeItem(LEGACY_MEMORY_BANK_KEY);
    }
    const raw = localStorage.getItem(STORAGE_MEMORY_BANK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter(
      (m) => Boolean(m) && typeof m.id === "string" && VALID_CATEGORIES.has(m.category) && typeof m.content === "string" && m.content.trim().length > 0
    ).map((m) => ({
      ...m,
      content: m.content.trim(),
      importance: Math.min(5, Math.max(1, Number(m.importance) || 3)),
      createdAt: Number(m.createdAt) || Date.now(),
      updatedAt: Number(m.updatedAt) || Date.now()
    }));
    return cleaned;
  } catch {
    return [];
  }
}
function saveMemories(memories) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_MEMORY_BANK_KEY, JSON.stringify(memories.slice(0, MAX_MEMORIES)));
  } catch {
  }
}
function tokenize(text) {
  return new Set(
    text.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s]/g, " ").split(/\s+/).filter((w) => w.length > 2)
  );
}
function tokenOverlapRatio(a, b) {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let common = 0;
  for (const w of ta) {
    if (tb.has(w)) common += 1;
  }
  return common / Math.min(ta.size, tb.size);
}
function addManualMemory(existing, category, content, importance = 4) {
  const clean = content.trim().slice(0, 240);
  if (!clean) return existing;
  const now = Date.now();
  const nextItem = {
    id: createMemoryId(),
    category,
    content: clean,
    importance: Math.min(5, Math.max(1, Math.round(importance))),
    createdAt: now,
    updatedAt: now
  };
  const updated = [nextItem, ...existing].slice(0, MAX_MEMORIES);
  saveMemories(updated);
  return updated;
}
function updateMemoryById(existing, id, updates) {
  const clean = updates.content.trim().slice(0, 240);
  if (!clean) return existing;
  const safeCategory = VALID_CATEGORIES.has(updates.category) ? updates.category : "facts";
  const safeImportance = Math.min(5, Math.max(1, Math.round(updates.importance)));
  const now = Date.now();
  const updated = existing.map(
    (item) => item.id === id ? {
      ...item,
      category: safeCategory,
      content: clean,
      importance: safeImportance,
      updatedAt: now
    } : item
  );
  saveMemories(updated);
  return updated;
}
function deleteMemoryById(existing, id) {
  const updated = existing.filter((m) => m.id !== id);
  saveMemories(updated);
  return updated;
}
function clearMemoryBank() {
  saveMemories([]);
  return [];
}
function extractUserNameFromMemories(memories) {
  const profileItems = memories.filter((m) => m.category === "user_profile");
  const patterns = [
    /\b(?:user(?:'s|s)?\s+name\s+is|my\s+name\s+is|name\s*(?:is|:|-))\s+([A-Za-z][A-Za-z' -]{1,28})/i,
    /\b(?:call\s+(?:me|the\s+user|him|her)\s+)([A-Za-z][A-Za-z' -]{1,28})/i,
    /^(?:i'?m|i\s+am)\s+([A-Z][A-Za-z'-]{1,20}(?:\s+[A-Z][A-Za-z'-]{1,20})?)(?:\s*[.,!?]|$)/
  ];
  const stopWords = /* @__PURE__ */ new Set([
    "sir",
    "user",
    "boss",
    "bro",
    "friend",
    "jarvis",
    "assistant",
    "is",
    "the",
    "good",
    "fine",
    "ready",
    "back",
    "here",
    "tired",
    "busy",
    "happy",
    "working"
  ]);
  for (const item of profileItems) {
    for (const pat of patterns) {
      const m = item.content.match(pat);
      if (m == null ? void 0 : m[1]) {
        const raw = m[1].split(/[.,;!?\n]/)[0].replace(/\b(sir|ji|always|and|who|from)\b.*$/i, "").trim();
        const firstPart = raw.split(/\s+/).slice(0, 2).join(" ").trim();
        if (firstPart.length >= 2 && !stopWords.has(firstPart.toLowerCase())) {
          return firstPart;
        }
      }
    }
  }
  return null;
}
const EXPLICIT_NAME_CUE_PATTERN = /\b(?:my\s+name\s+is|i'?m\s+called|call\s+me|you\s+can\s+call\s+me|mera\s+naam|amar\s+naam|mujhe\s+.+\s+bol(?:o|na)?|amake\s+.+\s+dak)\b/i;
function extractInstantNameCandidate(userText) {
  const clean = userText.trim();
  if (clean.length < 6 || clean.length > 220) return null;
  const patterns = [
    {
      regex: /\b(?:my\s+name\s+is|mera\s+naam|amar\s+naam)\s+([A-Za-z][A-Za-z'-]{1,24}(?:\s+[A-Za-z][A-Za-z'-]{1,24})?)/i
    },
    {
      regex: /\b(?:call\s+me|you\s+can\s+call\s+me)\s+([A-Za-z][A-Za-z'-]{1,24}(?:\s+[A-Za-z][A-Za-z'-]{1,24})?)/i
    },
    {
      // Safe case-sensitive match for "I am Alex" / "Hi Jarvis, I'm Priya Sharma."
      regex: /(?:^|[,.!?]\s+)(?:I\s+am|I'm)\s+([A-Z][a-zA-Z'-]{1,20}(?:\s+[A-Z][a-zA-Z'-]{1,20})?)(?:\s*[.,!?]|$)/,
      capitalizedOnly: true
    }
  ];
  const banned = /* @__PURE__ */ new Set([
    "hai",
    "h",
    "is",
    "sir",
    "jarvis",
    "not",
    "back",
    "later",
    "now",
    "here",
    "there",
    "please",
    "bhai",
    "bro",
    "dude",
    "good",
    "great",
    "fine",
    "okay",
    "ok",
    "tired",
    "busy",
    "happy",
    "sad",
    "sorry",
    "ready",
    "working",
    "going",
    "doing",
    "looking",
    "trying",
    "using",
    "asking",
    "just",
    "very",
    "really",
    "from",
    "indian",
    "american"
  ]);
  for (const { regex } of patterns) {
    const match = clean.match(regex);
    if (!(match == null ? void 0 : match[1])) continue;
    const cleanedWords = match[1].replace(/\b(hai|hain|he|h|please|from|now|on|and|sir|ji)\b.*$/i, "").trim().split(/\s+/).filter((w) => w.length >= 2 && !banned.has(w.toLowerCase())).slice(0, 2);
    if (cleanedWords.length === 0) continue;
    const formattedName = cleanedWords.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return {
      category: "user_profile",
      content: `User's name is ${formattedName}. Address them warmly as ${formattedName}.`,
      importance: 5,
      replacesTopic: "user name"
    };
  }
  return null;
}
function mergeLearnedMemories(existing, candidates) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return { memories: existing, changedCount: 0 };
  }
  let next = [...existing];
  let changedCount = 0;
  const now = Date.now();
  for (const cand of candidates) {
    if (!cand || typeof cand.content !== "string") continue;
    const cleanContent = cand.content.trim().slice(0, 240);
    if (cleanContent.length < 4) continue;
    const category = VALID_CATEGORIES.has(cand.category) ? cand.category : "facts";
    const importance = Math.min(5, Math.max(1, Math.round(Number(cand.importance) || 3)));
    const normalizedNew = cleanContent.toLowerCase();
    const matchIdx = next.findIndex((item) => {
      if (item.content.toLowerCase() === normalizedNew) return true;
      if (item.category === category && tokenOverlapRatio(item.content, cleanContent) >= 0.62) {
        return true;
      }
      if (cand.replacesTopic && item.category === category && tokenOverlapRatio(item.content, cand.replacesTopic) >= 0.5) {
        return true;
      }
      if (category === "user_profile" && /\bname\b/i.test(cleanContent) && item.category === "user_profile" && /\bname\b/i.test(item.content)) {
        return true;
      }
      return false;
    });
    if (matchIdx !== -1) {
      const current = next[matchIdx];
      if (current.content.toLowerCase() !== normalizedNew || importance > current.importance) {
        next[matchIdx] = {
          ...current,
          category,
          content: cleanContent,
          importance: Math.max(current.importance, importance),
          updatedAt: now
        };
        changedCount += 1;
      }
    } else {
      next = [
        {
          id: createMemoryId(),
          category,
          content: cleanContent,
          importance,
          createdAt: now,
          updatedAt: now
        },
        ...next
      ];
      changedCount += 1;
    }
  }
  if (changedCount > 0) {
    next = next.sort((a, b) => b.importance - a.importance || b.updatedAt - a.updatedAt).slice(0, MAX_MEMORIES);
    saveMemories(next);
  }
  return { memories: next, changedCount };
}
function buildMemoryPromptBlock(memories, queryText = "", maxItems = 12) {
  if (!memories || memories.length === 0) return "";
  const queryTokens = tokenize(queryText);
  const scored = memories.map((m) => {
    let relevance = 0;
    if (queryTokens.size > 0) {
      const mTokens = tokenize(m.content);
      for (const t of queryTokens) {
        if (mTokens.has(t)) relevance += 1.4;
      }
    }
    const categoryBoost = m.category === "user_profile" ? 3 : m.category === "corrections" ? 2.2 : m.category === "preferences" ? 1.2 : 0.6;
    const score = m.importance * 1.5 + categoryBoost + relevance;
    return { item: m, score };
  });
  const top = scored.sort((a, b) => b.score - a.score || b.item.updatedAt - a.item.updatedAt).slice(0, maxItems).map((s) => s.item);
  return top.map((m) => `- [${MEMORY_CATEGORY_LABELS[m.category]}] (importance ${m.importance}/5): ${m.content}`).join("\n");
}
const STORAGE_LEARNING_THROTTLE_KEY = "jarvis_learning_throttle_v1";
const LEARNING_MIN_TURN_INTERVAL = 5;
function loadThrottleState() {
  if (typeof window === "undefined") return { turnCount: 0, lastLearnedTurn: 0 };
  try {
    const raw = localStorage.getItem(STORAGE_LEARNING_THROTTLE_KEY);
    if (!raw) return { turnCount: 0, lastLearnedTurn: 0 };
    const parsed = JSON.parse(raw);
    return {
      turnCount: Math.max(0, Number(parsed.turnCount) || 0),
      lastLearnedTurn: Math.max(0, Number(parsed.lastLearnedTurn) || 0)
    };
  } catch {
    return { turnCount: 0, lastLearnedTurn: 0 };
  }
}
function saveThrottleState(state) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_LEARNING_THROTTLE_KEY, JSON.stringify(state));
  } catch {
  }
}
function shouldTriggerSmartLearning(userText) {
  const text = userText.trim().toLowerCase();
  if (text.length < 6) return false;
  const triggerPattern = /\b(remember|yaad rakh|yaad rakhna|note kar|save this|don'?t forget|bhoolna mat|i prefer|prefer|pasand|like to|love to|hate|dislike|my name|mera naam|amar naam|call me|mujhe .* bol|amake .* dak|i am a|i work|my job|my birthday|i live|my city|every day|every morning|every night|routine|habit|roz|hamesha|always|never|actually|no,|wrong|galat|nahi,|stop doing|don'?t say|from now on|aaj se|ab se|correct yourself|benglish|hinglish|english only|hindi only)\b/i;
  return triggerPattern.test(text);
}
function evaluateThrottledLearningTurn(userText) {
  const state = loadThrottleState();
  const nextTurn = state.turnCount + 1;
  saveThrottleState({ ...state, turnCount: nextTurn });
  if (EXPLICIT_NAME_CUE_PATTERN.test(userText)) {
    saveThrottleState({ turnCount: nextTurn, lastLearnedTurn: nextTurn });
    return true;
  }
  if (!shouldTriggerSmartLearning(userText)) {
    return false;
  }
  const turnsSinceLastLearn = state.lastLearnedTurn === 0 ? LEARNING_MIN_TURN_INTERVAL : nextTurn - state.lastLearnedTurn;
  if (turnsSinceLastLearn < LEARNING_MIN_TURN_INTERVAL) {
    return false;
  }
  saveThrottleState({ turnCount: nextTurn, lastLearnedTurn: nextTurn });
  return true;
}
const ACRONYM_DEVANAGARI_MAP = {
  ai: "ए आई",
  os: "ओ एस",
  pc: "पी सी",
  cpu: "सी पी यू",
  gpu: "जी पी यू",
  ram: "रैम",
  rom: "रोम",
  usb: "यू एस बी",
  pdf: "पी डी एफ",
  url: "यू आर एल",
  api: "ए पी आई",
  ui: "यू आई",
  ux: "यू एक्स",
  apk: "ए पी के",
  pwa: "पी डब्ल्यू ए",
  tts: "टी टी एस",
  stt: "एस टी टी",
  mcp: "एम सी पी",
  gps: "जी पी एस",
  sms: "एस एम एस",
  wifi: "वाई फाई",
  ip: "आई पी",
  id: "आई डी",
  tv: "टी वी",
  ac: "ए सी",
  ok: "ओके",
  am: "ए एम",
  pm: "पी एम",
  gb: "जी बी",
  mb: "एम बी",
  kb: "के बी",
  tb: "टी बी",
  hz: "हर्ट्ज़",
  ms: "मिलीसेकंड",
  vs: "वर्सेस"
};
const HINGLISH_DEVANAGARI_LEXICON = {
  // Core greetings & persona
  namaste: "नमस्ते",
  namaskar: "नमस्कार",
  pranam: "प्रणाम",
  salaam: "सलाम",
  aadab: "आदाब",
  sir: "सर",
  ji: "जी",
  sahab: "साहब",
  boss: "बॉस",
  jarvis: "जार्विस",
  hello: "हेलो",
  hii: "हाय",
  hey: "हे",
  welcome: "वेलकम",
  shukriya: "शुक्रिया",
  dhanyawad: "धन्यवाद",
  dhanyavad: "धन्यवाद",
  thanks: "थैंक्स",
  thank: "थैंक",
  you: "यू",
  please: "प्लीज़",
  sorry: "सॉरी",
  excuse: "एक्सक्यूज़",
  me: "मी",
  // Pronouns & possessives
  main: "मैं",
  mai: "मैं",
  mein: "में",
  hum: "हम",
  ham: "हम",
  humara: "हमारा",
  hamara: "हमारा",
  humari: "हमारी",
  hamari: "हमारी",
  humare: "हमारे",
  hamare: "हमारे",
  humein: "हमें",
  hamein: "हमें",
  humko: "हमको",
  aap: "आप",
  aapka: "आपका",
  aapki: "आपकी",
  aapke: "आपके",
  aapko: "आपको",
  aapse: "आपसे",
  tum: "तुम",
  tumhara: "तुम्हारा",
  tumhari: "तुम्हारी",
  tumhare: "तुम्हारे",
  tumko: "तुमको",
  tumhe: "तुम्हें",
  tu: "तू",
  tera: "तेरा",
  teri: "तेरी",
  tere: "तेरे",
  tujhe: "तुझे",
  mera: "मेरा",
  meri: "मेरी",
  mere: "मेरे",
  mujhe: "मुझे",
  mujhko: "मुझको",
  mujhse: "मुझसे",
  apna: "अपना",
  apni: "अपनी",
  apne: "अपने",
  yah: "यह",
  yeh: "यह",
  ye: "ये",
  wah: "वह",
  woh: "वो",
  wo: "वो",
  is: "इस",
  iska: "इसका",
  iski: "इसकी",
  iske: "इसके",
  isko: "इसको",
  isse: "इससे",
  isme: "इसमें",
  ismein: "इसमें",
  in: "इन",
  inka: "इनका",
  inki: "इनकी",
  inke: "इनके",
  inko: "इनको",
  us: "उस",
  uska: "उसका",
  uski: "उसकी",
  uske: "उसके",
  usko: "उसको",
  usse: "उससे",
  usme: "उसमें",
  usmein: "उसमें",
  un: "उन",
  unka: "उनका",
  unki: "उनकी",
  unke: "उनके",
  unko: "उनको",
  khud: "खुद",
  sab: "सब",
  sabhi: "सभी",
  sabka: "सबका",
  sabki: "सबकी",
  sabke: "सबके",
  sabse: "सबसे",
  har: "हर",
  kisi: "किसी",
  kisiko: "किसी को",
  // Auxiliaries & copulas
  hoon: "हूँ",
  hu: "हूँ",
  hun: "हूँ",
  hai: "है",
  hain: "हैं",
  he: "है",
  ho: "हो",
  tha: "था",
  thi: "थी",
  the: "थे",
  hoga: "होगा",
  hogi: "होगी",
  honge: "होंगे",
  hua: "हुआ",
  hui: "हुई",
  hue: "हुए",
  hota: "होता",
  hoti: "होती",
  hote: "होते",
  hona: "होना",
  hone: "होने",
  hoke: "होके",
  hokar: "होकर",
  // Postpositions & particles
  ka: "का",
  ki: "की",
  ke: "के",
  ko: "को",
  se: "से",
  ne: "ने",
  par: "पर",
  pe: "पे",
  tak: "तक",
  liye: "लिए",
  liya: "लिया",
  liyein: "लिए",
  saath: "साथ",
  sath: "साथ",
  bina: "बिना",
  baad: "बाद",
  pehle: "पहले",
  pahle: "पहले",
  andar: "अंदर",
  bahar: "बाहर",
  upar: "ऊपर",
  neeche: "नीचे",
  niche: "नीचे",
  aage: "आगे",
  peeche: "पीछे",
  piche: "पीछे",
  paas: "पास",
  pas: "पास",
  door: "दूर",
  dur: "दूर",
  taraf: "तरफ",
  tarah: "तरह",
  bare: "बारे",
  baare: "बारे",
  wala: "वाला",
  wali: "वाली",
  wale: "वाले",
  bhi: "भी",
  hi: "ही",
  hee: "ही",
  toh: "तो",
  to: "तो",
  na: "ना",
  nahi: "नहीं",
  nahin: "नहीं",
  nehi: "नहीं",
  mat: "मत",
  bhar: "भर",
  sirf: "सिर्फ",
  bas: "बस",
  bilkul: "बिल्कुल",
  zaroor: "ज़रूर",
  zarur: "ज़रूर",
  shayad: "शायद",
  lagbhag: "लगभग",
  ekdam: "एकदम",
  // Question words & conjunctions
  kya: "क्या",
  kyun: "क्यों",
  kyu: "क्यों",
  kyon: "क्यों",
  kaise: "कैसे",
  kaisa: "कैसा",
  kaisi: "कैसी",
  kahan: "कहाँ",
  kaha: "कहाँ",
  kab: "कब",
  kaun: "कौन",
  kon: "कौन",
  konsa: "कौनसा",
  kaunsa: "कौनसा",
  kiska: "किसका",
  kiski: "किसकी",
  kiske: "किसके",
  kisko: "किसको",
  kitna: "कितना",
  kitni: "कितनी",
  kitne: "कितने",
  aur: "और",
  or: "और",
  ya: "या",
  lekin: "लेकिन",
  magar: "मगर",
  parantu: "परंतु",
  kyunki: "क्योंकि",
  kyuki: "क्योंकि",
  isliye: "इसलिए",
  agar: "अगर",
  yadi: "यदि",
  jab: "जब",
  tab: "तब",
  jahan: "जहाँ",
  wahan: "वहाँ",
  yahan: "यहाँ",
  ab: "अब",
  abhi: "अभी",
  phir: "फिर",
  fir: "फिर",
  kiya: "किया",
  jaise: "जैसे",
  waise: "वैसे",
  aise: "ऐसे",
  aisa: "ऐसा",
  aisi: "ऐसी",
  // High-frequency verbs & modals
  kar: "कर",
  karo: "करो",
  karein: "करें",
  kare: "करें",
  karna: "करना",
  karne: "करने",
  karta: "करता",
  karti: "करती",
  karte: "करते",
  karunga: "करूँगा",
  karungi: "करूँगी",
  karenge: "करेंगे",
  karoon: "करूँ",
  karun: "करूँ",
  karke: "करके",
  karwa: "करवा",
  karwana: "करवाना",
  kiyi: "की",
  kiye: "किए",
  sakta: "सकता",
  sakti: "सकती",
  sakte: "सकते",
  sakon: "सकूँ",
  saku: "सकूँ",
  sakunga: "सकूँगा",
  chuka: "चुका",
  chuki: "चुकी",
  chuke: "चुके",
  raha: "रहा",
  rahi: "रही",
  rahe: "रहे",
  rakh: "रख",
  rakho: "रखो",
  rakha: "रखा",
  rakhi: "रखी",
  rakhe: "रखे",
  rakhna: "रखना",
  rakhein: "रखें",
  de: "दे",
  do: "दो",
  dena: "देना",
  dene: "देने",
  deta: "देता",
  deti: "देती",
  dete: "देते",
  diya: "दिया",
  di: "दी",
  diye: "दिए",
  dijiye: "दीजिए",
  dunga: "दूँगा",
  le: "ले",
  lo: "लो",
  lena: "लेना",
  lene: "लेने",
  leta: "लेता",
  leti: "लेती",
  lete: "लेते",
  li: "ली",
  lijiye: "लीजिए",
  ja: "जा",
  jao: "जाओ",
  jana: "जाना",
  jane: "जाने",
  jata: "जाता",
  jati: "जाती",
  jate: "जाते",
  gaya: "गया",
  gayi: "गई",
  gaye: "गए",
  jaiye: "जाइए",
  jaunga: "जाऊँगा",
  aa: "आ",
  aao: "आओ",
  aana: "आना",
  aane: "आने",
  aata: "आता",
  aati: "आती",
  aate: "आते",
  aaya: "आया",
  aayi: "आई",
  aaye: "आए",
  aaiye: "आइए",
  bata: "बता",
  batao: "बताओ",
  batana: "बताना",
  bataiye: "बताइए",
  bataya: "बताया",
  bataunga: "बताऊँगा",
  bol: "बोल",
  bolo: "बोलो",
  bolna: "बोलना",
  boliye: "बोलिए",
  bola: "बोला",
  sun: "सुन",
  suno: "सुनो",
  sunna: "सुनना",
  suniye: "सुनिए",
  suna: "सुना",
  sunao: "सुनाओ",
  dekh: "देख",
  dekho: "देखो",
  dekhna: "देखना",
  dekhiye: "देखिए",
  dekha: "देखा",
  dekhta: "देखता",
  dikha: "दिखा",
  dikhao: "दिखाओ",
  dikhana: "दिखाना",
  samajh: "समझ",
  samjho: "समझो",
  samajhna: "समझना",
  samjha: "समझा",
  samjhao: "समझाओ",
  pata: "पता",
  maloom: "मालूम",
  malum: "मालूम",
  chahiye: "चाहिए",
  chahta: "चाहता",
  chahti: "चाहती",
  chahte: "चाहते",
  chal: "चल",
  chalo: "चलो",
  chaliye: "चलिए",
  chalta: "चलता",
  chalti: "चलती",
  chalte: "चलते",
  chala: "चला",
  chali: "चली",
  chalao: "चलाओ",
  mil: "मिल",
  mila: "मिला",
  mili: "मिली",
  mile: "मिले",
  milega: "मिलेगा",
  milegi: "मिलेगी",
  lag: "लग",
  laga: "लगा",
  lagi: "लगी",
  lage: "लगे",
  lagao: "लगाओ",
  lagta: "लगता",
  lagti: "लगती",
  lagte: "लगते",
  bhej: "भेज",
  bhejo: "भेजो",
  bhejna: "भेजना",
  bheja: "भेजा",
  khol: "खोल",
  kholo: "खोलो",
  kholna: "खोलना",
  khola: "खोला",
  band: "बंद",
  shuru: "शुरू",
  khatam: "खत्म",
  badal: "बदल",
  badlo: "बदलो",
  badha: "बढ़ा",
  badhao: "बढ़ाओ",
  ghata: "घटा",
  ghatao: "घटाओ",
  pooch: "पूछ",
  puch: "पूछ",
  poocho: "पूछो",
  pucho: "पूछो",
  likh: "लिख",
  likho: "लिखो",
  likha: "लिखा",
  padh: "पढ़",
  padho: "पढ़ो",
  padha: "पढ़ा",
  bana: "बना",
  banao: "बनाओ",
  banana: "बनाना",
  banaya: "बनाया",
  seekh: "सीख",
  sikho: "सीखो",
  // Common nouns, adjectives & adverbs
  seva: "सेवा",
  haazir: "हाज़िर",
  hazir: "हाज़िर",
  madad: "मदद",
  sahayata: "सहायता",
  kaam: "काम",
  kam: "काम",
  baat: "बात",
  bat: "बात",
  baatein: "बातें",
  kuch: "कुछ",
  kuchh: "कुछ",
  koi: "कोई",
  bahut: "बहुत",
  bohot: "बहुत",
  zyada: "ज़्यादा",
  jyada: "ज़्यादा",
  thoda: "थोड़ा",
  thodi: "थोड़ी",
  thode: "थोड़े",
  bada: "बड़ा",
  badi: "बड़ी",
  bade: "बड़े",
  chota: "छोटा",
  choti: "छोटी",
  chote: "छोटे",
  accha: "अच्छा",
  achha: "अच्छा",
  acha: "अच्छा",
  acchi: "अच्छी",
  achhi: "अच्छी",
  acche: "अच्छे",
  achhe: "अच्छे",
  badhiya: "बढ़िया",
  badiya: "बढ़िया",
  theek: "ठीक",
  thik: "ठीक",
  sahi: "सही",
  galat: "गलत",
  naya: "नया",
  nayi: "नई",
  naye: "नए",
  purana: "पुराना",
  purani: "पुरानी",
  purane: "पुराने",
  poora: "पूरा",
  pura: "पूरा",
  poori: "पूरी",
  puri: "पूरी",
  poore: "पूरे",
  pure: "पूरे",
  aaj: "आज",
  kal: "कल",
  parso: "परसों",
  subah: "सुबह",
  dopahar: "दोपहर",
  shaam: "शाम",
  sham: "शाम",
  raat: "रात",
  din: "दिन",
  waqt: "वक़्त",
  samay: "समय",
  jagah: "जगह",
  ghar: "घर",
  dost: "दोस्त",
  naam: "नाम",
  yaad: "याद",
  khush: "खुश",
  tayaar: "तैयार",
  taiyar: "तैयार",
  jaruri: "ज़रूरी",
  zaroori: "ज़रूरी",
  aasan: "आसान",
  mushkil: "मुश्किल",
  jaldi: "जल्दी",
  dheere: "धीरे",
  ek: "एक",
  teen: "तीन",
  char: "चार",
  paanch: "पाँच",
  panch: "पाँच",
  cheh: "छह",
  saat: "सात",
  aath: "आठ",
  nau: "नौ",
  das: "दस",
  sau: "सौ",
  hazaar: "हज़ार",
  lakh: "लाख",
  crore: "करोड़",
  mausam: "मौसम",
  haal: "हाल",
  khabar: "खबर",
  sawal: "सवाल",
  jawab: "जवाब",
  tarika: "तरीका",
  cheez: "चीज़",
  chij: "चीज़",
  cheezein: "चीज़ें",
  log: "लोग",
  duniya: "दुनिया",
  bharat: "भारत",
  india: "इंडिया",
  hindi: "हिंदी",
  hinglish: "हिंग्लिश",
  english: "इंग्लिश",
  awaaz: "आवाज़",
  awaz: "आवाज़",
  gaana: "गाना",
  gana: "गाना",
  // Common English Assistant, OS, & Tech words -> Clean Indian Devanagari phonetics
  a: "अ",
  an: "एन",
  and: "एंड",
  as: "एज़",
  at: "एट",
  be: "बी",
  by: "बाय",
  of: "ऑफ",
  on: "ऑन",
  off: "ऑफ",
  up: "अप",
  down: "डाउन",
  out: "आउट",
  over: "ओवर",
  under: "अंडर",
  again: "अगेन",
  also: "ऑल्सो",
  always: "ऑलवेज़",
  never: "नेवर",
  only: "ओनली",
  just: "जस्ट",
  very: "वेरी",
  too: "टू",
  two: "टू",
  three: "थ्री",
  four: "फोर",
  five: "फाइव",
  six: "सिक्स",
  seven: "सेवन",
  eight: "एट",
  nine: "नाइन",
  ten: "टेन",
  zero: "ज़ीरो",
  hundred: "हंड्रेड",
  thousand: "थाउज़ेंड",
  percent: "परसेंट",
  degree: "डिग्री",
  degrees: "डिग्रीज़",
  system: "सिस्टम",
  systems: "सिस्टम्स",
  online: "ऑनलाइन",
  offline: "ऑफलाइन",
  ready: "रेडी",
  active: "एक्टिव",
  connected: "कनेक्टेड",
  connect: "कनेक्ट",
  connection: "कनेक्शन",
  status: "स्टेटस",
  mode: "मोड",
  live: "लाइव",
  voice: "वॉइस",
  audio: "ऑडियो",
  video: "वीडियो",
  videos: "वीडियोज़",
  photo: "फोटो",
  photos: "फोटोज़",
  image: "इमेज",
  images: "इमेजेस",
  camera: "कैमरा",
  screen: "स्क्रीन",
  screenshot: "स्क्रीनशॉट",
  microphone: "माइक्रोफोन",
  mic: "माइक",
  speaker: "स्पीकर",
  volume: "वॉल्यूम",
  brightness: "ब्राइटनेस",
  battery: "बैटरी",
  charger: "चार्जर",
  charging: "चार्जिंग",
  flashlight: "फ्लैशलाइट",
  torch: "टॉर्च",
  wifi: "वाईफाई",
  bluetooth: "ब्लूटूथ",
  hotspot: "हॉटस्पॉट",
  internet: "इंटरनेट",
  network: "नेटवर्क",
  server: "सर्वर",
  browser: "ब्राउज़र",
  chrome: "क्रोम",
  device: "डिवाइस",
  mobile: "मोबाइल",
  android: "एंड्रॉइड",
  windows: "विंडोज़",
  window: "विंडो",
  phone: "फोन",
  laptop: "लैपटॉप",
  computer: "कंप्यूटर",
  desktop: "डेस्कटॉप",
  bridge: "ब्रिज",
  local: "लोकल",
  settings: "सेटिंग्स",
  setting: "सेटिंग",
  memory: "मेमोरी",
  memories: "मेमोरीज़",
  bank: "बैंक",
  timer: "टाइमर",
  alarm: "अलार्म",
  reminder: "रिमाइंडर",
  clock: "क्लॉक",
  weather: "वेदर",
  temperature: "टेम्परेचर",
  location: "लोकेशन",
  map: "मैप",
  maps: "मैप्स",
  navigate: "नेविगेट",
  navigation: "नेविगेशन",
  direction: "डायरेक्शन",
  directions: "डायरेक्शंस",
  message: "मैसेज",
  messages: "मैसेजेस",
  chat: "चैट",
  whatsapp: "व्हाट्सएप",
  youtube: "यूट्यूब",
  spotify: "स्पॉटिफाई",
  instagram: "इंस्टाग्राम",
  telegram: "टेलीग्राम",
  gmail: "जीमेल",
  google: "गूगल",
  search: "सर्च",
  searching: "सर्चिंग",
  open: "ओपन",
  opening: "ओपनिंग",
  opened: "ओपन्ड",
  close: "क्लोज़",
  closing: "क्लोज़िंग",
  closed: "क्लोज़्ड",
  start: "स्टार्ट",
  starting: "स्टार्टिंग",
  started: "स्टार्टेड",
  stop: "स्टॉप",
  stopping: "स्टॉपिंग",
  stopped: "स्टॉप्ड",
  play: "प्ले",
  playing: "प्लेइंग",
  pause: "पॉज़",
  paused: "पॉज़्ड",
  call: "कॉल",
  calling: "कॉलिंग",
  send: "सेंड",
  sending: "सेंडिंग",
  sent: "सेंट",
  check: "चेक",
  checking: "चेकिंग",
  checked: "चेक्ड",
  update: "अपडेट",
  updating: "अपडेटिंग",
  updated: "अपडेटेड",
  download: "डाउनलोड",
  downloading: "डाउनलोडिंग",
  downloaded: "डाउनलोडेड",
  upload: "अपलोड",
  uploading: "अपलोडिंग",
  uploaded: "अपलोडेड",
  file: "फाइल",
  files: "फाइल्स",
  folder: "फोल्डर",
  folders: "फोल्डर्स",
  clipboard: "क्लिपबोर्ड",
  copy: "कॉपी",
  copied: "कॉपीड",
  paste: "पेस्ट",
  code: "कोड",
  coding: "कोडिंग",
  snippet: "स्निपेट",
  script: "स्क्रिप्ट",
  command: "कमांड",
  commands: "कमांड्स",
  action: "एक्शन",
  actions: "एक्शंस",
  automation: "ऑटोमेशन",
  tool: "टूल",
  tools: "टूल्स",
  app: "ऐप",
  apps: "ऐप्स",
  application: "एप्लिकेशन",
  website: "वेबसाइट",
  page: "पेज",
  link: "लिंक",
  error: "एरर",
  errors: "एरर्स",
  bug: "बग",
  bugs: "बग्स",
  fix: "फिक्स",
  fixed: "फिक्स्ड",
  model: "मॉडल",
  engine: "इंजन",
  piper: "पाइपर",
  gemini: "जेमिनी",
  neural: "न्यूरल",
  assistant: "असिस्टेंट",
  personal: "पर्सनल",
  help: "हेल्प",
  helping: "हेल्पिंग",
  okay: "ओके",
  yes: "यस",
  no: "नो",
  not: "नॉट",
  sure: "श्योर",
  done: "डन",
  complete: "कंप्लीट",
  completed: "कंप्लीटेड",
  success: "सक्सेस",
  normal: "नॉर्मल",
  working: "वर्किंग",
  work: "वर्क",
  works: "वर्क्स",
  task: "टास्क",
  tasks: "टास्क्स",
  daily: "डेली",
  routine: "रूटीन",
  research: "रिसर्च",
  problem: "प्रॉब्लम",
  problems: "प्रॉब्लम्स",
  solution: "सॉल्यूशन",
  information: "इनफॉर्मेशन",
  info: "इन्फो",
  data: "डेटा",
  detail: "डिटेल",
  details: "डिटेल्स",
  feature: "फीचर",
  features: "फीचर्स",
  function: "फंक्शन",
  functions: "फंक्शंस",
  available: "अवेलेबल",
  important: "इम्पॉर्टेंट",
  simple: "सिंपल",
  easy: "ईज़ी",
  fast: "फास्ट",
  quick: "क्विक",
  quickly: "क्विकली",
  smooth: "स्मूद",
  smoothly: "स्मूदली",
  smart: "स्मार्ट",
  power: "पावर",
  control: "कंट्रोल",
  process: "प्रोसेस",
  running: "रनिंग",
  run: "रन",
  create: "क्रिएट",
  build: "बिल्ड",
  design: "डिज़ाइन",
  explain: "एक्सप्लेन",
  tell: "टेल",
  ask: "आस्क",
  write: "राइट",
  read: "रीड",
  use: "यूज़",
  using: "यूज़िंग",
  used: "यूज़्ड",
  need: "नीड",
  want: "वॉन्ट",
  like: "लाइक",
  know: "नो",
  think: "थिंक",
  make: "मेक",
  get: "गेट",
  set: "सेट",
  let: "लेट",
  try: "ट्राई",
  good: "गुड",
  great: "ग्रेट",
  nice: "नाइस",
  cool: "कूल",
  fine: "फाइन",
  best: "बेस्ट",
  better: "बेटर",
  morning: "मॉर्निंग",
  afternoon: "आफ्टरनून",
  evening: "ईवनिंग",
  night: "नाइट",
  time: "टाइम",
  date: "डेट",
  today: "टुडे",
  tomorrow: "टुमॉरो",
  yesterday: "यस्टरडे",
  second: "सेकंड",
  seconds: "सेकंड्स",
  minute: "मिनट",
  minutes: "मिनट्स",
  hour: "आवर",
  hours: "आवर्स",
  day: "डे",
  days: "डेज़",
  week: "वीक",
  month: "मंथ",
  year: "ईयर",
  music: "म्यूज़िक",
  song: "सॉन्ग",
  songs: "सॉन्ग्स",
  joke: "जोक",
  jokes: "जोक्स",
  shayari: "शायरी",
  story: "स्टोरी",
  news: "न्यूज़",
  answer: "आंसर",
  answers: "आंसर्स",
  question: "क्वेश्चन",
  questions: "क्वेश्चंस",
  reply: "रिप्लाई",
  response: "रिस्पॉन्स",
  list: "लिस्ट",
  option: "ऑप्शन",
  options: "ऑप्शंस",
  button: "बटन",
  click: "क्लिक",
  tap: "टैप",
  test: "टेस्ट",
  testing: "टेस्टिंग",
  clear: "क्लियर",
  here: "हियर",
  there: "देयर",
  this: "दिस",
  that: "दैट",
  these: "दीज़",
  those: "दोज़",
  what: "व्हाट",
  how: "हाउ",
  when: "व्हेन",
  where: "व्हेयर",
  why: "व्हाई",
  who: "हू",
  which: "व्हिच",
  can: "कैन",
  will: "विल",
  should: "शुड",
  would: "वुड",
  could: "कुड",
  may: "मे",
  might: "माइट",
  must: "मस्ट",
  have: "हैव",
  has: "हैज़",
  had: "हैड",
  are: "आर",
  was: "वॉज़",
  were: "वर",
  been: "बीन",
  for: "फॉर",
  from: "फ्रॉम",
  with: "विद",
  without: "विदाउट",
  about: "अबाउट",
  into: "इनटू",
  your: "योर",
  my: "माय",
  our: "आवर",
  their: "देयर",
  his: "हिज़",
  her: "हर",
  its: "इट्स",
  it: "इट",
  all: "ऑल",
  any: "एनी",
  anything: "एनीथिंग",
  everything: "एवरीथिंग",
  something: "समथिंग",
  nothing: "नथिंग",
  some: "सम",
  more: "मोर",
  most: "मोस्ट",
  other: "अदर",
  new: "न्यू",
  first: "फर्स्ट",
  last: "लास्ट",
  next: "नेक्स्ट",
  right: "राइट",
  left: "लेफ्ट",
  now: "नाउ",
  then: "देन",
  way: "वे",
  example: "एग्जाम्पल",
  number: "नंबर",
  note: "नोट",
  notepad: "नोटपैड",
  calculator: "कैलकुलेटर",
  terminal: "टर्मिनल",
  python: "पायथन"
};
const DIGIT_WORDS_HINDI = {
  "0": "ज़ीरो",
  "1": "एक",
  "2": "दो",
  "3": "तीन",
  "4": "चार",
  "5": "पाँच",
  "6": "छह",
  "7": "सात",
  "8": "आठ",
  "9": "नौ",
  "10": "दस",
  "11": "ग्यारह",
  "12": "बारह",
  "13": "तेरह",
  "14": "चौदह",
  "15": "पंद्रह",
  "16": "सोलह",
  "17": "सत्रह",
  "18": "अठारह",
  "19": "उन्नीस",
  "20": "बीस",
  "25": "पच्चीस",
  "30": "तीस",
  "40": "चालीस",
  "45": "पैंतालीस",
  "50": "पचास",
  "60": "साठ",
  "70": "सत्तर",
  "75": "पचहत्तर",
  "80": "अस्सी",
  "90": "नब्बे",
  "100": "सौ"
};
function convertDigitsToDevanagariWords(numStr) {
  if (DIGIT_WORDS_HINDI[numStr]) {
    return DIGIT_WORDS_HINDI[numStr];
  }
  const devDigits = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
  return numStr.split("").map((d) => {
    const code = d.charCodeAt(0) - 48;
    return code >= 0 && code <= 9 ? devDigits[code] : d;
  }).join("");
}
function transliterateRomanWordToDevanagari(word) {
  const lower = word.toLowerCase();
  if (HINGLISH_DEVANAGARI_LEXICON[lower]) {
    return HINGLISH_DEVANAGARI_LEXICON[lower];
  }
  if (ACRONYM_DEVANAGARI_MAP[lower]) {
    return ACRONYM_DEVANAGARI_MAP[lower];
  }
  if (/^[A-Z]{2,5}$/.test(word)) {
    const letterMap = {
      A: "ए",
      B: "बी",
      C: "सी",
      D: "डी",
      E: "ई",
      F: "एफ",
      G: "जी",
      H: "एच",
      I: "आई",
      J: "जे",
      K: "के",
      L: "एल",
      M: "एम",
      N: "एन",
      O: "ओ",
      P: "पी",
      Q: "क्यू",
      R: "आर",
      S: "एस",
      T: "टी",
      U: "यू",
      V: "वी",
      W: "डब्ल्यू",
      X: "एक्स",
      Y: "वाई",
      Z: "ज़ेड"
    };
    return word.split("").map((ch) => letterMap[ch] || ch).join(" ");
  }
  let normalized = lower.replace(/tion$/i, "shun").replace(/sion$/i, "zhun").replace(/ture$/i, "char").replace(/ment$/i, "ment").replace(/able$/i, "ebal").replace(/ible$/i, "ibal").replace(/ness$/i, "nes").replace(/less$/i, "les").replace(/ight/g, "ait").replace(/ough/g, "o").replace(/ck/g, "k").replace(/qu/g, "kw").replace(/x/g, "ks").replace(/([bcdfghjklmnpqrstvwz])e$/i, "$1");
  normalized = normalized.replace(/([bcdfghjklmnpqrstvwxz])\1+/g, "$1");
  const consonants = [
    ["ksh", "क्ष"],
    ["chh", "छ"],
    ["sh", "श"],
    ["zh", "श"],
    ["kh", "ख"],
    ["gh", "घ"],
    ["ch", "च"],
    ["jh", "झ"],
    ["th", "थ"],
    ["dh", "ध"],
    ["ph", "फ"],
    ["bh", "भ"],
    ["ny", "न्य"],
    ["ng", "ंग"],
    ["k", "क"],
    ["c", "क"],
    ["g", "ग"],
    ["j", "ज"],
    ["t", "ट"],
    ["d", "ड"],
    ["n", "न"],
    ["p", "प"],
    ["f", "फ"],
    ["b", "ब"],
    ["m", "म"],
    ["y", "य"],
    ["r", "र"],
    ["l", "ल"],
    ["v", "व"],
    ["w", "व"],
    ["s", "स"],
    ["z", "ज़"],
    ["h", "ह"]
  ];
  const isLikelyHindiWord = /(?:aa|ee|oo|ai|au|kh|gh|chh|jh|bh|dh|wala|wali|wale|unga|ungi|enge|oon|iye|ao|na|ta|ti|te|ya|yi|ye|ka|ki|ke|ko|se|ne|mein|hoon|hai|hain)$/i.test(
    lower
  );
  const standaloneVowels = [
    ["aa", "आ"],
    ["ee", "ई"],
    ["ea", "ई"],
    ["ii", "ई"],
    ["oo", "ऊ"],
    ["uu", "ऊ"],
    ["ai", "ऐ"],
    ["ay", "ए"],
    ["au", "औ"],
    ["ou", "आउ"],
    ["ow", "आउ"],
    ["a", "अ"],
    ["i", "इ"],
    ["u", "उ"],
    ["e", "ए"],
    ["o", "ओ"]
  ];
  const matras = [
    ["aa", "ा"],
    ["ee", "ी"],
    ["ea", "ी"],
    ["ii", "ी"],
    ["oo", "ू"],
    ["uu", "ू"],
    ["ai", "ै"],
    ["ay", "े"],
    ["au", "ौ"],
    ["ou", "ाउ"],
    ["ow", "ो"],
    ["a", ""],
    ["i", "ि"],
    ["u", "ु"],
    ["e", "े"],
    ["o", "ो"]
  ];
  let i = 0;
  let out = "";
  let prevWasConsonant = false;
  while (i < normalized.length) {
    const rest = normalized.slice(i);
    let matchedConsonant = false;
    for (const [lat, rawDev] of consonants) {
      if (rest.startsWith(lat)) {
        if (prevWasConsonant) {
          out += "्";
        }
        const dev = isLikelyHindiWord && lat === "t" ? "त" : isLikelyHindiWord && lat === "d" ? "द" : rawDev;
        out += dev;
        i += lat.length;
        prevWasConsonant = true;
        matchedConsonant = true;
        break;
      }
    }
    if (matchedConsonant) continue;
    let matchedVowel = false;
    const vowelTable = prevWasConsonant ? matras : standaloneVowels;
    for (const [lat, dev] of vowelTable) {
      if (rest.startsWith(lat)) {
        out += dev;
        i += lat.length;
        prevWasConsonant = false;
        matchedVowel = true;
        break;
      }
    }
    if (matchedVowel) continue;
    i += 1;
  }
  return out || word;
}
function prepareHinglishTextForPiper(cleanedText) {
  if (!cleanedText) return "";
  const normalizedPunct = cleanedText.replace(/[।॥]/g, ". ").replace(/(\d+)\s*%/g, "$1 परसेंट ").replace(/([.!?])(?=[^\s.!?])/g, "$1 ").replace(/,(?=[^\s])/g, ", ").replace(/\b\d+\b/g, (numMatch) => convertDigitsToDevanagariWords(numMatch));
  return normalizedPunct.replace(/\b[A-Za-z][A-Za-z']*('s)?\b/g, (token) => {
    const cleanToken = token.replace(/'s$/i, "");
    const hasPossessive = /'s$/i.test(token);
    const lower = cleanToken.toLowerCase();
    if (HINGLISH_DEVANAGARI_LEXICON[lower]) {
      return HINGLISH_DEVANAGARI_LEXICON[lower] + (hasPossessive ? "स" : "");
    }
    return transliterateRomanWordToDevanagari(cleanToken) + (hasPossessive ? "स" : "");
  });
}
function sanitizePhonemesForHindiVits(phonemes, phonemeIdMap) {
  const mappedChars = [];
  for (let i = 0; i < phonemes.length; i += 1) {
    const ch = phonemes[i];
    switch (ch) {
      case "ɹ":
      case "ɻ":
      case "ʀ":
        mappedChars.push("ɾ");
        break;
      case "w":
      case "v":
        mappedChars.push("ʋ");
        break;
      case "ɒ":
        mappedChars.push("ɔ");
        break;
      case "æ":
        mappedChars.push("ɛ");
        break;
      case "ɜ":
      case "ɞ":
      case "ɐ":
        mappedChars.push("ə");
        break;
      case "ɚ":
        mappedChars.push("ə", "ɾ");
        break;
      case "ɑ":
        mappedChars.push("a");
        break;
      case "ᵻ":
      case "ɨ":
        mappedChars.push("ɪ");
        break;
      case "ð":
        mappedChars.push("d");
        break;
      case "θ":
        mappedChars.push("t", "ʰ");
        break;
      default:
        mappedChars.push(ch);
        break;
    }
  }
  const ids = [1, 0];
  for (let i = 0; i < mappedChars.length; i += 1) {
    const ch = mappedChars[i];
    const mapped = phonemeIdMap[ch];
    if (mapped && mapped.length > 0) {
      for (const id of mapped) {
        ids.push(id, 0);
      }
    }
  }
  ids.push(2);
  return ids;
}
const PIPER_VOICE_ID = "hi_IN-pratham-medium";
const PIPER_MODEL_APPROX_BYTES = 63516050;
const RHASSPY_PIPER_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main";
const PIPER_MODEL_REL_PATH = "hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx";
const PIPER_MODEL_URL = `${RHASSPY_PIPER_BASE}/${PIPER_MODEL_REL_PATH}`;
const PIPER_CONFIG_URL = `${RHASSPY_PIPER_BASE}/${PIPER_MODEL_REL_PATH}.json`;
const PIPER_MODEL_FILENAME = "hi_IN-pratham-medium.onnx";
const PIPER_CONFIG_FILENAME = "hi_IN-pratham-medium.onnx.json";
const LOCAL_PIPER_WASM_DIR = "/piper/";
const LOCAL_PIPER_PHONEMIZE_MJS = "/piper/piper_phonemize.mjs";
const LOCAL_PIPER_PHONEMIZE_WASM = "/piper/piper_phonemize.wasm";
const LOCAL_PIPER_PHONEMIZE_DATA = "/piper/piper_phonemize.data";
const LOCAL_PIPER_CONFIG_URL = "/piper/hi_IN-pratham-medium.onnx.json";
const IDB_DB_NAME = "jarvis_piper_tts_cache_v1";
const IDB_STORE_NAME = "files";
let currentSnapshot = {
  voiceId: PIPER_VOICE_ID,
  status: "uninitialized",
  progressPercent: 0,
  loadedBytes: 0,
  totalBytes: PIPER_MODEL_APPROX_BYTES,
  isSynthesizing: false,
  errorMessage: null
};
const listeners = /* @__PURE__ */ new Set();
function emitSnapshot(partial) {
  currentSnapshot = { ...currentSnapshot, ...partial };
  for (const listener of listeners) {
    try {
      listener(currentSnapshot);
    } catch {
    }
  }
}
function getPiperEngineSnapshot() {
  return currentSnapshot;
}
function subscribePiperEngine(listener) {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
  };
}
function cleanTextForSpeech(rawText) {
  if (!rawText) return "";
  return rawText.replace(/```[\s\S]*?```/g, " Here is the code snippet. ").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:)[^)]+\)/gi, "$1").replace(/https?:\/\/\S+/gi, "").replace(/^\s*#{1,6}\s+/gm, "").replace(/^\s*>\s+/gm, "").replace(/^\s*[-*_]{3,}\s*$/gm, " ").replace(/(\*\*|__)(.*?)\1/g, "$2").replace(/(\*|_)(.*?)\1/g, "$2").replace(/~~(.*?)~~/g, "$1").replace(/^\s*[-*•+]\s+/gm, "").replace(/^\s*(\d+)\.\s+/gm, "$1. ").replace(/[#*_`~>|[\]\\]/g, " ").replace(/\n{2,}/g, ". ").replace(/\n/g, ". ").replace(/\.\s*\./g, ".").replace(/\s+/g, " ").trim();
}
function splitSingleSentenceDeterministically(sentence, isFirstSentence) {
  const trimmed = sentence.trim();
  if (!trimmed) return [];
  const maxFirstLen = 88;
  const maxNormalLen = 230;
  if (isFirstSentence) {
    const earlyClause = trimmed.match(/^(.{22,85}?[,;:—])\s+(.{12,})$/);
    if (earlyClause) {
      return [
        earlyClause[1].trim(),
        ...splitSingleSentenceDeterministically(earlyClause[2], false)
      ];
    }
    if (trimmed.length <= maxFirstLen) {
      return [trimmed];
    }
  } else if (trimmed.length <= maxNormalLen) {
    return [trimmed];
  }
  const midClause = trimmed.match(/^(.{75,215}?[,;:—])\s+(.+)$/);
  if (midClause) {
    return [
      midClause[1].trim(),
      ...splitSingleSentenceDeterministically(midClause[2], false)
    ];
  }
  const targetLimit = isFirstSentence ? maxFirstLen : 200;
  const words = trimmed.split(/\s+/).filter(Boolean);
  const out = [];
  let current = "";
  for (const w of words) {
    const cap = isFirstSentence && out.length === 0 ? maxFirstLen : targetLimit;
    if (current && (current + " " + w).length > cap) {
      out.push(current.trim());
      current = w;
    } else {
      current = current ? `${current} ${w}` : w;
    }
  }
  if (current.trim()) {
    out.push(current.trim());
  }
  return out;
}
function splitSpeechIntoProgressiveChunks(rawText) {
  var _a;
  const cleaned = cleanTextForSpeech(rawText).slice(0, 9e3);
  if (!cleaned) return [];
  const normalized = cleaned.replace(/[\u0964\u0965]/g, ". ");
  const rawSentences = ((_a = normalized.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g)) == null ? void 0 : _a.map((s) => s.trim()).filter(Boolean)) ?? [normalized];
  const chunks = [];
  for (let idx = 0; idx < rawSentences.length; idx += 1) {
    const subChunks = splitSingleSentenceDeterministically(
      rawSentences[idx],
      chunks.length === 0
    );
    for (const sc of subChunks) {
      if (sc) chunks.push(sc);
    }
  }
  return chunks;
}
function extractCompletedStreamingSpeechChunks(rawAccumulatedText) {
  if (!rawAccumulatedText || !rawAccumulatedText.trim()) return [];
  const withoutOpenCodeFence = rawAccumulatedText.replace(/```[\s\S]*$/g, "");
  const normalized = withoutOpenCodeFence.replace(/[\u0964\u0965]/g, ". ");
  const completedMatches = normalized.match(/[^.!?\n]+(?:[.!?]+(?=\s|$)|\n+)/g);
  if (!completedMatches || completedMatches.length === 0) {
    const cleanedPartial = cleanTextForSpeech(withoutOpenCodeFence);
    const earlyComma = cleanedPartial.match(/^(.{22,85}?[,;:—])\s+(.{14,})$/);
    if (earlyComma) {
      return [earlyComma[1].trim()];
    }
    return [];
  }
  const completedJoined = completedMatches.join(" ");
  return splitSpeechIntoProgressiveChunks(completedJoined);
}
async function readFromOpfs(filename) {
  var _a;
  if (typeof navigator === "undefined" || !((_a = navigator.storage) == null ? void 0 : _a.getDirectory)) {
    return null;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper", { create: true });
    const handle = await dir.getFileHandle(filename);
    const file = await handle.getFile();
    return file.size > 0 ? file : null;
  } catch {
    return null;
  }
}
async function writeToOpfs(filename, blob) {
  var _a;
  if (typeof navigator === "undefined" || !((_a = navigator.storage) == null ? void 0 : _a.getDirectory)) {
    return false;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper", { create: true });
    const handle = await dir.getFileHandle(filename, { create: true });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
async function deleteFromOpfs(filename) {
  var _a;
  if (typeof navigator === "undefined" || !((_a = navigator.storage) == null ? void 0 : _a.getDirectory)) {
    return;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper");
    await dir.removeEntry(filename);
  } catch {
  }
}
function openPiperIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}
async function readFromIdb(filename) {
  try {
    const db = await openPiperIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, "readonly");
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(filename);
      req.onsuccess = () => {
        const res = req.result;
        if (res instanceof Blob && res.size > 0) {
          resolve(res);
        } else if (res instanceof ArrayBuffer && res.byteLength > 0) {
          resolve(new Blob([res]));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}
async function writeToIdb(filename, blob) {
  try {
    const db = await openPiperIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, "readwrite");
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.put(blob, filename);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}
async function deleteFromIdb(filename) {
  try {
    const db = await openPiperIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, "readwrite");
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.delete(filename);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
  }
}
async function readCachedFile(filename, minBytes = 64) {
  const opfsBlob = await readFromOpfs(filename);
  if (opfsBlob && opfsBlob.size >= minBytes) {
    return opfsBlob;
  }
  const idbBlob = await readFromIdb(filename);
  if (idbBlob && idbBlob.size >= minBytes) {
    return idbBlob;
  }
  return null;
}
async function writeCachedFile(filename, blob) {
  const savedOpfs = await writeToOpfs(filename, blob);
  if (!savedOpfs) {
    await writeToIdb(filename, blob);
  }
}
async function checkPiperModelCached() {
  if (currentSnapshot.status === "downloading") {
    return false;
  }
  if (cachedDirectEngine) {
    return true;
  }
  try {
    const [configBlob, modelBlob] = await Promise.all([
      readCachedFile(PIPER_CONFIG_FILENAME, 100),
      readCachedFile(PIPER_MODEL_FILENAME, 1e6)
    ]);
    const isCached = Boolean(configBlob && modelBlob);
    emitSnapshot({
      status: isCached ? "cached" : "not_cached",
      progressPercent: isCached ? 100 : 0,
      loadedBytes: isCached ? modelBlob.size : 0,
      totalBytes: isCached ? modelBlob.size : PIPER_MODEL_APPROX_BYTES,
      errorMessage: null
    });
    if (isCached) {
      void warmupOfflinePiperEngine();
    }
    return isCached;
  } catch {
    emitSnapshot({ status: "not_cached", progressPercent: 0 });
    return false;
  }
}
async function fetchWithProgress(url, onProgress) {
  var _a;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Download failed (${res.status}) for ${url}`);
  }
  const contentLength = Number(res.headers.get("Content-Length") || 0) || PIPER_MODEL_APPROX_BYTES;
  const reader = (_a = res.body) == null ? void 0 : _a.getReader();
  if (!reader) {
    const blob = await res.blob();
    onProgress == null ? void 0 : onProgress(blob.size, blob.size);
    return blob;
  }
  const chunks = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress == null ? void 0 : onProgress(loaded, Math.max(contentLength, loaded));
    }
  }
  return new Blob(chunks, {
    type: res.headers.get("Content-Type") || "application/octet-stream"
  });
}
let activeDownloadPromise = null;
async function downloadPiperVoiceModel() {
  if (activeDownloadPromise) {
    return activeDownloadPromise;
  }
  activeDownloadPromise = (async () => {
    try {
      void preloadPhonemizerAssets().catch(() => {
      });
      const [existingConfig, existingModel] = await Promise.all([
        readCachedFile(PIPER_CONFIG_FILENAME, 100),
        readCachedFile(PIPER_MODEL_FILENAME, 1e6)
      ]);
      if (existingConfig && existingModel) {
        emitSnapshot({
          status: "cached",
          progressPercent: 100,
          loadedBytes: existingModel.size,
          totalBytes: existingModel.size,
          errorMessage: null
        });
        void warmupOfflinePiperEngine();
        return true;
      }
      emitSnapshot({
        status: "downloading",
        progressPercent: 1,
        loadedBytes: 0,
        totalBytes: PIPER_MODEL_APPROX_BYTES,
        errorMessage: null
      });
      if (!existingConfig) {
        let cfgRes = await fetch(LOCAL_PIPER_CONFIG_URL).catch(() => null);
        if (!cfgRes || !cfgRes.ok) {
          cfgRes = await fetch(PIPER_CONFIG_URL);
        }
        if (!cfgRes.ok) {
          throw new Error(`Could not fetch ${PIPER_VOICE_ID} config (${cfgRes.status}).`);
        }
        const cfgBlob = await cfgRes.blob();
        await writeCachedFile(PIPER_CONFIG_FILENAME, cfgBlob);
      }
      if (!existingModel) {
        const modelBlob = await fetchWithProgress(PIPER_MODEL_URL, (loaded, total) => {
          const pct = Math.min(99, Math.max(1, Math.round(loaded / total * 100)));
          emitSnapshot({
            status: "downloading",
            progressPercent: pct,
            loadedBytes: loaded,
            totalBytes: total,
            errorMessage: null
          });
        });
        await writeCachedFile(PIPER_MODEL_FILENAME, modelBlob);
        emitSnapshot({
          status: "cached",
          progressPercent: 100,
          loadedBytes: modelBlob.size,
          totalBytes: modelBlob.size,
          errorMessage: null
        });
      }
      void warmupOfflinePiperEngine();
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to download offline Piper voice model.";
      emitSnapshot({
        status: "error",
        errorMessage: msg
      });
      return false;
    } finally {
      activeDownloadPromise = null;
    }
  })();
  return activeDownloadPromise;
}
async function removeCachedPiperVoiceModel() {
  cachedDirectEngine = null;
  activeEnginePromise = null;
  hasCompletedJitWarmup = false;
  piperSentenceBlobCache.clear();
  await Promise.all([
    deleteFromOpfs(PIPER_MODEL_FILENAME),
    deleteFromOpfs(PIPER_CONFIG_FILENAME),
    deleteFromIdb(PIPER_MODEL_FILENAME),
    deleteFromIdb(PIPER_CONFIG_FILENAME)
  ]);
  emitSnapshot({
    status: "not_cached",
    progressPercent: 0,
    loadedBytes: 0,
    totalBytes: PIPER_MODEL_APPROX_BYTES,
    errorMessage: null
  });
}
let cachedPhonemizeAssetsPromise = null;
let cachedDirectEngine = null;
let activeEnginePromise = null;
let hasCompletedJitWarmup = false;
const piperSentenceBlobCache = /* @__PURE__ */ new Map();
const PIPER_SENTENCE_CACHE_MAX = 80;
async function preloadPhonemizerAssets() {
  if (cachedPhonemizeAssetsPromise) {
    return cachedPhonemizeAssetsPromise;
  }
  cachedPhonemizeAssetsPromise = (async () => {
    try {
      const [mjsRes, wasmRes, dataRes] = await Promise.all([
        fetch(LOCAL_PIPER_PHONEMIZE_MJS),
        fetch(LOCAL_PIPER_PHONEMIZE_WASM),
        fetch(LOCAL_PIPER_PHONEMIZE_DATA)
      ]);
      if (!mjsRes.ok || !wasmRes.ok || !dataRes.ok) {
        throw new Error("Failed to load local Piper phonemizer WASM assets.");
      }
      const [mjsSource, wasmBinary, dataBuffer] = await Promise.all([
        mjsRes.text(),
        wasmRes.arrayBuffer(),
        dataRes.arrayBuffer()
      ]);
      const mjsBlob = new Blob([mjsSource], { type: "text/javascript" });
      const mjsBlobUrl = URL.createObjectURL(mjsBlob);
      let phonemizeMod;
      try {
        phonemizeMod = await import(
          /* @vite-ignore */
          mjsBlobUrl
        );
      } finally {
        URL.revokeObjectURL(mjsBlobUrl);
      }
      return {
        createPiperPhonemize: phonemizeMod.createPiperPhonemize,
        wasmBinary,
        dataBuffer
      };
    } catch (err) {
      cachedPhonemizeAssetsPromise = null;
      throw err;
    }
  })();
  return cachedPhonemizeAssetsPromise;
}
function encodeSmoothPcmToWav(pcm, sampleRate) {
  const totalSamples = pcm.length;
  const silenceThreshold = 85e-4;
  const leadingPadSamples = Math.floor(sampleRate * 0.016);
  const trailingPadSamples = Math.floor(sampleRate * 0.042);
  let startIdx = 0;
  while (startIdx < totalSamples - 1 && Math.abs(pcm[startIdx]) < silenceThreshold) {
    startIdx += 1;
  }
  startIdx = Math.max(0, startIdx - leadingPadSamples);
  let endIdx = totalSamples - 1;
  while (endIdx > startIdx && Math.abs(pcm[endIdx]) < silenceThreshold) {
    endIdx -= 1;
  }
  endIdx = Math.min(totalSamples - 1, endIdx + trailingPadSamples);
  const numSamples = Math.max(1, endIdx - startIdx + 1);
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.01), Math.floor(numSamples / 4));
  let peak = 0;
  for (let i = startIdx; i <= endIdx; i += 1) {
    const abs = Math.abs(pcm[i]);
    if (abs > peak) peak = abs;
  }
  const gain = peak > 0.96 ? 0.94 / peak : peak > 0.04 && peak < 0.55 ? 0.78 / peak : 0.94;
  const headerLength = 44;
  const buffer = new ArrayBuffer(headerLength + numSamples * 2);
  const view = new DataView(buffer);
  view.setUint32(0, 1380533830, false);
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(8, 1463899717, false);
  view.setUint32(12, 1718449184, false);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 1684108385, false);
  view.setUint32(40, numSamples * 2, true);
  let offset = headerLength;
  for (let i = 0; i < numSamples; i += 1) {
    let envelope = 1;
    if (fadeSamples > 0) {
      if (i < fadeSamples) {
        envelope = 0.5 * (1 - Math.cos(Math.PI * i / fadeSamples));
      } else if (i >= numSamples - fadeSamples) {
        const rem = numSamples - 1 - i;
        envelope = 0.5 * (1 - Math.cos(Math.PI * rem / fadeSamples));
      }
    }
    const sample = pcm[startIdx + i] * gain * envelope;
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(offset, clamped * 32767 | 0, true);
    offset += 2;
  }
  return buffer;
}
async function ensureDirectPiperEngine() {
  if (cachedDirectEngine) {
    return cachedDirectEngine;
  }
  if (activeEnginePromise) {
    return activeEnginePromise;
  }
  activeEnginePromise = (async () => {
    try {
      const [configBlob, modelBlob, phonemizerAssets, ortModule] = await Promise.all([
        readCachedFile(PIPER_CONFIG_FILENAME, 100),
        readCachedFile(PIPER_MODEL_FILENAME, 1e6),
        preloadPhonemizerAssets(),
        __vitePreload(() => import("./ort.wasm.bundle.min-CHzTcPNc.js"), true ? [] : void 0)
      ]);
      if (!configBlob || !modelBlob) {
        throw new Error("Piper model not yet cached");
      }
      const ort = ortModule.default || ortModule;
      const canUseThreads = typeof crossOriginIsolated !== "undefined" && crossOriginIsolated === true;
      if (ort == null ? void 0 : ort.env) {
        if ("allowLocalModels" in ort.env) ort.env.allowLocalModels = false;
        if (ort.env.wasm) {
          ort.env.wasm.wasmPaths = LOCAL_PIPER_WASM_DIR;
          ort.env.wasm.simd = true;
          ort.env.wasm.numThreads = canUseThreads ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
        }
      }
      const [configText, modelArrayBuffer] = await Promise.all([
        configBlob.text(),
        modelBlob.arrayBuffer()
      ]);
      const modelConfig = JSON.parse(configText);
      const ortSession = await ort.InferenceSession.create(modelArrayBuffer, {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all"
      });
      const engine = {
        ort,
        ortSession,
        modelConfig,
        createPiperPhonemize: phonemizerAssets.createPiperPhonemize,
        phonemizeWasmBinary: phonemizerAssets.wasmBinary,
        phonemizeDataBuffer: phonemizerAssets.dataBuffer
      };
      cachedDirectEngine = engine;
      emitSnapshot({
        status: "cached",
        progressPercent: 100,
        loadedBytes: modelBlob.size,
        totalBytes: modelBlob.size,
        errorMessage: null
      });
      return engine;
    } catch (err) {
      activeEnginePromise = null;
      throw err;
    }
  })();
  return activeEnginePromise;
}
async function warmupOfflinePiperEngine() {
  try {
    const engine = await ensureDirectPiperEngine();
    if (!hasCompletedJitWarmup) {
      hasCompletedJitWarmup = true;
      await runSingleSentencePiperInference(engine, "जी सर");
    }
    return true;
  } catch {
    return false;
  }
}
let inferenceQueue = Promise.resolve();
const inFlightSentencePromises = /* @__PURE__ */ new Map();
async function runSingleSentencePiperInference(engine, cleanedSentence) {
  const cacheKey = cleanedSentence.trim();
  if (!cacheKey) return null;
  const cachedBlob = piperSentenceBlobCache.get(cacheKey);
  if (cachedBlob) {
    return cachedBlob;
  }
  const existingInFlight = inFlightSentencePromises.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }
  const devanagariText = prepareHinglishTextForPiper(cacheKey);
  const task = inferenceQueue.then(async () => {
    var _a, _b;
    const doubleCheck = piperSentenceBlobCache.get(cacheKey);
    if (doubleCheck) return doubleCheck;
    await new Promise((r) => setTimeout(r, 2));
    const phonemizeOut = await new Promise((resolve, reject) => {
      let settled = false;
      const collectedPhonemes = [];
      const collectedIds = [];
      engine.createPiperPhonemize({
        wasmBinary: engine.phonemizeWasmBinary,
        getPreloadedPackage: () => engine.phonemizeDataBuffer,
        print: (data) => {
          try {
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed.phonemes)) {
              if (collectedPhonemes.length > 0) {
                collectedPhonemes.push(" ");
              }
              collectedPhonemes.push(...parsed.phonemes);
            }
            if (Array.isArray(parsed.phoneme_ids)) {
              collectedIds.push(...parsed.phoneme_ids);
            }
          } catch {
          }
        },
        printErr: () => {
        },
        locateFile: (url) => {
          if (url.endsWith(".wasm")) return LOCAL_PIPER_PHONEMIZE_WASM;
          if (url.endsWith(".data")) return LOCAL_PIPER_PHONEMIZE_DATA;
          return url;
        }
      }).then((module) => {
        var _a2;
        try {
          module.callMain([
            "-l",
            ((_a2 = engine.modelConfig.espeak) == null ? void 0 : _a2.voice) || "hi",
            "--input",
            JSON.stringify([{ text: devanagariText }]),
            "--espeak_data",
            "/espeak-ng-data"
          ]);
        } catch {
        }
        if (!settled) {
          settled = true;
          resolve({
            phonemes: collectedPhonemes,
            phoneme_ids: collectedIds
          });
        }
      }).catch((err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      });
    });
    const phonemeIds = phonemizeOut.phonemes && phonemizeOut.phonemes.length > 0 ? sanitizePhonemesForHindiVits(
      phonemizeOut.phonemes,
      engine.modelConfig.phoneme_id_map
    ) : phonemizeOut.phoneme_ids || [];
    if (phonemeIds.length <= 2) {
      return null;
    }
    await new Promise((r) => setTimeout(r, 2));
    const noiseScale = 0.58;
    const lengthScale = 0.91;
    const noiseW = 0.65;
    const feeds = {
      input: new engine.ort.Tensor(
        "int64",
        BigInt64Array.from(phonemeIds.map((id) => BigInt(id))),
        [1, phonemeIds.length]
      ),
      input_lengths: new engine.ort.Tensor(
        "int64",
        BigInt64Array.from([BigInt(phonemeIds.length)]),
        [1]
      ),
      scales: new engine.ort.Tensor(
        "float32",
        Float32Array.from([noiseScale, lengthScale, noiseW]),
        [3]
      )
    };
    if (engine.modelConfig.speaker_id_map && Object.keys(engine.modelConfig.speaker_id_map).length > 0) {
      feeds.sid = new engine.ort.Tensor("int64", BigInt64Array.from([0n]), [1]);
    }
    const results = await engine.ortSession.run(feeds);
    const pcmData = (_a = results == null ? void 0 : results.output) == null ? void 0 : _a.data;
    if (!pcmData || pcmData.length === 0) {
      return null;
    }
    const sampleRate = ((_b = engine.modelConfig.audio) == null ? void 0 : _b.sample_rate) || 22050;
    const wavArrayBuffer = encodeSmoothPcmToWav(pcmData, sampleRate);
    const wavBlob = new Blob([wavArrayBuffer], { type: "audio/wav" });
    if (piperSentenceBlobCache.size >= PIPER_SENTENCE_CACHE_MAX) {
      const oldestKey = piperSentenceBlobCache.keys().next().value;
      if (oldestKey) piperSentenceBlobCache.delete(oldestKey);
    }
    piperSentenceBlobCache.set(cacheKey, wavBlob);
    return wavBlob;
  });
  const trackedPromise = task.finally(() => {
    inFlightSentencePromises.delete(cacheKey);
  });
  inFlightSentencePromises.set(cacheKey, trackedPromise);
  inferenceQueue = trackedPromise.catch(() => {
  });
  return trackedPromise;
}
async function synthesizeWithOfflinePiper(rawText, options) {
  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) return null;
  const cachedFast = piperSentenceBlobCache.get(cleaned);
  if (cachedFast) return cachedFast;
  const inFlight = inFlightSentencePromises.get(cleaned);
  if (inFlight) return inFlight;
  if (!cachedDirectEngine && currentSnapshot.status !== "cached") {
    const [configBlob, modelBlob] = await Promise.all([
      readCachedFile(PIPER_CONFIG_FILENAME, 100),
      readCachedFile(PIPER_MODEL_FILENAME, 1e6)
    ]);
    if (!configBlob || !modelBlob) {
      if (options == null ? void 0 : options.awaitDownload) {
        const ok = await downloadPiperVoiceModel();
        if (!ok) return null;
      } else {
        void downloadPiperVoiceModel();
        return null;
      }
    }
  }
  emitSnapshot({ isSynthesizing: true });
  try {
    const engine = await ensureDirectPiperEngine();
    const wavBlob = await runSingleSentencePiperInference(engine, cleaned.slice(0, 600));
    return wavBlob && wavBlob.size > 44 ? wavBlob : null;
  } catch (err) {
    console.warn("[PiperTTS] Sentence synthesis error:", err);
    return null;
  } finally {
    emitSnapshot({ isSynthesizing: false });
  }
}
let sharedCtx = null;
function getAudioCtx() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {
    });
  }
  return sharedCtx;
}
function playWakeChime() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const playTone = (freq, start, duration, peakGain) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + duration);
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };
    playTone(587.33, now, 0.16, 0.14);
    playTone(880, now + 0.075, 0.22, 0.16);
    playTone(1318.5, now + 0.12, 0.18, 0.07);
  } catch {
  }
}
const playWakeAcknowledgementTone = playWakeChime;
function playTimerAlarmChime() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(784, start);
      osc.frequency.setValueAtTime(1046.5, start + 0.1);
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    }
  } catch {
  }
}
class ChatApiError extends Error {
  constructor(message, status, retryAfterSeconds) {
    super(message);
    this.name = "ChatApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
function wrapChatError(err) {
  if (err instanceof ChatApiError) return err;
  if ((err == null ? void 0 : err.name) === "AbortError") return err;
  const typed = err;
  const msg = (typed == null ? void 0 : typed.message) || "Unable to reach JARVIS right now.";
  const is429 = (typed == null ? void 0 : typed.status) === 429 || msg.includes("429") || msg.toLowerCase().includes("rate limit") || msg.includes("RESOURCE_EXHAUSTED");
  if (is429) {
    return new ChatApiError(msg, 429, (typed == null ? void 0 : typed.retryAfterSeconds) ?? 15);
  }
  return new ChatApiError(msg, typed == null ? void 0 : typed.status, typed == null ? void 0 : typed.retryAfterSeconds);
}
async function streamChat(options) {
  var _a;
  if (options.forceDirect) {
    const customKey = getCustomApiKey();
    if (customKey) {
      try {
        await streamChatDirect(customKey, options);
        return;
      } catch (err) {
        throw wrapChatError(err);
      }
    }
  }
  const localController = new AbortController();
  let timedOut = false;
  let inactivityTimer = null;
  const resetWatchdog = (ms) => {
    if (inactivityTimer) clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
      timedOut = true;
      localController.abort();
    }, ms);
  };
  const clearWatchdog = () => {
    if (inactivityTimer) {
      clearTimeout(inactivityTimer);
      inactivityTimer = null;
    }
  };
  const onExternalAbort = () => localController.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      localController.abort();
    } else {
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  resetWatchdog(35e3);
  let fallbackToDirect = false;
  try {
    const response = await fetch(resolveApiUrl("/api/chat"), {
      method: "POST",
      headers: getApiRequestHeaders({ "Content-Type": "application/json" }),
      signal: localController.signal,
      body: JSON.stringify({
        contents: options.contents,
        enableSearch: options.enableSearch,
        enableHardwareTools: options.enableHardwareTools,
        memoryContext: options.memoryContext || "",
        localTime: (/* @__PURE__ */ new Date()).toLocaleString()
      })
    });
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    const isMissingBackend = response.status === 404 || contentType.includes("text/html");
    if (isMissingBackend && getCustomApiKey()) {
      fallbackToDirect = true;
    } else if (!response.ok || !response.body) {
      let message = `Request failed (${response.status})`;
      let retryAfterSeconds;
      try {
        const json = await response.json();
        if ((json == null ? void 0 : json.error) || (json == null ? void 0 : json.message)) message = json.error || json.message;
        if (typeof (json == null ? void 0 : json.retryAfterSeconds) === "number") {
          retryAfterSeconds = json.retryAfterSeconds;
        }
      } catch {
      }
      if (response.status === 413) {
        message = "Attachment exceeds the 4 MB server payload limit. Trim your video under 3 MB or add a Gemini API key in Settings.";
      } else if (response.status === 404) {
        message = "Backend /api/chat route not found (404). Save your Gemini API key in Settings for automatic direct fallback.";
      }
      throw new ChatApiError(
        message,
        response.status,
        response.status === 429 ? retryAfterSeconds ?? 15 : retryAfterSeconds
      );
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const dispatchEvent = (rawEvent) => {
        var _a2, _b;
        const lines = rawEvent.split("\n");
        let eventName = "message";
        const dataLines = [];
        for (const line of lines) {
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trim());
          }
        }
        if (dataLines.length === 0) return;
        const payloadStr = dataLines.join("\n");
        let payload;
        try {
          payload = JSON.parse(payloadStr);
        } catch {
          return;
        }
        if (eventName === "delta" && typeof payload.text === "string") {
          options.onDelta(payload.text);
        } else if (eventName === "grounding" && Array.isArray(payload.urls)) {
          (_a2 = options.onGrounding) == null ? void 0 : _a2.call(options, payload.urls);
        } else if (eventName === "tool_call" && Array.isArray(payload.calls)) {
          (_b = options.onToolCall) == null ? void 0 : _b.call(options, payload.calls, payload.modelContent || null);
        } else if (eventName === "error") {
          const status = typeof payload.status === "number" ? payload.status : void 0;
          const retrySec = typeof payload.retryAfterSeconds === "number" ? payload.retryAfterSeconds : status === 429 ? 15 : void 0;
          throw new ChatApiError(
            payload.message || "Streaming response failed.",
            status,
            retrySec
          );
        }
      };
      try {
        while (true) {
          resetWatchdog(35e3);
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
          let separatorIdx = buffer.indexOf("\n\n");
          while (separatorIdx !== -1) {
            const chunk = buffer.slice(0, separatorIdx).trim();
            buffer = buffer.slice(separatorIdx + 2);
            if (chunk) dispatchEvent(chunk);
            separatorIdx = buffer.indexOf("\n\n");
          }
        }
        if (buffer.trim()) {
          dispatchEvent(buffer.trim());
        }
      } finally {
        reader.releaseLock();
      }
    }
  } catch (err) {
    if (timedOut && !((_a = options.signal) == null ? void 0 : _a.aborted)) {
      throw new ChatApiError("Connection timed out. Please try again.", 504);
    }
    throw wrapChatError(err);
  } finally {
    clearWatchdog();
    if (options.signal) {
      options.signal.removeEventListener("abort", onExternalAbort);
    }
  }
  if (fallbackToDirect) {
    const customKey = getCustomApiKey();
    if (!customKey) {
      throw new ChatApiError(
        "Backend /api/chat route not found (404). Add your Gemini API key in Settings to enable direct chat.",
        404
      );
    }
    try {
      await streamChatDirect(customKey, options);
    } catch (err) {
      throw wrapChatError(err);
    }
  }
}
async function extractLearnedMemories(params) {
  if (!params.userText.trim()) return [];
  try {
    const res = await fetch(resolveApiUrl("/api/learn"), {
      method: "POST",
      headers: getApiRequestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        userText: params.userText,
        aiText: params.aiText || "",
        existingMemories: params.existingMemories || []
      })
    });
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if ((res.status === 404 || contentType.includes("text/html")) && getCustomApiKey()) {
      return extractLearnedMemoriesDirect(getCustomApiKey(), params);
    }
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.memories) ? data.memories : [];
  } catch {
    const customKey = getCustomApiKey();
    if (customKey) {
      return extractLearnedMemoriesDirect(customKey, params);
    }
    return [];
  }
}
let sharedTtsAudioContext = null;
let activeBufferSourceNode = null;
let activeAudioElement = null;
let activeAudioObjectUrl = null;
let activeTtsAbort = null;
let activePlaybackResolver = null;
let activePlaybackWatchdog = null;
let activeBrowserKeepAliveTimer = null;
let activeStreamingSessionAbort = null;
let ttsRateLimitedUntil = 0;
const geminiTtsBlobCache = /* @__PURE__ */ new Map();
const geminiTtsInFlight = /* @__PURE__ */ new Map();
const GEMINI_TTS_CACHE_MAX = 60;
function getOrCreateTtsAudioContext() {
  if (typeof window === "undefined") return null;
  if (!sharedTtsAudioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      try {
        sharedTtsAudioContext = new AudioCtx();
      } catch {
        sharedTtsAudioContext = null;
      }
    }
  }
  if (sharedTtsAudioContext && sharedTtsAudioContext.state === "suspended") {
    void sharedTtsAudioContext.resume().catch(() => {
    });
  }
  return sharedTtsAudioContext;
}
if (typeof window !== "undefined") {
  const unlockAudio = () => {
    const ctx = getOrCreateTtsAudioContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {
      });
    }
  };
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  window.addEventListener("keydown", unlockAudio, { passive: true });
  window.addEventListener("touchstart", unlockAudio, { passive: true });
}
function clearPlaybackWatchdog() {
  if (activePlaybackWatchdog !== null) {
    clearTimeout(activePlaybackWatchdog);
    activePlaybackWatchdog = null;
  }
}
function clearBrowserKeepAlive() {
  if (activeBrowserKeepAliveTimer !== null) {
    clearInterval(activeBrowserKeepAliveTimer);
    activeBrowserKeepAliveTimer = null;
  }
}
function revokeActiveAudioObjectUrl() {
  if (activeAudioObjectUrl) {
    try {
      URL.revokeObjectURL(activeAudioObjectUrl);
    } catch {
    }
    activeAudioObjectUrl = null;
  }
}
function resolveActivePlayback() {
  clearPlaybackWatchdog();
  clearBrowserKeepAlive();
  revokeActiveAudioObjectUrl();
  if (activePlaybackResolver) {
    const fn = activePlaybackResolver;
    activePlaybackResolver = null;
    fn();
  }
}
function stopSpokenReply() {
  clearPlaybackWatchdog();
  clearBrowserKeepAlive();
  if (activeStreamingSessionAbort) {
    const cancelStream = activeStreamingSessionAbort;
    activeStreamingSessionAbort = null;
    cancelStream();
  }
  if (activeTtsAbort) {
    activeTtsAbort.abort();
    activeTtsAbort = null;
  }
  if (activeBufferSourceNode) {
    try {
      activeBufferSourceNode.onended = null;
      activeBufferSourceNode.stop();
      activeBufferSourceNode.disconnect();
    } catch {
    }
    activeBufferSourceNode = null;
  }
  if (activeAudioElement) {
    activeAudioElement.onended = null;
    activeAudioElement.onerror = null;
    activeAudioElement.pause();
    activeAudioElement.src = "";
    activeAudioElement = null;
  }
  revokeActiveAudioObjectUrl();
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
    }
  }
  resolveActivePlayback();
}
async function decodeWavBlobToAudioBuffer(wavBlob, signal) {
  if (!wavBlob || wavBlob.size <= 44 || (signal == null ? void 0 : signal.aborted)) {
    return { wavBlob: null, audioBuffer: null };
  }
  const ctx = getOrCreateTtsAudioContext();
  if (!ctx) {
    return { wavBlob, audioBuffer: null };
  }
  try {
    const rawBuffer = await wavBlob.arrayBuffer();
    if (signal == null ? void 0 : signal.aborted) return { wavBlob: null, audioBuffer: null };
    const audioBuffer = await ctx.decodeAudioData(rawBuffer.slice(0));
    if (signal == null ? void 0 : signal.aborted) return { wavBlob: null, audioBuffer: null };
    return { wavBlob, audioBuffer };
  } catch {
    return { wavBlob, audioBuffer: null };
  }
}
async function playPreparedAudioChunk(prepared, signal) {
  if (signal == null ? void 0 : signal.aborted) return false;
  if (!prepared.wavBlob || prepared.wavBlob.size <= 44) return false;
  const ctx = getOrCreateTtsAudioContext();
  if (ctx) {
    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      let audioBuffer = prepared.audioBuffer;
      if (!audioBuffer) {
        const rawBuffer = await prepared.wavBlob.arrayBuffer();
        if (signal == null ? void 0 : signal.aborted) return false;
        audioBuffer = await ctx.decodeAudioData(rawBuffer.slice(0));
      }
      if ((signal == null ? void 0 : signal.aborted) || !audioBuffer) return false;
      return await new Promise((resolve) => {
        let settled = false;
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        activeBufferSourceNode = source;
        const done = (ok = true) => {
          if (settled) return;
          settled = true;
          clearPlaybackWatchdog();
          if (activeBufferSourceNode === source) {
            source.onended = null;
            activeBufferSourceNode = null;
          }
          if (activePlaybackResolver === resolveVoid) {
            activePlaybackResolver = null;
          }
          resolve(ok);
        };
        const resolveVoid = () => done(true);
        activePlaybackResolver = resolveVoid;
        source.onended = () => done(true);
        const durationMs = Math.ceil(audioBuffer.duration * 1e3) + 2500;
        clearPlaybackWatchdog();
        activePlaybackWatchdog = setTimeout(() => {
          try {
            source.stop();
          } catch {
          }
          done(true);
        }, Math.max(5e3, durationMs));
        try {
          source.start(0);
        } catch {
          done(false);
        }
      });
    } catch {
    }
  }
  if (signal == null ? void 0 : signal.aborted) return false;
  const objectUrl = URL.createObjectURL(prepared.wavBlob);
  return playAudioSourceUrl(objectUrl, true);
}
function playAudioSourceUrl(audioSrc, isObjectUrl = false) {
  return new Promise((resolve) => {
    let settled = false;
    if (isObjectUrl) {
      activeAudioObjectUrl = audioSrc;
    }
    const audio = new Audio(audioSrc);
    activeAudioElement = audio;
    const done = (ok = true) => {
      if (settled) return;
      settled = true;
      clearPlaybackWatchdog();
      if (activeAudioElement === audio) {
        audio.onended = null;
        audio.onerror = null;
        activeAudioElement = null;
      }
      revokeActiveAudioObjectUrl();
      if (activePlaybackResolver === resolveVoid) activePlaybackResolver = null;
      resolve(ok);
    };
    const resolveVoid = () => done(true);
    activePlaybackResolver = resolveVoid;
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    clearPlaybackWatchdog();
    activePlaybackWatchdog = setTimeout(() => {
      try {
        audio.pause();
        audio.src = "";
      } catch {
      }
      done(true);
    }, 6e4);
    audio.play().catch(() => done(false));
  });
}
function speakSingleSentenceWithBrowser(spoken, signal) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !spoken || (signal == null ? void 0 : signal.aborted)) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = "hi-IN";
    utterance.rate = 1.03;
    try {
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) => /hi[-_]IN/i.test(v.lang)) || voices.find((v) => /en[-_]IN/i.test(v.lang)) || voices.find((v) => /en[-_](GB|US)/i.test(v.lang));
      if (preferred) {
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
      } else {
        utterance.lang = "en-IN";
      }
    } catch {
      utterance.lang = "en-IN";
    }
    const done = () => {
      if (settled) return;
      settled = true;
      clearPlaybackWatchdog();
      clearBrowserKeepAlive();
      if (activePlaybackResolver === done) activePlaybackResolver = null;
      resolve();
    };
    activePlaybackResolver = done;
    utterance.onend = done;
    utterance.onerror = done;
    clearBrowserKeepAlive();
    activeBrowserKeepAliveTimer = setInterval(() => {
      try {
        if (window.speechSynthesis.speaking && window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
      }
    }, 4e3);
    const watchdogMs = Math.max(8e3, Math.min(35e3, spoken.length * 115));
    clearPlaybackWatchdog();
    activePlaybackWatchdog = setTimeout(() => {
      try {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
      } catch {
      }
      done();
    }, watchdogMs);
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      done();
    }
  });
}
async function speakWithBrowserSynthesis(rawText, signal) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  const chunks = splitSpeechIntoProgressiveChunks(rawText);
  if (chunks.length === 0) return;
  for (const chunk of chunks) {
    if (signal == null ? void 0 : signal.aborted) return;
    await speakSingleSentenceWithBrowser(chunk, signal);
  }
}
function base64ToWavBlob(base64Data, rawMimeType) {
  const binaryStr = atob(base64Data);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  if (len >= 44 && bytes[0] === 82 && // R
  bytes[1] === 73 && // I
  bytes[2] === 70 && // F
  bytes[3] === 70 && // F
  bytes[8] === 87 && // W
  bytes[9] === 65 && // A
  bytes[10] === 86 && // V
  bytes[11] === 69) {
    return new Blob([bytes], { type: "audio/wav" });
  }
  const rateMatch = (rawMimeType || "").match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) || 24e3 : 24e3;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * bitsPerSample / 8;
  const blockAlign = numChannels * bitsPerSample / 8;
  const wavBuffer = new ArrayBuffer(44 + len);
  const view = new DataView(wavBuffer);
  view.setUint32(0, 1380533830, false);
  view.setUint32(4, 36 + len, true);
  view.setUint32(8, 1463899717, false);
  view.setUint32(12, 1718449184, false);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  view.setUint32(36, 1684108385, false);
  view.setUint32(40, len, true);
  new Uint8Array(wavBuffer, 44).set(bytes);
  return new Blob([wavBuffer], { type: "audio/wav" });
}
async function synthesizeGeminiTtsDirect(apiKey, cleanedText, signal) {
  var _a, _b, _c, _d;
  const ttsModels = [
    "gemini-3.8-flash-lite-tts",
    "gemini-3.8-flash-tts",
    "gemini-2.5-flash-preview-tts"
  ];
  for (const model of ttsModels) {
    if (signal == null ? void 0 : signal.aborted) return null;
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: cleanedText }]
            }
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Puck" }
              }
            }
          }
        })
      });
      if (!res.ok) continue;
      const json = await res.json();
      const parts = ((_c = (_b = (_a = json == null ? void 0 : json.candidates) == null ? void 0 : _a[0]) == null ? void 0 : _b.content) == null ? void 0 : _c.parts) || [];
      const inline = (_d = parts.find((p) => {
        var _a2;
        return (_a2 = p == null ? void 0 : p.inlineData) == null ? void 0 : _a2.data;
      })) == null ? void 0 : _d.inlineData;
      if (inline == null ? void 0 : inline.data) {
        return {
          audio: inline.data,
          mimeType: inline.mimeType || "audio/wav"
        };
      }
    } catch (err) {
      if ((err == null ? void 0 : err.name) === "AbortError") return null;
    }
  }
  return null;
}
async function fetchGeminiTtsWavBlob(cleanedChunk, signal) {
  const key = cleanedChunk.trim();
  if (!key) return null;
  const cached = geminiTtsBlobCache.get(key);
  if (cached) return cached;
  const existingInFlight = geminiTtsInFlight.get(key);
  if (existingInFlight) {
    return existingInFlight;
  }
  const customKey = getCustomApiKey();
  if (!customKey && Date.now() < ttsRateLimitedUntil) {
    return null;
  }
  const promise = (async () => {
    try {
      const res = await fetch(resolveApiUrl("/api/tts"), {
        method: "POST",
        headers: getApiRequestHeaders({ "Content-Type": "application/json" }),
        signal,
        body: JSON.stringify({ text: key, voiceName: "Puck" })
      });
      if (res.ok) {
        const data = await res.json();
        if (data == null ? void 0 : data.audio) {
          const wavBlob = base64ToWavBlob(data.audio, data.mimeType);
          if (geminiTtsBlobCache.size >= GEMINI_TTS_CACHE_MAX) {
            const first = geminiTtsBlobCache.keys().next().value;
            if (first) geminiTtsBlobCache.delete(first);
          }
          geminiTtsBlobCache.set(key, wavBlob);
          return wavBlob;
        }
      } else if (res.status === 429 && !customKey) {
        ttsRateLimitedUntil = Date.now() + 12e3;
      }
      if (customKey && !(signal == null ? void 0 : signal.aborted)) {
        const directAudio = await synthesizeGeminiTtsDirect(customKey, key, signal);
        if (directAudio == null ? void 0 : directAudio.audio) {
          const wavBlob = base64ToWavBlob(directAudio.audio, directAudio.mimeType);
          geminiTtsBlobCache.set(key, wavBlob);
          return wavBlob;
        }
      }
      return null;
    } catch {
      if (customKey && !(signal == null ? void 0 : signal.aborted)) {
        const directAudio = await synthesizeGeminiTtsDirect(customKey, key, signal);
        if (directAudio == null ? void 0 : directAudio.audio) {
          const wavBlob = base64ToWavBlob(directAudio.audio, directAudio.mimeType);
          geminiTtsBlobCache.set(key, wavBlob);
          return wavBlob;
        }
      }
      return null;
    } finally {
      geminiTtsInFlight.delete(key);
    }
  })();
  geminiTtsInFlight.set(key, promise);
  return promise;
}
async function prepareSingleChunkForEngine(chunkText, voiceEngine, signal, awaitModelDownload) {
  const cleaned = cleanTextForSpeech(chunkText);
  if (!cleaned) return { mode: "skip", text: "" };
  if (voiceEngine === "browser") {
    return { mode: "browser", text: cleaned };
  }
  if (voiceEngine === "piper") {
    const piperBlob = await synthesizeWithOfflinePiper(cleaned, {
      awaitDownload: awaitModelDownload
    });
    if (signal.aborted) return { mode: "skip", text: cleaned };
    if (piperBlob && piperBlob.size > 44) {
      const prepared = await decodeWavBlobToAudioBuffer(piperBlob, signal);
      return { mode: "audio", prepared, text: cleaned };
    }
    if (getPiperEngineSnapshot().status === "cached") {
      return { mode: "skip", text: cleaned };
    }
  }
  const geminiBlob = await fetchGeminiTtsWavBlob(cleaned, signal);
  if (signal.aborted) return { mode: "skip", text: cleaned };
  if (geminiBlob && geminiBlob.size > 44) {
    const prepared = await decodeWavBlobToAudioBuffer(geminiBlob, signal);
    return { mode: "audio", prepared, text: cleaned };
  }
  return { mode: "browser", text: cleaned };
}
async function speakChunksWithLookaheadPipeline(chunks, voiceEngine, signal, awaitModelDownload) {
  if (chunks.length === 0 || signal.aborted) return;
  if (voiceEngine === "browser") {
    for (const chunk of chunks) {
      if (signal.aborted) return;
      await speakSingleSentenceWithBrowser(chunk, signal);
    }
    return;
  }
  const LOOKAHEAD = 3;
  const preparedPromises = /* @__PURE__ */ new Map();
  const ensureScheduled = (index) => {
    if (index >= chunks.length || preparedPromises.has(index) || signal.aborted) return;
    preparedPromises.set(
      index,
      prepareSingleChunkForEngine(
        chunks[index],
        voiceEngine,
        signal,
        index === 0 ? awaitModelDownload : false
      )
    );
  };
  for (let k = 0; k < Math.min(LOOKAHEAD, chunks.length); k += 1) {
    ensureScheduled(k);
  }
  for (let i = 0; i < chunks.length; i += 1) {
    if (signal.aborted) return;
    for (let ahead = 1; ahead <= LOOKAHEAD; ahead += 1) {
      ensureScheduled(i + ahead);
    }
    const currentTask = preparedPromises.get(i);
    preparedPromises.delete(i);
    if (!currentTask) continue;
    const item = await currentTask;
    if (signal.aborted) return;
    if (item.mode === "skip") {
      continue;
    }
    if (item.mode === "audio" && item.prepared) {
      const played = await playPreparedAudioChunk(item.prepared, signal);
      if (played || signal.aborted) continue;
    }
    await speakSingleSentenceWithBrowser(item.text, signal);
  }
}
function createStreamingSpeechSession(voiceEngine = "piper", callbacks) {
  stopSpokenReply();
  getOrCreateTtsAudioContext();
  const controller = new AbortController();
  activeTtsAbort = controller;
  const { signal } = controller;
  const LOOKAHEAD = 3;
  const queuedChunks = [];
  const preparedPromises = /* @__PURE__ */ new Map();
  let playIndex = 0;
  let isFinalized = false;
  let hasNotifiedStart = false;
  let wakeConsumer = null;
  const scheduleLookaheadFrom = (baseIdx) => {
    if (signal.aborted) return;
    const limit = Math.min(queuedChunks.length, baseIdx + LOOKAHEAD + 1);
    for (let idx = baseIdx; idx < limit; idx += 1) {
      if (!preparedPromises.has(idx)) {
        preparedPromises.set(
          idx,
          prepareSingleChunkForEngine(queuedChunks[idx], voiceEngine, signal, false)
        );
      }
    }
  };
  const enqueueChunks = (newChunksList) => {
    var _a;
    if (signal.aborted) return;
    let added = false;
    for (let i = queuedChunks.length; i < newChunksList.length; i += 1) {
      const candidate = (_a = newChunksList[i]) == null ? void 0 : _a.trim();
      if (candidate) {
        queuedChunks.push(candidate);
        added = true;
      }
    }
    if (added) {
      scheduleLookaheadFrom(playIndex);
      if (wakeConsumer) {
        const wake = wakeConsumer;
        wakeConsumer = null;
        wake();
      }
    }
  };
  const consumerPromise = (async () => {
    var _a, _b;
    try {
      while (!signal.aborted) {
        if (playIndex < queuedChunks.length) {
          if (!hasNotifiedStart) {
            hasNotifiedStart = true;
            (_a = callbacks == null ? void 0 : callbacks.onStartSpeaking) == null ? void 0 : _a.call(callbacks);
          }
          scheduleLookaheadFrom(playIndex);
          const currentIdx = playIndex;
          playIndex += 1;
          let task = preparedPromises.get(currentIdx);
          if (!task) {
            task = prepareSingleChunkForEngine(
              queuedChunks[currentIdx],
              voiceEngine,
              signal,
              false
            );
          }
          preparedPromises.delete(currentIdx);
          const item = await task;
          if (signal.aborted) break;
          scheduleLookaheadFrom(playIndex);
          if (item.mode === "skip") {
            continue;
          }
          if (item.mode === "audio" && item.prepared) {
            const played = await playPreparedAudioChunk(item.prepared, signal);
            if (played || signal.aborted) continue;
          }
          await speakSingleSentenceWithBrowser(item.text, signal);
          continue;
        }
        if (isFinalized) {
          break;
        }
        await new Promise((resolve) => {
          wakeConsumer = resolve;
        });
      }
    } finally {
      if (activeStreamingSessionAbort === cancelSession) {
        activeStreamingSessionAbort = null;
      }
      if (hasNotifiedStart) {
        (_b = callbacks == null ? void 0 : callbacks.onStopSpeaking) == null ? void 0 : _b.call(callbacks);
      }
    }
  })();
  const cancelSession = () => {
    isFinalized = true;
    if (!controller.signal.aborted) {
      controller.abort();
    }
    if (wakeConsumer) {
      const wake = wakeConsumer;
      wakeConsumer = null;
      wake();
    }
  };
  const appendTailChunks = (tailChunks) => {
    if (signal.aborted || tailChunks.length === 0) return;
    let added = false;
    for (const raw of tailChunks) {
      const candidate = raw.trim();
      if (candidate) {
        queuedChunks.push(candidate);
        added = true;
      }
    }
    if (added) {
      scheduleLookaheadFrom(playIndex);
      if (wakeConsumer) {
        const wake = wakeConsumer;
        wakeConsumer = null;
        wake();
      }
    }
  };
  activeStreamingSessionAbort = cancelSession;
  return {
    pushStreamingText: (accumulatedText) => {
      if (signal.aborted || isFinalized) return;
      const completed = extractCompletedStreamingSpeechChunks(accumulatedText);
      if (completed.length > queuedChunks.length) {
        enqueueChunks(completed);
      }
    },
    finalizeAndAwait: async (finalFullText) => {
      if (signal.aborted) return;
      const allChunks = splitSpeechIntoProgressiveChunks(finalFullText);
      const cleanedFull = cleanTextForSpeech(finalFullText);
      const queuedJoined = cleanTextForSpeech(queuedChunks.join(" "));
      if (queuedChunks.length === 0) {
        if (allChunks.length > 0) {
          enqueueChunks(allChunks);
        } else if (cleanedFull) {
          appendTailChunks([cleanedFull]);
        }
      } else if (cleanedFull.length > queuedJoined.length + 1 && cleanedFull.toLowerCase().startsWith(queuedJoined.toLowerCase())) {
        const remainingTail = cleanedFull.slice(queuedJoined.length).trim();
        if (remainingTail) {
          appendTailChunks(splitSpeechIntoProgressiveChunks(remainingTail));
        }
      } else if (allChunks.length > queuedChunks.length) {
        enqueueChunks(allChunks);
      }
      isFinalized = true;
      if (wakeConsumer) {
        const wake = wakeConsumer;
        wakeConsumer = null;
        wake();
      }
      await consumerPromise;
    },
    cancel: () => {
      stopSpokenReply();
    }
  };
}
async function speakReply(text, voiceEngine = "piper", options) {
  stopSpokenReply();
  getOrCreateTtsAudioContext();
  const cleanedText = cleanTextForSpeech(text);
  if (!cleanedText) return;
  const chunks = splitSpeechIntoProgressiveChunks(cleanedText);
  if (chunks.length === 0) return;
  const controller = new AbortController();
  activeTtsAbort = controller;
  try {
    await speakChunksWithLookaheadPipeline(
      chunks,
      voiceEngine,
      controller.signal,
      options == null ? void 0 : options.awaitModelDownload
    );
  } catch {
    if (controller.signal.aborted) return;
    await speakWithBrowserSynthesis(cleanedText, controller.signal);
  }
}
function useOnlineStatus() {
  const [isOnline, setIsOnline] = reactExports.useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  reactExports.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);
  return isOnline;
}
const SILENCE_COMMIT_MS = 1350;
function getSpeechRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  const w = window;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
function useSpeechDictation({ onInterim, onFinal, onError }) {
  const [isListening, setIsListening] = reactExports.useState(false);
  const [isSupported, setIsSupported] = reactExports.useState(false);
  const recognitionRef = reactExports.useRef(null);
  const isListeningRef = reactExports.useRef(false);
  const latestInterimRef = reactExports.useRef("");
  const accumulatedFinalRef = reactExports.useRef("");
  const hasDispatchedRef = reactExports.useRef(false);
  const silenceTimerRef = reactExports.useRef(null);
  const onInterimRef = reactExports.useRef(onInterim);
  const onFinalRef = reactExports.useRef(onFinal);
  const onErrorRef = reactExports.useRef(onError);
  reactExports.useEffect(() => {
    onInterimRef.current = onInterim;
    onFinalRef.current = onFinal;
    onErrorRef.current = onError;
  }, [onInterim, onFinal, onError]);
  reactExports.useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionConstructor()));
  }, []);
  const clearSilenceTimer = reactExports.useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);
  const commitPendingTranscript = reactExports.useCallback(() => {
    clearSilenceTimer();
    if (hasDispatchedRef.current) return;
    const combined = `${accumulatedFinalRef.current} ${latestInterimRef.current}`.replace(/\s+/g, " ").trim();
    if (combined) {
      hasDispatchedRef.current = true;
      latestInterimRef.current = "";
      accumulatedFinalRef.current = "";
      onFinalRef.current(combined);
    }
  }, [clearSilenceTimer]);
  const stop = reactExports.useCallback(() => {
    clearSilenceTimer();
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
      }
    }
    commitPendingTranscript();
    isListeningRef.current = false;
    setIsListening(false);
  }, [clearSilenceTimer, commitPendingTranscript]);
  const start = reactExports.useCallback(() => {
    var _a, _b, _c, _d;
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      (_a = onErrorRef.current) == null ? void 0 : _a.call(onErrorRef, "Speech recognition is not supported in this browser.");
      return;
    }
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        (_c = (_b = recognitionRef.current).abort) == null ? void 0 : _c.call(_b);
      } catch {
      }
      recognitionRef.current = null;
    }
    latestInterimRef.current = "";
    accumulatedFinalRef.current = "";
    hasDispatchedRef.current = false;
    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = ((_d = navigator.language) == null ? void 0 : _d.startsWith("hi")) ? "hi-IN" : "en-IN";
    recognitionRef.current = recognition;
    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };
    recognition.onresult = (event) => {
      var _a2, _b2, _c2;
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = (((_b2 = (_a2 = event.results[i]) == null ? void 0 : _a2[0]) == null ? void 0 : _b2.transcript) || "").trim();
        if (!transcript) continue;
        if (event.results[i].isFinal) {
          finalChunk += (finalChunk ? " " : "") + transcript;
        } else {
          interim += (interim ? " " : "") + transcript;
        }
      }
      if (finalChunk) {
        accumulatedFinalRef.current = `${accumulatedFinalRef.current} ${finalChunk}`.replace(/\s+/g, " ").trim();
        latestInterimRef.current = "";
      }
      if (interim) {
        latestInterimRef.current = interim;
      }
      const livePreview = `${accumulatedFinalRef.current} ${latestInterimRef.current}`.replace(/\s+/g, " ").trim();
      if (livePreview) {
        (_c2 = onInterimRef.current) == null ? void 0 : _c2.call(onInterimRef, livePreview);
      }
      if (finalChunk && !interim) {
        commitPendingTranscript();
        try {
          recognition.stop();
        } catch {
        }
        return;
      }
      clearSilenceTimer();
      if (livePreview) {
        silenceTimerRef.current = window.setTimeout(() => {
          silenceTimerRef.current = null;
          commitPendingTranscript();
          try {
            recognition.stop();
          } catch {
          }
        }, SILENCE_COMMIT_MS);
      }
    };
    recognition.onerror = (event) => {
      var _a2, _b2;
      clearSilenceTimer();
      isListeningRef.current = false;
      setIsListening(false);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        (_a2 = onErrorRef.current) == null ? void 0 : _a2.call(
          onErrorRef,
          "Microphone permission denied. Please allow mic access in your browser or Android settings."
        );
      } else if (event.error === "no-speech") {
        commitPendingTranscript();
      } else if (event.error && event.error !== "aborted") {
        commitPendingTranscript();
        if (!hasDispatchedRef.current) {
          (_b2 = onErrorRef.current) == null ? void 0 : _b2.call(onErrorRef, `Voice input error: ${event.error}`);
        }
      }
    };
    recognition.onend = () => {
      clearSilenceTimer();
      isListeningRef.current = false;
      setIsListening(false);
      commitPendingTranscript();
    };
    try {
      recognition.start();
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
    }
  }, [clearSilenceTimer, commitPendingTranscript]);
  reactExports.useEffect(() => {
    return () => {
      var _a, _b;
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          (_b = (_a = recognitionRef.current).abort) == null ? void 0 : _b.call(_a);
        } catch {
        }
        recognitionRef.current = null;
      }
    };
  }, [clearSilenceTimer]);
  const toggle = reactExports.useCallback(() => {
    if (isListeningRef.current) stop();
    else start();
  }, [start, stop]);
  return { isListening, isSupported, start, stop, toggle };
}
const App$1 = registerPlugin("App", {
  web: () => __vitePreload(() => import("./web-BYZVb2_m.js"), true ? __vite__mapDeps([2,3,4,5,6]) : void 0).then((m) => new m.AppWeb())
});
var Style;
(function(Style2) {
  Style2["Dark"] = "DARK";
  Style2["Light"] = "LIGHT";
  Style2["Default"] = "DEFAULT";
})(Style || (Style = {}));
var Animation;
(function(Animation2) {
  Animation2["None"] = "NONE";
  Animation2["Slide"] = "SLIDE";
  Animation2["Fade"] = "FADE";
})(Animation || (Animation = {}));
const StatusBar = registerPlugin("StatusBar");
const SplashScreen = registerPlugin("SplashScreen", {
  web: () => __vitePreload(() => import("./web-BD-va2SN.js"), true ? __vite__mapDeps([7,3,4,5,6]) : void 0).then((m) => new m.SplashScreenWeb())
});
function useNativeAndroid({
  overlay,
  activePane,
  isDark = false,
  onCloseOverlay,
  onGoToHub
}) {
  const stateRef = reactExports.useRef({ overlay, activePane, onCloseOverlay, onGoToHub });
  stateRef.current = { overlay, activePane, onCloseOverlay, onGoToHub };
  reactExports.useEffect(() => {
    if (!isNativeApp()) return;
    void SplashScreen.hide().catch(() => {
    });
    let listenerHandle = null;
    void App$1.addListener("backButton", () => {
      const current = stateRef.current;
      if (current.overlay !== "none") {
        current.onCloseOverlay();
        return;
      }
      if (current.activePane === "chat") {
        current.onGoToHub();
        return;
      }
      void App$1.exitApp();
    }).then((handle) => {
      listenerHandle = handle;
    }).catch(() => {
    });
    return () => {
      void (listenerHandle == null ? void 0 : listenerHandle.remove().catch(() => {
      }));
    };
  }, []);
  reactExports.useEffect(() => {
    if (!isNativeApp()) return;
    const useDarkBar = overlay === "camera" || isDark;
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {
    });
    void StatusBar.setBackgroundColor({
      color: overlay === "camera" ? "#181512" : isDark ? "#191512" : "#F6F2EA"
    }).catch(() => {
    });
    void StatusBar.setStyle({
      style: useDarkBar ? Style.Dark : Style.Light
    }).catch(() => {
    });
  }, [overlay, isDark]);
}
function getRecognitionConstructor() {
  const w = window;
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}
const WAKE_REGEX = /\b(?:hey\s+jarvis|hi\s+jarvis|hello\s+jarvis|ok(?:ay)?\s+jarvis|yo\s+jarvis|oye\s+jarvis|suno\s+jarvis|jarvis)\b[\s,.:;!?-]*(.*)/i;
const SLEEP_PHRASE_REGEX = /^(?:stop\s+listening|go\s+to\s+sleep|sleep\s+now|thank\s+you(?:\s+jarvis)?|thanks(?:\s+jarvis)?|shukriya(?:\s+jarvis)?|dhanyawad(?:\s+jarvis)?|bas(?:\s+jarvis)?|bye(?:\s+jarvis)?|band\s+karo|ruk\s+jao)[\s.!?,]*$/i;
const FOLLOW_UP_WINDOW_MS = 9e3;
const INTERIM_SILENCE_COMMIT_MS = 1250;
function useWakeWord({
  enabled,
  keepAwake = true,
  isPaused,
  onCommand,
  onWakeOnly
}) {
  const [isSupported, setIsSupported] = reactExports.useState(
    () => typeof window !== "undefined" ? Boolean(getRecognitionConstructor()) : false
  );
  const [isArmed, setIsArmed] = reactExports.useState(false);
  const [isWakeActivated, setIsWakeActivated] = reactExports.useState(false);
  const [isFollowUpMode, setIsFollowUpMode] = reactExports.useState(false);
  const [permissionDenied, setPermissionDenied] = reactExports.useState(false);
  const [heardCommandPreview, setHeardCommandPreview] = reactExports.useState("");
  const [wakeLockActive, setWakeLockActive] = reactExports.useState(false);
  const recognitionRef = reactExports.useRef(null);
  const isRunningRef = reactExports.useRef(false);
  const restartTimerRef = reactExports.useRef(null);
  const followUpTimerRef = reactExports.useRef(null);
  const interimCommitTimerRef = reactExports.useRef(null);
  const awaitingFollowUpRef = reactExports.useRef(false);
  const activeConversationSessionRef = reactExports.useRef(false);
  const wasPausedRef = reactExports.useRef(isPaused);
  const lastDispatchedRef = reactExports.useRef({ text: "", time: 0 });
  const latestInterimCommandRef = reactExports.useRef("");
  const wakeLockRef = reactExports.useRef(null);
  const keepAliveAudioCtxRef = reactExports.useRef(null);
  const keepAliveOscRef = reactExports.useRef(null);
  const enabledRef = reactExports.useRef(enabled);
  const isPausedRef = reactExports.useRef(isPaused);
  const onCommandRef = reactExports.useRef(onCommand);
  const onWakeOnlyRef = reactExports.useRef(onWakeOnly);
  reactExports.useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      setPermissionDenied(false);
      activeConversationSessionRef.current = false;
      setIsFollowUpMode(false);
    }
  }, [enabled]);
  reactExports.useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);
  reactExports.useEffect(() => {
    onCommandRef.current = onCommand;
    onWakeOnlyRef.current = onWakeOnly;
  }, [onCommand, onWakeOnly]);
  reactExports.useEffect(() => {
    setIsSupported(Boolean(getRecognitionConstructor()));
  }, []);
  const clearTimers = reactExports.useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
      followUpTimerRef.current = null;
    }
    if (interimCommitTimerRef.current !== null) {
      window.clearTimeout(interimCommitTimerRef.current);
      interimCommitTimerRef.current = null;
    }
  }, []);
  const armFollowUpTimeout = reactExports.useCallback((durationMs = FOLLOW_UP_WINDOW_MS) => {
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
    }
    followUpTimerRef.current = window.setTimeout(() => {
      awaitingFollowUpRef.current = false;
      activeConversationSessionRef.current = false;
      latestInterimCommandRef.current = "";
      setIsWakeActivated(false);
      setIsFollowUpMode(false);
      setHeardCommandPreview("");
    }, durationMs);
  }, []);
  const triggerCommandDispatch = reactExports.useCallback(
    (rawCommand) => {
      var _a;
      const cleaned = rawCommand.replace(/^[,\s.:;!?-]+/, "").trim();
      if (!cleaned) return;
      if (interimCommitTimerRef.current !== null) {
        window.clearTimeout(interimCommitTimerRef.current);
        interimCommitTimerRef.current = null;
      }
      latestInterimCommandRef.current = "";
      if (SLEEP_PHRASE_REGEX.test(cleaned)) {
        awaitingFollowUpRef.current = false;
        activeConversationSessionRef.current = false;
        if (followUpTimerRef.current !== null) {
          window.clearTimeout(followUpTimerRef.current);
          followUpTimerRef.current = null;
        }
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview("");
        haptics.light();
        return;
      }
      const now = Date.now();
      if (lastDispatchedRef.current.text.toLowerCase() === cleaned.toLowerCase() && now - lastDispatchedRef.current.time < 2400) {
        return;
      }
      lastDispatchedRef.current = { text: cleaned, time: now };
      awaitingFollowUpRef.current = false;
      activeConversationSessionRef.current = true;
      if (followUpTimerRef.current !== null) {
        window.clearTimeout(followUpTimerRef.current);
        followUpTimerRef.current = null;
      }
      setHeardCommandPreview(cleaned);
      haptics.success();
      try {
        (_a = recognitionRef.current) == null ? void 0 : _a.stop();
      } catch {
      }
      window.setTimeout(() => {
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview("");
      }, 420);
      onCommandRef.current(cleaned);
    },
    []
  );
  const scheduleInterimSilenceCommit = reactExports.useCallback(
    (candidateText) => {
      const cleaned = candidateText.replace(/^[,\s.:;!?-]+/, "").trim();
      if (!cleaned) return;
      latestInterimCommandRef.current = cleaned;
      if (awaitingFollowUpRef.current) {
        armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
      }
      if (interimCommitTimerRef.current !== null) {
        window.clearTimeout(interimCommitTimerRef.current);
      }
      interimCommitTimerRef.current = window.setTimeout(() => {
        interimCommitTimerRef.current = null;
        const pending = latestInterimCommandRef.current.trim();
        if (pending && !isPausedRef.current && enabledRef.current) {
          triggerCommandDispatch(pending);
        }
      }, INTERIM_SILENCE_COMMIT_MS);
    },
    [armFollowUpTimeout, triggerCommandDispatch]
  );
  const activateImmediateListen = reactExports.useCallback(() => {
    var _a;
    awaitingFollowUpRef.current = true;
    activeConversationSessionRef.current = true;
    latestInterimCommandRef.current = "";
    setIsWakeActivated(true);
    setIsFollowUpMode(true);
    setHeardCommandPreview("");
    playWakeAcknowledgementTone();
    haptics.medium();
    (_a = onWakeOnlyRef.current) == null ? void 0 : _a.call(onWakeOnlyRef);
    armFollowUpTimeout(12e3);
    if (recognitionRef.current && !isRunningRef.current && !isPausedRef.current) {
      try {
        recognitionRef.current.start();
      } catch {
      }
    }
  }, [armFollowUpTimeout]);
  const shouldKeepAlive = enabled || keepAwake;
  reactExports.useEffect(() => {
    if (!shouldKeepAlive) {
      void setNativeHandsFreeBackgroundService(false);
      setWakeLockActive(false);
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {
        });
        wakeLockRef.current = null;
      }
      if (keepAliveOscRef.current) {
        try {
          keepAliveOscRef.current.stop();
          keepAliveOscRef.current.disconnect();
        } catch {
        }
        keepAliveOscRef.current = null;
      }
      if (keepAliveAudioCtxRef.current) {
        void keepAliveAudioCtxRef.current.close().catch(() => {
        });
        keepAliveAudioCtxRef.current = null;
      }
      return;
    }
    if (enabled) {
      void setNativeHandsFreeBackgroundService(
        true,
        isFollowUpMode ? "Hands-Free conversation active — speak anytime" : 'Listening for "Hey Jarvis" in background'
      );
    }
    const requestWakeLock = async () => {
      var _a;
      try {
        const nav = navigator;
        if (!nav.wakeLock || document.visibilityState !== "visible") return;
        if (wakeLockRef.current && !wakeLockRef.current.released) {
          setWakeLockActive(true);
          return;
        }
        const sentinel = await nav.wakeLock.request("screen");
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        (_a = sentinel.addEventListener) == null ? void 0 : _a.call(sentinel, "release", () => {
          if (wakeLockRef.current === sentinel) {
            wakeLockRef.current = null;
            setWakeLockActive(false);
          }
        });
      } catch {
        setWakeLockActive(false);
      }
    };
    void requestWakeLock();
    const ensureAudioAndMediaSession = () => {
      var _a;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !keepAliveAudioCtxRef.current) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 1;
          gain.gain.value = 5e-5;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          keepAliveAudioCtxRef.current = ctx;
          keepAliveOscRef.current = osc;
        }
        if (((_a = keepAliveAudioCtxRef.current) == null ? void 0 : _a.state) === "suspended") {
          void keepAliveAudioCtxRef.current.resume().catch(() => {
          });
        }
        if ("mediaSession" in navigator && navigator.mediaSession) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: "JARVIS Voice Assistant",
            artist: isFollowUpMode ? "Listening for command · Speak Now" : enabled ? 'Hands-Free Active · Say "Hey Jarvis"' : "Keep-Awake Active · Ready",
            album: "JARVIS OS"
          });
          navigator.mediaSession.playbackState = "playing";
          try {
            navigator.mediaSession.setActionHandler("play", () => {
              var _a2;
              if (((_a2 = keepAliveAudioCtxRef.current) == null ? void 0 : _a2.state) === "suspended") {
                void keepAliveAudioCtxRef.current.resume().catch(() => {
                });
              }
              activateImmediateListen();
            });
            navigator.mediaSession.setActionHandler("pause", () => {
              var _a2;
              if (((_a2 = keepAliveAudioCtxRef.current) == null ? void 0 : _a2.state) === "suspended") {
                void keepAliveAudioCtxRef.current.resume().catch(() => {
                });
              }
            });
          } catch {
          }
        }
      } catch {
      }
    };
    ensureAudioAndMediaSession();
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void requestWakeLock();
        ensureAudioAndMediaSession();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [shouldKeepAlive, enabled, isFollowUpMode, activateImmediateListen]);
  reactExports.useEffect(() => {
    const previouslyPaused = wasPausedRef.current;
    wasPausedRef.current = isPaused;
    if (previouslyPaused && !isPaused && enabled && activeConversationSessionRef.current) {
      awaitingFollowUpRef.current = true;
      latestInterimCommandRef.current = "";
      setIsWakeActivated(true);
      setIsFollowUpMode(true);
      setHeardCommandPreview("");
      playWakeAcknowledgementTone();
      armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
    }
  }, [isPaused, enabled, armFollowUpTimeout]);
  reactExports.useEffect(() => {
    var _a;
    const Ctor = getRecognitionConstructor();
    if (!Ctor) return;
    if (!enabled || isPaused || permissionDenied) {
      clearTimers();
      if (!enabled) {
        awaitingFollowUpRef.current = false;
        activeConversationSessionRef.current = false;
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview("");
      }
      setIsArmed(false);
      if (recognitionRef.current && isRunningRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
        }
      }
      return;
    }
    let unmounted = false;
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = ((_a = navigator.language) == null ? void 0 : _a.startsWith("hi")) ? "hi-IN" : "en-IN";
    recognitionRef.current = recognition;
    const safeStart = () => {
      if (unmounted || !enabledRef.current || isPausedRef.current || isRunningRef.current) {
        return;
      }
      try {
        recognition.start();
      } catch {
      }
    };
    recognition.onstart = () => {
      isRunningRef.current = true;
      if (!unmounted) {
        setIsArmed(true);
        setPermissionDenied(false);
      }
    };
    recognition.onresult = (event) => {
      var _a2, _b, _c;
      if (!enabledRef.current || isPausedRef.current) return;
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = (((_a2 = result[0]) == null ? void 0 : _a2.transcript) || "").trim();
        if (!transcript) continue;
        if (awaitingFollowUpRef.current) {
          const matchInFollowUp = transcript.match(WAKE_REGEX);
          const effectiveFollowUp = matchInFollowUp && ((_b = matchInFollowUp[1]) == null ? void 0 : _b.trim()) ? matchInFollowUp[1].trim() : matchInFollowUp ? "" : transcript;
          if (!effectiveFollowUp) {
            armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
            continue;
          }
          setHeardCommandPreview(effectiveFollowUp);
          if (result.isFinal) {
            triggerCommandDispatch(effectiveFollowUp);
            return;
          } else {
            scheduleInterimSilenceCommit(effectiveFollowUp);
          }
          continue;
        }
        const match = transcript.match(WAKE_REGEX);
        if (match) {
          const trailingCommand = (match[1] || "").trim();
          if (!awaitingFollowUpRef.current) {
            playWakeAcknowledgementTone();
            haptics.medium();
            setIsWakeActivated(true);
            setIsFollowUpMode(false);
            (_c = onWakeOnlyRef.current) == null ? void 0 : _c.call(onWakeOnlyRef);
          }
          if (trailingCommand.length >= 2) {
            setHeardCommandPreview(trailingCommand);
            if (result.isFinal) {
              triggerCommandDispatch(trailingCommand);
              return;
            } else {
              awaitingFollowUpRef.current = true;
              scheduleInterimSilenceCommit(trailingCommand);
            }
          } else {
            awaitingFollowUpRef.current = true;
            activeConversationSessionRef.current = true;
            setHeardCommandPreview("");
            armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
          }
        }
      }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        isRunningRef.current = false;
        setIsArmed(false);
        setPermissionDenied(true);
      } else if (event.error === "aborted" || event.error === "audio-capture") {
        isRunningRef.current = false;
      }
    };
    recognition.onend = () => {
      isRunningRef.current = false;
      if (unmounted || !enabledRef.current || isPausedRef.current) {
        setIsArmed(false);
        return;
      }
      const pendingInterim = latestInterimCommandRef.current.trim();
      if (pendingInterim && awaitingFollowUpRef.current) {
        triggerCommandDispatch(pendingInterim);
        return;
      }
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      restartTimerRef.current = window.setTimeout(() => {
        safeStart();
      }, 140);
    };
    safeStart();
    const watchdogInterval = window.setInterval(() => {
      if (!unmounted && enabledRef.current && !isPausedRef.current && !isRunningRef.current) {
        safeStart();
      }
    }, 2800);
    const handleResumeCheck = () => {
      if (!unmounted && enabledRef.current && !isPausedRef.current && !isRunningRef.current) {
        safeStart();
      }
    };
    document.addEventListener("visibilitychange", handleResumeCheck);
    window.addEventListener("focus", handleResumeCheck);
    return () => {
      unmounted = true;
      window.clearInterval(watchdogInterval);
      document.removeEventListener("visibilitychange", handleResumeCheck);
      window.removeEventListener("focus", handleResumeCheck);
      clearTimers();
      try {
        recognition.onend = null;
        recognition.stop();
      } catch {
      }
      isRunningRef.current = false;
    };
  }, [
    enabled,
    isPaused,
    permissionDenied,
    clearTimers,
    triggerCommandDispatch,
    armFollowUpTimeout,
    scheduleInterimSilenceCommit
  ]);
  const suspendImmediately = reactExports.useCallback(() => {
    clearTimers();
    awaitingFollowUpRef.current = false;
    activeConversationSessionRef.current = false;
    latestInterimCommandRef.current = "";
    setIsWakeActivated(false);
    setIsFollowUpMode(false);
    setHeardCommandPreview("");
    if (recognitionRef.current && isRunningRef.current) {
      isRunningRef.current = false;
      try {
        if (typeof recognitionRef.current.abort === "function") {
          recognitionRef.current.abort();
        } else {
          recognitionRef.current.stop();
        }
      } catch {
      }
    }
  }, [clearTimers]);
  return {
    isSupported,
    isArmed,
    isWakeActivated,
    isFollowUpMode,
    permissionDenied,
    heardCommandPreview,
    wakeLockActive,
    activateImmediateListen,
    suspendImmediately
  };
}
const STORAGE_THEME_KEY = "jarvis_theme_v1";
function readSavedTheme() {
  try {
    const val = localStorage.getItem(STORAGE_THEME_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
  }
  return null;
}
function getSystemTheme() {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}
function applyThemeToDocument(theme) {
  if (typeof document === "undefined") return;
  const isDark = theme === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", isDark ? "#191512" : "#F6F2EA");
  }
}
function useTheme() {
  const [manualTheme, setManualTheme] = reactExports.useState(readSavedTheme);
  const [systemTheme, setSystemTheme] = reactExports.useState(getSystemTheme);
  const theme = manualTheme ?? systemTheme;
  const isDark = theme === "dark";
  reactExports.useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);
  reactExports.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);
  const toggleTheme = reactExports.useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setManualTheme(next);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {
    }
  }, [theme]);
  return { theme, isDark, toggleTheme };
}
const JarvisMark = ({ size = 20, className = "" }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
  "svg",
  {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true",
    className,
    children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "8.5", stroke: "currentColor", strokeWidth: "1.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2.75", fill: "#38BDF8" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "path",
        {
          d: "M12 1.75V4.25M12 19.75V22.25",
          stroke: "currentColor",
          strokeWidth: "1.75",
          strokeLinecap: "round"
        }
      )
    ]
  }
);
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];
const EASE_FLUID = [0.22, 1, 0.36, 1];
const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.68
};
const SPRING_GENTLE = {
  type: "spring",
  stiffness: 320,
  damping: 32,
  mass: 0.85
};
const VoiceHub = React.memo(({
  userName = null,
  isListening,
  isProcessing,
  isSpeakingTts = false,
  liveTranscript,
  latestAiMessage,
  hasConversation,
  isOnline,
  suggestions,
  wakeWordEnabled = false,
  wakeWordArmed = false,
  wakeWordSupported = false,
  isWakeActivated = false,
  isFollowUpMode = false,
  wakePreview = "",
  onToggleWakeWord,
  onToggleListening,
  onStopSpeaking,
  onOpenLiveVoice,
  onOpenLiveVision,
  onOpenChat,
  onSelectSuggestion
}) => {
  const [piperState, setPiperState] = reactExports.useState(
    () => getPiperEngineSnapshot()
  );
  reactExports.useEffect(() => {
    return subscribePiperEngine(setPiperState);
  }, []);
  const statusLabel = !isOnline ? "Offline · Cached history ready" : isFollowUpMode ? "Follow-up active · Keep talking naturally" : isWakeActivated ? "Wake word heard · Listening for command" : isListening ? "Listening to your voice" : isSpeakingTts ? "JARVIS is speaking · Tap orb to interrupt" : isProcessing ? "Preparing your response" : piperState.status === "downloading" ? `Caching offline voice (${piperState.progressPercent}%) · Cloud TTS active` : wakeWordEnabled && wakeWordArmed ? "Hands-free active · Say “Hey Jarvis” anytime" : "Ready when you are";
  const activeCaption = liveTranscript || wakePreview;
  const greetingName = (userName == null ? void 0 : userName.trim()) || "Sir";
  const isActivelyHearing = isListening || isWakeActivated;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-full w-full flex flex-col justify-between px-4 sm:px-6 pt-4 pb-4 overflow-y-auto custom-scrollbar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
      wakeWordSupported && onToggleWakeWord && /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0, y: -6 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.34, ease: EASE_OUT_EXPO },
          className: "flex justify-center",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.95 },
              transition: SPRING_SNAPPY,
              onClick: () => {
                haptics.light();
                onToggleWakeWord();
              },
              "aria-pressed": wakeWordEnabled,
              className: `min-h-[40px] px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${isWakeActivated ? "clay-btn-primary text-white" : wakeWordEnabled ? "clay-btn-teal text-white" : "clay-btn-soft text-[#5A5148] dark:text-[#D4C9BC]"}`,
              children: [
                wakeWordEnabled ? /* @__PURE__ */ jsxRuntimeExports.jsx(Radio, { size: 14 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(MicOff, { size: 14 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFollowUpMode ? "Follow-Up Listening" : isWakeActivated ? "Jarvis Awake" : wakeWordEnabled ? "“Hey Jarvis” Active" : "Enable “Hey Jarvis”" })
              ]
            }
          )
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: piperState.status === "downloading" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: -6, scale: 0.96 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: -6, scale: 0.96 },
          transition: { duration: 0.16, ease: EASE_OUT_EXPO },
          className: "w-full max-w-xs rounded-2xl clay-card px-3.5 py-2 space-y-1.5 transform-gpu",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 truncate", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 12, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate", children: [
                  "Caching ",
                  PIPER_VOICE_ID
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono tabular-nums text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: [
                piperState.progressPercent,
                "%"
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full h-1.5 rounded-full bg-[#1F1B18]/10 dark:bg-[#F4EEE6]/12 overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.div,
              {
                initial: { scaleX: 0.03 },
                animate: { scaleX: Math.max(0.03, piperState.progressPercent / 100) },
                transition: { duration: 0.16, ease: "easeOut" },
                className: "w-full h-full rounded-full clay-btn-teal origin-left will-change-transform"
              }
            ) })
          ]
        },
        "voice-bar-piper-progress"
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex flex-col items-center justify-center py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: 6 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.22, ease: EASE_OUT_EXPO },
          className: "text-center mb-7 transform-gpu",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("h1", { className: "font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F1B18] dark:text-[#F4EEE6] [text-wrap:balance]", children: [
              "Good to see you, ",
              greetingName
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-5 mt-1 flex items-center justify-center overflow-hidden relative", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "popLayout", initial: false, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.p,
              {
                initial: { opacity: 0, y: 5 },
                animate: { opacity: 1, y: 0 },
                exit: { opacity: 0, y: -5 },
                transition: { duration: 0.14, ease: EASE_OUT_EXPO },
                className: "text-sm text-[#6B6259] dark:text-[#A89C8E] transform-gpu",
                children: statusLabel
              },
              statusLabel
            ) }) })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          transition: { duration: 0.22, ease: EASE_OUT_EXPO },
          className: "relative flex items-center justify-center transform-gpu",
          children: [
            !isActivelyHearing && !isProcessing && !isSpeakingTts && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                "aria-hidden": "true",
                className: "absolute w-48 h-48 rounded-full border border-[#DC5537]/16 bg-radial from-[#EE7952]/10 to-transparent pointer-events-none orb-ambient-ring"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(AnimatePresence, { children: [
              (isActivelyHearing || isSpeakingTts) && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.div,
                  {
                    "aria-hidden": "true",
                    initial: { scale: 0.92, opacity: 0 },
                    animate: { scale: [0.95, 1.24], opacity: [0.62, 0] },
                    exit: { opacity: 0, scale: 1.04 },
                    transition: { duration: 1.35, repeat: Infinity, ease: EASE_OUT_EXPO },
                    className: `absolute w-48 h-48 rounded-full border-2 pointer-events-none will-change-transform ${isSpeakingTts ? "border-[#317474]/45" : "border-[#DC5537]/45"}`
                  },
                  "ripple-1"
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.div,
                  {
                    "aria-hidden": "true",
                    initial: { scale: 0.92, opacity: 0 },
                    animate: { scale: [0.95, 1.3], opacity: [0.42, 0] },
                    exit: { opacity: 0, scale: 1.04 },
                    transition: { duration: 1.35, delay: 0.45, repeat: Infinity, ease: EASE_OUT_EXPO },
                    className: `absolute w-48 h-48 rounded-full border pointer-events-none will-change-transform ${isSpeakingTts ? "border-[#317474]/30" : "border-[#DC5537]/30"}`
                  },
                  "ripple-2"
                )
              ] }),
              isProcessing && !isActivelyHearing && !isSpeakingTts && /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.div,
                {
                  "aria-hidden": "true",
                  initial: { scale: 0.95, opacity: 0 },
                  animate: { scale: [0.98, 1.1, 0.98], opacity: [0.35, 0.62, 0.35] },
                  exit: { opacity: 0 },
                  transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
                  className: "absolute w-48 h-48 rounded-full border border-[#317474]/40 bg-[#317474]/8 pointer-events-none will-change-transform"
                },
                "processing-halo"
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-44 h-44 rounded-full clay-inset flex items-center justify-center p-4 relative z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.div,
              {
                animate: isActivelyHearing || isSpeakingTts ? { scale: [1, 1.045, 1] } : isProcessing ? { scale: [1, 1.024, 1] } : { scale: 1 },
                transition: isActivelyHearing || isSpeakingTts || isProcessing ? {
                  duration: isActivelyHearing || isSpeakingTts ? 0.95 : 1.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                } : SPRING_GENTLE,
                className: "w-full h-full rounded-full flex items-center justify-center will-change-transform",
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.button,
                  {
                    type: "button",
                    whileHover: { scale: 1.02 },
                    whileTap: { scale: 0.94 },
                    transition: SPRING_SNAPPY,
                    onClick: () => {
                      haptics.medium();
                      if (isSpeakingTts && onStopSpeaking) {
                        onStopSpeaking();
                      }
                      onToggleListening();
                    },
                    "aria-label": isListening ? "Stop listening" : isSpeakingTts ? "Interrupt and speak" : "Tap to speak",
                    className: `w-32 h-32 rounded-full flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95336] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F2EA] dark:focus-visible:ring-offset-[#191512] ${isActivelyHearing ? "clay-btn-danger clay-orb" : isProcessing || isSpeakingTts ? "clay-btn-teal clay-orb-teal" : "clay-btn-primary clay-orb"}`,
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "popLayout", initial: false, children: isActivelyHearing || isSpeakingTts ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        motion.div,
                        {
                          initial: { opacity: 0, scale: 0.88 },
                          animate: { opacity: 1, scale: 1 },
                          exit: { opacity: 0, scale: 0.88 },
                          transition: { duration: 0.12, ease: EASE_OUT_EXPO },
                          className: "flex items-center gap-1.5 h-7",
                          children: [0, 1, 2, 3, 4].map((bar) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.span,
                            {
                              animate: { scaleY: [0.32, 1, 0.32] },
                              transition: {
                                duration: 0.52,
                                repeat: Infinity,
                                delay: bar * 0.06,
                                ease: "easeInOut"
                              },
                              className: "w-1.5 h-6 bg-[#FFFDF9] rounded-full origin-center will-change-transform"
                            },
                            bar
                          ))
                        },
                        "bars"
                      ) : isProcessing ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        motion.div,
                        {
                          initial: { opacity: 0, scale: 0.88 },
                          animate: { opacity: 1, scale: 1 },
                          exit: { opacity: 0, scale: 0.88 },
                          transition: { duration: 0.12, ease: EASE_OUT_EXPO },
                          className: "flex items-center gap-1.5 h-7",
                          children: [0, 1, 2].map((dot) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.span,
                            {
                              animate: { y: [0, -4, 0], opacity: [0.45, 1, 0.45] },
                              transition: {
                                duration: 0.64,
                                repeat: Infinity,
                                delay: dot * 0.11,
                                ease: "easeInOut"
                              },
                              className: "w-2 h-2 rounded-full bg-[#FFFDF9] will-change-transform"
                            },
                            dot
                          ))
                        },
                        "thinking"
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                        motion.span,
                        {
                          initial: { opacity: 0, scale: 0.88 },
                          animate: { opacity: 1, scale: 1 },
                          exit: { opacity: 0, scale: 0.88 },
                          transition: { duration: 0.12, ease: EASE_OUT_EXPO },
                          className: "flex items-center justify-center h-7",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { size: 30, strokeWidth: 1.9 })
                        },
                        "mic"
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 text-xs font-semibold tracking-tight text-white/95", children: isFollowUpMode ? "Keep Talking" : isWakeActivated ? "Go Ahead" : isListening ? "Listening" : isSpeakingTts ? "Speaking" : isProcessing ? "Thinking" : "Tap to Speak" })
                    ]
                  }
                )
              }
            ) })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-w-md mt-7 min-h-[64px] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "popLayout", initial: false, children: activeCaption ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0, y: 6, scale: 0.985 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: -4, scale: 0.985 },
          transition: { duration: 0.15, ease: EASE_OUT_EXPO },
          className: "w-full rounded-2xl clay-card px-4 py-3 text-center transform-gpu",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6] leading-relaxed", children: [
            "“",
            activeCaption,
            "”"
          ] })
        },
        "caption-card"
      ) : hasConversation && latestAiMessage ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.button,
        {
          type: "button",
          initial: { opacity: 0, y: 6, scale: 0.985 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: -4, scale: 0.985 },
          whileTap: { scale: 0.98 },
          transition: { duration: 0.15, ease: EASE_OUT_EXPO },
          onClick: () => {
            haptics.light();
            onOpenChat();
          },
          className: "w-full text-left rounded-2xl clay-btn-soft px-4 py-3 flex items-center gap-3 transform-gpu",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#2C6769] dark:text-[#63BEB9]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 16 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E]", children: "Latest reply · Swipe left for chat" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6] truncate mt-0.5", children: latestAiMessage })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 17, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
          ]
        },
        "latest-reply"
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.p,
        {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
          transition: { duration: 0.14 },
          className: "text-xs text-[#7D7369] dark:text-[#9A8E80] text-center",
          children: "Swipe left for keyboard chat, or launch a live session below"
        },
        "idle-hint"
      ) }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.22, ease: EASE_OUT_EXPO },
        className: "w-full max-w-md mx-auto space-y-3.5 pt-2 transform-gpu",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.965 },
                transition: SPRING_SNAPPY,
                onClick: () => {
                  haptics.medium();
                  onOpenLiveVoice();
                },
                className: "min-h-[62px] px-4 py-3 rounded-2xl clay-btn-teal flex items-center gap-3 text-left",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { size: 17, strokeWidth: 2 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold truncate text-white", children: "Voice Call" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-white/80 truncate", children: "Live audio" })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.965 },
                transition: SPRING_SNAPPY,
                onClick: () => {
                  haptics.medium();
                  onOpenLiveVision();
                },
                className: "min-h-[62px] px-4 py-3 rounded-2xl clay-btn-soft flex items-center gap-3 text-left",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 17, strokeWidth: 2 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold truncate text-[#1F1B18] dark:text-[#F4EEE6]", children: "Live Camera" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Visual assist" })
                  ] })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden", children: suggestions.map((item, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.99 },
              transition: SPRING_SNAPPY,
              onClick: () => {
                haptics.light();
                onSelectSuggestion(item.prompt);
              },
              className: "group w-full min-h-[48px] px-4 py-3 hover:bg-[#1F1B18]/[0.03] active:bg-[#1F1B18]/[0.06] dark:hover:bg-[#F4EEE6]/[0.05] dark:active:bg-[#F4EEE6]/[0.08] flex items-center justify-between gap-3 text-left transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-[#2A2420] dark:text-[#EAE2D7] truncate", children: item.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ChevronRight,
                  {
                    size: 15,
                    className: "text-[#8A8075] dark:text-[#8E8275] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  }
                )
              ]
            },
            idx
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                onOpenChat();
              },
              className: "lg:hidden w-full min-h-[44px] rounded-xl px-3 flex items-center justify-between text-xs font-medium text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6] transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { size: 15 }),
                  "Open full conversation"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 15 })
              ]
            }
          )
        ]
      }
    )
  ] });
});
VoiceHub.displayName = "VoiceHub";
function extractTextFromNode(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join("");
  if (React.isValidElement(node)) {
    return extractTextFromNode(node.props.children);
  }
  return "";
}
const CodeBlockPre = ({ children, ...props }) => {
  const [copied, setCopied] = reactExports.useState(false);
  const handleCopy = () => {
    const raw = extractTextFromNode(children).trim();
    if (!raw || !navigator.clipboard) return;
    navigator.clipboard.writeText(raw).then(() => {
      haptics.light();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch(() => {
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative group my-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: handleCopy,
        "aria-label": "Copy code",
        className: "absolute top-2.5 right-2.5 min-h-[30px] px-2.5 rounded-lg clay-btn-soft text-[11px] font-medium text-[#5A5148] dark:text-[#C9BEB0] flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity",
        children: [
          copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12, className: "text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? "Copied" : "Copy" })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "pre",
      {
        ...props,
        className: "clay-inset rounded-2xl p-4 pr-20 overflow-x-auto text-[13px] leading-relaxed font-mono text-[#2A2420] dark:text-[#EAE2D7]",
        children
      }
    )
  ] });
};
const REMARK_PLUGINS = [remarkGfm];
const REHYPE_PLUGINS = [rehypeHighlight];
const MARKDOWN_COMPONENTS = { pre: CodeBlockPre };
const RateLimitCooldownCard = React.memo(
  ({ message, retryReadyAt, disabled, onRetry }) => {
    const [secondsLeft, setSecondsLeft] = reactExports.useState(
      () => retryReadyAt ? Math.max(0, Math.ceil((retryReadyAt - Date.now()) / 1e3)) : 0
    );
    reactExports.useEffect(() => {
      if (!retryReadyAt) return;
      let timer = null;
      const update = () => {
        const next = Math.max(0, Math.ceil((retryReadyAt - Date.now()) / 1e3));
        setSecondsLeft(next);
        if (next <= 0 && timer !== null) {
          window.clearInterval(timer);
          timer = null;
        }
      };
      update();
      if (retryReadyAt > Date.now()) {
        timer = window.setInterval(update, 1e3);
      }
      return () => {
        if (timer !== null) window.clearInterval(timer);
      };
    }, [retryReadyAt]);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-8 h-8 rounded-xl bg-[#F4E6D4] dark:bg-[#3F2E1E] text-[#9A5524] dark:text-[#F0B46B] flex items-center justify-center shrink-0 mt-0.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#6F3A16] dark:text-[#F5C58A]", children: "API cooldown in progress" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B5A4C] dark:text-[#D1C0AE] mt-0.5 leading-relaxed", children: message || "Gemini rate limit reached briefly. Wait a moment and retry cleanly." })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 pt-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-mono tabular-nums font-semibold text-[#8A5A32] dark:text-[#E5B076]", children: secondsLeft > 0 ? `Suggested wait: ${secondsLeft}s` : "Ready to retry now" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            disabled,
            onClick: () => {
              haptics.medium();
              onRetry();
            },
            className: "min-h-[36px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 13 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Retry" })
            ]
          }
        )
      ] })
    ] });
  }
);
RateLimitCooldownCard.displayName = "RateLimitCooldownCard";
const ChatMessageItem = React.memo(
  ({
    msg,
    isActivePending,
    isEditing,
    isProcessing,
    isSpeakingThis,
    canSpeak,
    onStartEdit,
    onCancelEdit,
    onCommitEdit,
    onRetryAi,
    onToggleSpeak,
    onConfirmAutomation,
    onCancelAutomation,
    onOpenSettings,
    onOpenContacts
  }) => {
    const [copied, setCopied] = reactExports.useState(false);
    const [editDraft, setEditDraft] = reactExports.useState(msg.text);
    const editTextareaRef = reactExports.useRef(null);
    reactExports.useEffect(() => {
      if (isEditing) {
        setEditDraft(msg.text);
        if (editTextareaRef.current) {
          const el = editTextareaRef.current;
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
          el.style.height = "auto";
          el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
        }
      }
    }, [isEditing, msg.text]);
    const safeSources = reactExports.useMemo(
      () => (msg.groundingUrls || []).filter((u) => {
        try {
          const parsed = new URL(u.uri);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      }),
      [msg.groundingUrls]
    );
    const msgAttachments = msg.attachments || [];
    const handleCopyReply = () => {
      if (!msg.text.trim() || !navigator.clipboard) return;
      navigator.clipboard.writeText(msg.text).then(() => {
        haptics.light();
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }).catch(() => {
      });
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `flex w-full chat-msg-contain ${msg.role === "user" ? "justify-end" : msg.role === "system" ? "justify-center" : "justify-start"}`,
        children: msg.role === "system" ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] dark:text-[#D4C9BC] flex items-center gap-2 max-w-md text-center", children: [
          msg.isError && /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 14, className: "text-[#C94B30] dark:text-[#F07A5B] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: msg.text })
        ] }) : msg.role === "user" ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-[88%] sm:max-w-[76%] flex flex-col items-end space-y-1.5", children: [
          msgAttachments.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap justify-end gap-2 w-full", children: msgAttachments.map(
            (att) => att.kind === "image" ? att.previewUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: att.previewUrl,
                alt: att.name || "Attached photo",
                loading: "lazy",
                decoding: "async",
                className: "max-w-[240px] max-h-[200px] w-auto h-auto object-cover rounded-2xl clay-card p-1"
              },
              att.id
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "px-3 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] dark:text-[#D4C9BC] flex items-center gap-2",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 13, className: "text-[#C94B30] dark:text-[#F07A5B]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[160px]", children: att.name })
                ]
              },
              att.id
            ) : att.previewUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-2xl clay-card p-1.5 max-w-[280px] w-full overflow-hidden",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "video",
                    {
                      src: att.previewUrl,
                      controls: true,
                      playsInline: true,
                      preload: "metadata",
                      className: "w-full max-h-[210px] rounded-xl bg-[#181512]"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-1.5 pt-1 flex items-center justify-between gap-2 text-[10px] text-[#6B6259] dark:text-[#A89C8E]", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: att.name }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono shrink-0", children: formatFileSize(att.sizeBytes) })
                  ] })
                ]
              },
              att.id
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "px-3 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] dark:text-[#D4C9BC] flex items-center gap-2",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 13, className: "text-[#2C6769] dark:text-[#63BEB9]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[160px]", children: att.name }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-mono text-[#7C7166] dark:text-[#9A8E80]", children: formatFileSize(att.sizeBytes) })
                ]
              },
              att.id
            )
          ) }),
          msgAttachments.length === 0 && msg.imagePreview && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: `data:image/jpeg;base64,${msg.imagePreview}`,
              alt: "Captured frame",
              loading: "lazy",
              decoding: "async",
              className: "w-48 h-36 object-cover rounded-2xl clay-card p-1 ml-auto"
            }
          ),
          isEditing ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full min-w-[240px] sm:min-w-[320px] rounded-3xl rounded-tr-md clay-card p-3 space-y-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "textarea",
              {
                ref: editTextareaRef,
                value: editDraft,
                onChange: (e) => {
                  setEditDraft(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
                },
                onKeyDown: (e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    onCancelEdit();
                  } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    onCommitEdit(msg, editDraft);
                  }
                },
                rows: 2,
                "aria-label": "Edit message",
                className: "w-full rounded-2xl clay-inset px-3.5 py-2.5 text-[15px] text-[#1F1B18] dark:text-[#F4EEE6] outline-none resize-none leading-relaxed custom-scrollbar"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: onCancelEdit,
                  className: "min-h-[34px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148] dark:text-[#C9BEB0]",
                  children: "Cancel"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => onCommitEdit(msg, editDraft),
                  disabled: !editDraft.trim() && msgAttachments.length === 0 && !msg.imagePreview,
                  className: "min-h-[34px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold disabled:opacity-45",
                  children: "Save & Send"
                }
              )
            ] })
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "clay-btn-primary rounded-3xl rounded-tr-md px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap shadow-md", children: msg.text }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-end pr-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => onStartEdit(msg),
                "aria-label": "Edit message",
                className: "min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#1F1B18] hover:bg-[#1F1B18]/[0.05] dark:text-[#A5988A] dark:hover:text-[#F4EEE6] dark:hover:bg-[#F4EEE6]/[0.07] flex items-center gap-1 transition-colors",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 11 }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Edit" })
                ]
              }
            ) })
          ] })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3 max-w-[94%] sm:max-w-[85%] items-start", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-8 h-8 rounded-xl clay-card flex items-center justify-center shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(JarvisMark, { size: 15 }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: `rounded-3xl rounded-tl-md px-4 py-3.5 text-[15px] leading-relaxed ${msg.isRateLimited ? "bg-[#FCF5EC] dark:bg-[#2E2318] border border-[#E7CCA8] dark:border-[#5C442B] text-[#4E3622] dark:text-[#F4DFC4] shadow-sm" : msg.isError ? "bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5A497] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8] shadow-sm" : "clay-card text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                children: [
                  isActivePending ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "flex items-center gap-1.5 py-1.5 px-1",
                      "aria-label": "JARVIS is typing",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-2 h-2 rounded-full bg-[#DC5537] dark:bg-[#F07A5B] animate-bounce [animation-delay:0ms]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-2 h-2 rounded-full bg-[#DC5537] dark:bg-[#F07A5B] animate-bounce [animation-delay:140ms]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-2 h-2 rounded-full bg-[#DC5537] dark:bg-[#F07A5B] animate-bounce [animation-delay:280ms]" })
                      ]
                    }
                  ) : msg.isRateLimited ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                    RateLimitCooldownCard,
                    {
                      message: msg.text,
                      retryReadyAt: msg.retryReadyAt,
                      disabled: isProcessing,
                      onRetry: () => onRetryAi(msg.id)
                    }
                  ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "prose prose-stone dark:prose-invert prose-sm sm:prose-base max-w-none prose-p:leading-relaxed prose-p:text-[#241F1B] dark:prose-p:text-[#EAE2D7] prose-headings:font-display prose-headings:text-[#1F1B18] dark:prose-headings:text-[#F4EEE6] prose-strong:text-[#1F1B18] dark:prose-strong:text-[#F4EEE6] prose-code:text-[#B94128] dark:prose-code:text-[#F2967A] prose-code:bg-[#EDE6DA] dark:prose-code:bg-[#13100E] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:before:content-none prose-code:after:content-none prose-a:text-[#2C6769] dark:prose-a:text-[#63BEB9] prose-a:font-medium", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Markdown,
                    {
                      remarkPlugins: REMARK_PLUGINS,
                      rehypePlugins: REHYPE_PLUGINS,
                      components: MARKDOWN_COMPONENTS,
                      children: msg.text
                    }
                  ) }),
                  safeSources.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3.5 pt-3 border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.1]", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E] mb-2 flex items-center gap-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 12 }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Sources" })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: safeSources.map((url, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "a",
                      {
                        href: url.uri,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "inline-flex items-center px-3 py-1.5 rounded-xl clay-btn-soft text-xs font-medium text-[#2C6769] dark:text-[#63BEB9] max-w-full",
                        title: url.title,
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[220px]", children: url.title || url.uri })
                      },
                      idx
                    )) })
                  ] }),
                  msg.automationLogs && msg.automationLogs.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3.5 pt-3 border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.1] space-y-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E] flex items-center gap-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 12, className: "text-[#C94B30] dark:text-[#F07A5B]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Automation Log" })
                    ] }),
                    msg.automationLogs.map((log) => {
                      var _a, _b;
                      const tierLabel = log.tier === "pc_bridge" ? "PC Bridge" : log.tier === "android" ? "Android OS" : "Web Action";
                      const statusLabel = log.status === "success" ? "Completed" : log.status === "running" ? "Running" : log.status === "pending_confirm" ? "Confirmation Required" : log.status === "cancelled" ? "Cancelled" : "Action Needed";
                      const actionType = (_a = log.launchAction) == null ? void 0 : _a.actionType;
                      const isInAppAction = actionType === "open_settings" || actionType === "open_contacts";
                      const isNativeUriAction = Boolean(log.launchAction) && !isInAppAction && log.status === "success" && isSafeNativeLaunchUri((_b = log.launchAction) == null ? void 0 : _b.uri);
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "rounded-2xl clay-surface-soft px-3.5 py-2.5 space-y-2",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] font-medium", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: tierLabel }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: " · " }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono", children: log.action }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: " · " }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: log.status === "success" ? "text-[#2C6E63] dark:text-[#63BEB9] font-semibold" : log.status === "error" ? "text-[#B93232] dark:text-[#F27D76] font-semibold" : log.status === "pending_confirm" ? "text-[#B94B2A] dark:text-[#F07A5B] font-semibold" : "text-[#6B6259] dark:text-[#A89C8E]",
                                      children: statusLabel
                                    }
                                  )
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#1F1B18] dark:text-[#F4EEE6] mt-0.5 leading-relaxed", children: log.summary })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 mt-0.5", children: log.status === "success" ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "text-[#2C6E63] dark:text-[#63BEB9]" }) : log.status === "running" ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] animate-spin" }) : log.status === "pending_confirm" ? /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { size: 15, className: "text-[#C94B30] dark:text-[#F07A5B]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { size: 15, className: "text-[#B93232] dark:text-[#F27D76]" }) })
                            ] }),
                            log.launchAction && isInAppAction && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                type: "button",
                                onClick: () => {
                                  haptics.medium();
                                  if (actionType === "open_settings") onOpenSettings();
                                  else if (actionType === "open_contacts") onOpenContacts == null ? void 0 : onOpenContacts();
                                },
                                className: `inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-transform active:scale-[0.98] ${log.launchAction.requiresTap ? "clay-btn-teal" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                                children: [
                                  actionType === "open_settings" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 13, className: "shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 13, className: "shrink-0" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: log.launchAction.label })
                                ]
                              }
                            ) }),
                            log.launchAction && isNativeUriAction && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "a",
                              {
                                href: log.launchAction.uri,
                                onClick: () => haptics.medium(),
                                className: `inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-transform active:scale-[0.98] ${log.launchAction.requiresTap ? "clay-btn-teal" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 13, className: "shrink-0" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: log.launchAction.label })
                                ]
                              }
                            ) }),
                            log.status === "pending_confirm" && onConfirmAutomation && onCancelAutomation && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 pt-0.5", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "button",
                                {
                                  type: "button",
                                  onClick: () => {
                                    haptics.medium();
                                    onConfirmAutomation(msg.id, log);
                                  },
                                  className: "min-h-[38px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold",
                                  children: "Confirm & Run"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "button",
                                {
                                  type: "button",
                                  onClick: () => {
                                    haptics.light();
                                    onCancelAutomation(msg.id, log.id);
                                  },
                                  className: "min-h-[38px] px-3.5 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148] dark:text-[#C9BEB0]",
                                  children: "Cancel"
                                }
                              )
                            ] })
                          ]
                        },
                        log.id
                      );
                    })
                  ] })
                ]
              }
            ),
            !isActivePending && !msg.isRateLimited && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 pl-1", children: [
              !msg.isError && msg.text.trim() && canSpeak && onToggleSpeak && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    onToggleSpeak(msg);
                  },
                  "aria-label": isSpeakingThis ? "Stop reading reply" : "Listen to reply",
                  className: `min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1 transition-colors ${isSpeakingThis ? "bg-[#2C6769]/12 dark:bg-[#63BEB9]/18 text-[#2C6769] dark:text-[#63BEB9] font-semibold" : "text-[#73685E] hover:text-[#2C6769] hover:bg-[#2C6769]/[0.07] dark:text-[#A5988A] dark:hover:text-[#63BEB9] dark:hover:bg-[#63BEB9]/[0.12]"}`,
                  children: isSpeakingThis ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Square, { size: 10, fill: "currentColor" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Stop" })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 12 }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Listen" })
                  ] })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  disabled: isProcessing,
                  onClick: () => {
                    haptics.light();
                    onRetryAi(msg.id);
                  },
                  "aria-label": "Retry response",
                  className: "min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#C94B30] hover:bg-[#C94B30]/[0.07] dark:text-[#A5988A] dark:hover:text-[#F07A5B] dark:hover:bg-[#F07A5B]/[0.12] flex items-center gap-1 transition-colors disabled:opacity-40",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 11 }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Retry" })
                  ]
                }
              ),
              !msg.isError && msg.text.trim() && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: handleCopyReply,
                  "aria-label": "Copy response",
                  className: "min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#1F1B18] hover:bg-[#1F1B18]/[0.05] dark:text-[#A5988A] dark:hover:text-[#F4EEE6] dark:hover:bg-[#F4EEE6]/[0.07] flex items-center gap-1 transition-colors",
                  children: [
                    copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 11, className: "text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 11 }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? "Copied" : "Copy" })
                  ]
                }
              )
            ] })
          ] })
        ] })
      }
    );
  }
);
ChatMessageItem.displayName = "ChatMessageItem";
const ChatComposer = React.memo(
  ({
    attachments,
    attachmentNotice,
    isPreparingMedia,
    isListening,
    liveTranscript = "",
    isProcessing,
    isOnline,
    onSend,
    onStopGeneration,
    onToggleListening,
    onOpenCamera,
    onSelectMediaFiles,
    onRemoveAttachment,
    onDismissAttachmentNotice,
    onOpenSettings
  }) => {
    const [draft, setDraft] = reactExports.useState("");
    const textareaRef = reactExports.useRef(null);
    const fileInputRef = reactExports.useRef(null);
    const hasSendablePayload = Boolean(draft.trim() || attachments.length > 0);
    const handleSubmit = () => {
      if (!hasSendablePayload || isPreparingMedia || isProcessing) return;
      const toSend = draft;
      setDraft("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      onSend(toSend);
    };
    const handleFileInputChange = (e) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        onSelectMediaFiles(files);
      }
      e.target.value = "";
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "shrink-0 px-3 sm:px-6 pt-2.5 pb-3 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09] bg-[#F6F2EA] dark:bg-[#191512] space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: attachmentNotice && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: 6 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: 4 },
          transition: { duration: 0.16, ease: EASE_OUT_EXPO },
          className: "rounded-2xl bg-[#FCF5EC] dark:bg-[#2E2318] border border-[#E7CCA8] dark:border-[#5C442B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#5D3C1D] dark:text-[#F4DFC4]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "text-[#C94B30] dark:text-[#F07A5B] shrink-0 mt-0.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "leading-relaxed", children: attachmentNotice.message }),
              attachmentNotice.showSettingsCta && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    onOpenSettings();
                  },
                  className: "min-h-[30px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] inline-flex items-center gap-1.5",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 12 }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open Settings" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  onDismissAttachmentNotice();
                },
                "aria-label": "Dismiss notice",
                className: "p-1 rounded-lg text-[#7A634C] hover:text-[#1F1B18] dark:text-[#D1C0AE] dark:hover:text-[#F4EEE6]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14 })
              }
            )
          ]
        }
      ) }),
      (attachments.length > 0 || isPreparingMedia) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 overflow-x-auto pt-1.5 pb-0.5 custom-scrollbar", children: [
        attachments.map((att) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative shrink-0", children: [
          att.kind === "image" ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-16 h-16 rounded-2xl clay-card p-1 overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: att.previewUrl,
              alt: att.name,
              className: "w-full h-full object-cover rounded-xl"
            }
          ) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-24 h-16 rounded-2xl clay-card p-1 overflow-hidden relative bg-[#1C1917]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "video",
              {
                src: att.previewUrl,
                muted: true,
                playsInline: true,
                preload: "metadata",
                className: "w-full h-full object-cover rounded-xl"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-x-1.5 bottom-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-[9px] font-mono text-white flex items-center justify-between gap-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 9, className: "shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: formatFileSize(att.sizeBytes) })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                onRemoveAttachment(att.id);
              },
              "aria-label": `Remove ${att.name}`,
              className: "absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center shadow-sm",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 12 })
            }
          )
        ] }, att.id)),
        isPreparingMedia && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3 py-2 rounded-2xl clay-surface-soft text-xs font-medium text-[#5E544B] dark:text-[#D4C9BC] flex items-center gap-1.5 shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Preparing media..." })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          ref: fileInputRef,
          type: "file",
          accept: "image/*,video/*",
          multiple: true,
          onChange: handleFileInputChange,
          className: "hidden",
          "aria-hidden": "true"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-end gap-1.5 sm:gap-2 rounded-3xl clay-inset p-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              var _a;
              haptics.light();
              (_a = fileInputRef.current) == null ? void 0 : _a.click();
            },
            disabled: isPreparingMedia,
            "aria-label": "Attach photo or video",
            title: "Attach photo or video",
            className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#C94B30] dark:text-[#C9BEB0] dark:hover:text-[#F07A5B] shrink-0 disabled:opacity-50",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Paperclip, { size: 18 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              onOpenCamera();
            },
            "aria-label": "Open live camera",
            className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#C94B30] dark:text-[#C9BEB0] dark:hover:text-[#F07A5B] shrink-0",
            title: "Live Camera",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 19 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "textarea",
          {
            ref: textareaRef,
            value: isListening && liveTranscript ? liveTranscript : draft,
            onChange: (e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 112)}px`;
            },
            onKeyDown: (e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit();
              }
            },
            placeholder: !isOnline ? "Offline — connect to chat" : isListening ? "Listening..." : "Message JARVIS...",
            className: "flex-1 bg-transparent border-none outline-none text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] font-sans text-[16px] px-2 py-2.5 resize-none min-h-[44px] max-h-[112px] overflow-y-auto leading-snug custom-scrollbar",
            rows: 1,
            disabled: isListening
          }
        ),
        isProcessing ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              onStopGeneration();
            },
            "aria-label": "Stop generating",
            className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center shrink-0 active:scale-95 transition-transform",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Square, { size: 15, fill: "currentColor" })
          }
        ) : hasSendablePayload ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleSubmit,
            disabled: isPreparingMedia,
            "aria-label": "Send message",
            className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-primary flex items-center justify-center shrink-0 disabled:opacity-50 active:scale-95 transition-transform",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { size: 18 })
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onToggleListening,
            "aria-label": isListening ? "Stop voice input" : "Voice dictation",
            className: `min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center shrink-0 active:scale-95 transition-transform ${isListening ? "clay-btn-danger" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { size: 19 })
          }
        )
      ] })
    ] });
  }
);
ChatComposer.displayName = "ChatComposer";
const ChatWorkspace = React.memo(
  ({
    messages,
    attachments,
    attachmentNotice,
    isPreparingMedia,
    isListening,
    liveTranscript = "",
    isProcessing,
    isSpeakingTts = false,
    speakingMessageId = null,
    activeToolLabel,
    isOnline,
    onSend,
    onStopGeneration,
    onToggleListening,
    onToggleSpeakMessage,
    onClearChat,
    onOpenCamera,
    onSelectMediaFiles,
    onRemoveAttachment,
    onDismissAttachmentNotice,
    onOpenSettings,
    onOpenContacts,
    onEditUserMessage,
    onRetryAiMessage,
    onConfirmAutomation,
    onCancelAutomation
  }) => {
    const scrollContainerRef = reactExports.useRef(null);
    const endRef = reactExports.useRef(null);
    const shouldAutoScrollRef = reactExports.useRef(true);
    const scrollRafRef = reactExports.useRef(null);
    const [showScrollBottom, setShowScrollBottom] = reactExports.useState(false);
    const [editingMessageId, setEditingMessageId] = reactExports.useState(null);
    const handleScroll = reactExports.useCallback(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      const isNearBottom = distanceFromBottom < 96;
      shouldAutoScrollRef.current = isNearBottom;
      setShowScrollBottom((prev) => {
        const next = !isNearBottom && messages.length > 2;
        return prev === next ? prev : next;
      });
    }, [messages.length]);
    reactExports.useEffect(() => {
      if (!shouldAutoScrollRef.current) return;
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        const el = scrollContainerRef.current;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      });
      return () => {
        if (scrollRafRef.current !== null) {
          cancelAnimationFrame(scrollRafRef.current);
          scrollRafRef.current = null;
        }
      };
    }, [messages, isProcessing]);
    const scrollToBottom = reactExports.useCallback(() => {
      var _a;
      haptics.light();
      shouldAutoScrollRef.current = true;
      setShowScrollBottom(false);
      (_a = endRef.current) == null ? void 0 : _a.scrollIntoView({ behavior: "smooth" });
    }, []);
    const handleComposerSend = reactExports.useCallback(
      (text) => {
        shouldAutoScrollRef.current = true;
        setEditingMessageId(null);
        onSend(text);
      },
      [onSend]
    );
    const handleStartEdit = reactExports.useCallback((msg) => {
      haptics.light();
      setEditingMessageId(msg.id);
    }, []);
    const handleCancelEdit = reactExports.useCallback(() => {
      haptics.light();
      setEditingMessageId(null);
    }, []);
    const handleCommitEdit = reactExports.useCallback(
      (msg, draftText) => {
        const trimmed = draftText.trim();
        const hasMedia = Boolean(msg.attachments && msg.attachments.length > 0 || msg.imagePreview);
        if (!trimmed && !hasMedia) return;
        haptics.medium();
        setEditingMessageId(null);
        shouldAutoScrollRef.current = true;
        onEditUserMessage(msg.id, trimmed || msg.text);
      },
      [onEditUserMessage]
    );
    const handleRetryAi = reactExports.useCallback(
      (aiId) => {
        setEditingMessageId(null);
        onRetryAiMessage(aiId);
      },
      [onRetryAiMessage]
    );
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-full w-full flex flex-col min-h-0 relative", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "shrink-0 px-4 sm:px-6 h-11 border-b border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09] flex items-center justify-between bg-[#F6F2EA] dark:bg-[#191512]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Conversation" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono tabular-nums text-[11px]", children: messages.length })
        ] }),
        messages.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setEditingMessageId(null);
              onClearChat();
            },
            className: "min-h-[34px] px-2.5 rounded-xl text-xs font-medium text-[#6B6259] hover:text-[#B93232] hover:bg-[#C93B3B]/10 dark:text-[#A89C8E] dark:hover:text-[#F27D76] dark:hover:bg-[#F27D76]/14 flex items-center gap-1.5 transition",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: scrollContainerRef,
          onScroll: handleScroll,
          className: "flex-1 overflow-y-auto px-3 sm:px-6 py-5 space-y-5 custom-scrollbar",
          children: [
            messages.length === 0 && !isProcessing ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-full flex flex-col items-center justify-center text-center px-6 py-10", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-14 h-14 rounded-2xl clay-card flex items-center justify-center mb-4 text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { size: 22 }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Start a conversation" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] max-w-xs mt-1.5 leading-relaxed", children: "Ask anything in Hinglish or English, attach photos or videos, or swipe right to use Voice Hub." })
            ] }) : messages.map((msg, msgIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              ChatMessageItem,
              {
                msg,
                isActivePending: msg.role === "ai" && !msg.text && isProcessing && msgIdx === messages.length - 1,
                isEditing: msg.role === "user" && editingMessageId === msg.id,
                isProcessing,
                isSpeakingThis: Boolean(isSpeakingTts && speakingMessageId === msg.id),
                canSpeak: Boolean(onToggleSpeakMessage),
                onStartEdit: handleStartEdit,
                onCancelEdit: handleCancelEdit,
                onCommitEdit: handleCommitEdit,
                onRetryAi: handleRetryAi,
                onToggleSpeak: onToggleSpeakMessage,
                onConfirmAutomation,
                onCancelAutomation,
                onOpenSettings,
                onOpenContacts
              },
              msg.id
            )),
            isProcessing && activeToolLabel && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 pl-11 text-xs font-medium text-[#2C6769] dark:text-[#63BEB9]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: activeToolLabel })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref: endRef })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showScrollBottom && /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.button,
        {
          type: "button",
          initial: { opacity: 0, y: 10, scale: 0.9 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 10, scale: 0.9 },
          whileTap: { scale: 0.92 },
          transition: SPRING_SNAPPY,
          onClick: scrollToBottom,
          "aria-label": "Scroll to latest message",
          className: "absolute right-4 sm:right-6 bottom-24 z-20 min-h-[40px] min-w-[40px] rounded-full clay-btn-soft flex items-center justify-center text-[#1F1B18] dark:text-[#F4EEE6]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowDown, { size: 17 })
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ChatComposer,
        {
          attachments,
          attachmentNotice,
          isPreparingMedia,
          isListening,
          liveTranscript,
          isProcessing,
          isOnline,
          onSend: handleComposerSend,
          onStopGeneration,
          onToggleListening,
          onOpenCamera,
          onSelectMediaFiles,
          onRemoveAttachment,
          onDismissAttachmentNotice,
          onOpenSettings
        }
      )
    ] });
  }
);
ChatWorkspace.displayName = "ChatWorkspace";
function formatRemainingCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1e3));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor(totalSec % 3600 / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
const ActiveTimersBar = React.memo(
  ({ timers, onMarkCompleted, onDismiss }) => {
    const [nowTick, setNowTick] = reactExports.useState(() => Date.now());
    reactExports.useEffect(() => {
      if (timers.length === 0) return;
      const interval = window.setInterval(() => {
        const now = Date.now();
        setNowTick(now);
        const newlyDone = timers.filter((t) => !t.completed && t.endsAt <= now).map((t) => t.id);
        if (newlyDone.length > 0) {
          haptics.success();
          playTimerAlarmChime();
          onMarkCompleted(newlyDone);
        }
      }, 1e3);
      return () => window.clearInterval(interval);
    }, [timers, onMarkCompleted]);
    return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: timers.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: -6 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.18, ease: EASE_OUT_EXPO },
        className: "shrink-0 overflow-hidden bg-[#F6F2EA] dark:bg-[#191512] border-b border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09]",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-3 sm:px-6 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-w-7xl mx-auto flex flex-wrap items-center gap-2", children: timers.map((t) => {
          const remaining = t.endsAt - nowTick;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: `rounded-2xl px-3 py-1.5 flex items-center gap-2 text-xs font-medium ${t.completed ? "clay-btn-primary text-white" : "clay-card text-[#1F1B18] dark:text-[#F4EEE6]"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Timer, { size: 13 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[140px]", children: t.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono tabular-nums font-semibold", children: t.completed ? "Done!" : formatRemainingCountdown(remaining) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.light();
                      onDismiss(t.id);
                    },
                    "aria-label": `Dismiss ${t.label}`,
                    className: "ml-0.5 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/12",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 12 })
                  }
                )
              ]
            },
            t.id
          );
        }) }) })
      }
    ) });
  }
);
ActiveTimersBar.displayName = "ActiveTimersBar";
const SHEET_EASE = [0.22, 1, 0.36, 1];
const MobileBottomSheet = React.memo(
  ({
    isOpen,
    onClose,
    title,
    subtitle,
    headerAction,
    footer,
    children,
    maxHeightClass = "max-h-[86dvh]",
    variant = "sheet",
    originRect = null
  }) => {
    const dragControls = useDragControls();
    const prefersReduced = useReducedMotion();
    reactExports.useEffect(() => {
      if (!isOpen) return;
      const onKeyDown = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          haptics.light();
          onClose();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose]);
    const handleDragEnd = (_, info) => {
      if (info.offset.y > 90 || info.velocity.y > 420) {
        haptics.light();
        onClose();
      }
    };
    const dropletVector = reactExports.useMemo(() => {
      if (typeof window === "undefined") return { dx: 48, dy: -64 };
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isDesktop = vw >= 640;
      const sheetCenterX = vw / 2;
      const sheetCenterY = isDesktop ? vh / 2 : vh * 0.56;
      const btnCenterX = originRect ? originRect.x + originRect.width / 2 : vw - 36;
      const btnCenterY = originRect ? originRect.y + originRect.height / 2 : 28;
      return {
        dx: Math.round((btnCenterX - sheetCenterX) * 0.22),
        dy: Math.round((btnCenterY - sheetCenterY) * 0.22)
      };
    }, [originRect]);
    const isWater = variant === "water";
    return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `fixed inset-0 z-[90] flex justify-center ${isWater ? "items-end sm:items-center p-2.5 sm:p-4" : "items-end sm:items-center sm:p-4"}`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { opacity: 0 },
              animate: { opacity: 1, transition: { duration: 0.18, ease: SHEET_EASE } },
              exit: { opacity: 0, transition: { duration: 0.16, ease: SHEET_EASE } },
              onClick: () => {
                haptics.light();
                onClose();
              },
              className: `absolute inset-0 transform-gpu ${isWater ? "water-backdrop" : "bg-[#1F1B18]/40 dark:bg-black/65"}`
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: prefersReduced ? { opacity: 0 } : isWater ? { x: dropletVector.dx, y: dropletVector.dy, scale: 0.94, opacity: 0 } : { y: "100%", opacity: 0.98 },
              animate: prefersReduced ? { opacity: 1, transition: { duration: 0.12 } } : isWater ? {
                x: 0,
                y: 0,
                scale: 1,
                opacity: 1,
                transition: { duration: 0.24, ease: SHEET_EASE }
              } : {
                y: 0,
                opacity: 1,
                transition: { duration: 0.24, ease: SHEET_EASE }
              },
              exit: prefersReduced ? { opacity: 0, transition: { duration: 0.1 } } : isWater ? {
                x: dropletVector.dx,
                y: dropletVector.dy,
                scale: 0.94,
                opacity: 0,
                transition: { duration: 0.18, ease: SHEET_EASE }
              } : {
                y: "100%",
                opacity: 0.94,
                transition: { duration: 0.2, ease: SHEET_EASE }
              },
              drag: "y",
              dragControls,
              dragListener: false,
              dragConstraints: { top: 0, bottom: 0 },
              dragElastic: { top: 0.03, bottom: 0.5 },
              onDragEnd: handleDragEnd,
              className: `relative w-full sm:max-w-lg flex flex-col overflow-hidden transform-gpu ${maxHeightClass} ${isWater ? "water-glass-sheet rounded-[28px]" : "bg-[#F6F2EA] dark:bg-[#191512] clay-card rounded-t-3xl sm:rounded-3xl"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    onPointerDown: (e) => dragControls.start(e),
                    className: "touch-none select-none shrink-0 relative z-10",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-1.5 rounded-full bg-[#1F1B18]/16 dark:bg-[#F4EEE6]/22" }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-5 pt-2 pb-4 border-b border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.09] flex items-center justify-between gap-3", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-display font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: title }),
                          subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate mt-0.5", children: subtitle })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "flex items-center gap-1 shrink-0",
                            onPointerDown: (e) => e.stopPropagation(),
                            children: [
                              headerAction,
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "button",
                                {
                                  type: "button",
                                  onClick: () => {
                                    haptics.light();
                                    onClose();
                                  },
                                  "aria-label": `Close ${title}`,
                                  className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]",
                                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 19 })
                                }
                              )
                            ]
                          }
                        )
                      ] })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "flex-1 overflow-y-auto px-5 py-4 custom-scrollbar relative z-10",
                    style: { contain: "layout style" },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: isWater ? "space-y-4" : "", children })
                  }
                ),
                footer ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "px-5 pt-3 border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.09] bg-[#F6F2EA] dark:bg-[#191512] shrink-0 relative z-10",
                    style: { paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" },
                    children: footer
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "shrink-0",
                    style: { height: "env(safe-area-inset-bottom, 0px)" }
                  }
                )
              ]
            }
          )
        ]
      }
    ) });
  }
);
MobileBottomSheet.displayName = "MobileBottomSheet";
function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = reactExports.useState(null);
  const [isInstalled, setIsInstalled] = reactExports.useState(false);
  const [isIOS, setIsIOS] = reactExports.useState(false);
  reactExports.useEffect(() => {
    var _a;
    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const checkStandalone = () => {
      const standalone = mediaQuery.matches || window.navigator.standalone === true;
      setIsInstalled(standalone);
    };
    checkStandalone();
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent) || userAgent.includes("macintosh") && navigator.maxTouchPoints > 1;
    setIsIOS(isIOSDevice);
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    (_a = mediaQuery.addEventListener) == null ? void 0 : _a.call(mediaQuery, "change", checkStandalone);
    return () => {
      var _a2;
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      (_a2 = mediaQuery.removeEventListener) == null ? void 0 : _a2.call(mediaQuery, "change", checkStandalone);
    };
  }, []);
  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };
  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install
  };
}
const PWAInstallButton = ({ variant = "compact" }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = reactExports.useState(false);
  if (isInstalled || isNativeApp()) {
    return null;
  }
  const handleInstallClick = async () => {
    haptics.medium();
    if (isInstallable) {
      const accepted = await install();
      if (accepted) haptics.success();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };
  if (!isInstallable && !isIOS) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    variant === "compact" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: handleInstallClick,
        className: "min-h-[38px] px-3.5 rounded-2xl clay-btn-primary text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 14 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Install" })
        ]
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-2xl clay-inset flex items-center justify-center shrink-0 text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { size: 18 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Install JARVIS" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: isIOS ? "Add to Home Screen on iOS" : "Home screen icon, offline & shortcuts" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: handleInstallClick,
          className: "min-h-[44px] px-4 rounded-2xl clay-btn-primary font-semibold text-xs whitespace-nowrap shrink-0",
          children: "Install"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      MobileBottomSheet,
      {
        isOpen: showIOSGuide,
        onClose: () => setShowIOSGuide(false),
        title: "Install JARVIS on iPhone",
        subtitle: "Launch full-screen right from your home screen",
        footer: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowIOSGuide(false);
            },
            className: "w-full min-h-[48px] rounded-2xl clay-btn-primary font-semibold text-sm",
            children: "Got it"
          }
        ),
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 py-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3.5 p-3.5 rounded-2xl clay-card", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-xl clay-inset text-[#C94B30] dark:text-[#F07A5B] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Share, { size: 17 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "1. Tap the Share button" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed", children: "Look for the Share icon at the bottom of Safari's toolbar." })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3.5 p-3.5 rounded-2xl clay-card", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-xl clay-inset text-[#2C6769] dark:text-[#63BEB9] flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SquarePlus, { size: 17 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "2. Select Add to Home Screen" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed", children: [
                "Scroll down the share sheet, tap ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#1F1B18] dark:text-[#F4EEE6]", children: "Add to Home Screen" }),
                ", then tap ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#1F1B18] dark:text-[#F4EEE6]", children: "Add" }),
                "."
              ] })
            ] })
          ] })
        ] })
      }
    )
  ] });
};
const OfflineIndicator = () => {
  const isOnline = useOnlineStatus();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: !isOnline && /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { y: -24, opacity: 0 },
      animate: { y: 0, opacity: 1 },
      exit: { y: -24, opacity: 0 },
      transition: { duration: 0.2 },
      role: "status",
      "aria-live": "polite",
      className: "fixed left-1/2 -translate-x-1/2 z-[80] px-4 py-2 rounded-2xl clay-card text-[#1F1B18] dark:text-[#F4EEE6] text-xs font-medium flex items-center gap-2 whitespace-nowrap",
      style: { top: "calc(env(safe-area-inset-top, 0px) + 58px)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(WifiOff, { size: 14, className: "text-[#C94B30] dark:text-[#F07A5B] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Offline · Cached history available" })
      ]
    }
  ) });
};
const DOCK_ITEMS = [
  {
    id: "hub",
    label: "Home",
    icon: House,
    iconStyle: "primary",
    activeLabelColor: "text-[#C94B30] dark:text-[#F07A5B]",
    idleLabelColor: "text-[#6B6259] dark:text-[#A89C8E]"
  },
  {
    id: "chat",
    label: "Chat",
    icon: MessageSquare,
    iconStyle: "primary",
    activeLabelColor: "text-[#C94B30] dark:text-[#F07A5B]",
    idleLabelColor: "text-[#6B6259] dark:text-[#A89C8E]"
  },
  {
    id: "voice",
    label: "Call",
    icon: Phone,
    iconStyle: "teal",
    activeLabelColor: "text-[#1F5A5C] dark:text-[#63BEB9]",
    idleLabelColor: "text-[#255C5E] dark:text-[#63BEB9]/85"
  },
  {
    id: "camera",
    label: "Camera",
    icon: Camera,
    iconStyle: "espresso",
    activeLabelColor: "text-[#231E1A] dark:text-[#F4EEE6]",
    idleLabelColor: "text-[#4B423A] dark:text-[#C9BEB0]"
  }
];
const GlassCottonDock = React.memo(
  ({ activeTab, onSelectTab }) => {
    const trackRef = reactExports.useRef(null);
    const trackRectRef = reactExports.useRef(null);
    const pointerActiveRef = reactExports.useRef(false);
    const pointerIdRef = reactExports.useRef(null);
    const startXRef = reactExports.useRef(0);
    const didScrubRef = reactExports.useRef(false);
    const suppressNextClickRef = reactExports.useRef(false);
    const dragIndexRef = reactExports.useRef(null);
    const activeIndex = Math.max(
      0,
      DOCK_ITEMS.findIndex((item) => item.id === activeTab)
    );
    const [dragIndex, setDragIndex] = reactExports.useState(null);
    const rawSlotOffset = useMotionValue(activeIndex);
    const smoothSlotOffset = useSpring(rawSlotOffset, {
      stiffness: 460,
      damping: 36,
      mass: 0.65
    });
    const lensX = useTransform(smoothSlotOffset, (v) => `${v * 100}%`);
    const lensScaleX = useMotionValue(1);
    const lensScaleY = useMotionValue(1);
    reactExports.useEffect(() => {
      if (!didScrubRef.current) {
        rawSlotOffset.set(activeIndex);
      }
    }, [activeIndex, rawSlotOffset]);
    const getProgressFromClientX = (clientX) => {
      let rect = trackRectRef.current;
      if (!rect && trackRef.current) {
        const domRect = trackRef.current.getBoundingClientRect();
        rect = { left: domRect.left, width: domRect.width };
        trackRectRef.current = rect;
      }
      if (!rect) return { index: activeIndex, progress: activeIndex };
      const usableWidth = Math.max(1, rect.width - 12);
      const relativeX = Math.max(0, Math.min(usableWidth, clientX - rect.left - 6));
      const slotWidth = usableWidth / DOCK_ITEMS.length;
      const rawProgress = relativeX / slotWidth - 0.5;
      const clampedProgress = Math.max(0, Math.min(DOCK_ITEMS.length - 1, rawProgress));
      const clampedIndex = Math.max(
        0,
        Math.min(DOCK_ITEMS.length - 1, Math.floor(relativeX / slotWidth))
      );
      return { index: clampedIndex, progress: clampedProgress };
    };
    const handlePointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      pointerActiveRef.current = true;
      pointerIdRef.current = e.pointerId;
      startXRef.current = e.clientX;
      didScrubRef.current = false;
      if (trackRef.current) {
        const domRect = trackRef.current.getBoundingClientRect();
        trackRectRef.current = { left: domRect.left, width: domRect.width };
      }
    };
    const handlePointerMove = (e) => {
      var _a, _b;
      if (!pointerActiveRef.current) return;
      const dx = Math.abs(e.clientX - startXRef.current);
      if (!didScrubRef.current) {
        if (dx < 10) return;
        didScrubRef.current = true;
        lensScaleX.set(1.06);
        lensScaleY.set(0.96);
        try {
          (_b = (_a = e.currentTarget).setPointerCapture) == null ? void 0 : _b.call(_a, e.pointerId);
        } catch {
        }
      }
      const { index, progress } = getProgressFromClientX(e.clientX);
      rawSlotOffset.set(progress);
      if (dragIndexRef.current !== index) {
        dragIndexRef.current = index;
        haptics.light();
        setDragIndex(index);
      }
    };
    const finishScrub = (commit, clientX, currentTarget) => {
      var _a;
      if (!pointerActiveRef.current) return;
      pointerActiveRef.current = false;
      trackRectRef.current = null;
      const capturedId = pointerIdRef.current;
      pointerIdRef.current = null;
      if (capturedId !== null && currentTarget) {
        try {
          if ((_a = currentTarget.hasPointerCapture) == null ? void 0 : _a.call(currentTarget, capturedId)) {
            currentTarget.releasePointerCapture(capturedId);
          }
        } catch {
        }
      }
      const wasScrubbing = didScrubRef.current;
      didScrubRef.current = false;
      lensScaleX.set(1);
      lensScaleY.set(1);
      if (wasScrubbing) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
      }
      const finalIdx = commit && wasScrubbing ? dragIndexRef.current ?? (clientX !== void 0 ? getProgressFromClientX(clientX).index : activeIndex) : null;
      dragIndexRef.current = null;
      setDragIndex(null);
      if (finalIdx !== null) {
        rawSlotOffset.set(finalIdx);
        const target = DOCK_ITEMS[finalIdx];
        if (target) {
          if (target.id === "voice" || target.id === "camera") {
            haptics.medium();
          } else {
            haptics.light();
          }
          onSelectTab(target.id);
        }
      } else {
        rawSlotOffset.set(activeIndex);
      }
    };
    const visualIndex = dragIndex ?? activeIndex;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "nav",
      {
        "aria-label": "Primary navigation",
        className: "lg:hidden shrink-0 px-3 pt-1.5 pb-2 pb-safe z-30 bg-[#F6F2EA] dark:bg-[#191512]",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            ref: trackRef,
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: (e) => finishScrub(true, e.clientX, e.currentTarget),
            onPointerCancel: (e) => finishScrub(false, void 0, e.currentTarget),
            className: "relative max-w-md mx-auto h-[76px] rounded-[26px] cotton-glass-dock p-1.5 grid grid-cols-4 items-center touch-pan-y select-none overflow-hidden",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.div,
                {
                  "aria-hidden": "true",
                  className: "pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-[21px] cotton-glass-lens transform-gpu",
                  style: {
                    width: "calc((100% - 12px) / 4)",
                    x: lensX,
                    scaleX: lensScaleX,
                    scaleY: lensScaleY
                  }
                }
              ),
              DOCK_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const isHighlighted = visualIndex === idx;
                const isPrimaryActive = item.iconStyle === "primary" && isHighlighted;
                const iconClass = item.iconStyle === "teal" ? "cotton-icon-3d-teal" : item.iconStyle === "espresso" ? "cotton-icon-3d-espresso" : isPrimaryActive ? "cotton-icon-3d-active" : "cotton-icon-3d";
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      if (suppressNextClickRef.current) {
                        suppressNextClickRef.current = false;
                        return;
                      }
                      if (item.id === "voice" || item.id === "camera") {
                        haptics.medium();
                      } else {
                        haptics.light();
                      }
                      onSelectTab(item.id);
                    },
                    "aria-current": activeTab === item.id ? "page" : void 0,
                    className: "relative z-10 h-full flex flex-col items-center justify-center gap-1 focus:outline-none active:scale-95 transition-transform duration-100",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: `w-11 h-11 rounded-[16px] flex items-center justify-center transition-transform duration-150 ease-out ${iconClass} ${isHighlighted ? "scale-[1.06] -translate-y-0.5" : "scale-95 translate-y-0"}`,
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 19, strokeWidth: 2.2, className: "cotton-icon-glyph" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: `text-[11px] font-semibold tracking-tight transition-colors duration-150 ${isHighlighted ? item.activeLabelColor : item.idleLabelColor}`,
                          children: item.label
                        }
                      )
                    ]
                  },
                  item.id
                );
              })
            ]
          }
        )
      }
    );
  }
);
GlassCottonDock.displayName = "GlassCottonDock";
const LazyLiveVoiceMode = reactExports.lazy(
  () => __vitePreload(() => import("./LiveVoiceMode-S5yavxYh.js"), true ? __vite__mapDeps([8,3,9,5,4,6]) : void 0).then((m) => ({ default: m.LiveVoiceMode }))
);
const LazyLiveVisionMode = reactExports.lazy(
  () => __vitePreload(() => import("./LiveVisionMode-r6wQr1H-.js"), true ? __vite__mapDeps([10,3,9,5,4,6]) : void 0).then((m) => ({ default: m.LiveVisionMode }))
);
const LazySettingsSheetContent = reactExports.lazy(() => __vitePreload(() => import("./SettingsSheetContent-8VN4EzCS.js"), true ? __vite__mapDeps([11,3,5,4,6]) : void 0));
const LazyGoogleContactsSheet = reactExports.lazy(
  () => __vitePreload(() => import("./GoogleContactsSheet-DGVwM44u.js"), true ? __vite__mapDeps([12,3,0,1,5,4,6]) : void 0).then((m) => ({ default: m.GoogleContactsSheet }))
);
const STORAGE_MESSAGES_KEY = "jarvis_messages_v2";
const STORAGE_SETTINGS_KEY = "jarvis_settings_v5";
const LEGACY_SETTINGS_KEY_V4 = "jarvis_settings_v4";
const LEGACY_SETTINGS_KEY_V3 = "jarvis_settings_v3";
const DEFAULT_SETTINGS = {
  webSearch: false,
  memory: true,
  hardwareTools: true,
  spokenReplies: true,
  voiceEngine: "piper",
  haptics: true,
  wakeWord: false,
  keepAwake: true
};
const QUICK_SUGGESTIONS = [
  { label: "Today’s top tech headlines", prompt: "Summarize today’s top 3 technology news stories concisely." },
  { label: "Check my current location", prompt: "Where am I right now? Use my device location." },
  { label: "Set a 5 minute focus timer", prompt: "Set a 5 minute timer labeled Focus Session." }
];
function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function loadSavedMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function persistMessages(messages) {
  try {
    const recent = messages.slice(-100).map((msg, idx, arr) => {
      const keepRecentImage = idx >= arr.length - 6;
      let nextMsg = msg;
      if (msg.imagePreview && !keepRecentImage) {
        const { imagePreview: _omitted, ...rest } = nextMsg;
        nextMsg = rest;
      }
      if (nextMsg.attachments && nextMsg.attachments.length > 0) {
        const sanitizedAttachments = nextMsg.attachments.map((att) => {
          if (att.kind === "video") {
            return {
              id: att.id,
              kind: att.kind,
              mimeType: att.mimeType,
              name: att.name,
              sizeBytes: att.sizeBytes,
              previewUrl: "",
              ...att.fileUri ? { fileUri: att.fileUri } : {},
              uploadMode: att.uploadMode
            };
          }
          if (!keepRecentImage) {
            return {
              id: att.id,
              kind: att.kind,
              mimeType: att.mimeType,
              name: att.name,
              sizeBytes: att.sizeBytes,
              previewUrl: "",
              uploadMode: att.uploadMode
            };
          }
          return {
            id: att.id,
            kind: att.kind,
            mimeType: att.mimeType,
            name: att.name,
            sizeBytes: att.sizeBytes,
            previewUrl: att.previewUrl.startsWith("blob:") ? "" : att.previewUrl,
            ...att.dataBase64 ? { dataBase64: att.dataBase64 } : {},
            uploadMode: att.uploadMode
          };
        });
        nextMsg = { ...nextMsg, attachments: sanitizedAttachments };
      }
      return nextMsg;
    });
    localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(recent));
  } catch {
  }
}
function loadSavedSettings() {
  try {
    const v5Raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY_V4) || localStorage.getItem(LEGACY_SETTINGS_KEY_V3);
    const raw = v5Raw || legacyRaw;
    const parsed = raw ? JSON.parse(raw) : {};
    const validEngine = parsed.voiceEngine === "piper" || parsed.voiceEngine === "browser" || parsed.voiceEngine === "gemini" ? parsed.voiceEngine : "piper";
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // Ensure users migrating from v3/v4 get automatic spoken replies enabled by default
      spokenReplies: v5Raw ? Boolean(parsed.spokenReplies ?? true) : true,
      keepAwake: parsed.keepAwake !== void 0 ? Boolean(parsed.keepAwake) : true,
      voiceEngine: validEngine,
      haptics: isHapticsEnabled()
    };
  } catch {
    return { ...DEFAULT_SETTINGS, haptics: isHapticsEnabled() };
  }
}
class AppErrorBoundary extends reactExports.Component {
  constructor() {
    super(...arguments);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[100dvh] cotton-canvas text-[#1F1B18] dark:text-[#F4EEE6] flex flex-col items-center justify-center p-6 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-14 h-14 rounded-2xl clay-card flex items-center justify-center mb-4 text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 22 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-xl font-semibold", children: "Something went wrong" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-[#6B6259] dark:text-[#A89C8E] mt-1.5 max-w-sm", children: "JARVIS hit an unexpected state. Reload to restore your workspace cleanly." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => window.location.reload(),
            className: "mt-6 min-h-[46px] px-5 rounded-2xl clay-btn-primary font-semibold text-sm flex items-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 15 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Reload JARVIS" })
            ]
          }
        )
      ] });
    }
    return this.props.children;
  }
}
function JarvisShell() {
  const isOnline = useOnlineStatus();
  const { isDark, toggleTheme } = useTheme();
  const [messages, setMessages] = reactExports.useState(loadSavedMessages);
  const [settings, setSettings] = reactExports.useState(loadSavedSettings);
  const [memories, setMemories] = reactExports.useState(loadMemories);
  const [memoryToast, setMemoryToast] = reactExports.useState(null);
  const [activeTimers, setActiveTimers] = reactExports.useState([]);
  const [activePane, setActivePane] = reactExports.useState("hub");
  const [overlay, setOverlay] = reactExports.useState("none");
  const [contactsInitialQuery, setContactsInitialQuery] = reactExports.useState("");
  const [voiceAutoStartedFromUrl, setVoiceAutoStartedFromUrl] = reactExports.useState(false);
  const [settingsOriginRect, setSettingsOriginRect] = reactExports.useState(null);
  const [settingsRippleKey, setSettingsRippleKey] = reactExports.useState(0);
  const [liveTranscript, setLiveTranscript] = reactExports.useState("");
  const [attachments, setAttachments] = reactExports.useState([]);
  const [attachmentNotice, setAttachmentNotice] = reactExports.useState(null);
  const [isPreparingMedia, setIsPreparingMedia] = reactExports.useState(false);
  const [isProcessing, setIsProcessing] = reactExports.useState(false);
  const [isSpeakingTts, setIsSpeakingTts] = reactExports.useState(false);
  const [speakingMessageId, setSpeakingMessageId] = reactExports.useState(null);
  const [activeToolLabel, setActiveToolLabel] = reactExports.useState(null);
  const messagesRef = reactExports.useRef(messages);
  const attachmentsRef = reactExports.useRef(attachments);
  const settingsRef = reactExports.useRef(settings);
  const memoriesRef = reactExports.useRef(memories);
  const settingsBtnRef = reactExports.useRef(null);
  const memoryToastTimerRef = reactExports.useRef(null);
  const dictationHandoffTimerRef = reactExports.useRef(null);
  const persistTimerRef = reactExports.useRef(null);
  const abortControllerRef = reactExports.useRef(null);
  const touchStartRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    messagesRef.current = messages;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      const runSave = () => persistMessages(messagesRef.current);
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(runSave, { timeout: 1500 });
      } else {
        runSave();
      }
    }, 800);
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, [messages]);
  reactExports.useEffect(() => {
    const flushNow = () => persistMessages(messagesRef.current);
    const onVisChange = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVisChange);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, []);
  reactExports.useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  reactExports.useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
    }
  }, [settings]);
  reactExports.useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);
  reactExports.useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const runCheck = () => {
        if (cancelled) return;
        void checkPiperModelCached().then((isCached) => {
          if (!cancelled && !isCached && settingsRef.current.voiceEngine === "piper") {
            void downloadPiperVoiceModel();
          }
        });
      };
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(runCheck, { timeout: 5e3 });
      } else {
        runCheck();
      }
    }, 3500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);
  useNativeAndroid({
    overlay,
    activePane,
    isDark,
    onCloseOverlay: () => setOverlay("none"),
    onGoToHub: () => setActivePane("hub")
  });
  reactExports.useEffect(() => {
    return () => {
      var _a;
      (_a = abortControllerRef.current) == null ? void 0 : _a.abort();
      stopSpokenReply();
      if (memoryToastTimerRef.current !== null) {
        window.clearTimeout(memoryToastTimerRef.current);
      }
      if (dictationHandoffTimerRef.current !== null) {
        window.clearTimeout(dictationHandoffTimerRef.current);
      }
    };
  }, []);
  const showMemoryToast = reactExports.useCallback((label) => {
    setMemoryToast(label);
    if (memoryToastTimerRef.current !== null) {
      window.clearTimeout(memoryToastTimerRef.current);
    }
    memoryToastTimerRef.current = window.setTimeout(() => {
      setMemoryToast(null);
      memoryToastTimerRef.current = null;
    }, 2800);
  }, []);
  const handleScheduleTimer = reactExports.useCallback((durationSeconds, label) => {
    const now = Date.now();
    const safeSec = Math.max(5, Math.round(durationSeconds));
    setActiveTimers((prev) => [
      {
        id: createId(),
        label: label || "JARVIS Timer",
        endsAt: now + safeSec * 1e3,
        durationSeconds: safeSec,
        completed: false
      },
      ...prev.slice(0, 3)
    ]);
  }, []);
  const handleMarkTimersCompleted = reactExports.useCallback((ids) => {
    const idSet = new Set(ids);
    setActiveTimers(
      (prev) => prev.map((t) => idSet.has(t.id) ? { ...t, completed: true } : t)
    );
  }, []);
  const handleDismissTimer = reactExports.useCallback((id) => {
    setActiveTimers((prev) => prev.filter((item) => item.id !== id));
  }, []);
  const handleOpenContacts = reactExports.useCallback((query) => {
    setContactsInitialQuery(query || "");
    setOverlay("contacts");
  }, []);
  const handleAddMemory = reactExports.useCallback(
    (category, content, importance) => {
      setMemories((prev) => addManualMemory(prev, category, content, importance));
      showMemoryToast("Memory saved");
    },
    [showMemoryToast]
  );
  const handleUpdateMemory = reactExports.useCallback(
    (id, updates) => {
      setMemories((prev) => updateMemoryById(prev, id, updates));
      showMemoryToast("Memory updated");
    },
    [showMemoryToast]
  );
  const handleDeleteMemory = reactExports.useCallback((id) => {
    setMemories((prev) => deleteMemoryById(prev, id));
  }, []);
  const handleClearMemories = reactExports.useCallback(() => {
    setMemories(clearMemoryBank());
  }, []);
  const updateSetting = reactExports.useCallback((key, value) => {
    if (key === "haptics") {
      setHapticsEnabled(Boolean(value));
    }
    if (key === "spokenReplies" && !value) {
      stopSpokenReply();
      setIsSpeakingTts(false);
      setSpeakingMessageId(null);
    }
    setSettings((prev) => ({
      ...prev,
      [key]: value,
      ...key === "wakeWord" && value === true ? { keepAwake: true } : {}
    }));
  }, []);
  const appendSystemNote = reactExports.useCallback((text, isError = false) => {
    setMessages((prev) => [
      ...prev,
      { id: createId(), role: "system", text, timestamp: Date.now(), isError }
    ]);
  }, []);
  const handleStopGeneration = reactExports.useCallback(() => {
    var _a;
    (_a = abortControllerRef.current) == null ? void 0 : _a.abort();
    abortControllerRef.current = null;
    stopSpokenReply();
    setIsSpeakingTts(false);
    setSpeakingMessageId(null);
    setIsProcessing(false);
    setActiveToolLabel(null);
  }, []);
  const handleClearChat = reactExports.useCallback(() => {
    var _a;
    handleStopGeneration();
    for (const msg of messagesRef.current) {
      (_a = msg.attachments) == null ? void 0 : _a.forEach(revokeAttachmentPreview);
    }
    attachmentsRef.current.forEach(revokeAttachmentPreview);
    setMessages([]);
    setAttachments([]);
    setAttachmentNotice(null);
    setLiveTranscript("");
    try {
      localStorage.removeItem(STORAGE_MESSAGES_KEY);
    } catch {
    }
  }, [handleStopGeneration]);
  const handleSelectMediaFiles = reactExports.useCallback(async (files) => {
    setIsPreparingMedia(true);
    setAttachmentNotice(null);
    try {
      const hasCustomKey = Boolean(getCustomApiKey());
      const result = await prepareMediaFiles(files, hasCustomKey, attachmentsRef.current.length);
      if (result.attachments.length > 0) {
        haptics.light();
        setAttachments(
          (prev) => [...prev, ...result.attachments].slice(0, MAX_ATTACHMENTS_PER_MESSAGE)
        );
      }
      if (result.notices.length > 0) {
        haptics.error();
        setAttachmentNotice({
          message: result.notices.join(" "),
          showSettingsCta: result.needsKeyForLargeVideo
        });
      }
    } finally {
      setIsPreparingMedia(false);
    }
  }, []);
  const handleRemoveAttachment = reactExports.useCallback((attachmentId) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === attachmentId);
      if (target) revokeAttachmentPreview(target);
      return prev.filter((a) => a.id !== attachmentId);
    });
  }, []);
  const closeOverlay = reactExports.useCallback(() => {
    setOverlay("none");
    setVoiceAutoStartedFromUrl(false);
    if (getCustomApiKey()) {
      setAttachmentNotice((prev) => (prev == null ? void 0 : prev.showSettingsCta) ? null : prev);
    }
  }, []);
  const openOverlay = reactExports.useCallback(
    (next) => {
      if (next === "voice" || next === "camera") {
        handleStopGeneration();
      }
      if (next !== "voice") {
        setVoiceAutoStartedFromUrl(false);
      }
      if (next === "settings" && settingsBtnRef.current) {
        const rect = settingsBtnRef.current.getBoundingClientRect();
        setSettingsOriginRect({
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height
        });
        setSettingsRippleKey((k) => k + 1);
      }
      setOverlay(next);
    },
    [handleStopGeneration]
  );
  const speakAndTrack = reactExports.useCallback(
    async (text, engineOverride, options) => {
      setIsSpeakingTts(true);
      setSpeakingMessageId((options == null ? void 0 : options.messageId) ?? null);
      try {
        await speakReply(
          text,
          engineOverride ?? settingsRef.current.voiceEngine,
          options
        );
      } finally {
        setIsSpeakingTts(false);
        setSpeakingMessageId(
          (prev) => (options == null ? void 0 : options.messageId) === void 0 || prev === (options == null ? void 0 : options.messageId) ? null : prev
        );
      }
    },
    []
  );
  const handleToggleSpeakMessage = reactExports.useCallback(
    (msg) => {
      if (isSpeakingTts && speakingMessageId === msg.id) {
        stopSpokenReply();
        setIsSpeakingTts(false);
        setSpeakingMessageId(null);
        return;
      }
      if (!msg.text.trim()) return;
      void speakAndTrack(msg.text, void 0, { messageId: msg.id });
    },
    [isSpeakingTts, speakingMessageId, speakAndTrack]
  );
  const recallRelevantMemory = reactExports.useCallback(
    (queryText, sourceMessages) => {
      const sections = [];
      const bankBlock = buildMemoryPromptBlock(memoriesRef.current, queryText, 8);
      if (bankBlock) {
        sections.push(bankBlock);
      }
      if (settingsRef.current.memory && queryText.trim()) {
        const pool = sourceMessages ?? messagesRef.current;
        const valid = pool.filter((m) => m.role !== "system" && !m.isError && m.text.trim());
        if (valid.length > 8) {
          const olderCandidates = valid.slice(0, -8);
          const tokenize2 = (s) => new Set(
            s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s]/g, " ").split(/\s+/).filter((w) => w.length > 2)
          );
          const queryTokens = tokenize2(queryText);
          if (queryTokens.size > 0) {
            const ranked = olderCandidates.map((msg) => {
              const msgTokens = tokenize2(msg.text);
              let overlap = 0;
              for (const t of queryTokens) {
                if (msgTokens.has(t)) overlap += 1;
              }
              const score = overlap / Math.sqrt(queryTokens.size * Math.max(1, msgTokens.size));
              return { msg, score };
            }).filter((item) => item.score >= 0.25).sort((a, b) => b.score - a.score).slice(0, 3);
            if (ranked.length > 0) {
              sections.push(
                "Relevant earlier conversation:\n" + ranked.map(
                  (item) => `${item.msg.role === "user" ? "User" : "JARVIS"}: ${item.msg.text.slice(0, 240)}`
                ).join("\n")
              );
            }
          }
        }
      }
      return sections.join("\n\n");
    },
    []
  );
  const updateMessageAutomationLog = reactExports.useCallback(
    (messageId, entry) => {
      setMessages(
        (prev) => prev.map((m) => {
          if (m.id !== messageId) return m;
          const existing = m.automationLogs || [];
          const idx = existing.findIndex((item) => item.id === entry.id);
          const nextLogs = idx === -1 ? [...existing, entry] : existing.map((item, i) => i === idx ? entry : item);
          return { ...m, automationLogs: nextLogs };
        })
      );
    },
    []
  );
  const handleConfirmAutomation = reactExports.useCallback(
    async (messageId, logEntry) => {
      const runningEntry = {
        ...logEntry,
        status: "running",
        summary: logEntry.tier === "pc_bridge" ? `Running ${logEntry.action} on local PC...` : `Running ${logEntry.action} on Android...`
      };
      updateMessageAutomationLog(messageId, runningEntry);
      const res = logEntry.tier === "pc_bridge" ? await executeBridgeCommand(logEntry.action, logEntry.params || {}) : await executeAutomationAction(logEntry.action, logEntry.params || {}, {
        onScheduleTimer: handleScheduleTimer,
        onOpenContacts: handleOpenContacts
      });
      updateMessageAutomationLog(messageId, {
        ...logEntry,
        status: res.ok ? "success" : "error",
        summary: res.summary,
        timestamp: Date.now(),
        ...res.launchAction ? { launchAction: res.launchAction } : {}
      });
      if (res.ok) haptics.success();
      else haptics.error();
    },
    [updateMessageAutomationLog, handleScheduleTimer, handleOpenContacts]
  );
  const handleCancelAutomation = reactExports.useCallback(
    (messageId, logId) => {
      setMessages(
        (prev) => prev.map((m) => {
          if (m.id !== messageId || !m.automationLogs) return m;
          return {
            ...m,
            automationLogs: m.automationLogs.map(
              (log) => log.id === logId ? { ...log, status: "cancelled", summary: "Cancelled by user." } : log
            )
          };
        })
      );
    },
    []
  );
  const executeAssistantTurn = reactExports.useCallback(
    async (params) => {
      var _a;
      const { baseMessages, targetUserMessage, forceSpeakReply, skipLearningCount } = params;
      if (!navigator.onLine) {
        haptics.error();
        setActivePane("chat");
        appendSystemNote("You are offline. Reconnect to send new messages.", true);
        return;
      }
      stopSpokenReply();
      setIsSpeakingTts(false);
      (_a = abortControllerRef.current) == null ? void 0 : _a.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const aiMessageId = createId();
      const historyBeforeTurn = baseMessages.slice(0, -1).filter((m) => m.role !== "system" && !m.isError && m.text.trim()).slice(-7);
      setMessages([
        ...baseMessages,
        { id: aiMessageId, role: "ai", text: "", timestamp: Date.now() }
      ]);
      setActivePane("chat");
      setIsProcessing(true);
      setActiveToolLabel(null);
      let accumulatedText = "";
      let groundingUrls = [];
      try {
        const currentUserParts = [{ text: targetUserMessage.text }];
        let usedFilesApi = false;
        const targetAttachments = targetUserMessage.attachments || [];
        if (targetAttachments.length > 0) {
          const updatedAttachments = [];
          let attachmentsMutated = false;
          for (const att of targetAttachments) {
            if (att.fileUri) {
              usedFilesApi = true;
              currentUserParts.push({
                fileData: { fileUri: att.fileUri, mimeType: att.mimeType }
              });
              updatedAttachments.push(att);
              continue;
            }
            if (att.kind === "video" && att.uploadMode === "files_api" && att.rawFile) {
              const customKey = getCustomApiKey();
              if (!customKey) {
                throw new ChatApiError(
                  "Save your Gemini API key in Settings to upload videos larger than 4 MB via Gemini Files API.",
                  413
                );
              }
              const uploaded = await uploadVideoToGeminiFiles(
                customKey,
                att.rawFile,
                (label) => setActiveToolLabel(label),
                controller.signal
              );
              usedFilesApi = true;
              attachmentsMutated = true;
              const enriched = {
                ...att,
                fileUri: uploaded.fileUri,
                mimeType: uploaded.mimeType
              };
              updatedAttachments.push(enriched);
              currentUserParts.push({
                fileData: { fileUri: uploaded.fileUri, mimeType: uploaded.mimeType }
              });
              continue;
            }
            if (att.dataBase64) {
              currentUserParts.push({
                inlineData: { mimeType: att.mimeType, data: att.dataBase64 }
              });
              updatedAttachments.push(att);
              continue;
            }
            updatedAttachments.push(att);
          }
          if (attachmentsMutated) {
            setMessages(
              (prev) => prev.map(
                (m) => m.id === targetUserMessage.id ? { ...m, attachments: updatedAttachments } : m
              )
            );
          }
          setActiveToolLabel(null);
        } else if (targetUserMessage.imagePreview) {
          currentUserParts.push({
            inlineData: { mimeType: "image/jpeg", data: targetUserMessage.imagePreview }
          });
        }
        const turns = historyBeforeTurn.map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }]
        }));
        turns.push({ role: "user", parts: currentUserParts });
        const memoryContext = recallRelevantMemory(
          targetUserMessage.text,
          baseMessages.slice(0, -1)
        );
        let pendingTurns = turns;
        let roundTrips = 0;
        const shouldAutoSpeak = Boolean(forceSpeakReply || settingsRef.current.spokenReplies);
        let activeSpeechSession = null;
        let deltaRafId = null;
        const flushAccumulatedText = () => {
          if (deltaRafId !== null) {
            cancelAnimationFrame(deltaRafId);
            deltaRafId = null;
          }
          const snapshot = accumulatedText;
          setMessages(
            (prev) => prev.map((m) => m.id === aiMessageId ? { ...m, text: snapshot } : m)
          );
        };
        while (roundTrips < 3) {
          let pendingToolCalls = [];
          let modelToolContent = null;
          await streamChat({
            contents: pendingTurns,
            enableSearch: settingsRef.current.webSearch,
            enableHardwareTools: settingsRef.current.hardwareTools,
            memoryContext,
            forceDirect: usedFilesApi,
            signal: controller.signal,
            onDelta: (chunk) => {
              accumulatedText += chunk;
              if (deltaRafId === null) {
                deltaRafId = requestAnimationFrame(() => {
                  deltaRafId = null;
                  const snapshot = accumulatedText;
                  setMessages(
                    (prev) => prev.map((m) => m.id === aiMessageId ? { ...m, text: snapshot } : m)
                  );
                });
              }
              if (shouldAutoSpeak && pendingToolCalls.length === 0) {
                if (!activeSpeechSession) {
                  activeSpeechSession = createStreamingSpeechSession(
                    settingsRef.current.voiceEngine,
                    {
                      onStartSpeaking: () => {
                        setIsSpeakingTts(true);
                        setSpeakingMessageId(aiMessageId);
                      },
                      onStopSpeaking: () => {
                        setIsSpeakingTts(false);
                        setSpeakingMessageId((prev) => prev === aiMessageId ? null : prev);
                      }
                    }
                  );
                }
                activeSpeechSession.pushStreamingText(accumulatedText);
              }
            },
            onGrounding: (urls) => {
              groundingUrls = urls;
              setMessages(
                (prev) => prev.map((m) => m.id === aiMessageId ? { ...m, groundingUrls: urls } : m)
              );
            },
            onToolCall: (calls, modelContent) => {
              pendingToolCalls = calls;
              modelToolContent = modelContent;
            }
          });
          flushAccumulatedText();
          if (pendingToolCalls.length === 0 || controller.signal.aborted) {
            break;
          }
          if (activeSpeechSession) {
            activeSpeechSession.cancel();
            activeSpeechSession = null;
          }
          roundTrips += 1;
          const responseParts = [];
          for (const call of pendingToolCalls) {
            const callName = call.name || "unknown_tool";
            const callArgs = call.args || {};
            const logId = createId();
            const tier = getAutomationTier(callName);
            if (isSensitiveBridgeAction(callName, callArgs)) {
              const phoneTarget = String(
                callArgs.phone_number || callArgs.phoneNumber || callArgs.phone || ""
              ).trim();
              const smsPreview = String(callArgs.message || callArgs.text || "").trim();
              const contactLabel = [
                String(callArgs.given_name || callArgs.givenName || callArgs.name || "").trim(),
                String(callArgs.family_name || callArgs.familyName || "").trim()
              ].filter(Boolean).join(" ");
              const detail = callName === "send_sms" ? `Confirm sending SMS to ${phoneTarget || "recipient"}${smsPreview ? `: "${smsPreview.slice(0, 80)}"` : ""}` : callName === "create_contact" ? `Confirm saving new Google Contact: ${contactLabel || "Unnamed"}${phoneTarget ? ` (${phoneTarget})` : ""}` : callName === "delete_contact" ? `Confirm permanently deleting Google Contact: ${contactLabel || String(callArgs.resource_name || callArgs.resourceName || "contact")}` : callName === "run_android_os_action" || callName === "android_system_control" ? `Confirm sensitive Android OS action: ${String(
                callArgs.action || callArgs.command || "lock_screen"
              )}` : callName === "run_custom_script" ? `Confirm running PC command: ${String(callArgs.command || "")}` : `Confirm sensitive PC action: ${String(callArgs.command || callName)}`;
              updateMessageAutomationLog(aiMessageId, {
                id: logId,
                action: callName,
                tier,
                status: "pending_confirm",
                summary: detail,
                params: callArgs,
                timestamp: Date.now()
              });
              responseParts.push({
                functionResponse: {
                  ...call.id ? { id: call.id } : {},
                  name: callName,
                  response: {
                    status: "awaiting_user_confirmation",
                    message: "A confirmation card has been displayed in chat. Ask the user to tap Confirm & Run to execute this sensitive action."
                  }
                }
              });
              continue;
            }
            setActiveToolLabel(formatActionDisplayLabel(callName));
            updateMessageAutomationLog(aiMessageId, {
              id: logId,
              action: callName,
              tier,
              status: "running",
              summary: formatActionDisplayLabel(callName),
              params: callArgs,
              timestamp: Date.now()
            });
            const result = await executeAutomationAction(callName, callArgs, {
              onScheduleTimer: handleScheduleTimer,
              onOpenContacts: handleOpenContacts
            });
            updateMessageAutomationLog(aiMessageId, {
              id: logId,
              action: callName,
              tier,
              status: result.ok ? "success" : "error",
              summary: result.summary,
              params: callArgs,
              timestamp: Date.now(),
              ...result.launchAction ? { launchAction: result.launchAction } : {}
            });
            responseParts.push({
              functionResponse: {
                ...call.id ? { id: call.id } : {},
                name: callName,
                response: result.response
              }
            });
            if (result.inlineImageBase64) {
              responseParts.push({
                inlineData: { mimeType: "image/jpeg", data: result.inlineImageBase64 }
              });
            }
          }
          setActiveToolLabel("Analyzing results...");
          const assistantTurn = modelToolContent || {
            role: "model",
            parts: pendingToolCalls.map((call) => ({
              functionCall: {
                ...call.id ? { id: call.id } : {},
                name: call.name,
                args: call.args || {}
              }
            }))
          };
          pendingTurns = [
            ...pendingTurns,
            assistantTurn,
            { role: "user", parts: responseParts }
          ];
        }
        if (!accumulatedText.trim() && !controller.signal.aborted) {
          accumulatedText = "Done.";
          setMessages(
            (prev) => prev.map((m) => m.id === aiMessageId ? { ...m, text: accumulatedText } : m)
          );
        }
        if (!controller.signal.aborted) {
          if (settingsRef.current.memory) {
            const instantName = extractInstantNameCandidate(targetUserMessage.text);
            if (instantName) {
              const { memories: updated, changedCount } = mergeLearnedMemories(
                memoriesRef.current,
                [instantName]
              );
              if (changedCount > 0) {
                setMemories(updated);
                showMemoryToast("Name remembered");
              }
            }
          }
          if (!skipLearningCount && settingsRef.current.memory && evaluateThrottledLearningTurn(targetUserMessage.text)) {
            const snapshotMemories = memoriesRef.current.slice(0, 20).map((m) => m.content);
            void extractLearnedMemories({
              userText: targetUserMessage.text,
              aiText: accumulatedText,
              existingMemories: snapshotMemories
            }).then((candidates) => {
              if (!candidates.length) return;
              const { memories: updated, changedCount } = mergeLearnedMemories(
                memoriesRef.current,
                candidates
              );
              if (changedCount > 0) {
                setMemories(updated);
                showMemoryToast("Memory updated");
              }
            });
          }
          if (shouldAutoSpeak && accumulatedText.trim()) {
            if (activeSpeechSession) {
              void activeSpeechSession.finalizeAndAwait(accumulatedText);
            } else {
              void speakAndTrack(accumulatedText, void 0, { messageId: aiMessageId });
            }
          }
        } else if (activeSpeechSession) {
          activeSpeechSession.cancel();
        }
      } catch (err) {
        if ((err == null ? void 0 : err.name) === "AbortError") {
          if (!accumulatedText.trim()) {
            setMessages((prev) => prev.filter((m) => m.id !== aiMessageId));
          }
        } else {
          haptics.error();
          const apiErr = err instanceof ChatApiError ? err : null;
          const errMessage = (err == null ? void 0 : err.message) || "Unable to reach JARVIS right now.";
          const isRateLimited = !accumulatedText && ((apiErr == null ? void 0 : apiErr.status) === 429 || errMessage.includes("429") || errMessage.toLowerCase().includes("rate limit"));
          const retryAfterSeconds = isRateLimited ? (apiErr == null ? void 0 : apiErr.retryAfterSeconds) ?? 15 : void 0;
          setMessages(
            (prev) => prev.map(
              (m) => m.id === aiMessageId ? {
                ...m,
                text: accumulatedText || errMessage,
                isError: !accumulatedText,
                isRateLimited,
                retryAfterSeconds,
                retryReadyAt: retryAfterSeconds ? Date.now() + retryAfterSeconds * 1e3 : void 0,
                groundingUrls: groundingUrls.length ? groundingUrls : void 0
              } : m
            )
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsProcessing(false);
          setActiveToolLabel(null);
        }
      }
    },
    [
      appendSystemNote,
      recallRelevantMemory,
      updateMessageAutomationLog,
      handleScheduleTimer,
      handleOpenContacts,
      showMemoryToast,
      speakAndTrack
    ]
  );
  const sendMessage = reactExports.useCallback(
    async (text, overrideImageBase64, options) => {
      const promptText = (text ?? "").trim();
      const pendingAttachments = overrideImageBase64 !== void 0 ? overrideImageBase64 ? [createAttachmentFromCameraBase64(overrideImageBase64)] : [] : attachmentsRef.current;
      if (!promptText && pendingAttachments.length === 0) return;
      const hasVideo = pendingAttachments.some((a) => a.kind === "video");
      const hasImage = pendingAttachments.some((a) => a.kind === "image");
      const displayUserText = promptText || (hasVideo && hasImage ? "Analyze these photos and video." : hasVideo ? "Analyze this video." : "Analyze this photo.");
      const userMessage = {
        id: createId(),
        role: "user",
        text: displayUserText,
        timestamp: Date.now(),
        attachments: pendingAttachments.length > 0 ? pendingAttachments : void 0
      };
      const baseMessages = [...messagesRef.current, userMessage];
      setLiveTranscript("");
      setAttachments([]);
      setAttachmentNotice(null);
      haptics.success();
      await executeAssistantTurn({
        baseMessages,
        targetUserMessage: userMessage,
        forceSpeakReply: options == null ? void 0 : options.forceSpeakReply
      });
    },
    [executeAssistantTurn]
  );
  const handleSendFromChat = reactExports.useCallback(
    (draftText) => {
      void sendMessage(draftText);
    },
    [sendMessage]
  );
  const handleStopSpeaking = reactExports.useCallback(() => {
    stopSpokenReply();
    setIsSpeakingTts(false);
    setSpeakingMessageId(null);
  }, []);
  const handleOpenLiveVoice = reactExports.useCallback(() => openOverlay("voice"), [openOverlay]);
  const handleOpenLiveVision = reactExports.useCallback(() => openOverlay("camera"), [openOverlay]);
  const handleOpenSettings = reactExports.useCallback(() => openOverlay("settings"), [openOverlay]);
  const handleOpenChatPane = reactExports.useCallback(() => setActivePane("chat"), []);
  const handleDismissAttachmentNotice = reactExports.useCallback(() => setAttachmentNotice(null), []);
  const handleSelectSuggestion = reactExports.useCallback((prompt) => void sendMessage(prompt), [sendMessage]);
  const handleSelectDockTab = reactExports.useCallback(
    (tab) => {
      if (tab === "hub" || tab === "chat") {
        closeOverlay();
        setActivePane(tab);
      } else {
        openOverlay(tab);
      }
    },
    [closeOverlay, openOverlay]
  );
  const handleSwitchVoiceToCamera = reactExports.useCallback(() => {
    setVoiceAutoStartedFromUrl(false);
    setOverlay("camera");
  }, []);
  const handleCaptureToChat = reactExports.useCallback(
    (base64) => {
      closeOverlay();
      setAttachments(
        (prev) => [...prev, createAttachmentFromCameraBase64(base64)].slice(0, MAX_ATTACHMENTS_PER_MESSAGE)
      );
      setActivePane("chat");
    },
    [closeOverlay]
  );
  const handleOpenContactsBlank = reactExports.useCallback(() => handleOpenContacts(), [handleOpenContacts]);
  const handleEditUserMessage = reactExports.useCallback(
    async (userMessageId, newText) => {
      var _a;
      const currentList = messagesRef.current;
      const idx = currentList.findIndex((m) => m.id === userMessageId && m.role === "user");
      if (idx === -1) return;
      for (const dropped of currentList.slice(idx + 1)) {
        (_a = dropped.attachments) == null ? void 0 : _a.forEach(revokeAttachmentPreview);
      }
      const existing = currentList[idx];
      const updatedUserMsg = {
        ...existing,
        text: newText.trim() || existing.text,
        timestamp: Date.now()
      };
      const trimmedBase = [...currentList.slice(0, idx), updatedUserMsg];
      await executeAssistantTurn({
        baseMessages: trimmedBase,
        targetUserMessage: updatedUserMsg
      });
    },
    [executeAssistantTurn]
  );
  const handleRetryAiMessage = reactExports.useCallback(
    async (aiMessageId) => {
      var _a;
      const currentList = messagesRef.current;
      const aiIdx = currentList.findIndex((m) => m.id === aiMessageId && m.role === "ai");
      if (aiIdx === -1) return;
      let userIdx = -1;
      for (let i = aiIdx - 1; i >= 0; i -= 1) {
        if (currentList[i].role === "user") {
          userIdx = i;
          break;
        }
      }
      if (userIdx === -1) return;
      for (const dropped of currentList.slice(userIdx + 1)) {
        (_a = dropped.attachments) == null ? void 0 : _a.forEach(revokeAttachmentPreview);
      }
      const targetUserMessage = currentList[userIdx];
      const trimmedBase = currentList.slice(0, userIdx + 1);
      await executeAssistantTurn({
        baseMessages: trimmedBase,
        targetUserMessage,
        skipLearningCount: true
      });
    },
    [executeAssistantTurn]
  );
  const dispatchSpokenCommand = reactExports.useCallback(
    (transcript, fromWakeWord = false) => {
      const normalized = transcript.trim().toLowerCase();
      setLiveTranscript("");
      if (/\b(open camera|live camera|camera kholo|live vision|vision mode)\b/.test(normalized)) {
        haptics.medium();
        openOverlay("camera");
        return;
      }
      if (/\b(voice call|live call|live voice|call karo)\b/.test(normalized)) {
        haptics.medium();
        openOverlay("voice");
        return;
      }
      if (/\b(clear chat|chat clear|sab mita do|nayi chat)\b/.test(normalized)) {
        haptics.light();
        handleClearChat();
        return;
      }
      if (/\b(awaaz band|voice band|mute replies|stop speaking)\b/.test(normalized)) {
        updateSetting("spokenReplies", false);
        appendSystemNote("Spoken replies muted.");
        return;
      }
      if (/\b(awaaz chalu|voice on|unmute replies|speak replies)\b/.test(normalized)) {
        updateSetting("spokenReplies", true);
        appendSystemNote("Spoken replies enabled.");
        return;
      }
      void sendMessage(transcript, void 0, { forceSpeakReply: true });
    },
    [openOverlay, handleClearChat, updateSetting, appendSystemNote, sendMessage]
  );
  const handleVoiceFinal = reactExports.useCallback(
    (transcript) => dispatchSpokenCommand(transcript, false),
    [dispatchSpokenCommand]
  );
  const handleWakeCommand = reactExports.useCallback(
    (command) => dispatchSpokenCommand(command, true),
    [dispatchSpokenCommand]
  );
  const dictation = useSpeechDictation({
    onInterim: (interim) => setLiveTranscript(interim),
    onFinal: handleVoiceFinal,
    onError: (msg) => {
      haptics.error();
      setLiveTranscript("");
      appendSystemNote(msg, true);
    }
  });
  const wakeWord = useWakeWord({
    enabled: settings.wakeWord,
    keepAwake: settings.keepAwake,
    isPaused: isProcessing || isSpeakingTts || dictation.isListening || overlay === "voice" || overlay === "camera",
    onCommand: handleWakeCommand
  });
  const wakeWordRef = reactExports.useRef(wakeWord);
  const dictationRef = reactExports.useRef(dictation);
  wakeWordRef.current = wakeWord;
  dictationRef.current = dictation;
  reactExports.useEffect(() => {
    const processUrlLaunchTriggers = () => {
      const params = new URLSearchParams(window.location.search);
      const rawHash = window.location.hash || "";
      const hash = rawHash.toLowerCase();
      if (hash.startsWith("#app_not_installed=")) {
        const rawAppName = rawHash.slice("#app_not_installed=".length);
        const appName = decodeURIComponent(rawAppName || "App").trim() || "App";
        window.history.replaceState({}, "", window.location.pathname);
        haptics.error();
        showMemoryToast(`${appName} is not installed on your phone.`);
        return;
      }
      const shortcut = params.get("shortcut");
      const wantsLive = params.get("live") === "true" || params.get("live") === "1" || hash === "#live" || shortcut === "voice";
      const wantsCamera = shortcut === "camera";
      const wantsListen = params.get("listen") === "true" || params.get("listen") === "1" || hash === "#listen";
      if (wantsLive) {
        window.history.replaceState({}, "", window.location.pathname);
        handleStopGeneration();
        setVoiceAutoStartedFromUrl(true);
        setOverlay("voice");
        return;
      }
      if (wantsCamera) {
        window.history.replaceState({}, "", window.location.pathname);
        handleStopGeneration();
        setVoiceAutoStartedFromUrl(false);
        setOverlay("camera");
        return;
      }
      if (wantsListen) {
        window.history.replaceState({}, "", window.location.pathname);
        stopSpokenReply();
        setIsSpeakingTts(false);
        setSpeakingMessageId(null);
        setOverlay("none");
        setVoiceAutoStartedFromUrl(false);
        setSettings((prev) => ({
          ...prev,
          wakeWord: true,
          keepAwake: true
        }));
        playWakeAcknowledgementTone();
        const ww = wakeWordRef.current;
        const dic = dictationRef.current;
        if (ww.isSupported) {
          ww.activateImmediateListen();
        } else if (dic.isSupported && !dic.isListening) {
          dic.start();
        }
      }
    };
    processUrlLaunchTriggers();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        processUrlLaunchTriggers();
      }
    };
    window.addEventListener("hashchange", processUrlLaunchTriggers);
    window.addEventListener("popstate", processUrlLaunchTriggers);
    window.addEventListener("focus", processUrlLaunchTriggers);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("hashchange", processUrlLaunchTriggers);
      window.removeEventListener("popstate", processUrlLaunchTriggers);
      window.removeEventListener("focus", processUrlLaunchTriggers);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [handleStopGeneration, showMemoryToast]);
  const handleToggleDictation = reactExports.useCallback(() => {
    stopSpokenReply();
    setIsSpeakingTts(false);
    if (dictationHandoffTimerRef.current !== null) {
      window.clearTimeout(dictationHandoffTimerRef.current);
      dictationHandoffTimerRef.current = null;
    }
    if (!dictation.isSupported) {
      haptics.medium();
      openOverlay("voice");
      return;
    }
    if (dictation.isListening) {
      dictation.stop();
      setLiveTranscript("");
    } else if (wakeWord.isArmed || settingsRef.current.wakeWord) {
      wakeWord.suspendImmediately();
      dictationHandoffTimerRef.current = window.setTimeout(() => {
        dictationHandoffTimerRef.current = null;
        dictation.start();
      }, 65);
    } else {
      dictation.start();
    }
  }, [dictation, openOverlay, wakeWord]);
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && activePane === "hub") {
        haptics.light();
        setActivePane("chat");
      } else if (dx > 0 && activePane === "chat") {
        haptics.light();
        setActivePane("hub");
      }
    }
  };
  const liveMemoryContext = reactExports.useMemo(() => buildMemoryPromptBlock(memories, "", 10), [memories]);
  const savedUserName = reactExports.useMemo(() => extractUserNameFromMemories(memories), [memories]);
  const latestAiMessage = reactExports.useMemo(
    () => {
      var _a;
      return (_a = [...messages].reverse().find((m) => m.role === "ai" && !m.isError && m.text.trim())) == null ? void 0 : _a.text;
    },
    [messages]
  );
  const handleToggleWakeWord = reactExports.useCallback(
    () => updateSetting("wakeWord", !settingsRef.current.wakeWord),
    [updateSetting]
  );
  const handlePreviewVoice = reactExports.useCallback(
    (engine) => {
      const name = savedUserName || "Sir";
      void speakAndTrack(
        `Namaste ${name}. Main Jarvis hoon, aapki seva mein haazir.`,
        engine,
        { awaitModelDownload: true }
      );
    },
    [savedUserName, speakAndTrack]
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[100dvh] w-full cotton-canvas text-[#1F1B18] dark:text-[#F4EEE6] flex flex-col overflow-hidden select-none sm:select-auto", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "shrink-0 pt-safe bg-[#F6F2EA] dark:bg-[#191512] border-b border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09] z-30", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-[52px] max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            closeOverlay();
            setActivePane("hub");
          },
          className: "flex items-center gap-2.5 min-h-[44px] pr-2 text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-8 h-8 rounded-xl clay-btn-primary flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(JarvisMark, { size: 16 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-bold tracking-[0.12em] text-[#1F1B18] dark:text-[#F4EEE6]", children: "JARVIS" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(PWAInstallButton, { variant: "compact" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              toggleTheme();
            },
            "aria-label": isDark ? "Switch to light mode" : "Switch to dark mode",
            "aria-pressed": isDark,
            title: isDark ? "Switch to light mode" : "Switch to dark mode",
            className: "min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18] dark:text-[#F0B46B] dark:hover:text-[#FFD49E]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.span,
              {
                initial: { rotate: -24, scale: 0.8, opacity: 0 },
                animate: { rotate: 0, scale: 1, opacity: 1 },
                transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
                className: "flex items-center justify-center transform-gpu",
                children: isDark ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { size: 17 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { size: 17 })
              },
              isDark ? "sun" : "moon"
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              handleOpenContacts();
            },
            "aria-label": "Google Contacts",
            className: "min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 17 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              openOverlay("history");
            },
            "aria-label": "Conversation history",
            className: "min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(History, { size: 17 })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            ref: settingsBtnRef,
            type: "button",
            onClick: () => {
              haptics.light();
              if (overlay === "settings") {
                closeOverlay();
              } else {
                openOverlay("settings");
              }
            },
            "aria-label": "Settings",
            "aria-expanded": overlay === "settings",
            className: "relative min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] overflow-visible",
            children: [
              settingsRippleKey > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "water-ripple-ring", "aria-hidden": "true" }, settingsRippleKey),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.span,
                {
                  animate: {
                    rotate: overlay === "settings" ? 68 : 0,
                    scale: overlay === "settings" ? 1.05 : 1
                  },
                  transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                  className: "flex items-center justify-center transform-gpu",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 17 })
                }
              )
            ]
          }
        )
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(OfflineIndicator, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: memoryToast && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: -12, scale: 0.94 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -10, scale: 0.94 },
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
        className: "fixed top-16 left-1/2 -translate-x-1/2 z-[80] pointer-events-none",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-card px-3.5 py-2 flex items-center gap-2 text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { size: 14, className: "text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: memoryToast })
        ] })
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ActiveTimersBar,
      {
        timers: activeTimers,
        onMarkCompleted: handleMarkTimersCompleted,
        onDismiss: handleDismissTimer
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "main",
      {
        className: "flex-1 min-h-0 w-full max-w-7xl mx-auto relative overflow-hidden lg:grid lg:grid-cols-[400px_1fr] xl:grid-cols-[440px_1fr]",
        onTouchStart: handleTouchStart,
        onTouchEnd: handleTouchEnd,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "section",
            {
              "aria-label": "Voice Hub",
              className: `h-full w-full lg:border-r lg:border-[#1F1B18]/[0.07] dark:lg:border-[#F4EEE6]/[0.09] ${activePane === "hub" ? "block" : "hidden lg:block"}`,
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                VoiceHub,
                {
                  userName: savedUserName,
                  isListening: dictation.isListening,
                  isProcessing,
                  isSpeakingTts,
                  liveTranscript,
                  latestAiMessage,
                  hasConversation: messages.length > 0,
                  isOnline,
                  suggestions: QUICK_SUGGESTIONS,
                  wakeWordEnabled: settings.wakeWord,
                  wakeWordArmed: wakeWord.isArmed,
                  wakeWordSupported: wakeWord.isSupported,
                  isWakeActivated: wakeWord.isWakeActivated,
                  isFollowUpMode: wakeWord.isFollowUpMode,
                  wakePreview: wakeWord.heardCommandPreview,
                  onToggleWakeWord: handleToggleWakeWord,
                  onToggleListening: handleToggleDictation,
                  onStopSpeaking: handleStopSpeaking,
                  onOpenLiveVoice: handleOpenLiveVoice,
                  onOpenLiveVision: handleOpenLiveVision,
                  onOpenChat: handleOpenChatPane,
                  onSelectSuggestion: handleSelectSuggestion
                }
              )
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "section",
            {
              "aria-label": "Chat Workspace",
              className: `h-full w-full min-h-0 ${activePane === "chat" ? "block" : "hidden lg:block"}`,
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                ChatWorkspace,
                {
                  messages,
                  attachments,
                  attachmentNotice,
                  isPreparingMedia,
                  isListening: dictation.isListening,
                  liveTranscript,
                  isProcessing,
                  isSpeakingTts,
                  speakingMessageId,
                  activeToolLabel,
                  isOnline,
                  onSend: handleSendFromChat,
                  onStopGeneration: handleStopGeneration,
                  onToggleListening: handleToggleDictation,
                  onToggleSpeakMessage: handleToggleSpeakMessage,
                  onClearChat: handleClearChat,
                  onOpenCamera: handleOpenLiveVision,
                  onSelectMediaFiles: handleSelectMediaFiles,
                  onRemoveAttachment: handleRemoveAttachment,
                  onDismissAttachmentNotice: handleDismissAttachmentNotice,
                  onOpenSettings: handleOpenSettings,
                  onOpenContacts: handleOpenContacts,
                  onEditUserMessage: handleEditUserMessage,
                  onRetryAiMessage: handleRetryAiMessage,
                  onConfirmAutomation: handleConfirmAutomation,
                  onCancelAutomation: handleCancelAutomation
                }
              )
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      GlassCottonDock,
      {
        activeTab: overlay === "voice" ? "voice" : overlay === "camera" ? "camera" : activePane,
        onSelectTab: handleSelectDockTab
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(AnimatePresence, { children: [
      overlay === "voice" && /* @__PURE__ */ jsxRuntimeExports.jsx(
        LazyLiveVoiceMode,
        {
          memoryContext: liveMemoryContext,
          voiceEngine: settings.voiceEngine,
          autoStartedFromUrl: voiceAutoStartedFromUrl,
          onScheduleTimer: handleScheduleTimer,
          onOpenSettings: handleOpenSettings,
          onOpenContacts: handleOpenContacts,
          onClose: closeOverlay,
          onSwitchToCamera: handleSwitchVoiceToCamera
        },
        "live-voice-overlay"
      ),
      overlay === "camera" && /* @__PURE__ */ jsxRuntimeExports.jsx(
        LazyLiveVisionMode,
        {
          memoryContext: liveMemoryContext,
          onClose: closeOverlay,
          onCaptureToChat: handleCaptureToChat
        },
        "live-camera-overlay"
      )
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      MobileBottomSheet,
      {
        isOpen: overlay === "settings",
        onClose: closeOverlay,
        title: "Settings",
        subtitle: "Assistant capabilities, memory, and device automation",
        variant: "water",
        originRect: settingsOriginRect,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          reactExports.Suspense,
          {
            fallback: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-12 flex items-center justify-center gap-2 text-xs text-[#6B6259] dark:text-[#A89C8E]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 15, className: "animate-spin text-[#C94B30] dark:text-[#F07A5B]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Loading settings..." })
            ] }),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              LazySettingsSheetContent,
              {
                settings,
                wakeWordSupported: wakeWord.isSupported,
                wakeWordPermissionDenied: wakeWord.permissionDenied,
                wakeLockActive: wakeWord.wakeLockActive,
                savedUserName,
                memories,
                onUpdateSetting: updateSetting,
                onPreviewVoice: handlePreviewVoice,
                onAddMemory: handleAddMemory,
                onUpdateMemory: handleUpdateMemory,
                onDeleteMemory: handleDeleteMemory,
                onClearMemories: handleClearMemories,
                onOpenContacts: handleOpenContactsBlank
              }
            )
          }
        )
      }
    ),
    overlay === "contacts" && /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      LazyGoogleContactsSheet,
      {
        isOpen: overlay === "contacts",
        onClose: closeOverlay,
        initialQuery: contactsInitialQuery
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      MobileBottomSheet,
      {
        isOpen: overlay === "history",
        onClose: closeOverlay,
        title: "Conversation History",
        subtitle: `${messages.length} saved ${messages.length === 1 ? "entry" : "entries"} on this device`,
        footer: messages.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.medium();
              handleClearChat();
              closeOverlay();
            },
            className: "w-full min-h-[48px] rounded-2xl clay-btn-danger font-semibold text-sm flex items-center justify-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear All History" })
            ]
          }
        ) : void 0,
        children: messages.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-10 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-[#1F1B18] dark:text-[#F4EEE6] font-semibold", children: "No saved conversations yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-1", children: "Your messages are cached locally so you can review them even offline." })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2.5", children: messages.filter((m) => m.role !== "system").slice().reverse().slice(0, 40).map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              closeOverlay();
              setActivePane("chat");
            },
            className: "w-full text-left rounded-2xl clay-btn-soft px-4 py-3",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-[11px] text-[#7D7369] dark:text-[#9A8E80] mb-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: m.role === "user" ? "You" : "JARVIS" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono tabular-nums", children: new Date(m.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                }) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#5E544B] dark:text-[#D4C9BC] line-clamp-2 leading-relaxed", children: m.text })
            ]
          },
          m.id
        )) })
      }
    )
  ] });
}
function App() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(MotionConfig, { reducedMotion: "user", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AppErrorBoundary, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(JarvisShell, {}) }) });
}
if (!isNativeApp()) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn("PWA service worker registration skipped:", error);
    }
  });
} else if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => Promise.all(regs.map((r) => r.unregister()))).catch(() => {
  });
}
clientExports.createRoot(document.getElementById("root")).render(
  /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.StrictMode, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(App, {}) })
);
export {
  MACRODROID_SUPPORTED_ACTIONS as A,
  setUseMacroDroidForApps as B,
  setMobileWebhookUrl as C,
  DEFAULT_NATIVE_BACKEND_URL as D,
  EASE_OUT_EXPO as E,
  testMobileWebhookBridge as F,
  testMacroDroidAppLaunch as G,
  getBridgeUrl as H,
  getBridgeToken as I,
  JarvisMark as J,
  DEFAULT_LOCAL_BRIDGE_URL as K,
  setBridgeUrl as L,
  MEMORY_CATEGORY_LABELS as M,
  setBridgeToken as N,
  testLocalBridgeHealth as O,
  PIPER_VOICE_ID as P,
  PWAInstallButton as Q,
  isAndroidDevice as R,
  SPRING_SNAPPY as S,
  MobileBottomSheet as T,
  WebPlugin as W,
  __vitePreload as _,
  createStreamingSpeechSession as a,
  streamChat as b,
  connectDirectLiveSession as c,
  getPiperEngineSnapshot as d,
  executeAutomationAction as e,
  formatActionDisplayLabel as f,
  getCustomApiKey as g,
  haptics as h,
  isSafeNativeLaunchUri as i,
  subscribePiperEngine as j,
  checkPiperModelCached as k,
  downloadPiperVoiceModel as l,
  removeCachedPiperVoiceModel as m,
  EASE_FLUID as n,
  isNativeApp as o,
  playWakeAcknowledgementTone as p,
  getCustomBackendUrl as q,
  resolveWsUrl as r,
  stopSpokenReply as s,
  setCustomApiKey as t,
  clearCustomApiKey as u,
  setCustomBackendUrl as v,
  checkBackendHealth as w,
  getMobileWebhookUrl as x,
  getUseMacroDroidForApps as y,
  EXAMPLE_MOBILE_WEBHOOK_URL as z
};
