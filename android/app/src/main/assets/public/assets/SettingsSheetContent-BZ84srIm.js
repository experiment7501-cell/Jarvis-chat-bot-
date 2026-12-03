import { r as reactExports, j as jsxRuntimeExports, m as motion, A as AnimatePresence, R as React } from "./vendor-motion-CMWHd819.js";
import { w as getPiperEngineSnapshot, x as subscribePiperEngine, y as checkPiperModelCached, z as downloadPiperVoiceModel, S as SPRING_SNAPPY, h as haptics, E as EASE_OUT_EXPO, A as removeCachedPiperVoiceModel, B as reactDomExports, C as EASE_FLUID, M as MEMORY_CATEGORY_LABELS, g as getCustomApiKey, D as setCustomApiKey, F as clearCustomApiKey, i as isNativeApp, o as getAutoScreenVisionEnabled, G as getNativePermissionsStatus, H as getNativeTorchInfo, n as subscribeNativeScreenShareState, I as subscribeNativeTorchState, K as openNativeAccessibilitySettings, L as requestNativeCallPermission, N as requestNativeContactsPermission, O as openNativeOverlaySettings, P as openNativeWriteSettingsPermission, Q as openNativeDndPolicySettings, R as requestNativeUnrestrictedBattery, T as setNativeTorchIntensity, a as startNativeScreenShare, s as stopNativeScreenShare, U as setAutoScreenVisionEnabled, V as getBridgeUrl, W as getBridgeToken, X as isAndroidDevice, Y as testLocalBridgeHealth, Z as DEFAULT_LOCAL_BRIDGE_URL, _ as __vitePreload, $ as setBridgeUrl, a0 as setBridgeToken, a1 as getHapticsIntensity, a2 as PWAInstallButton, a3 as ASSISTANT_LANGUAGE_META, a4 as ALLOWED_ASSISTANT_LANGUAGES, a5 as getHapticsIntensityLabel, a6 as setHapticsIntensity } from "./index-CIMWrwoQ.js";
import { x as RefreshCw, V as Volume2, a1 as Cpu, a2 as Cloud, h as Check, D as Download, T as Trash2, N as ChevronDown, J as Brain, a3 as Plus, X, j as Pencil, a4 as KeyRound, a5 as EyeOff, a6 as Eye, a7 as ShieldCheck, O as Monitor, Q as MonitorOff, _ as Flashlight, a8 as Hand, a9 as PhoneCall, aa as Contact, ab as Layers, y as Sun, ac as BellOff, ad as BatteryCharging, ae as Terminal, L as LoaderCircle, k as CircleCheck, f as CircleAlert, af as ChevronUp, p as Copy, U as Users, C as ChevronRight, ag as Languages } from "./vendor-icons-DZpmBbv_.js";
import "./vendor-genai-DDA1pPv0.js";
import "./vendor-markdown-ByIrXuz_.js";
const ENGINE_OPTIONS = [
  {
    id: "piper",
    title: "Offline Neural",
    subtitle: "Runs on device · No API usage",
    icon: Cpu
  },
  {
    id: "browser",
    title: "System Voice",
    subtitle: "Built-in speech · Instant",
    icon: Volume2
  },
  {
    id: "gemini",
    title: "Cloud Studio",
    subtitle: "High-clarity cloud voice",
    icon: Cloud
  }
];
function formatMegabytes(bytes) {
  const mb = Math.max(0, bytes) / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}
const VoiceEngineCard = ({
  selectedEngine,
  onChangeEngine,
  onPreviewVoice
}) => {
  const [piperState, setPiperState] = reactExports.useState(
    () => getPiperEngineSnapshot()
  );
  reactExports.useEffect(() => {
    const unsub = subscribePiperEngine(setPiperState);
    void checkPiperModelCached().then((isCached2) => {
      if (!isCached2 && selectedEngine === "piper") {
        void downloadPiperVoiceModel();
      }
    });
    return unsub;
  }, [selectedEngine]);
  const isDownloading = piperState.status === "downloading";
  const isCached = piperState.status === "cached";
  const isBusyTesting = selectedEngine === "piper" && (isDownloading || piperState.isSynthesizing);
  const showOfflineModelPanel = selectedEngine === "piper" || isDownloading;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Voice Engine" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 truncate", children: "Choose how JARVIS speaks" })
      ] }),
      onPreviewVoice && /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.button,
        {
          type: "button",
          disabled: isBusyTesting,
          whileTap: { scale: 0.94 },
          transition: SPRING_SNAPPY,
          onClick: () => {
            haptics.light();
            onPreviewVoice(selectedEngine);
          },
          className: "min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-65",
          children: isBusyTesting ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 13, className: "text-[#2C6769] dark:text-[#63BEB9] animate-spin" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isDownloading ? `${piperState.progressPercent}%` : "Playing..." })
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 13, className: "text-[#2C6769] dark:text-[#63BEB9]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Preview" })
          ] })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", role: "radiogroup", "aria-label": "Voice Engine", children: ENGINE_OPTIONS.map((opt) => {
      const Icon = opt.icon;
      const isSelected = selectedEngine === opt.id;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.button,
        {
          type: "button",
          role: "radio",
          "aria-checked": isSelected,
          whileTap: { scale: 0.985 },
          transition: SPRING_SNAPPY,
          onClick: () => {
            haptics.light();
            onChangeEngine(opt.id);
            if (opt.id === "piper" && !isCached && !isDownloading) {
              void downloadPiperVoiceModel();
            }
          },
          className: `w-full min-h-[56px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors ${isSelected ? "clay-inset border border-[#2C6769]/25 dark:border-[#63BEB9]/35" : "clay-btn-soft"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: `w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? "clay-btn-teal text-white" : "clay-inset text-[#5A5148] dark:text-[#C9BEB0]"}`,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 16 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs sm:text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: opt.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate mt-0.5", children: opt.subtitle })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: `w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${isSelected ? "bg-[#2C6769] dark:bg-[#4BA3A0] text-white" : "border border-[#1F1B18]/20 dark:border-[#F4EEE6]/25 bg-transparent"}`,
                children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12, strokeWidth: 2.6 })
              }
            )
          ]
        },
        opt.id
      );
    }) }),
    showOfflineModelPanel && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset p-3 space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Offline Voice Pack" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] font-mono tabular-nums whitespace-nowrap shrink-0", children: isCached ? formatMegabytes(piperState.totalBytes) : isDownloading ? `${piperState.progressPercent}%` : "~60 MB" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: isDownloading && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, height: 0 },
          animate: { opacity: 1, height: "auto" },
          exit: { opacity: 0, height: 0 },
          transition: { duration: 0.16, ease: EASE_OUT_EXPO },
          className: "overflow-hidden",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full h-2 rounded-full bg-[#1F1B18]/10 dark:bg-[#F4EEE6]/12 overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.div,
              {
                initial: { scaleX: 0.03 },
                animate: { scaleX: Math.max(0.03, piperState.progressPercent / 100) },
                transition: { duration: 0.16, ease: "easeOut" },
                className: "w-full h-full rounded-full clay-btn-teal origin-left will-change-transform"
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] mt-1.5", children: [
              "Downloading voice model (",
              formatMegabytes(piperState.loadedBytes),
              " /",
              " ",
              formatMegabytes(piperState.totalBytes),
              ")."
            ] })
          ]
        },
        "piper-progress"
      ) }),
      piperState.errorMessage && !isDownloading && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#C94B30] dark:text-[#F07A5B] leading-relaxed", children: piperState.errorMessage }),
      !isCached ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.button,
        {
          type: "button",
          disabled: isDownloading,
          whileTap: { scale: 0.97 },
          transition: SPRING_SNAPPY,
          onClick: () => {
            haptics.medium();
            void downloadPiperVoiceModel();
          },
          className: "w-full min-h-[40px] px-3.5 rounded-xl clay-btn-teal text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60",
          children: isDownloading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 13, className: "animate-spin" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              "Downloading (",
              piperState.progressPercent,
              "%)..."
            ] })
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 13 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Download Offline Voice" })
          ] })
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#2C6769] dark:text-[#63BEB9] font-medium", children: "Ready for offline use" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.button,
          {
            type: "button",
            whileTap: { scale: 0.95 },
            transition: SPRING_SNAPPY,
            onClick: () => {
              haptics.light();
              void removeCachedPiperVoiceModel();
            },
            "aria-label": "Clear offline voice cache",
            className: "min-h-[34px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#6B6259] hover:text-[#C94B30] dark:text-[#A89C8E] dark:hover:text-[#F07A5B] flex items-center gap-1.5 whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 12 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear" })
            ]
          }
        )
      ] })
    ] })
  ] });
};
function ClaySelect({
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
  className = ""
}) {
  const [open, setOpen] = reactExports.useState(false);
  const [coords, setCoords] = reactExports.useState(null);
  const triggerRef = reactExports.useRef(null);
  const listboxId = reactExports.useId();
  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];
  const computePosition = reactExports.useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(280, options.length * 44 + 16);
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const menuWidth = Math.min(window.innerWidth - 24, Math.max(rect.width, 196));
    const maxLeft = window.innerWidth - menuWidth - 12;
    const clampedLeft = Math.max(12, Math.min(rect.left, maxLeft));
    const top = openUpward ? Math.max(12, rect.top - estimatedHeight - 6) : Math.min(window.innerHeight - estimatedHeight - 12, rect.bottom + 6);
    setCoords({
      top,
      left: clampedLeft,
      width: menuWidth,
      openUpward
    });
  }, [options.length]);
  reactExports.useLayoutEffect(() => {
    if (!open) return;
    computePosition();
  }, [open, computePosition]);
  reactExports.useEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => computePosition();
    const onKeyDown = (e) => {
      var _a;
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        (_a = triggerRef.current) == null ? void 0 : _a.focus();
      }
    };
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, computePosition]);
  const handleToggle = () => {
    haptics.light();
    setOpen((prev) => !prev);
  };
  const handleSelect = (nextValue) => {
    var _a;
    haptics.light();
    onChange(nextValue);
    setOpen(false);
    (_a = triggerRef.current) == null ? void 0 : _a.focus();
  };
  const menuPortal = typeof document !== "undefined" ? reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && coords && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "fixed inset-0 z-[220]", "aria-hidden": false, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
          transition: { duration: 0.14 },
          onClick: () => setOpen(false),
          className: "fixed inset-0 bg-[#1F1B18]/18 dark:bg-black/40"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          id: listboxId,
          role: "listbox",
          "aria-label": ariaLabel,
          initial: {
            opacity: 0,
            scale: 0.96,
            y: coords.openUpward ? 6 : -6
          },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: {
            opacity: 0,
            scale: 0.96,
            y: coords.openUpward ? 4 : -4
          },
          transition: { duration: 0.16, ease: EASE_OUT_EXPO },
          style: {
            position: "fixed",
            top: coords.top,
            left: coords.left,
            width: coords.width
          },
          className: "rounded-2xl bg-[#FBF8F3] dark:bg-[#231E1A] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 p-1.5 shadow-[0_14px_34px_rgba(31,27,24,0.16),0_2px_8px_rgba(31,27,24,0.08)] dark:shadow-[0_16px_38px_rgba(0,0,0,0.55),0_2px_10px_rgba(0,0,0,0.35)] transform-gpu will-change-transform",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-0.5 max-h-[260px] overflow-y-auto custom-scrollbar", children: options.map((opt) => {
            const isSelected = opt.value === value;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                role: "option",
                "aria-selected": isSelected,
                onClick: () => handleSelect(opt.value),
                className: `w-full min-h-[40px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${isSelected ? "bg-[#DC5537]/12 dark:bg-[#F07A5B]/16 text-[#B63E23] dark:text-[#F5A087] font-semibold" : "text-[#1F1B18] dark:text-[#F4EEE6] hover:bg-[#1F1B18]/[0.045] dark:hover:bg-[#F4EEE6]/[0.06] font-medium"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs truncate", children: opt.label }),
                    opt.badge && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: `text-[10px] px-1.5 py-0.5 rounded-md shrink-0 ${isSelected ? "bg-[#DC5537]/15 dark:bg-[#F07A5B]/20 text-[#B63E23] dark:text-[#F5A087]" : "bg-[#EDE7DC] dark:bg-[#2F2722] text-[#6B6259] dark:text-[#A89C8E]"}`,
                        children: opt.badge
                      }
                    )
                  ] }),
                  isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Check,
                    {
                      size: 14,
                      className: "shrink-0 text-[#C94B30] dark:text-[#F07A5B]"
                    }
                  )
                ]
              },
              String(opt.value)
            );
          }) })
        }
      )
    ] }) }),
    document.body
  ) : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        ref: triggerRef,
        type: "button",
        role: "combobox",
        "aria-label": ariaLabel,
        "aria-expanded": open,
        "aria-haspopup": "listbox",
        "aria-controls": open ? listboxId : void 0,
        onClick: handleToggle,
        className: `w-full ${compact ? "min-h-[38px]" : "min-h-[40px]"} rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border transition-colors px-2.5 flex items-center justify-between gap-1.5 text-left outline-none ${open ? "border-[#C94B30]/55 dark:border-[#F07A5B]/60" : "border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 hover:border-[#1F1B18]/20 dark:hover:border-[#F4EEE6]/24"} ${className}`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: [
            selectedOption == null ? void 0 : selectedOption.label,
            (selectedOption == null ? void 0 : selectedOption.badge) ? ` · ${selectedOption.badge}` : ""
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.span,
            {
              animate: { rotate: open ? 180 : 0 },
              transition: SPRING_SNAPPY,
              className: "text-[#7A7066] dark:text-[#9A8E80] shrink-0 flex items-center",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14 })
            }
          )
        ]
      }
    ),
    menuPortal
  ] });
}
const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "user_profile", label: "Profile" },
  { id: "preferences", label: "Preferences" },
  { id: "habits_routines", label: "Habits" },
  { id: "facts", label: "Facts" },
  { id: "corrections", label: "Corrections" }
];
const MEMORY_PLACEHOLDERS = {
  user_profile: "Save a profile detail — preferred name, role, or location",
  preferences: "Set a response style — language, tone, or formatting preference",
  habits_routines: "Note a recurring routine, schedule, or daily workflow",
  facts: "Record a key fact, project detail, or important reference",
  corrections: "Add a permanent correction JARVIS should always follow"
};
const CATEGORY_SELECT_OPTIONS = [
  { value: "user_profile", label: "User Profile" },
  { value: "preferences", label: "Preferences" },
  { value: "habits_routines", label: "Habits & Routines" },
  { value: "facts", label: "Facts" },
  { value: "corrections", label: "Corrections" }
];
const PRIORITY_SELECT_OPTIONS = [
  { value: 5, label: "Priority 5", badge: "Core" },
  { value: 4, label: "Priority 4", badge: "High" },
  { value: 3, label: "Priority 3", badge: "Normal" },
  { value: 2, label: "Priority 2", badge: "Low" },
  { value: 1, label: "Priority 1", badge: "Note" }
];
const MemoryBankCard = ({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAll
}) => {
  const [filter, setFilter] = reactExports.useState("all");
  const [isAdding, setIsAdding] = reactExports.useState(false);
  const [newCategory, setNewCategory] = reactExports.useState("user_profile");
  const [newContent, setNewContent] = reactExports.useState("");
  const [newImportance, setNewImportance] = reactExports.useState(5);
  const [editingId, setEditingId] = reactExports.useState(null);
  const [editCategory, setEditCategory] = reactExports.useState("facts");
  const [editContent, setEditContent] = reactExports.useState("");
  const [editImportance, setEditImportance] = reactExports.useState(4);
  const [confirmClear, setConfirmClear] = reactExports.useState(false);
  const visibleMemories = filter === "all" ? memories : memories.filter((m) => m.category === filter);
  const handleAddSubmit = (e) => {
    e.preventDefault();
    const clean = newContent.trim();
    if (!clean) return;
    haptics.success();
    onAddMemory(newCategory, clean, newImportance);
    setNewContent("");
    setIsAdding(false);
  };
  const startEditing = (item) => {
    haptics.light();
    setIsAdding(false);
    setEditingId(item.id);
    setEditCategory(item.category);
    setEditContent(item.content);
    setEditImportance(item.importance);
  };
  const cancelEditing = () => {
    haptics.light();
    setEditingId(null);
    setEditContent("");
  };
  const handleEditSubmit = (e, id) => {
    e.preventDefault();
    const clean = editContent.trim();
    if (!clean) return;
    haptics.success();
    onUpdateMemory(id, {
      category: editCategory,
      content: clean,
      importance: editImportance
    });
    setEditingId(null);
    setEditContent("");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Memory Bank" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 tabular-nums", children: [
            memories.length,
            " ",
            memories.length === 1 ? "entry" : "entries",
            " saved"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.button,
        {
          type: "button",
          whileTap: { scale: 0.94 },
          transition: SPRING_SNAPPY,
          onClick: () => {
            haptics.light();
            setEditingId(null);
            setIsAdding((v) => !v);
          },
          className: "min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center gap-1.5 shrink-0 whitespace-nowrap",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.span,
              {
                animate: { rotate: isAdding ? 45 : 0 },
                transition: SPRING_SNAPPY,
                className: "flex items-center justify-center",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 14 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isAdding ? "Close" : "Add" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: isAdding && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.form,
      {
        initial: { opacity: 0, height: 0, y: -6 },
        animate: { opacity: 1, height: "auto", y: 0 },
        exit: { opacity: 0, height: 0, y: -6 },
        transition: { duration: 0.26, ease: EASE_OUT_EXPO },
        onSubmit: handleAddSubmit,
        className: "overflow-hidden",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset p-3 space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ClaySelect,
              {
                value: newCategory,
                options: CATEGORY_SELECT_OPTIONS,
                onChange: setNewCategory,
                ariaLabel: "Memory category"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ClaySelect,
              {
                value: newImportance,
                options: PRIORITY_SELECT_OPTIONS,
                onChange: setNewImportance,
                ariaLabel: "Memory importance"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              value: newContent,
              onChange: (e) => setNewContent(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setIsAdding(false);
                } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleAddSubmit(e);
                }
              },
              rows: 2,
              placeholder: MEMORY_PLACEHOLDERS[newCategory],
              maxLength: 220,
              className: "w-full rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 px-3 py-2 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none resize-none leading-relaxed"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "submit",
              disabled: !newContent.trim(),
              className: "w-full min-h-[40px] rounded-xl clay-btn-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Save to Memory Bank" })
              ]
            }
          )
        ] })
      },
      "add-memory-form"
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar", children: CATEGORIES.map((cat) => {
      const active = filter === cat.id;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setFilter(cat.id);
          },
          className: `relative min-h-[34px] px-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${active ? "text-white" : "bg-[#EDE7DC]/70 dark:bg-[#2A231E] text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6]"}`,
          children: [
            active && /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.span,
              {
                layoutId: "memory-category-pill",
                transition: SPRING_SNAPPY,
                className: "absolute inset-0 rounded-xl clay-btn-teal",
                "aria-hidden": "true"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10", children: cat.label })
          ]
        },
        cat.id
      );
    }) }),
    visibleMemories.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 4 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.22, ease: EASE_FLUID },
        className: "rounded-2xl clay-inset px-3.5 py-4 text-center space-y-1",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-medium text-[#4A4139] dark:text-[#EAE2D7]", children: memories.length === 0 ? "No memories yet" : "Nothing in this category" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#73685E] dark:text-[#A89C8E]", children: memories.length === 0 ? "Details learned from chat or added manually appear here." : "Tap Add to save one here." })
        ]
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-60 overflow-y-auto space-y-2 pr-0.5 custom-scrollbar", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: visibleMemories.map((item) => {
      const isEditingThis = editingId === item.id;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0, y: 6 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -4 },
          transition: { duration: 0.18, ease: EASE_OUT_EXPO },
          className: "rounded-2xl clay-surface-soft px-3.5 py-2.5 transform-gpu",
          children: isEditingThis ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "form",
            {
              onSubmit: (e) => handleEditSubmit(e, item.id),
              className: "space-y-2.5",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ClaySelect,
                    {
                      value: editCategory,
                      options: CATEGORY_SELECT_OPTIONS,
                      onChange: setEditCategory,
                      ariaLabel: "Edit memory category",
                      compact: true
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ClaySelect,
                    {
                      value: editImportance,
                      options: PRIORITY_SELECT_OPTIONS,
                      onChange: setEditImportance,
                      ariaLabel: "Edit memory priority",
                      compact: true
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "textarea",
                  {
                    value: editContent,
                    onChange: (e) => setEditContent(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        cancelEditing();
                      } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        handleEditSubmit(e, item.id);
                      }
                    },
                    rows: 2,
                    placeholder: MEMORY_PLACEHOLDERS[editCategory],
                    maxLength: 220,
                    "aria-label": "Edit memory text",
                    autoFocus: true,
                    className: "w-full rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/12 dark:border-[#F4EEE6]/14 px-3 py-2 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none resize-none leading-relaxed"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: cancelEditing,
                      className: "min-h-[34px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#5A5148] dark:text-[#C9BEB0] flex items-center gap-1",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 12 }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Cancel" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "submit",
                      disabled: !editContent.trim(),
                      className: "min-h-[34px] px-3.5 rounded-xl clay-btn-primary text-[11px] font-semibold flex items-center gap-1 disabled:opacity-45",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12 }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Save" })
                      ]
                    }
                  )
                ] })
              ]
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] font-medium", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: MEMORY_CATEGORY_LABELS[item.category] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: " · " }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono tabular-nums", children: [
                  "P",
                  item.importance,
                  "/5"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#1F1B18] dark:text-[#F4EEE6] leading-relaxed mt-0.5 break-words", children: item.content })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-0.5 shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => startEditing(item),
                  "aria-label": "Edit memory",
                  className: "min-h-[36px] min-w-[36px] rounded-xl text-[#7A7066] hover:text-[#1F1B18] hover:bg-[#1F1B18]/[0.06] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6] dark:hover:bg-[#F4EEE6]/[0.08] flex items-center justify-center transition-colors",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 13 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    haptics.light();
                    onDeleteMemory(item.id);
                  },
                  "aria-label": "Delete memory",
                  className: "min-h-[36px] min-w-[36px] rounded-xl text-[#8A8075] hover:text-[#B93232] hover:bg-[#C93B3B]/10 dark:text-[#9A8E80] dark:hover:text-[#F27D76] dark:hover:bg-[#F27D76]/14 flex items-center justify-center transition-colors",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14 })
                }
              )
            ] })
          ] })
        },
        item.id
      );
    }) }) }),
    memories.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1 flex items-center justify-end gap-2", children: confirmClear ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => setConfirmClear(false),
          className: "min-h-[34px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-medium text-[#5A5148] dark:text-[#C9BEB0]",
          children: "Cancel"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.medium();
            setEditingId(null);
            onClearAll();
            setConfirmClear(false);
          },
          className: "min-h-[34px] px-2.5 rounded-xl clay-btn-danger text-[11px] font-semibold",
          children: "Confirm Clear"
        }
      )
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: () => {
          haptics.light();
          setConfirmClear(true);
        },
        className: "min-h-[34px] px-2.5 rounded-xl text-[11px] font-medium text-[#8E2A1C] hover:bg-[#C93B3B]/10 dark:text-[#F27D76] dark:hover:bg-[#F27D76]/14 transition-colors",
        children: "Clear All"
      }
    ) })
  ] });
};
const GeminiApiKeyCard = () => {
  const [apiKeyInput, setApiKeyInput] = reactExports.useState(() => getCustomApiKey());
  const [savedApiKey, setSavedApiKey] = reactExports.useState(() => getCustomApiKey());
  const [showApiKey, setShowApiKey] = reactExports.useState(false);
  const [apiKeyError, setApiKeyError] = reactExports.useState(null);
  const [apiKeyNotice, setApiKeyNotice] = reactExports.useState(null);
  const handleSaveApiKey = () => {
    haptics.light();
    setApiKeyError(null);
    setApiKeyNotice(null);
    const result = setCustomApiKey(apiKeyInput);
    if (!result.ok) {
      haptics.error();
      setApiKeyError(result.error || "Invalid API key.");
      return;
    }
    setApiKeyInput(result.value);
    setSavedApiKey(result.value);
    setApiKeyNotice(result.value ? "API key saved." : "API key cleared.");
    haptics.success();
    window.setTimeout(() => setApiKeyNotice(null), 2400);
  };
  const handleClearApiKey = () => {
    haptics.light();
    clearCustomApiKey();
    setApiKeyInput("");
    setSavedApiKey("");
    setShowApiKey(false);
    setApiKeyError(null);
    setApiKeyNotice("Using built-in default.");
    window.setTimeout(() => setApiKeyNotice(null), 2400);
  };
  const hasSavedKey = savedApiKey.length > 0;
  const hasUnsavedKeyChanges = apiKeyInput.trim() !== savedApiKey;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#DC5537] dark:text-[#F07A5B] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Gemini API Key" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Stored locally on this device" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "span",
        {
          className: `text-[11px] font-medium whitespace-nowrap shrink-0 ${hasSavedKey ? "text-[#2C6E63] dark:text-[#63BEB9]" : "text-[#7A7066] dark:text-[#9A8E80]"}`,
          children: hasSavedKey ? "Custom" : "Default"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: showApiKey ? "text" : "password",
            value: apiKeyInput,
            onChange: (e) => {
              setApiKeyInput(e.target.value);
              setApiKeyError(null);
              setApiKeyNotice(null);
            },
            placeholder: "Paste your Gemini API key",
            autoComplete: "off",
            spellCheck: false,
            "aria-label": "Gemini API key",
            className: "w-full min-h-[44px] pl-3.5 pr-11 rounded-2xl clay-inset text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8E8479] dark:placeholder:text-[#8E8275] focus:outline-none font-mono"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              setShowApiKey((v) => !v);
            },
            "aria-label": showApiKey ? "Hide Gemini API key" : "Show Gemini API key",
            className: "absolute right-1.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6] transition-colors",
            children: showApiKey ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 16 })
          }
        )
      ] }),
      apiKeyError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#B93829] dark:text-[#F27D76] font-medium px-0.5", children: apiKeyError }),
      apiKeyNotice && !apiKeyError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#2C6E63] dark:text-[#63BEB9] font-medium px-0.5", children: apiKeyNotice }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleSaveApiKey,
            disabled: !apiKeyInput.trim() || !hasUnsavedKeyChanges && hasSavedKey,
            className: "flex-1 min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold disabled:opacity-50",
            children: "Save Key"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: handleClearApiKey,
            disabled: !hasSavedKey && !apiKeyInput,
            className: "min-h-[42px] px-3.5 rounded-2xl clay-btn-soft text-xs font-semibold text-[#5E544B] dark:text-[#C9BEB0] flex items-center justify-center gap-1.5 disabled:opacity-45",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 13 }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear" })
            ]
          }
        )
      ] })
    ] })
  ] });
};
const DEFAULT_PERMS = {
  accessibility: false,
  callPhone: false,
  contacts: false,
  overlay: false,
  dndPolicy: false,
  writeSettings: false,
  batteryUnrestricted: false,
  screenShareActive: false,
  screenShareMode: "none",
  canAccessibilityScreenshot: false
};
const DEFAULT_TORCH = {
  supported: false,
  strengthSupported: false,
  enabled: false,
  level: 0,
  maxLevel: 1,
  defaultLevel: 1,
  percent: 0
};
const MobileAutomationBridgeCard = () => {
  const isNativeApk = isNativeApp();
  const [perms, setPerms] = reactExports.useState(DEFAULT_PERMS);
  const [torch, setTorch] = reactExports.useState(DEFAULT_TORCH);
  const [torchDraftPct, setTorchDraftPct] = reactExports.useState(0);
  const [autoVision, setAutoVision] = reactExports.useState(() => getAutoScreenVisionEnabled());
  const [busyAction, setBusyAction] = reactExports.useState(null);
  const lastTorchCallRef = reactExports.useRef(0);
  const pendingTorchTimerRef = reactExports.useRef(null);
  const refreshStatus = reactExports.useCallback(() => {
    if (!isNativeApk) return;
    void getNativePermissionsStatus().then(setPerms);
    void getNativeTorchInfo().then((info) => {
      setTorch(info);
      setTorchDraftPct(info.enabled ? info.percent : 0);
    });
  }, [isNativeApk]);
  reactExports.useEffect(() => {
    if (!isNativeApk) return;
    refreshStatus();
    const unsubState = subscribeNativeScreenShareState((ev) => {
      setPerms((prev) => ({
        ...prev,
        screenShareActive: Boolean(ev.active),
        screenShareMode: ev.mode || "none"
      }));
    });
    const unsubTorch = subscribeNativeTorchState((info) => {
      setTorch(info);
      setTorchDraftPct(info.enabled ? info.percent : 0);
    });
    window.addEventListener("focus", refreshStatus);
    document.addEventListener("visibilitychange", refreshStatus);
    return () => {
      unsubState();
      unsubTorch();
      if (pendingTorchTimerRef.current !== null) {
        window.clearTimeout(pendingTorchTimerRef.current);
      }
      window.removeEventListener("focus", refreshStatus);
      document.removeEventListener("visibilitychange", refreshStatus);
    };
  }, [isNativeApk, refreshStatus]);
  const applyTorchValue = reactExports.useCallback((pct, immediate = false) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setTorchDraftPct(clamped);
    const run = () => {
      lastTorchCallRef.current = Date.now();
      void setNativeTorchIntensity(clamped).then((updated) => {
        setTorch(updated);
        setTorchDraftPct(updated.enabled ? updated.percent : 0);
      });
    };
    if (pendingTorchTimerRef.current !== null) {
      window.clearTimeout(pendingTorchTimerRef.current);
      pendingTorchTimerRef.current = null;
    }
    const elapsed = Date.now() - lastTorchCallRef.current;
    if (immediate || elapsed >= 75) {
      run();
    } else {
      pendingTorchTimerRef.current = window.setTimeout(run, 75 - elapsed);
    }
  }, []);
  if (!isNativeApk) {
    return null;
  }
  const grantedCoreCount = [
    perms.accessibility,
    perms.callPhone,
    perms.contacts,
    perms.overlay,
    perms.writeSettings,
    perms.dndPolicy,
    perms.batteryUnrestricted
  ].filter(Boolean).length;
  const handleToggleScreenShare = async () => {
    haptics.medium();
    setBusyAction("screen_share");
    try {
      if (perms.screenShareActive) {
        await stopNativeScreenShare();
      } else {
        await startNativeScreenShare("auto", 1400);
      }
      refreshStatus();
    } finally {
      setBusyAction(null);
    }
  };
  const handleFullMediaProjection = async () => {
    haptics.medium();
    setBusyAction("media_projection");
    try {
      await startNativeScreenShare("media_projection", 1200);
      refreshStatus();
    } finally {
      setBusyAction(null);
    }
  };
  const handleToggleAutoVision = () => {
    haptics.light();
    const next = !autoVision;
    setAutoVision(next);
    setAutoScreenVisionEnabled(next);
  };
  const handleToggleFlashlight = () => {
    haptics.medium();
    if (torch.enabled) {
      applyTorchValue(0, true);
    } else {
      const target = torchDraftPct > 0 ? torchDraftPct : 100;
      applyTorchValue(target, true);
    }
  };
  const StatusBadge = ({ active }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: `text-[11px] font-semibold whitespace-nowrap shrink-0 px-2 py-1 rounded-lg ${active ? "bg-[#EAF5F2] dark:bg-[#192F2B] text-[#1E5950] dark:text-[#63BEB9]" : "text-[#8A8075] dark:text-[#8E8275]"}`,
      children: active ? "Active" : "Off"
    }
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2.5 min-w-0", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Android Native Control" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Screen vision, calls, contacts & system access" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] font-mono tabular-nums font-semibold px-2.5 py-1 rounded-xl clay-inset text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: [
        grantedCoreCount,
        "/7"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          perms.screenShareActive ? /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { size: 15, className: "text-[#2C6E63] dark:text-[#63BEB9] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(MonitorOff, { size: 15, className: "text-[#6B6259] dark:text-[#A89C8E] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Live Screen Share" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.screenShareActive ? perms.screenShareMode === "media_projection" ? "Streaming full screen (MediaProjection)" : "Streaming screen vision (Accessibility)" : "Lets JARVIS see your screen before every tap" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
          !perms.screenShareActive && !perms.accessibility && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              disabled: busyAction !== null,
              onClick: () => void handleFullMediaProjection(),
              className: "min-h-[36px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap",
              children: "Full"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              disabled: busyAction !== null,
              onClick: () => void handleToggleScreenShare(),
              className: `min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap ${perms.screenShareActive ? "clay-btn-danger" : "clay-btn-teal"}`,
              children: perms.screenShareActive ? "Stop" : "Start"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          role: "switch",
          "aria-checked": autoVision,
          onClick: handleToggleAutoVision,
          className: "w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.02] dark:hover:bg-[#F4EEE6]/[0.03] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Auto Screen Vision in Live Call" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Automatically stream screen during voice calls" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: `w-11 h-6 rounded-full p-0.5 transition-colors duration-150 shrink-0 flex items-center ${autoVision ? "clay-btn-teal" : "bg-[#DED6C9] dark:bg-[#2F2822]"}`,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.span,
                  {
                    initial: false,
                    animate: { x: autoVision ? 20 : 0 },
                    transition: SPRING_SNAPPY,
                    className: "w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm transform-gpu"
                  }
                )
              }
            )
          ]
        }
      )
    ] }),
    torch.supported && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset px-3.5 py-3 space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Flashlight,
            {
              size: 15,
              className: `shrink-0 transition-colors ${torch.enabled ? "text-[#D66A36] dark:text-[#F09A5B]" : "text-[#6B6259] dark:text-[#A89C8E]"}`
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Flashlight Intensity" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: torch.enabled ? torch.strengthSupported ? `ON · ${torchDraftPct}% (Level ${torch.level}/${torch.maxLevel})` : "Flashlight ON" : torch.strengthSupported ? `OFF · ${torch.maxLevel} brightness levels available` : "ON/OFF supported on this LED" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleToggleFlashlight,
            className: `min-h-[34px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 ${torch.enabled ? "clay-btn-primary" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
            children: torch.enabled ? "Turn Off" : "Turn On"
          }
        )
      ] }),
      torch.strengthSupported && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 pt-0.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "py-1 flex items-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "range",
            min: 0,
            max: 100,
            step: 5,
            value: torchDraftPct,
            "aria-label": "Flashlight brightness intensity",
            style: { "--slider-pct": `${torchDraftPct}%` },
            onChange: (e) => applyTorchValue(Number(e.target.value)),
            onPointerUp: () => haptics.light(),
            className: "clay-slider clay-slider-warm"
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-4 gap-1.5", children: [
          { label: "Low", value: 25 },
          { label: "Med", value: 50 },
          { label: "High", value: 75 },
          { label: "Max", value: 100 }
        ].map((preset) => {
          const active = torch.enabled && Math.abs(torchDraftPct - preset.value) <= 10;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                haptics.light();
                applyTorchValue(preset.value, true);
              },
              className: `min-h-[30px] rounded-xl text-[11px] font-semibold transition-colors ${active ? "clay-btn-primary" : "clay-btn-soft text-[#5E544B] dark:text-[#C9BEB0]"}`,
              children: preset.label
            },
            preset.label
          );
        }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Hand, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Screen Control & Vision" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.accessibility ? "Accessibility active · Reads UI & auto-sends" : "Required for auto-send, auto-play & exact taps" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void openNativeAccessibilitySettings();
            },
            className: `min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 ${perms.accessibility ? "clay-btn-soft text-[#2C6E63] dark:text-[#63BEB9]" : "clay-btn-primary"}`,
            children: perms.accessibility ? "Active" : "Enable"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneCall, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Direct Phone Calls" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.callPhone ? "Calls connect immediately hands-free" : "Place calls directly without tapping dialer" })
          ] })
        ] }),
        perms.callPhone ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void requestNativeCallPermission().then((granted) => {
                setPerms((p) => ({ ...p, callPhone: granted }));
                if (granted) haptics.success();
              });
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Contact, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Phone Contacts" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.contacts ? "Can call & WhatsApp anyone in phonebook" : "Required to call or WhatsApp saved contacts" })
          ] })
        ] }),
        perms.contacts ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void requestNativeContactsPermission().then((granted) => {
                setPerms((p) => ({ ...p, contacts: granted }));
                if (granted) haptics.success();
              });
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Display Over Other Apps" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.overlay ? "Background app launching unlocked" : "Lets JARVIS launch apps from background" })
          ] })
        ] }),
        perms.overlay ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void openNativeOverlaySettings();
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Modify System Settings" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.writeSettings ? "Direct screen brightness control active" : "Required for hands-free brightness control" })
          ] })
        ] }),
        perms.writeSettings ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void openNativeWriteSettingsPermission();
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(BellOff, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Do Not Disturb Access" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.dndPolicy ? "Can toggle DND & silent mode directly" : "Allow JARVIS to toggle Do Not Disturb" })
          ] })
        ] }),
        perms.dndPolicy ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void openNativeDndPolicySettings();
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(BatteryCharging, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Background Battery" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: perms.batteryUnrestricted ? "Unrestricted background execution active" : "Keep voice & screen vision alive in background" })
          ] })
        ] }),
        perms.batteryUnrestricted ? /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { active: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void requestNativeUnrestrictedBattery().then(() => refreshStatus());
            },
            className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] })
    ] })
  ] });
};
const PIP_INSTALL_CMD = "pip install pyautogui psutil pyperclip pygetwindow pillow pycaw comtypes screen-brightness-control";
const LocalBridgeCard = () => {
  var _a, _b, _c, _d;
  const [urlInput, setUrlInput] = reactExports.useState(() => getBridgeUrl());
  const [tokenInput, setTokenInput] = reactExports.useState(() => getBridgeToken());
  const [showToken, setShowToken] = reactExports.useState(false);
  const [showGuide, setShowGuide] = reactExports.useState(false);
  const [saveMessage, setSaveMessage] = reactExports.useState(null);
  const [saveError, setSaveError] = reactExports.useState(null);
  const [testing, setTesting] = reactExports.useState(false);
  const [copiedCmd, setCopiedCmd] = reactExports.useState(false);
  const [health, setHealth] = reactExports.useState(null);
  reactExports.useEffect(() => {
    if (isAndroidDevice()) return;
    let active = true;
    void testLocalBridgeHealth(getBridgeUrl(), getBridgeToken()).then((res) => {
      if (active && res.online) {
        setHealth(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const handleSave = () => {
    const res = setBridgeUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || "Enter a valid Desktop Bridge URL.");
      setSaveMessage(null);
      return;
    }
    setBridgeToken(tokenInput);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage("Desktop Bridge saved.");
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2200);
  };
  const handleTest = async () => {
    haptics.light();
    setTesting(true);
    setSaveError(null);
    const result = await testLocalBridgeHealth(urlInput, tokenInput);
    setHealth(result);
    setTesting(false);
    if (result.online) haptics.success();
    else haptics.error();
  };
  const handleDownloadScript = async () => {
    haptics.medium();
    const { JARVIS_OS_BRIDGE_PYTHON_SCRIPT } = await __vitePreload(async () => {
      const { JARVIS_OS_BRIDGE_PYTHON_SCRIPT: JARVIS_OS_BRIDGE_PYTHON_SCRIPT2 } = await import("./pcBridgeScript-QxZzxPLX.js");
      return { JARVIS_OS_BRIDGE_PYTHON_SCRIPT: JARVIS_OS_BRIDGE_PYTHON_SCRIPT2 };
    }, true ? [] : void 0);
    const blob = new Blob([JARVIS_OS_BRIDGE_PYTHON_SCRIPT], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jarvis_os_bridge.py";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  const handleCopyCommand = () => {
    if (!navigator.clipboard) return;
    void navigator.clipboard.writeText(PIP_INSTALL_CMD).then(() => {
      haptics.light();
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    });
  };
  const capabilityTags = (health == null ? void 0 : health.online) ? [
    ((_a = health.capabilities) == null ? void 0 : _a.screenVision) !== false ? "Screen Vision" : null,
    ((_b = health.capabilities) == null ? void 0 : _b.windowControl) !== false ? "Windows" : null,
    ((_c = health.capabilities) == null ? void 0 : _c.mouseKeyboard) !== false ? "Input" : null,
    ((_d = health.capabilities) == null ? void 0 : _d.audioControl) !== false ? "Audio" : null,
    health.mcpEnabled ? "MCP" : null
  ].filter((v) => Boolean(v)) : [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Desktop PC Automation" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: (health == null ? void 0 : health.online) ? `Connected · v${health.version || "4.0"}${health.hostname ? ` (${health.hostname})` : ""}` : "Local companion bridge for Windows, macOS & Linux" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: handleDownloadScript,
          className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9] flex items-center gap-1.5 shrink-0",
          title: "Download jarvis_os_bridge.py v4.0",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 13 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "v4 Script" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          type: "url",
          value: urlInput,
          onChange: (e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
          },
          placeholder: `${DEFAULT_LOCAL_BRIDGE_URL} (Local PC Bridge)`,
          "aria-label": "Desktop Bridge URL",
          className: "w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: showToken ? "text" : "password",
            value: tokenInput,
            onChange: (e) => setTokenInput(e.target.value),
            placeholder: "Bridge access token (leave blank if unset)",
            "aria-label": "Desktop Bridge token",
            className: "w-full min-h-[44px] rounded-2xl clay-inset pl-3.5 pr-11 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setShowToken((v) => !v),
            "aria-label": showToken ? "Hide bridge token" : "Show bridge token",
            className: "absolute right-1.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6]",
            children: showToken ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 15 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 15 })
          }
        )
      ] })
    ] }),
    saveError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-medium text-[#B93232] dark:text-[#F27D76] px-0.5", children: saveError }),
    saveMessage && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1 px-0.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12 }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: saveMessage })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: handleSave,
          className: "min-h-[42px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]",
          children: "Save"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => void handleTest(),
          disabled: testing,
          className: "min-h-[42px] rounded-2xl clay-btn-teal text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
          children: [
            testing ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }) : null,
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: testing ? "Checking..." : "Test Bridge" })
          ]
        }
      )
    ] }),
    health && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `rounded-2xl px-3.5 py-2.5 text-xs space-y-2 ${health.online ? "bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]" : "bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]"}`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2", children: [
            health.online ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold tabular-nums", children: health.online ? `Connected · ${health.platform || "Desktop OS"} (${health.latencyMs}ms)` : "Bridge offline" }),
              !health.online && health.error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mt-0.5 leading-relaxed opacity-90", children: health.error })
            ] })
          ] }),
          capabilityTags.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5 pl-5", children: capabilityTags.map((tag) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/70 dark:bg-[#12221F] text-[#1E5950] dark:text-[#84D8CE]",
              children: tag
            },
            tag
          )) })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => {
          haptics.light();
          setShowGuide((v) => !v);
        },
        className: "w-full min-h-[40px] px-3.5 rounded-2xl bg-[#EDE7DC]/55 dark:bg-[#2A231E]/90 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between transition-colors",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "PC Quick Setup" }),
          showGuide ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14 })
        ]
      }
    ),
    showGuide && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-2.5 leading-relaxed", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("ol", { className: "space-y-1.5 list-decimal list-inside", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Download ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "jarvis_os_bridge.py" }),
          " using ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "v4 Script" }),
          " above."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Run ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "python jarvis_os_bridge.py" }),
          " on your PC (works out-of-the-box on Windows)."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Tap ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Test Bridge" }),
          " to verify live connection."
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pt-1 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08] space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-semibold uppercase tracking-wider text-[#6B6259] dark:text-[#A89C8E]", children: "Optional Full Python Extras" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleCopyCommand,
              className: "px-2 py-1 rounded-lg clay-btn-soft text-[10px] font-semibold flex items-center gap-1 text-[#2C6769] dark:text-[#63BEB9]",
              children: [
                copiedCmd ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 11 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 11 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copiedCmd ? "Copied" : "Copy" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-[10px] break-all opacity-90", children: PIP_INSTALL_CMD })
      ] })
    ] })
  ] });
};
const SectionLabel = ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7A7066] dark:text-[#9A8E80]", children });
const SettingToggleRow = React.memo(
  ({ title, description, checked, onChange }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      onClick: () => {
        haptics.light();
        onChange(!checked);
      },
      className: "w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5", children: description })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: `w-12 h-7 rounded-full p-1 transition-colors duration-150 shrink-0 flex items-center justify-start ${checked ? "clay-btn-teal" : "clay-inset"}`,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.span,
              {
                initial: false,
                animate: { x: checked ? 20 : 0 },
                transition: SPRING_SNAPPY,
                className: "w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm transform-gpu"
              }
            )
          }
        )
      ]
    }
  )
);
SettingToggleRow.displayName = "SettingToggleRow";
const SettingsSheetContent = ({
  settings,
  wakeWordSupported,
  wakeWordPermissionDenied,
  wakeLockActive,
  memories,
  onUpdateSetting,
  onPreviewVoice,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearMemories,
  onOpenContacts
}) => {
  const isDesktopPc = !isAndroidDevice();
  const [showHapticsSlider, setShowHapticsSlider] = reactExports.useState(false);
  const [hapticsIntensity, setHapticsIntensityState] = reactExports.useState(() => getHapticsIntensity());
  const latestHapticsIntensityRef = reactExports.useRef(hapticsIntensity);
  const lastPreviewedIntensityRef = reactExports.useRef(null);
  const lastHapticPreviewRef = reactExports.useRef(0);
  const trailingHapticTimerRef = reactExports.useRef(null);
  const [showRemoteBridge, setShowRemoteBridge] = reactExports.useState(() => {
    const customBridge = getBridgeUrl().trim();
    return Boolean(customBridge) && customBridge !== DEFAULT_LOCAL_BRIDGE_URL;
  });
  reactExports.useEffect(() => {
    return () => {
      if (trailingHapticTimerRef.current !== null) {
        window.clearTimeout(trailingHapticTimerRef.current);
        trailingHapticTimerRef.current = null;
      }
    };
  }, []);
  const fireHapticPreview = (value) => {
    lastHapticPreviewRef.current = Date.now();
    lastPreviewedIntensityRef.current = value;
    haptics.preview(value);
  };
  const handleHapticsIntensityChange = (nextVal, forcePreview = false) => {
    const saved = setHapticsIntensity(nextVal);
    latestHapticsIntensityRef.current = saved;
    setHapticsIntensityState(saved);
    if (!settings.haptics) {
      onUpdateSetting("haptics", true);
    }
    if (trailingHapticTimerRef.current !== null) {
      window.clearTimeout(trailingHapticTimerRef.current);
      trailingHapticTimerRef.current = null;
    }
    const now = Date.now();
    if (forcePreview || now - lastHapticPreviewRef.current >= 95) {
      fireHapticPreview(saved);
    } else {
      trailingHapticTimerRef.current = window.setTimeout(() => {
        trailingHapticTimerRef.current = null;
        fireHapticPreview(latestHapticsIntensityRef.current);
      }, 95);
    }
  };
  const handleHapticsReleasePreview = () => {
    const hadPending = trailingHapticTimerRef.current !== null;
    if (hadPending && trailingHapticTimerRef.current !== null) {
      window.clearTimeout(trailingHapticTimerRef.current);
      trailingHapticTimerRef.current = null;
    }
    const current = latestHapticsIntensityRef.current;
    const elapsed = Date.now() - lastHapticPreviewRef.current;
    if (hadPending || lastPreviewedIntensityRef.current !== current || elapsed >= 120) {
      fireHapticPreview(current);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 pb-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PWAInstallButton, { variant: "card" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Directory" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl clay-card overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            onOpenContacts();
          },
          className: "w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 17 }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Contacts" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Google & phone directory for calls and messages" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Preferences" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 py-3.5 space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Languages, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Assistant Language" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5", children: [
                "Locked strictly to ",
                ASSISTANT_LANGUAGE_META[settings.language].subtitle
              ] })
            ] })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-2", children: ALLOWED_ASSISTANT_LANGUAGES.map((langId) => {
            const meta = ASSISTANT_LANGUAGE_META[langId];
            const isSelected = settings.language === langId;
            return /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                "aria-pressed": isSelected,
                onClick: () => {
                  haptics.light();
                  onUpdateSetting("language", langId);
                },
                className: `min-h-[42px] px-2.5 py-2 rounded-2xl text-xs font-semibold transition-colors ${isSelected ? "clay-btn-teal text-white" : "clay-btn-soft text-[#4E463F] dark:text-[#D4C9BC]"}`,
                children: meta.label
              },
              langId
            );
          }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Background Live Voice",
            description: wakeWordPermissionDenied ? "Microphone permission blocked" : "Auto-start live voice in background when JARVIS opens",
            checked: settings.wakeWord,
            onChange: (val) => onUpdateSetting("wakeWord", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Keep Screen Awake",
            description: wakeLockActive ? "Active while listening" : "Prevent screen sleep during voice sessions",
            checked: settings.keepAwake,
            onChange: (val) => onUpdateSetting("keepAwake", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Web Search",
            description: "Include live Google Search results",
            checked: settings.webSearch,
            onChange: (val) => onUpdateSetting("webSearch", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Device Automation",
            description: "Allow apps, screen, and hardware actions",
            checked: settings.hardwareTools,
            onChange: (val) => onUpdateSetting("hardwareTools", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Memory",
            description: "Remember facts and preferences",
            checked: settings.memory,
            onChange: (val) => onUpdateSetting("memory", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Spoken Replies",
            description: "Read responses aloud automatically",
            checked: settings.spokenReplies,
            onChange: (val) => onUpdateSetting("spokenReplies", val)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  setShowHapticsSlider((prev) => !prev);
                },
                "aria-expanded": showHapticsSlider,
                "aria-controls": "haptics-intensity-panel",
                className: "min-w-0 flex-1 flex items-center justify-between gap-2 text-left",
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Haptics" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      motion.span,
                      {
                        animate: { rotate: showHapticsSlider ? 180 : 0 },
                        transition: SPRING_SNAPPY,
                        className: "text-[#8A8075] dark:text-[#8E8275] inline-flex",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14 })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 truncate", children: settings.haptics ? `Vibration intensity · ${hapticsIntensity}% (${getHapticsIntensityLabel(hapticsIntensity)})` : "Tap to adjust vibration intensity" })
                ] })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                role: "switch",
                "data-no-global-haptic": "true",
                "aria-label": "Toggle haptic feedback",
                "aria-checked": settings.haptics,
                onClick: (e) => {
                  e.stopPropagation();
                  const next = !settings.haptics;
                  onUpdateSetting("haptics", next);
                  if (next) {
                    haptics.preview(hapticsIntensity);
                  }
                },
                className: `w-12 h-7 rounded-full p-1 transition-colors duration-150 shrink-0 flex items-center justify-start ${settings.haptics ? "clay-btn-teal" : "clay-inset"}`,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.span,
                  {
                    initial: false,
                    animate: { x: settings.haptics ? 20 : 0 },
                    transition: SPRING_SNAPPY,
                    className: "w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm transform-gpu"
                  }
                )
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: showHapticsSlider && /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              id: "haptics-intensity-panel",
              initial: { height: 0, opacity: 0 },
              animate: { height: "auto", opacity: 1 },
              exit: { height: 0, opacity: 0 },
              transition: { duration: 0.22, ease: EASE_OUT_EXPO },
              className: "overflow-hidden",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 pb-3.5 pt-1 space-y-2.5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset px-3.5 py-3 space-y-2.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-semibold text-[#5E544B] dark:text-[#C9BEB0]", children: "Vibration Intensity" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] font-mono tabular-nums font-semibold px-2 py-0.5 rounded-lg bg-[#2C6769]/12 dark:bg-[#63BEB9]/16 text-[#2C6769] dark:text-[#63BEB9]", children: [
                    hapticsIntensity,
                    "% · ",
                    getHapticsIntensityLabel(hapticsIntensity)
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "py-1.5 flex items-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "range",
                    min: 10,
                    max: 100,
                    step: 5,
                    value: hapticsIntensity,
                    "aria-label": "Haptic vibration intensity",
                    style: {
                      "--slider-pct": `${(hapticsIntensity - 10) / 90 * 100}%`
                    },
                    onChange: (e) => handleHapticsIntensityChange(Number(e.target.value)),
                    onPointerUp: handleHapticsReleasePreview,
                    onTouchEnd: handleHapticsReleasePreview,
                    className: "clay-slider"
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-1.5", children: [
                  { label: "Gentle", value: 15 },
                  { label: "Balanced", value: 55 },
                  { label: "Strong", value: 100 }
                ].map((preset) => {
                  const isSelected = Math.abs(hapticsIntensity - preset.value) <= 5;
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleHapticsIntensityChange(preset.value, true),
                      className: `min-h-[32px] rounded-xl text-[11px] font-semibold transition-colors ${isSelected ? "clay-btn-teal" : "clay-btn-soft text-[#5E544B] dark:text-[#C9BEB0]"}`,
                      children: preset.label
                    },
                    preset.label
                  );
                }) })
              ] }) })
            }
          ) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Voice" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        VoiceEngineCard,
        {
          selectedEngine: settings.voiceEngine,
          onChangeEngine: (engine) => onUpdateSetting("voiceEngine", engine),
          onPreviewVoice
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Memory" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        MemoryBankCard,
        {
          memories,
          onAddMemory,
          onUpdateMemory,
          onDeleteMemory,
          onClearAll: onClearMemories
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "System & API" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(MobileAutomationBridgeCard, {}),
        isDesktopPc && /* @__PURE__ */ jsxRuntimeExports.jsx(LocalBridgeCard, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(GeminiApiKeyCard, {})
      ] })
    ] }),
    !isDesktopPc && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Desktop Companion" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl clay-card overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setShowRemoteBridge((v) => !v);
          },
          "aria-expanded": showRemoteBridge,
          className: "w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { size: 16 }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Remote PC Bridge" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Control a Windows, macOS, or Linux PC on your network" })
              ] })
            ] }),
            showRemoteBridge ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 16, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 16, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
          ]
        }
      ) }),
      showRemoteBridge && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LocalBridgeCard, {}) })
    ] })
  ] });
};
export {
  SettingsSheetContent as default
};
