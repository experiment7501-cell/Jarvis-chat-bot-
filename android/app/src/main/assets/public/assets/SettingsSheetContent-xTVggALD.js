import { r as reactExports, j as jsxRuntimeExports, m as motion, A as AnimatePresence, R as React } from "./vendor-motion-CMWHd819.js";
import { j as getPiperEngineSnapshot, k as subscribePiperEngine, l as checkPiperModelCached, m as downloadPiperVoiceModel, S as SPRING_SNAPPY, h as haptics, E as EASE_OUT_EXPO, n as removeCachedPiperVoiceModel, o as EASE_FLUID, M as MEMORY_CATEGORY_LABELS, g as getCustomApiKey, q as isNativeApp, t as getCustomBackendUrl, D as DEFAULT_NATIVE_BACKEND_URL, u as setCustomApiKey, v as clearCustomApiKey, w as setCustomBackendUrl, x as checkBackendHealth, y as getMobileWebhookUrl, z as clearLegacyAppWebhooks, A as detectWebhookUrlMode, B as EXAMPLE_SINGLE_MASTER_URL, C as openNativeAccessibilitySettings, F as requestNativeUnrestrictedBattery, G as MACRODROID_UI_ACTIONS, H as MACRODROID_SUPPORTED_ACTIONS, I as checkNativeAccessibilityEnabled, K as setMobileWebhookUrl, L as testMobileWebhookBridge, N as getBridgeUrl, O as getBridgeToken, P as DEFAULT_LOCAL_BRIDGE_URL, _ as __vitePreload, Q as setBridgeUrl, R as setBridgeToken, T as testLocalBridgeHealth, U as PWAInstallButton } from "./index-D805Dxto.js";
import { u as RefreshCw, V as Volume2, K as Cpu, N as Cloud, l as Check, D as Download, T as Trash2, B as Brain, O as Plus, X, g as Pencil, Q as KeyRound, Y as EyeOff, _ as Eye, $ as Server, e as RotateCcw, L as LoaderCircle, h as CircleCheck, f as CircleAlert, q as Smartphone, a0 as Hand, a1 as BatteryCharging, a2 as ChevronUp, a3 as ChevronDown, m as Copy, a4 as Terminal, U as Users, C as ChevronRight, a5 as SlidersHorizontal } from "./vendor-icons-CrqjlTUl.js";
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
const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "user_profile", label: "Profile" },
  { id: "preferences", label: "Preferences" },
  { id: "habits_routines", label: "Habits" },
  { id: "facts", label: "Facts" },
  { id: "corrections", label: "Corrections" }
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
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "select",
              {
                value: newCategory,
                onChange: (e) => setNewCategory(e.target.value),
                "aria-label": "Memory category",
                className: "min-h-[40px] rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 px-2.5 text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] outline-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "user_profile", children: "User Profile" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "preferences", children: "Preferences" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "habits_routines", children: "Habits & Routines" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "facts", children: "Facts" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "corrections", children: "Corrections" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "select",
              {
                value: newImportance,
                onChange: (e) => setNewImportance(Number(e.target.value)),
                "aria-label": "Memory importance",
                className: "min-h-[40px] rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 px-2.5 text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] outline-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 5, children: "Priority 5 · Core" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 4, children: "Priority 4 · High" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 3, children: "Priority 3 · Normal" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 2, children: "Priority 2 · Low" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 1, children: "Priority 1 · Note" })
                ]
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
              placeholder: "e.g., My name is Alex, or I prefer concise Hinglish replies",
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
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar", children: CATEGORIES.map((cat) => {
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
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-60 overflow-y-auto space-y-2 pr-0.5 custom-scrollbar", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, mode: "popLayout", children: visibleMemories.map((item) => {
      const isEditingThis = editingId === item.id;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          layout: true,
          initial: { opacity: 0, y: 8, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, scale: 0.95, y: -4 },
          transition: { duration: 0.24, ease: EASE_OUT_EXPO },
          className: "rounded-2xl clay-surface-soft px-3.5 py-2.5",
          children: isEditingThis ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "form",
            {
              onSubmit: (e) => handleEditSubmit(e, item.id),
              className: "space-y-2.5",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "select",
                    {
                      value: editCategory,
                      onChange: (e) => setEditCategory(e.target.value),
                      "aria-label": "Edit memory category",
                      className: "min-h-[38px] rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 px-2.5 text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] outline-none",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "user_profile", children: "User Profile" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "preferences", children: "Preferences" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "habits_routines", children: "Habits & Routines" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "facts", children: "Facts" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "corrections", children: "Corrections" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "select",
                    {
                      value: editImportance,
                      onChange: (e) => setEditImportance(Number(e.target.value)),
                      "aria-label": "Edit memory priority",
                      className: "min-h-[38px] rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 px-2.5 text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] outline-none",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 5, children: "Priority 5 · Core" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 4, children: "Priority 4 · High" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 3, children: "Priority 3 · Normal" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 2, children: "Priority 2 · Low" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: 1, children: "Priority 1 · Note" })
                      ]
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
                    maxLength: 220,
                    "aria-label": "Edit memory text",
                    autoFocus: true,
                    className: "w-full rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border border-[#1F1B18]/12 dark:border-[#F4EEE6]/14 px-3 py-2 text-xs text-[#1F1B18] dark:text-[#F4EEE6] outline-none resize-none leading-relaxed"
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
    setApiKeyNotice("Using server default.");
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
            placeholder: "AIza...",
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
const BackendServerCard = () => {
  const native = isNativeApp();
  const [urlInput, setUrlInput] = reactExports.useState(() => getCustomBackendUrl());
  const [savedUrl, setSavedUrl] = reactExports.useState(() => getCustomBackendUrl());
  const [validationError, setValidationError] = reactExports.useState(null);
  const [isTesting, setIsTesting] = reactExports.useState(false);
  const [testResult, setTestResult] = reactExports.useState(null);
  const effectiveDefault = native ? DEFAULT_NATIVE_BACKEND_URL : "Current host";
  const handleSaveUrl = () => {
    haptics.light();
    setValidationError(null);
    const result = setCustomBackendUrl(urlInput);
    if (!result.ok) {
      haptics.error();
      setValidationError(result.error || "Invalid URL.");
      return;
    }
    setUrlInput(result.value);
    setSavedUrl(result.value);
    setTestResult(null);
    haptics.success();
  };
  const handleResetUrl = () => {
    haptics.light();
    setCustomBackendUrl("");
    setUrlInput("");
    setSavedUrl("");
    setValidationError(null);
    setTestResult(null);
  };
  const handleTestConnection = async () => {
    haptics.light();
    setValidationError(null);
    setIsTesting(true);
    try {
      const result = await checkBackendHealth(urlInput);
      setTestResult(result);
      if (result.ok) {
        haptics.success();
      } else {
        haptics.error();
      }
    } finally {
      setIsTesting(false);
    }
  };
  const hasUnsavedUrlChanges = urlInput.trim() !== savedUrl;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Server, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Backend Server" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Custom API endpoint override" })
        ] })
      ] }),
      savedUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: handleResetUrl,
          "aria-label": "Reset server URL to default",
          className: "min-h-[34px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-medium text-[#5E544B] dark:text-[#C9BEB0] flex items-center gap-1 shrink-0",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 12 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Reset" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          type: "url",
          inputMode: "url",
          value: urlInput,
          onChange: (e) => {
            setUrlInput(e.target.value);
            setValidationError(null);
          },
          placeholder: effectiveDefault,
          "aria-label": "Backend server URL",
          className: "w-full min-h-[44px] px-3.5 rounded-2xl clay-inset text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8E8479] dark:placeholder:text-[#8E8275] focus:outline-none font-mono"
        }
      ),
      validationError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#B93829] dark:text-[#F27D76] font-medium px-0.5", children: validationError }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: handleTestConnection,
            disabled: isTesting,
            className: "flex-1 min-h-[42px] px-3.5 rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 disabled:opacity-60",
            children: [
              isTesting ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }) : null,
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isTesting ? "Checking..." : "Test Connection" })
            ]
          }
        ),
        hasUnsavedUrlChanges && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleSaveUrl,
            className: "min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold shrink-0",
            children: "Save"
          }
        )
      ] }),
      testResult && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: `rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 border ${testResult.ok ? "bg-[#EAF5F2] dark:bg-[#192F2B] text-[#1E5950] dark:text-[#84D8CE] border-[#A6D3C9] dark:border-[#2F5E56]" : "bg-[#FDF1EE] dark:bg-[#2F1B18] text-[#8E2A1C] dark:text-[#F5B4A8] border-[#E5B0A4] dark:border-[#6B332C]"}`,
          children: [
            testResult.ok ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold tabular-nums", children: testResult.ok ? `Connected (${testResult.latencyMs}ms)` : "Connection failed" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] opacity-85 break-all mt-0.5", children: testResult.ok ? testResult.apiConfigured ? `${testResult.targetUrl}` : `${testResult.targetUrl} · API key missing` : testResult.error || testResult.targetUrl })
            ] })
          ]
        }
      )
    ] })
  ] });
};
const MASTER_QUERY_PARAMS = [
  { key: "action", desc: "open_app, make_call, send_whatsapp, etc." },
  { key: "phone", desc: "Phone digits for make_call & send_whatsapp" },
  { key: "text", desc: "Message body, search query, or UI text" },
  { key: "value", desc: "Instagram username or numeric level" },
  { key: "app", desc: "App slug (e.g. bgmi, dji_mimo)" },
  { key: "package", desc: 'Android package or "none"' },
  { key: "direction", desc: "up, down, left, right" }
];
const MobileAutomationBridgeCard = () => {
  const [savedUrl, setSavedUrl] = reactExports.useState(() => getMobileWebhookUrl());
  const [urlInput, setUrlInput] = reactExports.useState(() => getMobileWebhookUrl());
  const [showGuide, setShowGuide] = reactExports.useState(false);
  const [saveMessage, setSaveMessage] = reactExports.useState(null);
  const [saveError, setSaveError] = reactExports.useState(null);
  const [testingPing, setTestingPing] = reactExports.useState(false);
  const [testResult, setTestResult] = reactExports.useState(null);
  const [copiedToken, setCopiedToken] = reactExports.useState(null);
  const [nativeAccessibilityOn, setNativeAccessibilityOn] = reactExports.useState(false);
  const isNativeApk = isNativeApp();
  reactExports.useEffect(() => {
    clearLegacyAppWebhooks();
  }, []);
  reactExports.useEffect(() => {
    if (!isNativeApk) return;
    const refreshStatus = () => {
      void checkNativeAccessibilityEnabled().then(setNativeAccessibilityOn);
    };
    refreshStatus();
    window.addEventListener("focus", refreshStatus);
    document.addEventListener("visibilitychange", refreshStatus);
    return () => {
      window.removeEventListener("focus", refreshStatus);
      document.removeEventListener("visibilitychange", refreshStatus);
    };
  }, [isNativeApk]);
  const detectedInfo = reactExports.useMemo(() => detectWebhookUrlMode(urlInput), [urlInput]);
  const hasUnsavedChanges = reactExports.useMemo(() => {
    const trimmed = urlInput.trim();
    if (!trimmed && !savedUrl) return false;
    const comparable = detectedInfo.mode === "full_single" || detectedInfo.mode === "device_base" ? detectedInfo.cleanUrl : trimmed;
    return comparable !== savedUrl;
  }, [urlInput, savedUrl, detectedInfo]);
  const persistIfChanged = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return "";
    const res = setMobileWebhookUrl(trimmed);
    if (res.ok && res.value) {
      setSavedUrl(res.value);
      setUrlInput(res.value);
      setSaveError(null);
      return res.value;
    }
    return trimmed;
  };
  const handleSave = () => {
    const res = setMobileWebhookUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || "Enter a valid webhook URL.");
      setSaveMessage(null);
      return;
    }
    setSavedUrl(res.value);
    setUrlInput(res.value);
    setSaveError(null);
    setTestResult(null);
    setSaveMessage(res.value ? "Webhook saved." : "Webhook cleared.");
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2400);
  };
  const handleTestPing = async () => {
    haptics.light();
    setTestingPing(true);
    setSaveError(null);
    const activeUrl = persistIfChanged();
    const result = await testMobileWebhookBridge(activeUrl || urlInput);
    setTestResult(result);
    setTestingPing(false);
    if (result.online) haptics.success();
    else haptics.error();
  };
  const handleCopyToken = (token) => {
    haptics.light();
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(token);
    }
    setCopiedToken(token);
    window.setTimeout(() => {
      setCopiedToken((prev) => prev === token ? null : prev);
    }, 1400);
  };
  const autoListenLinks = reactExports.useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return [
      { label: "Auto-Listen", url: `${origin}/?listen=true` },
      { label: "Live Voice Call", url: `${origin}/?live=true` }
    ];
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Mobile Automation" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "MacroDroid or Tasker webhook" })
        ] })
      ] }),
      (hasUnsavedChanges || savedUrl) && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "span",
        {
          className: `text-[11px] font-medium whitespace-nowrap shrink-0 ${hasUnsavedChanges ? "text-[#C94B30] dark:text-[#F07A5B]" : "text-[#2C6E63] dark:text-[#63BEB9]"}`,
          children: hasUnsavedChanges ? "Unsaved" : "Connected"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          id: "jarvis-master-wh-url",
          type: "url",
          inputMode: "url",
          autoCapitalize: "none",
          autoCorrect: "off",
          spellCheck: false,
          "aria-label": "Webhook URL",
          value: urlInput,
          onChange: (e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
            setSaveMessage(null);
          },
          placeholder: EXAMPLE_SINGLE_MASTER_URL,
          className: "w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        }
      ),
      saveError ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-medium text-[#B93232] dark:text-[#F27D76] px-0.5", children: saveError }) : saveMessage ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1 px-0.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12 }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: saveMessage })
      ] }) : urlInput.trim().length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "p",
        {
          className: `text-[11px] px-0.5 ${detectedInfo.mode === "invalid" ? "text-[#B93232] dark:text-[#F27D76]" : "text-[#6B6259] dark:text-[#A89C8E]"}`,
          children: detectedInfo.mode === "full_single" ? "Single webhook URL detected" : detectedInfo.mode === "device_base" ? "Device base URL detected" : detectedInfo.summary
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#7D7369] dark:text-[#9A8E80] px-0.5", children: "Paste your full webhook URL or device base URL." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: handleSave,
          className: "min-h-[44px] rounded-2xl clay-btn-teal text-xs font-semibold whitespace-nowrap",
          children: "Save URL"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => void handleTestPing(),
          disabled: testingPing,
          className: "min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60",
          children: [
            testingPing ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }) : null,
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: testingPing ? "Testing..." : "Test Ping" })
          ]
        }
      )
    ] }),
    testResult && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${testResult.online ? "bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]" : "bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]"}`,
        children: [
          testResult.online ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold tabular-nums", children: testResult.message }),
            testResult.error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mt-0.5 leading-relaxed opacity-90", children: testResult.error })
          ] })
        ]
      }
    ),
    isNativeApk && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Hand, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Screen Control" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: nativeAccessibilityOn ? "Accessibility enabled" : "Accessibility service off" })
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
            className: "min-h-[38px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: nativeAccessibilityOn ? "Manage" : "Enable"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 py-2.5 flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(BatteryCharging, { size: 15, className: "text-[#2C6769] dark:text-[#63BEB9] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Background Battery" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Unrestricted listening in background" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              haptics.light();
              void requestNativeUnrestrictedBattery();
            },
            className: "min-h-[38px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0",
            children: "Allow"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => {
          haptics.light();
          setShowGuide((v) => !v);
        },
        className: "w-full min-h-[42px] px-3.5 rounded-2xl bg-[#EDE7DC]/55 dark:bg-[#2A231E]/90 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between gap-2 transition-colors",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: "Setup Guide & Background Links" }),
          showGuide ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, className: "shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, className: "shrink-0" })
        ]
      }
    ),
    showGuide && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-3.5 leading-relaxed", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "MacroDroid Query Parameters" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#5E544B] dark:text-[#C9BEB0]", children: [
          "Create one Webhook trigger (e.g. ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "jarvis" }),
          "). Branch on",
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "[lv=action]" }),
          " for app launches (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "open_app" }),
          "), direct calls (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "make_call" }),
          " with ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "[lv=phone]" }),
          "), auto-messages (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "send_whatsapp" }),
          " / ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "send_instagram" }),
          "), and YouTube playback (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "play_youtube" }),
          " with ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "[lv=text]" }),
          ")."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5", children: MASTER_QUERY_PARAMS.map((param) => {
          const token = `[lv=${param.key}]`;
          const isCopied = copiedToken === token;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleCopyToken(token),
              className: "min-h-[42px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-mono font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: token }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: param.desc })
                ] }),
                isCopied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12, className: "text-[#2C6E63] dark:text-[#63BEB9] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
              ]
            },
            param.key
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Screen Control Actions" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-1.5", children: MACRODROID_UI_ACTIONS.map((act) => {
          const isCopied = copiedToken === act;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleCopyToken(act),
              className: "min-h-[36px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors",
              title: `Copy ${act}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: act }),
                isCopied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 11, className: "text-[#2C6E63] dark:text-[#63BEB9] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 11, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
              ]
            },
            act
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Hardware Action Keys" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-1.5", children: MACRODROID_SUPPORTED_ACTIONS.map((act) => {
          const isCopied = copiedToken === act;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleCopyToken(act),
              className: "min-h-[36px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors",
              title: `Copy ${act}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: act }),
                isCopied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 11, className: "text-[#2C6E63] dark:text-[#63BEB9] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 11, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
              ]
            },
            act
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Instant Voice Shortcut Links" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: autoListenLinks.map((entry) => {
          const isCopied = copiedToken === entry.url;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleCopyToken(entry.url),
              className: "w-full min-h-[42px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] font-medium text-[#6B6259] dark:text-[#A89C8E]", children: entry.label }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: entry.url })
                ] }),
                isCopied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12, className: "text-[#2C6E63] dark:text-[#63BEB9] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
              ]
            },
            entry.label
          );
        }) })
      ] })
    ] })
  ] });
};
const LocalBridgeCard = () => {
  const [urlInput, setUrlInput] = reactExports.useState(() => getBridgeUrl());
  const [tokenInput, setTokenInput] = reactExports.useState(() => getBridgeToken());
  const [showToken, setShowToken] = reactExports.useState(false);
  const [showGuide, setShowGuide] = reactExports.useState(false);
  const [saveMessage, setSaveMessage] = reactExports.useState(null);
  const [saveError, setSaveError] = reactExports.useState(null);
  const [testing, setTesting] = reactExports.useState(false);
  const [health, setHealth] = reactExports.useState(null);
  const handleSave = () => {
    const res = setBridgeUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || "Enter a valid bridge URL.");
      setSaveMessage(null);
      return;
    }
    setBridgeToken(tokenInput);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage("Bridge saved.");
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
      const { JARVIS_OS_BRIDGE_PYTHON_SCRIPT: JARVIS_OS_BRIDGE_PYTHON_SCRIPT2 } = await import("./pcBridgeScript-YqR7Zm7d.js");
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
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-4 space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { size: 16 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Desktop Bridge" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Optional PC companion script" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: handleDownloadScript,
          className: "min-h-[36px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9] flex items-center gap-1.5 shrink-0",
          title: "Download jarvis_os_bridge.py",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 13 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Script" })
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
          placeholder: DEFAULT_LOCAL_BRIDGE_URL,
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
            placeholder: "Optional bridge token",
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
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: testing ? "Testing..." : "Test Bridge" })
          ]
        }
      )
    ] }),
    health && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${health.online ? "bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]" : "bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]"}`,
        children: [
          health.online ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold tabular-nums", children: health.online ? `Connected${health.platform ? ` · ${health.platform}` : ""} (${health.latencyMs}ms)` : "Bridge offline" }),
            !health.online && health.error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mt-0.5 leading-relaxed opacity-90", children: health.error })
          ] })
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
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Setup Guide" }),
          showGuide ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14 })
        ]
      }
    ),
    showGuide && /* @__PURE__ */ jsxRuntimeExports.jsxs("ol", { className: "rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-1.5 leading-relaxed list-decimal list-inside", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        "Download ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "jarvis_os_bridge.py" }),
        " using the Script button above."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        "Run ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "python jarvis_os_bridge.py" }),
        " on your PC."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        "Tap ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Test Bridge" }),
        " to verify the connection."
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
  const [showAdvanced, setShowAdvanced] = reactExports.useState(() => {
    const customBackend = getCustomBackendUrl().trim();
    const customBridge = getBridgeUrl().trim();
    return Boolean(customBackend) || Boolean(customBridge) && customBridge !== DEFAULT_LOCAL_BRIDGE_URL;
  });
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
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Wake Word",
            description: wakeWordSupported ? wakeWordPermissionDenied ? "Microphone permission blocked" : "Listen hands-free for “Hey Jarvis”" : "Not supported in this browser",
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
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingToggleRow,
          {
            title: "Haptics",
            description: "Subtle vibration feedback",
            checked: settings.haptics,
            onChange: (val) => onUpdateSetting("haptics", val)
          }
        )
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
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Automation & API" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(MobileAutomationBridgeCard, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(GeminiApiKeyCard, {})
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SectionLabel, { children: "Advanced" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl clay-card overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            haptics.light();
            setShowAdvanced((v) => !v);
          },
          "aria-expanded": showAdvanced,
          className: "w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SlidersHorizontal, { size: 16 }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: "Server & Desktop Bridge" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] truncate", children: "Custom backend host and PC companion" })
              ] })
            ] }),
            showAdvanced ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 16, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 16, className: "text-[#8A8075] dark:text-[#8E8275] shrink-0" })
          ]
        }
      ) }),
      showAdvanced && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(BackendServerCard, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(LocalBridgeCard, {})
      ] })
    ] })
  ] });
};
export {
  SettingsSheetContent as default
};
