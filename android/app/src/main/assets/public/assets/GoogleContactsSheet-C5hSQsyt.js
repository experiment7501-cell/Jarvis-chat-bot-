import { r as reactExports, j as jsxRuntimeExports } from "./vendor-motion-CMWHd819.js";
import { s as subscribeGoogleAuth, l as listGoogleContacts, C as ContactsAuthError, a as signInWithGoogleContacts, b as signOutGoogleContacts, c as createGoogleContact, u as updateGoogleContact, d as deleteGoogleContact } from "./googleContacts-DHxAi8PB.js";
import { X as isAndroidDevice, Y as MobileBottomSheet, h as haptics } from "./index-DjD3fZxx.js";
import { U as Users, f as CircleAlert, L as LoaderCircle, a6 as UserPlus, u as RefreshCw, a7 as LogOut, S as ShieldAlert, X, a8 as Search, a9 as Mail, aa as Building2, P as Phone, ab as MessageCircle, g as Pencil, T as Trash2 } from "./vendor-icons-DS7LAwAR.js";
import "./vendor-firebase-BXhvm1I-.js";
import "./vendor-genai-DDA1pPv0.js";
import "./vendor-markdown-ByIrXuz_.js";
const EMPTY_FORM = {
  givenName: "",
  familyName: "",
  phone: "",
  email: "",
  organization: "",
  jobTitle: ""
};
const GoogleLogoSvg = () => /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "18", height: "18", viewBox: "0 0 18 18", "aria-hidden": "true", children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx(
    "path",
    {
      fill: "#4285F4",
      d: "M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
    }
  ),
  /* @__PURE__ */ jsxRuntimeExports.jsx(
    "path",
    {
      fill: "#34A853",
      d: "M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
    }
  ),
  /* @__PURE__ */ jsxRuntimeExports.jsx(
    "path",
    {
      fill: "#FBBC05",
      d: "M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
    }
  ),
  /* @__PURE__ */ jsxRuntimeExports.jsx(
    "path",
    {
      fill: "#EA4335",
      d: "M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
    }
  )
] });
const GoogleContactsSheet = ({
  isOpen,
  onClose,
  initialQuery = ""
}) => {
  var _a, _b, _c, _d;
  const [authState, setAuthState] = reactExports.useState({
    user: null,
    hasAccessToken: false,
    ready: false
  });
  const [contacts, setContacts] = reactExports.useState([]);
  const [searchQuery, setSearchQuery] = reactExports.useState(initialQuery);
  const [loading, setLoading] = reactExports.useState(false);
  const [signingIn, setSigningIn] = reactExports.useState(false);
  const [errorMsg, setErrorMsg] = reactExports.useState(null);
  const [statusMsg, setStatusMsg] = reactExports.useState(null);
  const [editorMode, setEditorMode] = reactExports.useState("closed");
  const [editingTarget, setEditingTarget] = reactExports.useState(null);
  const [form, setForm] = reactExports.useState(EMPTY_FORM);
  const [pendingMutation, setPendingMutation] = reactExports.useState(null);
  const [mutating, setMutating] = reactExports.useState(false);
  reactExports.useEffect(() => {
    return subscribeGoogleAuth(setAuthState);
  }, []);
  reactExports.useEffect(() => {
    if (isOpen && initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [isOpen, initialQuery]);
  const loadContacts = reactExports.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await listGoogleContacts(150);
      setContacts(list);
    } catch (err) {
      if (err instanceof ContactsAuthError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Unable to load Google Contacts.");
      }
    } finally {
      setLoading(false);
    }
  }, []);
  reactExports.useEffect(() => {
    if (isOpen && authState.user && authState.hasAccessToken) {
      void loadContacts();
    }
  }, [isOpen, authState.user, authState.hasAccessToken, loadContacts]);
  const handleSignIn = async () => {
    haptics.medium();
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithGoogleContacts();
      haptics.success();
    } catch (err) {
      haptics.error();
      setErrorMsg(
        err instanceof Error ? err.message : "Google sign-in was cancelled or blocked."
      );
    } finally {
      setSigningIn(false);
    }
  };
  const handleSignOut = async () => {
    haptics.light();
    await signOutGoogleContacts();
    setContacts([]);
    setEditorMode("closed");
    setPendingMutation(null);
    setStatusMsg("Signed out of Google Contacts.");
  };
  const filteredContacts = reactExports.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) => c.displayName.toLowerCase().includes(q) || c.phones.some((p) => p.value.toLowerCase().includes(q)) || c.emails.some((e) => e.value.toLowerCase().includes(q)) || c.organization && c.organization.toLowerCase().includes(q)
    );
  }, [contacts, searchQuery]);
  const openCreateForm = () => {
    haptics.light();
    setEditingTarget(null);
    setForm(EMPTY_FORM);
    setEditorMode("create");
    setErrorMsg(null);
  };
  const openEditForm = (contact) => {
    var _a2, _b2;
    haptics.light();
    setEditingTarget(contact);
    setForm({
      givenName: contact.givenName,
      familyName: contact.familyName,
      phone: ((_a2 = contact.phones[0]) == null ? void 0 : _a2.value) || "",
      email: ((_b2 = contact.emails[0]) == null ? void 0 : _b2.value) || "",
      organization: contact.organization || "",
      jobTitle: contact.jobTitle || ""
    });
    setEditorMode("edit");
    setErrorMsg(null);
  };
  const handleRequestSave = (e) => {
    e.preventDefault();
    if (!form.givenName.trim()) {
      setErrorMsg("First name is required.");
      return;
    }
    haptics.light();
    setErrorMsg(null);
    if (editorMode === "edit" && editingTarget) {
      setPendingMutation({ kind: "update", target: editingTarget, input: { ...form } });
    } else {
      setPendingMutation({ kind: "create", input: { ...form } });
    }
  };
  const handleExecuteConfirmedMutation = async () => {
    if (!pendingMutation) return;
    setMutating(true);
    setErrorMsg(null);
    try {
      if (pendingMutation.kind === "create") {
        const created = await createGoogleContact(pendingMutation.input);
        setContacts(
          (prev) => [created, ...prev].sort((a, b) => a.displayName.localeCompare(b.displayName))
        );
        setStatusMsg(`Saved "${created.displayName}" to Google Contacts.`);
      } else if (pendingMutation.kind === "update") {
        const updated = await updateGoogleContact(
          pendingMutation.target.resourceName,
          pendingMutation.target.etag,
          pendingMutation.input
        );
        setContacts(
          (prev) => prev.map((c) => c.resourceName === updated.resourceName ? updated : c).sort((a, b) => a.displayName.localeCompare(b.displayName))
        );
        setStatusMsg(`Updated "${updated.displayName}".`);
      } else if (pendingMutation.kind === "delete") {
        await deleteGoogleContact(pendingMutation.target.resourceName);
        setContacts(
          (prev) => prev.filter((c) => c.resourceName !== pendingMutation.target.resourceName)
        );
        setStatusMsg(`Deleted "${pendingMutation.target.displayName}" from Google Contacts.`);
      }
      haptics.success();
      setPendingMutation(null);
      setEditorMode("closed");
      setEditingTarget(null);
      window.setTimeout(() => setStatusMsg(null), 3200);
    } catch (err) {
      haptics.error();
      setErrorMsg(err instanceof Error ? err.message : "Contact action failed.");
      setPendingMutation(null);
    } finally {
      setMutating(false);
    }
  };
  const isConnected = Boolean(authState.user && authState.hasAccessToken);
  const onAndroid = isAndroidDevice();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    MobileBottomSheet,
    {
      isOpen,
      onClose,
      title: "Google Contacts",
      subtitle: isConnected && ((_a = authState.user) == null ? void 0 : _a.email) ? `Connected as ${authState.user.email}` : "Connect your Google Contacts so JARVIS can call & message people by name",
      children: !isConnected ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl clay-card p-6 text-center space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-14 h-14 mx-auto rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 24 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: authState.user ? "Reconnect Google Contacts" : "Connect Google Contacts" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] leading-relaxed max-w-sm mx-auto", children: "Sign in with Google so JARVIS can look up phone numbers when you say “Call Rahul” or “WhatsApp Mom”, and manage contacts with your explicit confirmation." })
        ] }),
        errorMsg && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] px-3.5 py-2.5 text-xs text-[#8E2A1C] dark:text-[#F5B4A8] flex items-start gap-2 text-left", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: errorMsg })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-center pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            disabled: signingIn,
            onClick: () => void handleSignIn(),
            className: "inline-flex items-center justify-center gap-3 min-h-[44px] px-5 rounded-full bg-[#FFFFFF] hover:bg-[#F8F9FA] active:bg-[#F1F3F4] border border-[#747775] text-[#1F1F1F] dark:bg-[#131314] dark:hover:bg-[#1F1F21] dark:active:bg-[#2A2A2D] dark:border-[#8E918F] dark:text-[#E3E3E3] text-sm font-medium shadow-sm transition-colors disabled:opacity-60",
            children: [
              signingIn ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin text-[#4285F4]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(GoogleLogoSvg, {}),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: signingIn ? "Signing in..." : "Sign in with Google" })
            ]
          }
        ) })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl clay-card px-3.5 py-2.5 flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
            ((_b = authState.user) == null ? void 0 : _b.photoURL) ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: authState.user.photoURL,
                alt: authState.user.displayName || "Google account",
                referrerPolicy: "no-referrer",
                className: "w-8 h-8 rounded-full object-cover shrink-0 border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14"
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-8 h-8 rounded-full clay-inset flex items-center justify-center text-xs font-bold text-[#2C6769] dark:text-[#63BEB9] shrink-0", children: (((_c = authState.user) == null ? void 0 : _c.displayName) || "G").slice(0, 1).toUpperCase() }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: ((_d = authState.user) == null ? void 0 : _d.displayName) || "Google Account" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate", children: [
                contacts.length,
                " contacts synced"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: openCreateForm,
                "aria-label": "New contact",
                className: "min-h-[36px] px-2.5 rounded-xl clay-btn-teal text-xs font-semibold flex items-center gap-1",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(UserPlus, { size: 13 }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Add" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  haptics.light();
                  void loadContacts();
                },
                disabled: loading,
                "aria-label": "Refresh contacts",
                className: "min-h-[36px] min-w-[36px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 14, className: loading ? "animate-spin" : "" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => void handleSignOut(),
                "aria-label": "Sign out",
                className: "min-h-[36px] min-w-[36px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#B93232] dark:text-[#C9BEB0] dark:hover:text-[#F27D76]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { size: 14 })
              }
            )
          ] })
        ] }),
        statusMsg && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] px-3.5 py-2 text-xs font-medium text-[#1E5950] dark:text-[#84D8CE]", children: statusMsg }),
        errorMsg && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] px-3.5 py-2.5 text-xs text-[#8E2A1C] dark:text-[#F5B4A8] flex items-start gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: errorMsg })
        ] }),
        pendingMutation && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl bg-[#FCF5EC] dark:bg-[#2E2318] border border-[#E5B0A4] dark:border-[#6B4230] p-4 space-y-3 shadow-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { size: 18, className: "text-[#C94B30] dark:text-[#F07A5B] shrink-0 mt-0.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: pendingMutation.kind === "delete" ? `Permanently delete "${pendingMutation.target.displayName}"?` : pendingMutation.kind === "update" ? `Confirm updating "${pendingMutation.target.displayName}"?` : `Confirm adding "${[
                pendingMutation.input.givenName,
                pendingMutation.input.familyName
              ].filter(Boolean).join(" ")}" to Google Contacts?` }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B5A4C] dark:text-[#D1C0AE] leading-relaxed", children: pendingMutation.kind === "delete" ? "This will remove the contact from your Google Contacts account." : [
                pendingMutation.input.phone && `Phone: ${pendingMutation.input.phone}`,
                pendingMutation.input.email && `Email: ${pendingMutation.input.email}`,
                pendingMutation.input.organization && `Org: ${pendingMutation.input.organization}`
              ].filter(Boolean).join(" · ") || "Name-only contact entry." })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                disabled: mutating,
                onClick: () => void handleExecuteConfirmedMutation(),
                className: `min-h-[38px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 ${pendingMutation.kind === "delete" ? "clay-btn-danger" : "clay-btn-primary"}`,
                children: [
                  mutating ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin" }) : null,
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: pendingMutation.kind === "delete" ? "Confirm Delete" : "Confirm & Save" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                disabled: mutating,
                onClick: () => {
                  haptics.light();
                  setPendingMutation(null);
                },
                className: "min-h-[38px] px-3.5 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148] dark:text-[#C9BEB0]",
                children: "Cancel"
              }
            )
          ] })
        ] }),
        editorMode !== "closed" && /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleRequestSave, className: "rounded-3xl clay-card p-4 space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: editorMode === "edit" ? "Edit Contact" : "New Google Contact" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setEditorMode("closed"),
                "aria-label": "Close contact form",
                className: "p-1 rounded-lg text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 15 })
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                required: true,
                placeholder: "First name *",
                value: form.givenName,
                onChange: (e) => setForm((f) => ({ ...f, givenName: e.target.value })),
                className: "min-h-[40px] rounded-xl clay-inset px-3 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8A8075] dark:placeholder:text-[#8E8275] outline-none"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                placeholder: "Last name",
                value: form.familyName || "",
                onChange: (e) => setForm((f) => ({ ...f, familyName: e.target.value })),
                className: "min-h-[40px] rounded-xl clay-inset px-3 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8A8075] dark:placeholder:text-[#8E8275] outline-none"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "tel",
                placeholder: "Phone number (e.g. +91...)",
                value: form.phone || "",
                onChange: (e) => setForm((f) => ({ ...f, phone: e.target.value })),
                className: "min-h-[40px] rounded-xl clay-inset px-3 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8A8075] dark:placeholder:text-[#8E8275] outline-none"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "email",
                placeholder: "Email address",
                value: form.email || "",
                onChange: (e) => setForm((f) => ({ ...f, email: e.target.value })),
                className: "min-h-[40px] rounded-xl clay-inset px-3 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8A8075] dark:placeholder:text-[#8E8275] outline-none"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              placeholder: "Company / Organization",
              value: form.organization || "",
              onChange: (e) => setForm((f) => ({ ...f, organization: e.target.value })),
              className: "w-full min-h-[40px] rounded-xl clay-inset px-3 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8A8075] dark:placeholder:text-[#8E8275] outline-none"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2 pt-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setEditorMode("closed"),
                className: "min-h-[38px] px-3.5 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148] dark:text-[#C9BEB0]",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "submit",
                className: "min-h-[38px] px-4 rounded-xl clay-btn-primary text-xs font-semibold",
                children: "Review & Save"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Search,
            {
              size: 15,
              className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A8075] dark:text-[#8E8275]"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "search",
              value: searchQuery,
              onChange: (e) => setSearchQuery(e.target.value),
              placeholder: "Search contacts by name, phone, or email...",
              className: "w-full min-h-[44px] rounded-2xl clay-inset pl-10 pr-4 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
            }
          )
        ] }),
        loading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-10 flex items-center justify-center gap-2 text-xs text-[#6B6259] dark:text-[#A89C8E]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin text-[#2C6769] dark:text-[#63BEB9]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Loading Google Contacts..." })
        ] }) : filteredContacts.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-8 text-center rounded-3xl clay-inset px-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: searchQuery.trim() ? "No matching contacts found" : "No contacts in your Google account yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] mt-1", children: searchQuery.trim() ? "Try another name, phone number, or email." : "Tap Add above to create your first contact." })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2 max-h-[52vh] overflow-y-auto pr-0.5 custom-scrollbar", children: filteredContacts.slice(0, 80).map((contact) => {
          var _a2, _b2;
          const primaryPhone = ((_a2 = contact.phones[0]) == null ? void 0 : _a2.value) || "";
          const cleanDigits = primaryPhone.replace(/[^\d]/g, "");
          const waHref = cleanDigits ? onAndroid ? `whatsapp://send?phone=${cleanDigits}` : `https://wa.me/${cleanDigits}` : "";
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "rounded-2xl clay-card px-3.5 py-3 flex items-start justify-between gap-2.5",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5 min-w-0 flex-1", children: [
                  contact.photoUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "img",
                    {
                      src: contact.photoUrl,
                      alt: contact.displayName,
                      referrerPolicy: "no-referrer",
                      className: "w-9 h-9 rounded-full object-cover shrink-0 border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 mt-0.5"
                    }
                  ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-full clay-inset flex items-center justify-center text-xs font-bold text-[#C94B30] dark:text-[#F07A5B] shrink-0 mt-0.5", children: contact.displayName.slice(0, 1).toUpperCase() }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-0.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate", children: contact.displayName }),
                    primaryPhone && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-mono text-[#5A5148] dark:text-[#C9BEB0] truncate", children: primaryPhone }),
                    ((_b2 = contact.emails[0]) == null ? void 0 : _b2.value) && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate flex items-center gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { size: 10, className: "shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: contact.emails[0].value })
                    ] }),
                    contact.organization && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] text-[#7D7369] dark:text-[#9A8E80] truncate flex items-center gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { size: 10, className: "shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: contact.organization })
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [
                  primaryPhone && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "a",
                      {
                        href: `tel:${encodeURIComponent(primaryPhone)}`,
                        onClick: () => haptics.medium(),
                        "aria-label": `Call ${contact.displayName}`,
                        className: "w-8 h-8 rounded-xl clay-btn-teal flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { size: 13 })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "a",
                      {
                        href: waHref,
                        target: onAndroid ? void 0 : "_blank",
                        rel: onAndroid ? void 0 : "noopener noreferrer",
                        onClick: () => haptics.medium(),
                        "aria-label": `WhatsApp ${contact.displayName}`,
                        className: "w-8 h-8 rounded-xl clay-btn-soft text-[#1E7A4C] dark:text-[#5DD39E] flex items-center justify-center",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { size: 13 })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => openEditForm(contact),
                      "aria-label": `Edit ${contact.displayName}`,
                      className: "w-8 h-8 rounded-xl clay-btn-soft text-[#5A5148] dark:text-[#C9BEB0] flex items-center justify-center",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 12 })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        haptics.light();
                        setPendingMutation({ kind: "delete", target: contact });
                      },
                      "aria-label": `Delete ${contact.displayName}`,
                      className: "w-8 h-8 rounded-xl clay-btn-soft text-[#8E2A1C] dark:text-[#F27D76] flex items-center justify-center",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 12 })
                    }
                  )
                ] })
              ]
            },
            contact.resourceName
          );
        }) })
      ] })
    }
  );
};
export {
  GoogleContactsSheet
};
