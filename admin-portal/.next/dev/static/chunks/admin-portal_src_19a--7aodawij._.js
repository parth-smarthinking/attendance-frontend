(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,"[project]/admin-portal/src/components/layout/AlertsBell.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "AlertsBell",
    ()=>AlertsBell
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$bell$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Bell$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/bell.mjs [app-client] (ecmascript) <export default as Bell>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/chevron-right.mjs [app-client] (ecmascript) <export default as ChevronRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$status$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/components/ui/status.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$alerts$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/alerts-store.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/format.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/mock-data.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
function AlertsBell() {
    _s();
    const alerts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$alerts$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAlerts"])();
    const [open, setOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AlertsBell.useEffect": ()=>{
            if (!open) return;
            const onDown = {
                "AlertsBell.useEffect.onDown": (e)=>{
                    if (ref.current && !ref.current.contains(e.target)) setOpen(false);
                }
            }["AlertsBell.useEffect.onDown"];
            const onKey = {
                "AlertsBell.useEffect.onKey": (e)=>e.key === "Escape" && setOpen(false)
            }["AlertsBell.useEffect.onKey"];
            document.addEventListener("mousedown", onDown);
            document.addEventListener("keydown", onKey);
            return ({
                "AlertsBell.useEffect": ()=>{
                    document.removeEventListener("mousedown", onDown);
                    document.removeEventListener("keydown", onKey);
                }
            })["AlertsBell.useEffect"];
        }
    }["AlertsBell.useEffect"], [
        open
    ]);
    const openAlerts = alerts.filter((a)=>a.status === "OPEN").sort((a, b)=>a.createdAt < b.createdAt ? 1 : -1);
    const latest = openAlerts.slice(0, 6);
    const count = openAlerts.length;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "relative",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                "aria-label": count ? `Alerts, ${count} open` : "Alerts",
                "aria-expanded": open,
                onClick: ()=>setOpen(!open),
                className: "relative flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-porcelain",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$bell$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Bell$3e$__["Bell"], {
                        size: 19
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 45,
                        columnNumber: 9
                    }, this),
                    count > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10.5px] font-semibold leading-none text-white ring-2 ring-white",
                        children: count > 99 ? "99+" : count
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 47,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                lineNumber: 38,
                columnNumber: 7
            }, this),
            open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "absolute right-0 z-40 mt-2 w-[380px] overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-xl",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-between border-b border-line px-4 py-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[14px] font-semibold text-ink",
                                children: "Alerts"
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                lineNumber: 56,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-[12.5px] text-muted",
                                children: [
                                    count,
                                    " open"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                lineNumber: 57,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 55,
                        columnNumber: 11
                    }, this),
                    latest.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "max-h-[380px] divide-y divide-line overflow-y-auto",
                        children: latest.map((a)=>{
                            const u = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["userById"])(a.userId);
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: `/alerts?alert=${a.id}`,
                                    onClick: ()=>setOpen(false),
                                    className: "flex gap-3 px-4 py-3 hover:bg-porcelain",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
                                            style: {
                                                background: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$status$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SEVERITY_META"][a.severity].color
                                            },
                                            "aria-hidden": true
                                        }, void 0, false, {
                                            fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                            lineNumber: 66,
                                            columnNumber: 23
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "min-w-0 flex-1",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "flex items-center justify-between gap-2",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "truncate text-[13px] font-semibold text-ink",
                                                            children: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$status$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ALERT_TYPE_LABEL"][a.type]
                                                        }, void 0, false, {
                                                            fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                                            lineNumber: 69,
                                                            columnNumber: 27
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "shrink-0 text-[11.5px] text-subtle",
                                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fmtDateTime"])(a.createdAt)
                                                        }, void 0, false, {
                                                            fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                                            lineNumber: 70,
                                                            columnNumber: 27
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                                    lineNumber: 68,
                                                    columnNumber: 25
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "block truncate text-[12.5px] text-muted",
                                                    children: [
                                                        u?.fullName,
                                                        " · ",
                                                        a.message
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                                    lineNumber: 72,
                                                    columnNumber: 25
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                            lineNumber: 67,
                                            columnNumber: 23
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                    lineNumber: 65,
                                    columnNumber: 21
                                }, this)
                            }, a.id, false, {
                                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                lineNumber: 64,
                                columnNumber: 19
                            }, this);
                        })
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 60,
                        columnNumber: 13
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "px-4 py-8 text-center text-[13px] text-muted",
                        children: "No open alerts"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 82,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/alerts",
                        onClick: ()=>setOpen(false),
                        className: "flex items-center justify-center gap-1 border-t border-line px-4 py-2.5 text-[13px] font-medium text-primary hover:bg-porcelain",
                        children: [
                            "View all alerts ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__["ChevronRight"], {
                                size: 14
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                                lineNumber: 89,
                                columnNumber: 29
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                        lineNumber: 84,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
                lineNumber: 54,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/layout/AlertsBell.tsx",
        lineNumber: 37,
        columnNumber: 5
    }, this);
}
_s(AlertsBell, "QcBsZ8/KqByOlG1gzGzr0ehPTvw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$alerts$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAlerts"]
    ];
});
_c = AlertsBell;
var _c;
__turbopack_context__.k.register(_c, "AlertsBell");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/components/layout/Logo.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Logo",
    ()=>Logo
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/cn.ts [app-client] (ecmascript)");
;
;
function Logo({ className, light }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex items-center gap-2.5", className),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-white shadow-sm",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 24 24",
                    className: "h-5 w-5",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "2.2",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11Z"
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                            lineNumber: 8,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "m9.5 10 1.8 1.8L14.8 8.3"
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                            lineNumber: 9,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                    lineNumber: 7,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                lineNumber: 6,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "leading-tight",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("block text-[16px] font-bold tracking-tight", light ? "text-white" : "text-ink"),
                        children: "WorkTrack"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                        lineNumber: 13,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("block text-[11px] font-medium uppercase tracking-[0.12em]", light ? "text-white/70" : "text-subtle"),
                        children: "Admin"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                        lineNumber: 14,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
                lineNumber: 12,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/layout/Logo.tsx",
        lineNumber: 5,
        columnNumber: 5
    }, this);
}
_c = Logo;
var _c;
__turbopack_context__.k.register(_c, "Logo");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/components/layout/Sidebar.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Sidebar",
    ()=>Sidebar,
    "SidebarFallback",
    ()=>SidebarFallback
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$log$2d$out$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LogOut$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/log-out.mjs [app-client] (ecmascript) <export default as LogOut>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/components/ui/index.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/cn.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$session$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/session.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/format.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$layout$2f$Logo$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/components/layout/Logo.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$layout$2f$nav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/components/layout/nav.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
;
function Sidebar() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: "fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-white lg:flex",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "px-5 pb-4 pt-5",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$layout$2f$Logo$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Logo"], {}, void 0, false, {
                    fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                    lineNumber: 20,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                lineNumber: 19,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                className: "flex-1 overflow-y-auto px-3 pb-4",
                children: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$layout$2f$nav$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["NAV"].map((group)=>{
                    const items = group.items.filter((i)=>!i.roles || i.roles.includes(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$session$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CURRENT_ADMIN"].role));
                    if (!items.length) return null;
                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-4 first:mt-1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-subtle",
                                children: group.section
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                                lineNumber: 28,
                                columnNumber: 15
                            }, this),
                            items.map((item)=>{
                                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                                const Icon = item.icon;
                                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                    href: item.href,
                                    className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("mb-0.5 flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-medium transition-colors", active ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-porcelain hover:text-ink"),
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                            size: 18,
                                            strokeWidth: active ? 2.2 : 1.9
                                        }, void 0, false, {
                                            fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                                            lineNumber: 41,
                                            columnNumber: 21
                                        }, this),
                                        item.label
                                    ]
                                }, item.href, true, {
                                    fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                                    lineNumber: 33,
                                    columnNumber: 19
                                }, this);
                            })
                        ]
                    }, group.section, true, {
                        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                        lineNumber: 27,
                        columnNumber: 13
                    }, this);
                })
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                lineNumber: 22,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "m-3 flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-porcelain p-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Avatar"], {
                        name: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$session$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CURRENT_ADMIN"].name,
                        size: 36
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                        lineNumber: 51,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "min-w-0 flex-1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "truncate text-[13.5px] font-semibold",
                                children: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$session$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CURRENT_ADMIN"].name
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                                lineNumber: 53,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "truncate text-[12px] text-muted",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fmtRole"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$session$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CURRENT_ADMIN"].role)
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                                lineNumber: 54,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                        lineNumber: 52,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/login",
                        "aria-label": "Log out",
                        className: "rounded-md p-1.5 text-subtle hover:bg-white hover:text-danger",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$log$2d$out$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LogOut$3e$__["LogOut"], {
                            size: 17
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                            lineNumber: 57,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                        lineNumber: 56,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
                lineNumber: 50,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
        lineNumber: 18,
        columnNumber: 5
    }, this);
}
_s(Sidebar, "xbyQPtUVMO7MNj7WjJlpdWqRcTo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"]
    ];
});
_c = Sidebar;
function SidebarFallback() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: "fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line bg-white lg:block"
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/layout/Sidebar.tsx",
        lineNumber: 65,
        columnNumber: 10
    }, this);
}
_c1 = SidebarFallback;
var _c, _c1;
__turbopack_context__.k.register(_c, "Sidebar");
__turbopack_context__.k.register(_c1, "SidebarFallback");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/components/layout/nav.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "NAV",
    ()=>NAV
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$bell$2d$ring$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__BellRing$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/bell-ring.mjs [app-client] (ecmascript) <export default as BellRing>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/calendar-days.mjs [app-client] (ecmascript) <export default as CalendarDays>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$clipboard$2d$list$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ClipboardList$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/clipboard-list.mjs [app-client] (ecmascript) <export default as ClipboardList>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$clock$2d$3$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Clock3$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/clock-3.mjs [app-client] (ecmascript) <export default as Clock3>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$radar$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Radar$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/radar.mjs [app-client] (ecmascript) <export default as Radar>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$file$2d$chart$2d$column$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__FileBarChart2$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/file-chart-column.mjs [app-client] (ecmascript) <export default as FileBarChart2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$fingerprint$2d$pattern$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Fingerprint$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/fingerprint-pattern.mjs [app-client] (ecmascript) <export default as Fingerprint>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rotate$2d$ccw$2d$clock$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__History$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/rotate-ccw-clock.mjs [app-client] (ecmascript) <export default as History>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$layout$2d$dashboard$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LayoutDashboard$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/layout-dashboard.mjs [app-client] (ecmascript) <export default as LayoutDashboard>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$map$2d$pin$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__MapPin$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/map-pin.mjs [app-client] (ecmascript) <export default as MapPin>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$settings$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Settings$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/settings.mjs [app-client] (ecmascript) <export default as Settings>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shield$2d$exclamation$2d$point$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShieldAlert$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/shield-exclamation-point.mjs [app-client] (ecmascript) <export default as ShieldAlert>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$smartphone$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Smartphone$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/smartphone.mjs [app-client] (ecmascript) <export default as Smartphone>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$timer$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Timer$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/timer.mjs [app-client] (ecmascript) <export default as Timer>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$users$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Users$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/users.mjs [app-client] (ecmascript) <export default as Users>");
;
const NAV = [
    {
        section: "Monitor",
        items: [
            {
                href: "/dashboard",
                label: "Dashboard",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$layout$2d$dashboard$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__LayoutDashboard$3e$__["LayoutDashboard"]
            },
            {
                href: "/attendance",
                label: "Attendance",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$clipboard$2d$list$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ClipboardList$3e$__["ClipboardList"]
            },
            {
                href: "/punches",
                label: "Punches",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$fingerprint$2d$pattern$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Fingerprint$3e$__["Fingerprint"]
            },
            {
                href: "/blocked-attempts",
                label: "Blocked Attempts",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shield$2d$exclamation$2d$point$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShieldAlert$3e$__["ShieldAlert"]
            }
        ]
    },
    {
        section: "Manage",
        items: [
            {
                href: "/users",
                label: "Users",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$users$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Users$3e$__["Users"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN",
                    "MANAGER"
                ]
            },
            {
                href: "/devices",
                label: "Devices",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$smartphone$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Smartphone$3e$__["Smartphone"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN"
                ]
            },
            {
                href: "/sites",
                label: "Sites",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$map$2d$pin$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__MapPin$3e$__["MapPin"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN"
                ]
            },
            {
                href: "/shifts",
                label: "Shifts",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$clock$2d$3$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Clock3$3e$__["Clock3"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN"
                ]
            },
            {
                href: "/holidays",
                label: "Holidays",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__["CalendarDays"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN"
                ]
            }
        ]
    },
    {
        section: "Workflows",
        items: [
            {
                href: "/live-map",
                label: "Live map",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$radar$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Radar$3e$__["Radar"]
            },
            {
                href: "/alerts",
                label: "Alerts",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$bell$2d$ring$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__BellRing$3e$__["BellRing"]
            },
            {
                href: "/overtime",
                label: "Overtime",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$timer$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Timer$3e$__["Timer"]
            }
        ]
    },
    {
        section: "Insights",
        items: [
            {
                href: "/reports",
                label: "Reports",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$file$2d$chart$2d$column$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__FileBarChart2$3e$__["FileBarChart2"]
            },
            {
                href: "/settings",
                label: "Settings",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$settings$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Settings$3e$__["Settings"],
                roles: [
                    "SUPER_ADMIN"
                ]
            },
            {
                href: "/audit-log",
                label: "Audit Log",
                icon: __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rotate$2d$ccw$2d$clock$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__History$3e$__["History"],
                roles: [
                    "SUPER_ADMIN",
                    "ADMIN"
                ]
            }
        ]
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/components/ui/index.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Avatar",
    ()=>Avatar,
    "Badge",
    ()=>Badge,
    "Button",
    ()=>Button,
    "Card",
    ()=>Card,
    "CardHeader",
    ()=>CardHeader,
    "Checkbox",
    ()=>Checkbox,
    "EmptyState",
    ()=>EmptyState,
    "Field",
    ()=>Field,
    "FilterBar",
    ()=>FilterBar,
    "IconButton",
    ()=>IconButton,
    "Input",
    ()=>Input,
    "KeyValue",
    ()=>KeyValue,
    "KpiCard",
    ()=>KpiCard,
    "LinkButton",
    ()=>LinkButton,
    "Modal",
    ()=>Modal,
    "Pagination",
    ()=>Pagination,
    "PersonCell",
    ()=>PersonCell,
    "SearchInput",
    ()=>SearchInput,
    "Segmented",
    ()=>Segmented,
    "Select",
    ()=>Select,
    "Table",
    ()=>Table,
    "Tabs",
    ()=>Tabs,
    "Td",
    ()=>Td,
    "Textarea",
    ()=>Textarea,
    "Th",
    ()=>Th,
    "Toggle",
    ()=>Toggle,
    "Tr",
    ()=>Tr,
    "buttonClass",
    ()=>buttonClass
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronLeft$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/chevron-left.mjs [app-client] (ecmascript) <export default as ChevronLeft>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/chevron-right.mjs [app-client] (ecmascript) <export default as ChevronRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/cn.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/format.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
const buttonBase = "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";
const buttonVariants = {
    primary: "bg-primary text-white hover:bg-primary-hover shadow-sm",
    secondary: "border border-line-strong bg-white text-ink hover:bg-porcelain",
    ghost: "text-muted hover:bg-porcelain hover:text-ink",
    danger: "bg-danger text-white hover:bg-danger/90",
    success: "bg-success text-white hover:bg-success/90"
};
const buttonSizes = {
    sm: "h-8 px-3 text-[13px]",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-[15px]"
};
function buttonClass(variant = "primary", size = "md", className) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}
function Button({ variant = "primary", size = "md", className, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: "button",
        className: buttonClass(variant, size, className),
        ...props
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 40,
        columnNumber: 10
    }, this);
}
_c = Button;
function LinkButton({ href, variant = "primary", size = "md", className, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
        href: href,
        className: buttonClass(variant, size, className),
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 57,
        columnNumber: 5
    }, this);
}
_c1 = LinkButton;
function IconButton({ className, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: "button",
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-ink", className),
        ...props
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 65,
        columnNumber: 5
    }, this);
}
_c2 = IconButton;
function Card({ className, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]", className),
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 80,
        columnNumber: 5
    }, this);
}
_c3 = Card;
function CardHeader({ title, subtitle, icon, actions, className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex items-start justify-between gap-4 border-b border-line px-5 py-4", className),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-start gap-3",
                children: [
                    icon && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-0.5 text-subtle",
                        children: icon
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 102,
                        columnNumber: 18
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-[15px] font-semibold text-ink",
                                children: title
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                lineNumber: 104,
                                columnNumber: 11
                            }, this),
                            subtitle && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-0.5 text-[13px] text-muted",
                                children: subtitle
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                lineNumber: 105,
                                columnNumber: 24
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 103,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 101,
                columnNumber: 7
            }, this),
            actions && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex shrink-0 items-center gap-2",
                children: actions
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 108,
                columnNumber: 19
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 100,
        columnNumber: 5
    }, this);
}
_c4 = CardHeader;
const toneClasses = {
    green: "bg-success-soft text-[#0f7a58]",
    amber: "bg-warning-soft text-[#a86a10]",
    orange: "bg-[#fdeee3] text-[#b5561a]",
    red: "bg-danger-soft text-[#b3343e]",
    purple: "bg-[#efeafb] text-[#5b3fb5]",
    grey: "bg-[#eef1f5] text-[#5f6b7e]",
    blue: "bg-primary-soft text-primary",
    navy: "bg-navy text-white"
};
const dotClasses = {
    green: "bg-success",
    amber: "bg-warning",
    orange: "bg-st-halfday",
    red: "bg-danger",
    purple: "bg-st-missed",
    grey: "bg-subtle",
    blue: "bg-primary",
    navy: "bg-white"
};
function Badge({ tone = "grey", dot, className, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium", toneClasses[tone], className),
        children: [
            dot && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("h-1.5 w-1.5 rounded-full", dotClasses[tone])
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 157,
                columnNumber: 15
            }, this),
            children
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 150,
        columnNumber: 5
    }, this);
}
_c5 = Badge;
/* ----------------------------- Avatar ----------------------------- */ const AVATAR_COLORS = [
    "#2864c5",
    "#16a477",
    "#7c5cd6",
    "#e9a23b",
    "#d94b55",
    "#173b75",
    "#0e8fa3",
    "#ea7a2e"
];
function Avatar({ name, size = 36, className }) {
    const color = AVATAR_COLORS[name.split("").reduce((a, c)=>a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className),
        style: {
            width: size,
            height: size,
            background: color,
            fontSize: Math.round(size * 0.36)
        },
        "aria-hidden": true,
        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initials"])(name)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 170,
        columnNumber: 5
    }, this);
}
_c6 = Avatar;
function PersonCell({ name, sub, href, size = 34 }) {
    const body = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "flex items-center gap-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Avatar, {
                name: name,
                size: size
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 183,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "min-w-0",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("block truncate font-medium text-ink", href && "group-hover:text-primary"),
                        children: name
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 185,
                        columnNumber: 9
                    }, this),
                    sub && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "block truncate text-[12px] text-muted",
                        children: sub
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 186,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 184,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 182,
        columnNumber: 5
    }, this);
    return href ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
        href: href,
        className: "group",
        children: body
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 191,
        columnNumber: 5
    }, this) : body;
}
_c7 = PersonCell;
/* --------------------------- Form fields --------------------------- */ const controlBase = "w-full rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-sm text-ink placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:bg-porcelain disabled:text-muted";
function Input({ className, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(controlBase, "h-10", className),
        ...props
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 205,
        columnNumber: 10
    }, this);
}
_c8 = Input;
function Select({ className, children, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(controlBase, "h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9", selectArrow, className),
        ...props,
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 210,
        columnNumber: 5
    }, this);
}
_c9 = Select;
const selectArrow = "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a94a6' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]";
function Textarea({ className, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(controlBase, "min-h-[84px] py-2", className),
        ...props
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 219,
        columnNumber: 10
    }, this);
}
_c10 = Textarea;
function Field({ label, required, hint, error, className, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("block", className),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mb-1.5 block text-[13px] font-medium text-ink",
                children: [
                    label,
                    required && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "ml-0.5 text-danger",
                        children: "*"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 241,
                        columnNumber: 22
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 239,
                columnNumber: 7
            }, this),
            children,
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-1 block text-[12px] text-danger",
                children: error
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 245,
                columnNumber: 9
            }, this) : hint && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-1 block text-[12px] text-muted",
                children: hint
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 247,
                columnNumber: 17
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 238,
        columnNumber: 5
    }, this);
}
_c11 = Field;
function Toggle({ checked, onChange, label }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: "button",
        role: "switch",
        "aria-checked": checked,
        onClick: ()=>onChange(!checked),
        className: "inline-flex items-center gap-2.5 text-sm text-ink",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-primary" : "bg-line-strong"),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")
                }, void 0, false, {
                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                    lineNumber: 263,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 262,
                columnNumber: 7
            }, this),
            label
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 255,
        columnNumber: 5
    }, this);
}
_c12 = Toggle;
function Checkbox({ checked, onChange, label }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
        className: "inline-flex cursor-pointer items-center gap-2 text-sm text-ink",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                type: "checkbox",
                checked: checked,
                onChange: (e)=>onChange(e.target.checked),
                className: "h-4 w-4 rounded border-line-strong accent-[#2864c5]"
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 273,
                columnNumber: 7
            }, this),
            label
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 272,
        columnNumber: 5
    }, this);
}
_c13 = Checkbox;
function Tabs({ tabs, value, onChange, className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex gap-6 border-b border-line", className),
        children: tabs.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: ()=>onChange(t.value),
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("-mb-px flex items-center gap-2 border-b-2 pb-2.5 pt-1 text-sm font-medium transition-colors", value === t.value ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"),
                children: [
                    t.label,
                    t.count !== undefined && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("rounded-full px-1.5 text-[11px]", value === t.value ? "bg-primary-soft" : "bg-porcelain"),
                        children: t.count
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 311,
                        columnNumber: 13
                    }, this)
                ]
            }, t.value, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 300,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 298,
        columnNumber: 5
    }, this);
}
_c14 = Tabs;
function Segmented({ options, value, onChange }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "inline-flex rounded-[var(--radius-control)] border border-line-strong bg-white p-0.5",
        children: options.map((o)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: ()=>onChange(o.value),
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors", value === o.value ? "bg-primary text-white" : "text-muted hover:text-ink"),
                children: o.label
            }, o.value, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 332,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 330,
        columnNumber: 5
    }, this);
}
_c15 = Segmented;
function Modal({ open, onClose, title, subtitle, children, footer, width = 520 }) {
    _s();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Modal.useEffect": ()=>{
            if (!open) return;
            const onKey = {
                "Modal.useEffect.onKey": (e)=>e.key === "Escape" && onClose()
            }["Modal.useEffect.onKey"];
            window.addEventListener("keydown", onKey);
            return ({
                "Modal.useEffect": ()=>window.removeEventListener("keydown", onKey)
            })["Modal.useEffect"];
        }
    }["Modal.useEffect"], [
        open,
        onClose
    ]);
    if (!open) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4",
        onMouseDown: onClose,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            role: "dialog",
            "aria-modal": true,
            className: "max-h-[90vh] w-full overflow-auto rounded-[var(--radius-card)] bg-white shadow-xl",
            style: {
                maxWidth: width
            },
            onMouseDown: (e)=>e.stopPropagation(),
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-start justify-between border-b border-line px-5 py-4",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "text-[16px] font-semibold",
                                    children: title
                                }, void 0, false, {
                                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                    lineNumber: 386,
                                    columnNumber: 13
                                }, this),
                                subtitle && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-0.5 text-[13px] text-muted",
                                    children: subtitle
                                }, void 0, false, {
                                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                    lineNumber: 387,
                                    columnNumber: 26
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                            lineNumber: 385,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(IconButton, {
                            onClick: onClose,
                            "aria-label": "Close",
                            className: "-mr-2 -mt-1",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                size: 18
                            }, void 0, false, {
                                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                lineNumber: 390,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                            lineNumber: 389,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                    lineNumber: 384,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-5 py-4",
                    children: children
                }, void 0, false, {
                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                    lineNumber: 393,
                    columnNumber: 9
                }, this),
                footer && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex justify-end gap-2 border-t border-line px-5 py-3",
                    children: footer
                }, void 0, false, {
                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                    lineNumber: 394,
                    columnNumber: 20
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
            lineNumber: 377,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 376,
        columnNumber: 5
    }, this);
}
_s(Modal, "OD7bBpZva5O2jO+Puf00hKivP7c=");
_c16 = Modal;
function Table({ className, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("overflow-x-auto", className),
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
            className: "w-full border-collapse text-left text-[13.5px]",
            children: children
        }, void 0, false, {
            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
            lineNumber: 405,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 404,
        columnNumber: 5
    }, this);
}
_c17 = Table;
function Th({ className, children, sortable }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("sticky top-0 whitespace-nowrap border-b border-line bg-[#f8fafd] px-4 py-3 text-[12px] font-semibold uppercase tracking-wide text-muted", sortable && "cursor-pointer hover:text-ink", className),
        children: [
            children,
            sortable && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "ml-1 text-subtle",
                children: "↕"
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 420,
                columnNumber: 20
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 412,
        columnNumber: 5
    }, this);
}
_c18 = Th;
function Td({ className, children, colSpan }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
        colSpan: colSpan,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("whitespace-nowrap border-b border-line px-4 py-3 align-middle text-ink", className),
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 427,
        columnNumber: 5
    }, this);
}
_c19 = Td;
function Tr({ className, children, onClick }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
        onClick: onClick,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("transition-colors hover:bg-[#f9fbfe]", onClick && "cursor-pointer", className),
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 435,
        columnNumber: 5
    }, this);
}
_c20 = Tr;
function Pagination({ page, pageSize, total, onPage }) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(total, page * pageSize);
    const nums = Array.from({
        length: pages
    }, (_, i)=>i + 1).filter((n)=>n === 1 || n === pages || Math.abs(n - page) <= 1);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-muted",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                children: [
                    "Showing ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "font-medium text-ink",
                        children: [
                            from,
                            "–",
                            to
                        ]
                    }, void 0, true, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 459,
                        columnNumber: 17
                    }, this),
                    " of ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "font-medium text-ink",
                        children: total
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 459,
                        columnNumber: 78
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 458,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center gap-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(IconButton, {
                        disabled: page <= 1,
                        onClick: ()=>onPage(page - 1),
                        "aria-label": "Previous page",
                        className: "h-8 w-8 disabled:opacity-40",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$left$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronLeft$3e$__["ChevronLeft"], {
                            size: 16
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                            lineNumber: 463,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 462,
                        columnNumber: 9
                    }, this),
                    nums.map((n, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "flex items-center",
                            children: [
                                i > 0 && n - nums[i - 1] > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "px-1",
                                    children: "…"
                                }, void 0, false, {
                                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                    lineNumber: 467,
                                    columnNumber: 46
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    onClick: ()=>onPage(n),
                                    className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("h-8 min-w-8 rounded-[6px] px-2 font-medium", n === page ? "border border-primary bg-primary-soft text-primary" : "hover:bg-porcelain"),
                                    children: n
                                }, void 0, false, {
                                    fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                                    lineNumber: 468,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, n, true, {
                            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                            lineNumber: 466,
                            columnNumber: 11
                        }, this)),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(IconButton, {
                        disabled: page >= pages,
                        onClick: ()=>onPage(page + 1),
                        "aria-label": "Next page",
                        className: "h-8 w-8 disabled:opacity-40",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$chevron$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ChevronRight$3e$__["ChevronRight"], {
                            size: 16
                        }, void 0, false, {
                            fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                            lineNumber: 481,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 480,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 461,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 457,
        columnNumber: 5
    }, this);
}
_c21 = Pagination;
function EmptyState({ icon, title, text }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex flex-col items-center justify-center px-6 py-14 text-center",
        children: [
            icon && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mb-3 text-subtle",
                children: icon
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 491,
                columnNumber: 16
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "font-medium text-ink",
                children: title
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 492,
                columnNumber: 7
            }, this),
            text && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-[13px] text-muted",
                children: text
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 493,
                columnNumber: 16
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 490,
        columnNumber: 5
    }, this);
}
_c22 = EmptyState;
function KpiCard({ label, value, sub, icon, tone = "blue", active, onClick }) {
    const iconTone = {
        green: "bg-success-soft text-success",
        amber: "bg-warning-soft text-warning",
        orange: "bg-[#fdeee3] text-st-halfday",
        red: "bg-danger-soft text-danger",
        purple: "bg-[#efeafb] text-st-missed",
        grey: "bg-[#eef1f5] text-muted",
        blue: "bg-primary-soft text-primary",
        navy: "bg-navy text-white"
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: "button",
        onClick: onClick,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex w-full flex-col rounded-[var(--radius-card)] border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all", active ? "border-primary ring-2 ring-primary/15" : "border-line hover:border-line-strong", !onClick && "cursor-default"),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-start justify-between",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-[13px] font-medium text-muted",
                        children: label
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 538,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex h-9 w-9 items-center justify-center rounded-full", iconTone[tone]),
                        children: icon
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 539,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 537,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-1 text-[26px] font-semibold leading-8 tracking-tight text-ink",
                children: value
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 541,
                columnNumber: 7
            }, this),
            sub && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "mt-1 text-[12px] text-muted",
                children: sub
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 542,
                columnNumber: 15
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 528,
        columnNumber: 5
    }, this);
}
_c23 = KpiCard;
function SearchInput({ value, onChange, placeholder = "Search…", className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("relative", className),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                        cx: "11",
                        cy: "11",
                        r: "7"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 563,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                        d: "m20 20-3.5-3.5"
                    }, void 0, false, {
                        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                        lineNumber: 564,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 562,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Input, {
                value: value,
                onChange: (e)=>onChange(e.target.value),
                placeholder: placeholder,
                className: "pl-9"
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 566,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 561,
        columnNumber: 5
    }, this);
}
_c24 = SearchInput;
function FilterBar({ children, className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex flex-wrap items-center gap-3 border-b border-line px-4 py-3", className),
        children: children
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 572,
        columnNumber: 10
    }, this);
}
_c25 = FilterBar;
function KeyValue({ label, value, className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$cn$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex items-center justify-between gap-4 py-2.5 text-[13.5px]", className),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-muted",
                children: label
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 578,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-right font-medium text-ink",
                children: value
            }, void 0, false, {
                fileName: "[project]/admin-portal/src/components/ui/index.tsx",
                lineNumber: 579,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/admin-portal/src/components/ui/index.tsx",
        lineNumber: 577,
        columnNumber: 5
    }, this);
}
_c26 = KeyValue;
var _c, _c1, _c2, _c3, _c4, _c5, _c6, _c7, _c8, _c9, _c10, _c11, _c12, _c13, _c14, _c15, _c16, _c17, _c18, _c19, _c20, _c21, _c22, _c23, _c24, _c25, _c26;
__turbopack_context__.k.register(_c, "Button");
__turbopack_context__.k.register(_c1, "LinkButton");
__turbopack_context__.k.register(_c2, "IconButton");
__turbopack_context__.k.register(_c3, "Card");
__turbopack_context__.k.register(_c4, "CardHeader");
__turbopack_context__.k.register(_c5, "Badge");
__turbopack_context__.k.register(_c6, "Avatar");
__turbopack_context__.k.register(_c7, "PersonCell");
__turbopack_context__.k.register(_c8, "Input");
__turbopack_context__.k.register(_c9, "Select");
__turbopack_context__.k.register(_c10, "Textarea");
__turbopack_context__.k.register(_c11, "Field");
__turbopack_context__.k.register(_c12, "Toggle");
__turbopack_context__.k.register(_c13, "Checkbox");
__turbopack_context__.k.register(_c14, "Tabs");
__turbopack_context__.k.register(_c15, "Segmented");
__turbopack_context__.k.register(_c16, "Modal");
__turbopack_context__.k.register(_c17, "Table");
__turbopack_context__.k.register(_c18, "Th");
__turbopack_context__.k.register(_c19, "Td");
__turbopack_context__.k.register(_c20, "Tr");
__turbopack_context__.k.register(_c21, "Pagination");
__turbopack_context__.k.register(_c22, "EmptyState");
__turbopack_context__.k.register(_c23, "KpiCard");
__turbopack_context__.k.register(_c24, "SearchInput");
__turbopack_context__.k.register(_c25, "FilterBar");
__turbopack_context__.k.register(_c26, "KeyValue");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/components/ui/status.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ALERT_TYPE_LABEL",
    ()=>ALERT_TYPE_LABEL,
    "ActiveBadge",
    ()=>ActiveBadge,
    "AlertStatusBadge",
    ()=>AlertStatusBadge,
    "AlertTypeBadge",
    ()=>AlertTypeBadge,
    "DeviceBadge",
    ()=>DeviceBadge,
    "ReasonBadge",
    ()=>ReasonBadge,
    "RequestStatusBadge",
    ()=>RequestStatusBadge,
    "ReviewBadge",
    ()=>ReviewBadge,
    "SEVERITY_META",
    ()=>SEVERITY_META,
    "STATUS_META",
    ()=>STATUS_META,
    "SeverityBadge",
    ()=>SeverityBadge,
    "StatusBadge",
    ()=>StatusBadge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/format.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/components/ui/index.tsx [app-client] (ecmascript)");
"use client";
;
;
;
const STATUS_META = {
    PRESENT: {
        label: "Present",
        tone: "green",
        letter: "P",
        color: "#16a477"
    },
    LATE: {
        label: "Late",
        tone: "amber",
        letter: "L",
        color: "#e9a23b"
    },
    HALF_DAY: {
        label: "Half Day",
        tone: "orange",
        letter: "H",
        color: "#ea7a2e"
    },
    ABSENT: {
        label: "Absent",
        tone: "red",
        letter: "A",
        color: "#d94b55"
    },
    MISSED_CHECKOUT: {
        label: "Missed Checkout",
        tone: "purple",
        letter: "M",
        color: "#7c5cd6"
    },
    WEEK_OFF: {
        label: "Week Off",
        tone: "grey",
        letter: "W",
        color: "#8a94a6"
    },
    HOLIDAY: {
        label: "Holiday",
        tone: "blue",
        letter: "HO",
        color: "#2864c5"
    }
};
function StatusBadge({ status }) {
    const m = STATUS_META[status];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: m.tone,
        dot: true,
        children: m.label
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 22,
        columnNumber: 5
    }, this);
}
_c = StatusBadge;
const DEVICE_TONE = {
    APPROVED: "green",
    PENDING: "amber",
    REJECTED: "red",
    REVOKED: "grey"
};
function DeviceBadge({ status }) {
    if (!status) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: "grey",
        children: "No device"
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 30,
        columnNumber: 23
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: DEVICE_TONE[status],
        dot: true,
        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["humanize"])(status)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 31,
        columnNumber: 10
    }, this);
}
_c1 = DeviceBadge;
const REVIEW_TONE = {
    NONE: "grey",
    SUSPICIOUS: "red",
    VERIFIED: "green"
};
function ReviewBadge({ review }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: REVIEW_TONE[review],
        children: review === "NONE" ? "Not reviewed" : (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["humanize"])(review)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 36,
        columnNumber: 10
    }, this);
}
_c2 = ReviewBadge;
function ReasonBadge({ reason }) {
    const tone = reason === "MOCK_LOCATION" || reason === "DEVICE_COMPROMISED" ? "red" : reason === "OUTSIDE_GEOFENCE" || reason === "LOW_ACCURACY" || reason === "STALE_LOCATION" ? "amber" : reason === "LOCATION_OFF" || reason === "PERMISSION_DENIED" ? "purple" : "grey";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: tone,
        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["humanize"])(reason)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 49,
        columnNumber: 10
    }, this);
}
_c3 = ReasonBadge;
function ActiveBadge({ active }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: active ? "green" : "grey",
        dot: true,
        children: active ? "Active" : "Inactive"
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 53,
        columnNumber: 10
    }, this);
}
_c4 = ActiveBadge;
/** Phase 2 request status (overtime, leave, regularization). */ const REQUEST_TONE = {
    PENDING: "amber",
    APPROVED: "green",
    REJECTED: "red",
    CANCELLED: "grey"
};
function RequestStatusBadge({ status }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: REQUEST_TONE[status],
        dot: true,
        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["humanize"])(status)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 59,
        columnNumber: 10
    }, this);
}
_c5 = RequestStatusBadge;
const SEVERITY_META = {
    HIGH: {
        label: "High",
        tone: "red",
        color: "#d94b55"
    },
    MEDIUM: {
        label: "Medium",
        tone: "amber",
        color: "#e9a23b"
    },
    LOW: {
        label: "Low",
        tone: "blue",
        color: "#2864c5"
    }
};
function SeverityBadge({ severity }) {
    const m = SEVERITY_META[severity];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: m.tone,
        dot: true,
        children: m.label
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 70,
        columnNumber: 10
    }, this);
}
_c6 = SeverityBadge;
const ALERT_TYPE_LABEL = {
    MOCK_LOCATION_ATTEMPT: "Mock location",
    DEVICE_COMPROMISED: "Device compromised",
    LEFT_SITE: "Left site",
    LOCATION_OFF_DURING_SHIFT: "Location off in shift",
    NEW_DEVICE: "New device",
    REPEATED_BLOCKS: "Repeated blocks"
};
const ALERT_TYPE_TONE = {
    MOCK_LOCATION_ATTEMPT: "red",
    DEVICE_COMPROMISED: "red",
    REPEATED_BLOCKS: "orange",
    LEFT_SITE: "amber",
    LOCATION_OFF_DURING_SHIFT: "purple",
    NEW_DEVICE: "blue"
};
function AlertTypeBadge({ type }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: ALERT_TYPE_TONE[type],
        children: ALERT_TYPE_LABEL[type]
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 90,
        columnNumber: 10
    }, this);
}
_c7 = AlertTypeBadge;
const ALERT_STATUS_TONE = {
    OPEN: "red",
    ACKNOWLEDGED: "amber",
    CLOSED: "grey"
};
function AlertStatusBadge({ status }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$components$2f$ui$2f$index$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
        tone: ALERT_STATUS_TONE[status],
        dot: true,
        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$format$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["humanize"])(status)
    }, void 0, false, {
        fileName: "[project]/admin-portal/src/components/ui/status.tsx",
        lineNumber: 95,
        columnNumber: 10
    }, this);
}
_c8 = AlertStatusBadge;
var _c, _c1, _c2, _c3, _c4, _c5, _c6, _c7, _c8;
__turbopack_context__.k.register(_c, "StatusBadge");
__turbopack_context__.k.register(_c1, "DeviceBadge");
__turbopack_context__.k.register(_c2, "ReviewBadge");
__turbopack_context__.k.register(_c3, "ReasonBadge");
__turbopack_context__.k.register(_c4, "ActiveBadge");
__turbopack_context__.k.register(_c5, "RequestStatusBadge");
__turbopack_context__.k.register(_c6, "SeverityBadge");
__turbopack_context__.k.register(_c7, "AlertTypeBadge");
__turbopack_context__.k.register(_c8, "AlertStatusBadge");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/alerts-store.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "updateAlerts",
    ()=>updateAlerts,
    "useAlerts",
    ()=>useAlerts
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$alerts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/mock-alerts.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
/**
 * Tiny in-memory alerts store so the Alerts page and the top-bar bell stay in sync
 * (acknowledging on the page updates the bell count). Replace with GET /alerts and the
 * Socket.IO `alert.created` event (BRD 9.3) once the backend exists.
 */ let state = __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$alerts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialAlerts"];
const listeners = new Set();
function subscribe(listener) {
    listeners.add(listener);
    return ()=>listeners.delete(listener);
}
function useAlerts() {
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(subscribe, {
        "useAlerts.useSyncExternalStore": ()=>state
    }["useAlerts.useSyncExternalStore"], {
        "useAlerts.useSyncExternalStore": ()=>__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$alerts$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["initialAlerts"]
    }["useAlerts.useSyncExternalStore"]);
}
_s(useAlerts, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function updateAlerts(fn) {
    state = fn(state);
    listeners.forEach((l)=>l());
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/cn.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "cn",
    ()=>cn
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$clsx$2f$dist$2f$clsx$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/clsx/dist/clsx.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$tailwind$2d$merge$2f$dist$2f$bundle$2d$mjs$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/node_modules/tailwind-merge/dist/bundle-mjs.mjs [app-client] (ecmascript)");
;
;
const twMerge = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$tailwind$2d$merge$2f$dist$2f$bundle$2d$mjs$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["extendTailwindMerge"])({
    extend: {
        theme: {
            color: [
                "primary",
                "primary-hover",
                "primary-soft",
                "navy",
                "porcelain",
                "surface",
                "ink",
                "muted",
                "subtle",
                "line",
                "line-strong",
                "success",
                "success-soft",
                "warning",
                "warning-soft",
                "danger",
                "danger-soft"
            ]
        }
    }
});
function cn(...inputs) {
    return twMerge((0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$node_modules$2f$clsx$2f$dist$2f$clsx$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["clsx"])(inputs));
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/format.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "WEEKDAYS",
    ()=>WEEKDAYS,
    "fmtDate",
    ()=>fmtDate,
    "fmtDateOfIso",
    ()=>fmtDateOfIso,
    "fmtDateTime",
    ()=>fmtDateTime,
    "fmtLongDate",
    ()=>fmtLongDate,
    "fmtMinutes",
    ()=>fmtMinutes,
    "fmtRole",
    ()=>fmtRole,
    "fmtTime",
    ()=>fmtTime,
    "fmtWeekday",
    ()=>fmtWeekday,
    "humanize",
    ()=>humanize,
    "initials",
    ()=>initials
]);
/** Formatting helpers. Always render in Asia/Kolkata so server and client output match. */ const TZ = "Asia/Kolkata";
const timeFmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
});
const dateFmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric"
});
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
});
const longDateFmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});
const weekdayFmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short"
});
const fmtTime = (iso)=>iso ? timeFmt.format(new Date(iso)).toUpperCase() : "–";
const fmtDateTime = (iso)=>iso ? dateTimeFmt.format(new Date(iso)) : "–";
const fmtDateOfIso = (iso)=>iso ? dateFmt.format(new Date(iso)) : "–";
const fmtDate = (ymd)=>ymd ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(new Date(`${ymd}T00:00:00Z`)) : "–";
const fmtLongDate = (ymd)=>longDateFmt.format(new Date(`${ymd}T00:00:00Z`));
const fmtWeekday = (ymd)=>weekdayFmt.format(new Date(`${ymd}T00:00:00Z`));
function fmtMinutes(min) {
    if (!min) return "–";
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${h}h ${String(m).padStart(2, "0")}m`;
}
const WEEKDAYS = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat"
];
const fmtRole = (role)=>({
        SUPER_ADMIN: "Super Admin",
        ADMIN: "Admin",
        MANAGER: "Manager",
        EMPLOYEE: "Employee"
    })[role] ?? role;
const humanize = (code)=>code.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c)=>c.toUpperCase());
const initials = (name)=>name.split(" ").map((p)=>p[0]).slice(0, 2).join("").toUpperCase();
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/mock-alerts.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ALERT_SEVERITY",
    ()=>ALERT_SEVERITY,
    "initialAlerts",
    ()=>initialAlerts
]);
/**
 * Demo alerts (BRD Phase 2, ALT-01..03), tied to the users, sites and devices in mock-data.
 * Own file and own hash so the existing demo data does not change (see mock-overtime.ts).
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/mock-data.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/admin-portal/src/lib/mock-utils.ts [app-client] (ecmascript)");
;
;
const ALERT_SEVERITY = {
    MOCK_LOCATION_ATTEMPT: "HIGH",
    DEVICE_COMPROMISED: "HIGH",
    REPEATED_BLOCKS: "HIGH",
    LEFT_SITE: "MEDIUM",
    LOCATION_OFF_DURING_SHIFT: "MEDIUM",
    NEW_DEVICE: "LOW"
};
const TYPE_CYCLE = [
    "LEFT_SITE",
    "LOCATION_OFF_DURING_SHIFT",
    "MOCK_LOCATION_ATTEMPT",
    "LEFT_SITE",
    "NEW_DEVICE",
    "REPEATED_BLOCKS",
    "LEFT_SITE",
    "DEVICE_COMPROMISED",
    "LOCATION_OFF_DURING_SHIFT"
];
const ACK_REMARKS = {
    MOCK_LOCATION_ATTEMPT: "Called the employee, asked to uninstall the GPS app",
    DEVICE_COMPROMISED: "IT informed, checking the phone",
    REPEATED_BLOCKS: "Spoke to employee, GPS was weak inside the building",
    LEFT_SITE: "Supervisor confirmed a supplier visit",
    LOCATION_OFF_DURING_SHIFT: "Reminded employee to keep location on",
    NEW_DEVICE: "Waiting for the old phone to be returned"
};
const CLOSE_REMARKS = {
    MOCK_LOCATION_ATTEMPT: "Warning issued, app removed",
    DEVICE_COMPROMISED: "Phone reset, device re-approved",
    REPEATED_BLOCKS: "Resolved, punches accepted after moving outdoors",
    LEFT_SITE: "Approved site visit",
    LOCATION_OFF_DURING_SHIFT: "Battery saver turned location off, resolved",
    NEW_DEVICE: "New device approved, old one revoked"
};
function buildAlerts() {
    const tracked = __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["users"].filter((u)=>u.isAttendanceTracked && u.status === "ACTIVE");
    const list = [];
    for(let i = 0; i < 46; i++){
        const id = `al${i + 1}`;
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["hash01"])(id);
        const r2 = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["hash01"])(`${id}-b`);
        const type = TYPE_CYCLE[i % TYPE_CYCLE.length];
        const user = tracked[(i * 7 + 3) % tracked.length];
        const site = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["siteById"])(user.primarySiteId);
        const back = Math.floor(i / 6);
        const date = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["addDays"])(__TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TODAY"], -back);
        const createdAt = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["istIso"])(date, 9 + Math.floor(r * 9), Math.floor(r2 * 60));
        const device = __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["devices"].find((d)=>d.userId === user.id && d.status === "APPROVED") ?? __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$data$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["devices"].find((d)=>d.userId === user.id);
        const angle = r2 * Math.PI * 2;
        let message = "";
        let location = null;
        let data = {};
        switch(type){
            case "LEFT_SITE":
                {
                    const dist = 200 + Math.floor(r * 1300);
                    const mins = 11 + Math.floor(r2 * 35);
                    location = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["offsetPoint"])(site.center, dist, angle);
                    message = `Outside ${site.name} for ${mins} min (${dist} m away)`;
                    data = {
                        site_id: site.id,
                        distance_m: dist,
                        outside_minutes: mins,
                        ping_count: Math.ceil(mins / 15) + 1,
                        lat: location.lat,
                        lng: location.lng,
                        accuracy_m: 8 + Math.floor(r2 * 20)
                    };
                    break;
                }
            case "LOCATION_OFF_DURING_SHIFT":
                {
                    const mins = 6 + Math.floor(r * 40);
                    message = `Location turned off during shift for ${mins} min`;
                    data = {
                        site_id: site.id,
                        off_minutes: mins,
                        battery_pct: 8 + Math.floor(r2 * 60),
                        last_known: {
                            lat: site.center.lat,
                            lng: site.center.lng
                        }
                    };
                    location = null;
                    break;
                }
            case "MOCK_LOCATION_ATTEMPT":
                {
                    const dist = 3000 + Math.floor(r * 9000);
                    location = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["offsetPoint"])(site.center, dist, angle);
                    message = `Fake GPS detected at ${r < 0.5 ? "check-in" : "check-out"} (${(dist / 1000).toFixed(1)} km from ${site.name})`;
                    data = {
                        attempt_type: r < 0.5 ? "CHECK_IN" : "CHECK_OUT",
                        provider: "gps (mock)",
                        blocked_attempt_id: `ba-${i}`,
                        lat: location.lat,
                        lng: location.lng,
                        accuracy_m: 3
                    };
                    break;
                }
            case "NEW_DEVICE":
                {
                    const model = [
                        "Samsung Galaxy S23",
                        "iPhone 15",
                        "Redmi 13C",
                        "Vivo T3"
                    ][i % 4];
                    message = `New device registered: ${model}, waiting for approval`;
                    data = {
                        device_model: model,
                        platform: model.startsWith("iPhone") ? "IOS" : "ANDROID",
                        previous_device: device?.model ?? null
                    };
                    break;
                }
            case "REPEATED_BLOCKS":
                {
                    const dist = 150 + Math.floor(r * 700);
                    location = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["offsetPoint"])(site.center, dist, angle);
                    const count = 5 + Math.floor(r2 * 4);
                    message = `${count} blocked attempts in 1 hour (outside geofence)`;
                    data = {
                        block_count: count,
                        window_min: 60,
                        reason: "OUTSIDE_GEOFENCE",
                        nearest_site_id: site.id,
                        distance_m: dist,
                        lat: location.lat,
                        lng: location.lng
                    };
                    break;
                }
            case "DEVICE_COMPROMISED":
                {
                    location = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["offsetPoint"])(site.center, 10 + Math.floor(r * 40), angle);
                    message = `Rooted device used for check-in (${device?.model ?? "unknown model"})`;
                    data = {
                        device_id: device?.id ?? null,
                        device_model: device?.model ?? null,
                        is_rooted: true,
                        is_emulator: false,
                        lat: location.lat,
                        lng: location.lng
                    };
                    break;
                }
        }
        let status;
        if (back === 0) status = r < 0.75 ? "OPEN" : "ACKNOWLEDGED";
        else if (back <= 2) status = r < 0.3 ? "OPEN" : r < 0.6 ? "ACKNOWLEDGED" : "CLOSED";
        else status = r < 0.1 ? "ACKNOWLEDGED" : "CLOSED";
        const handler = user.managerId ?? "u2";
        const acknowledged = status !== "OPEN";
        const closed = status === "CLOSED";
        const ackAt = (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["plusMinutes"])(createdAt, 10 + Math.floor(r2 * 50));
        list.push({
            id,
            type,
            severity: ALERT_SEVERITY[type],
            userId: user.id,
            siteId: site.id,
            message,
            data,
            location,
            status,
            createdAt,
            acknowledgedBy: acknowledged ? handler : null,
            acknowledgedAt: acknowledged ? ackAt : null,
            remark: acknowledged ? ACK_REMARKS[type] : null,
            closedBy: closed ? "u2" : null,
            closedAt: closed ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$admin$2d$portal$2f$src$2f$lib$2f$mock$2d$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["plusMinutes"])(ackAt, 60 + Math.floor(r * 180)) : null,
            closeRemark: closed ? CLOSE_REMARKS[type] : null
        });
    }
    return list.sort((a, b)=>a.createdAt < b.createdAt ? 1 : -1);
}
const initialAlerts = buildAlerts();
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/mock-data.ts [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Demo data so every page renders before the backend exists.
 * Deterministic (seeded) so server and client renders match.
 * Replace with API calls (BRD section 7) when the backend is ready.
 */ __turbopack_context__.s([
    "TODAY",
    ()=>TODAY,
    "attendanceDays",
    ()=>attendanceDays,
    "auditLogs",
    ()=>auditLogs,
    "blockedAttempts",
    ()=>blockedAttempts,
    "departments",
    ()=>departments,
    "deptById",
    ()=>deptById,
    "deviceById",
    ()=>deviceById,
    "devices",
    ()=>devices,
    "holidays",
    ()=>holidays,
    "punchById",
    ()=>punchById,
    "punches",
    ()=>punches,
    "settings",
    ()=>settings,
    "shiftById",
    ()=>shiftById,
    "shifts",
    ()=>shifts,
    "siteById",
    ()=>siteById,
    "sites",
    ()=>sites,
    "todayDays",
    ()=>todayDays,
    "userById",
    ()=>userById,
    "users",
    ()=>users
]);
const TODAY = "2026-12-08";
let seed = 42;
function rand() {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
}
const pick = (arr)=>arr[Math.floor(rand() * arr.length)];
const between = (min, max)=>Math.floor(min + rand() * (max - min + 1));
const departments = [
    {
        id: "d1",
        name: "Human Resources",
        code: "HR"
    },
    {
        id: "d2",
        name: "Operations",
        code: "OPS"
    },
    {
        id: "d3",
        name: "Sales",
        code: "SAL"
    },
    {
        id: "d4",
        name: "Finance",
        code: "FIN"
    },
    {
        id: "d5",
        name: "Warehouse",
        code: "WH"
    },
    {
        id: "d6",
        name: "Engineering",
        code: "ENG"
    }
];
const sites = [
    {
        id: "s1",
        code: "HO",
        name: "Head Office",
        address: "CG Road, Navrangpura, Ahmedabad 380009",
        geofenceType: "CIRCLE",
        center: {
            lat: 23.0225,
            lng: 72.5714
        },
        radiusM: 100,
        polygon: null,
        maxAccuracyM: null,
        allowedFrom: null,
        allowedTo: null,
        status: "ACTIVE",
        assignedUsers: 42
    },
    {
        id: "s2",
        code: "PLT1",
        name: "Sanand Plant",
        address: "GIDC Phase 2, Sanand, Ahmedabad 382110",
        geofenceType: "POLYGON",
        center: {
            lat: 22.9926,
            lng: 72.3822
        },
        radiusM: null,
        polygon: [
            {
                lat: 22.9941,
                lng: 72.3801
            },
            {
                lat: 22.9944,
                lng: 72.3843
            },
            {
                lat: 22.9911,
                lng: 72.3847
            },
            {
                lat: 22.9907,
                lng: 72.3805
            }
        ],
        maxAccuracyM: 30,
        allowedFrom: "06:00",
        allowedTo: "23:00",
        status: "ACTIVE",
        assignedUsers: 31
    },
    {
        id: "s3",
        code: "WH1",
        name: "Changodar Warehouse",
        address: "Changodar Industrial Estate, Ahmedabad 382213",
        geofenceType: "CIRCLE",
        center: {
            lat: 22.9289,
            lng: 72.4433
        },
        radiusM: 250,
        polygon: null,
        maxAccuracyM: 60,
        allowedFrom: null,
        allowedTo: null,
        status: "ACTIVE",
        assignedUsers: 17
    },
    {
        id: "s4",
        code: "STR1",
        name: "SG Highway Store",
        address: "Iscon Cross Road, SG Highway, Ahmedabad 380015",
        geofenceType: "CIRCLE",
        center: {
            lat: 23.0300,
            lng: 72.5070
        },
        radiusM: 80,
        polygon: null,
        maxAccuracyM: null,
        allowedFrom: "09:00",
        allowedTo: "22:00",
        status: "ACTIVE",
        assignedUsers: 8
    },
    {
        id: "s5",
        code: "GNR",
        name: "Gandhinagar Branch",
        address: "Sector 11, Gandhinagar 382011",
        geofenceType: "CIRCLE",
        center: {
            lat: 23.2156,
            lng: 72.6369
        },
        radiusM: 120,
        polygon: null,
        maxAccuracyM: null,
        allowedFrom: null,
        allowedTo: null,
        status: "INACTIVE",
        assignedUsers: 0
    }
];
const shifts = [
    {
        id: "sh1",
        name: "General",
        start: "09:30",
        end: "18:30",
        isNightShift: false,
        graceMin: 10,
        halfDayMin: 240,
        fullDayMin: 480,
        weekOffDays: [
            0
        ],
        isActive: true,
        users: 58
    },
    {
        id: "sh2",
        name: "Morning",
        start: "06:00",
        end: "14:00",
        isNightShift: false,
        graceMin: 10,
        halfDayMin: 240,
        fullDayMin: 450,
        weekOffDays: [
            0
        ],
        isActive: true,
        users: 21
    },
    {
        id: "sh3",
        name: "Evening",
        start: "14:00",
        end: "22:00",
        isNightShift: false,
        graceMin: 10,
        halfDayMin: 240,
        fullDayMin: 450,
        weekOffDays: [
            1
        ],
        isActive: true,
        users: 12
    },
    {
        id: "sh4",
        name: "Night",
        start: "22:00",
        end: "06:00",
        isNightShift: true,
        graceMin: 15,
        halfDayMin: 240,
        fullDayMin: 450,
        weekOffDays: [
            6
        ],
        isActive: true,
        users: 7
    },
    {
        id: "sh5",
        name: "Store Retail",
        start: "10:00",
        end: "21:00",
        isNightShift: false,
        graceMin: 5,
        halfDayMin: 300,
        fullDayMin: 540,
        weekOffDays: [
            3
        ],
        isActive: false,
        users: 0
    }
];
const FIRST = [
    "Aarav",
    "Priya",
    "Rohan",
    "Ananya",
    "Vivaan",
    "Diya",
    "Kabir",
    "Isha",
    "Arjun",
    "Meera",
    "Neel",
    "Kavya",
    "Dev",
    "Riya",
    "Yash",
    "Pooja",
    "Harsh",
    "Sneha",
    "Karan",
    "Nisha",
    "Aditya",
    "Tanvi",
    "Manav",
    "Hetal",
    "Jay",
    "Krupa",
    "Parth",
    "Bhavna",
    "Raj",
    "Foram"
];
const LAST = [
    "Sharma",
    "Patel",
    "Mehta",
    "Shah",
    "Desai",
    "Joshi",
    "Trivedi",
    "Iyer",
    "Rao",
    "Parmar",
    "Chauhan",
    "Bhatt",
    "Nair",
    "Solanki",
    "Gupta"
];
const DESIGNATIONS = [
    "Executive",
    "Senior Executive",
    "Supervisor",
    "Associate",
    "Technician",
    "Analyst",
    "Team Lead",
    "Store Associate"
];
function buildUsers() {
    const list = [];
    const admins = [
        {
            fullName: "Siddhi Kapoor",
            role: "SUPER_ADMIN",
            designation: "IT Head",
            departmentId: "d6"
        },
        {
            fullName: "Neha Vyas",
            role: "ADMIN",
            designation: "HR Manager",
            departmentId: "d1"
        },
        {
            fullName: "Mihir Thakkar",
            role: "MANAGER",
            designation: "Plant Manager",
            departmentId: "d2"
        },
        {
            fullName: "Ritu Agarwal",
            role: "MANAGER",
            designation: "Sales Manager",
            departmentId: "d3"
        }
    ];
    for(let i = 0; i < 36; i++){
        const base = admins[i];
        const fullName = base?.fullName ?? `${FIRST[i % FIRST.length]} ${LAST[i * 7 % LAST.length]}`;
        const siteId = i % 9 === 0 ? "s2" : pick([
            "s1",
            "s1",
            "s2",
            "s3",
            "s4"
        ]);
        const role = base?.role ?? "EMPLOYEE";
        const slug = fullName.toLowerCase().replace(/\s+/g, ".");
        list.push({
            id: `u${i + 1}`,
            employeeCode: `EMP${String(i + 1).padStart(4, "0")}`,
            fullName,
            phone: `+9198${String(25000000 + i * 137291).slice(0, 8)}`,
            email: role === "EMPLOYEE" && i % 3 !== 0 ? null : `${slug}@worktrack.in`,
            role,
            status: i === 17 || i === 29 ? "INACTIVE" : "ACTIVE",
            departmentId: base?.departmentId ?? pick(departments).id,
            managerId: role === "EMPLOYEE" ? siteId === "s4" ? "u4" : "u3" : null,
            designation: base?.designation ?? pick(DESIGNATIONS),
            dateOfJoining: `20${between(19, 26)}-${String(between(1, 12)).padStart(2, "0")}-${String(between(1, 28)).padStart(2, "0")}`,
            siteIds: siteId === "s1" && i % 4 === 0 ? [
                "s1",
                "s4"
            ] : [
                siteId
            ],
            primarySiteId: siteId,
            shiftId: siteId === "s2" ? pick([
                "sh2",
                "sh3",
                "sh4"
            ]) : "sh1",
            deviceStatus: i === 5 || i === 22 ? "PENDING" : i === 30 ? "REVOKED" : i === 33 ? null : "APPROVED",
            isAttendanceTracked: role !== "SUPER_ADMIN",
            lastLoginAt: i === 33 ? null : `${TODAY}T0${between(3, 4)}:${String(between(0, 59)).padStart(2, "0")}:00Z`
        });
    }
    return list;
}
const users = buildUsers();
const MODELS = [
    [
        "Samsung Galaxy A54",
        "ANDROID",
        "14"
    ],
    [
        "Redmi Note 13",
        "ANDROID",
        "14"
    ],
    [
        "iPhone 14",
        "IOS",
        "18.1"
    ],
    [
        "OnePlus Nord CE 3",
        "ANDROID",
        "15"
    ],
    [
        "Vivo Y36",
        "ANDROID",
        "13"
    ],
    [
        "iPhone 13",
        "IOS",
        "17.6"
    ],
    [
        "Realme 11 Pro",
        "ANDROID",
        "14"
    ],
    [
        "Moto G84",
        "ANDROID",
        "14"
    ]
];
const devices = users.filter((u)=>u.deviceStatus).flatMap((u, i)=>{
    const [model, platform, os] = MODELS[i % MODELS.length];
    const d = {
        id: `dv${i + 1}`,
        userId: u.id,
        deviceUid: platform === "ANDROID" ? `a1f${(i * 99991).toString(16)}c2e9` : `6F2${(i * 77777).toString(16).toUpperCase()}-B1C4`,
        platform,
        model,
        osVersion: os,
        appVersion: i % 5 === 0 ? "1.0.2" : "1.1.0",
        isRooted: u.id === "u23",
        isEmulator: false,
        status: u.deviceStatus,
        createdAt: u.deviceStatus === "PENDING" ? `${TODAY}T05:${10 + i}:00Z` : `2026-0${i % 9 + 1}-1${i % 9}T06:00:00Z`,
        lastSeenAt: `${TODAY}T0${between(3, 9)}:${String(between(0, 59)).padStart(2, "0")}:00Z`,
        remark: u.deviceStatus === "REVOKED" ? "Phone replaced" : null
    };
    // second-phone requests: user also has an older approved device
    if (u.deviceStatus === "PENDING" && u.id === "u6") {
        return [
            d,
            {
                ...d,
                id: `dv${i + 1}b`,
                model: "Samsung Galaxy M31",
                status: "APPROVED",
                createdAt: "2025-11-02T06:00:00Z",
                deviceUid: "a1f88aa1c2e9"
            }
        ];
    }
    return [
        d
    ];
});
/* ---------- attendance days + punches for the last 14 days ---------- */ function iso(date, hh, mm) {
    // IST → UTC
    const total = hh * 60 + mm - 330;
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCMinutes(total);
    return d.toISOString();
}
function addDays(date, n) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}
const holidays = [
    {
        id: "h1",
        date: "2026-01-14",
        name: "Uttarayan",
        siteId: null,
        isOptional: false
    },
    {
        id: "h2",
        date: "2026-01-26",
        name: "Republic Day",
        siteId: null,
        isOptional: false
    },
    {
        id: "h3",
        date: "2026-03-04",
        name: "Holi",
        siteId: null,
        isOptional: false
    },
    {
        id: "h4",
        date: "2026-08-15",
        name: "Independence Day",
        siteId: null,
        isOptional: false
    },
    {
        id: "h5",
        date: "2026-10-02",
        name: "Gandhi Jayanti",
        siteId: null,
        isOptional: false
    },
    {
        id: "h6",
        date: "2026-10-20",
        name: "Dussehra",
        siteId: null,
        isOptional: false
    },
    {
        id: "h7",
        date: "2026-11-08",
        name: "Diwali",
        siteId: null,
        isOptional: false
    },
    {
        id: "h8",
        date: "2026-11-09",
        name: "Gujarati New Year",
        siteId: null,
        isOptional: false
    },
    {
        id: "h9",
        date: "2026-11-10",
        name: "Bhai Dooj",
        siteId: "s2",
        isOptional: true
    },
    {
        id: "h10",
        date: "2026-12-04",
        name: "Plant Foundation Day",
        siteId: "s2",
        isOptional: false
    },
    {
        id: "h11",
        date: "2026-12-25",
        name: "Christmas",
        siteId: null,
        isOptional: true
    },
    {
        id: "h12",
        date: "2027-01-14",
        name: "Uttarayan",
        siteId: null,
        isOptional: false
    }
];
const trackedUsers = users.filter((u)=>u.isAttendanceTracked && u.status === "ACTIVE");
const attendanceDays = [];
const punches = [];
for(let back = 13; back >= 0; back--){
    const date = addDays(TODAY, -back);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    for (const u of trackedUsers){
        const shift = shifts.find((s)=>s.id === u.shiftId);
        const [sh, sm] = shift.start.split(":").map(Number);
        const id = `ad-${u.id}-${date}`;
        const holiday = holidays.find((h)=>h.date === date && (!h.siteId || h.siteId === u.primarySiteId));
        const base = {
            id,
            userId: u.id,
            date,
            shiftId: shift.id,
            checkInAt: null,
            checkOutAt: null,
            checkInSiteId: null,
            checkOutSiteId: null,
            status: "ABSENT",
            workedMinutes: 0,
            lateMinutes: 0,
            earlyExitMinutes: 0,
            isAutoCheckout: false,
            isManuallyEdited: false,
            workedOnOffDay: false,
            checkInPunchId: null,
            checkOutPunchId: null
        };
        if (holiday) {
            attendanceDays.push({
                ...base,
                status: "HOLIDAY"
            });
            continue;
        }
        if (shift.weekOffDays.includes(weekday)) {
            attendanceDays.push({
                ...base,
                status: "WEEK_OFF"
            });
            continue;
        }
        const r = rand();
        const isToday = back === 0;
        if (r < 0.07) {
            attendanceDays.push({
                ...base,
                status: isToday ? "ABSENT" : "ABSENT"
            });
            continue;
        }
        const late = r > 0.78 ? between(12, 48) : 0;
        const inMin = sh * 60 + sm - between(2, 25) + (late ? late + 25 : 0);
        const site = sites.find((s)=>s.id === u.primarySiteId);
        const inId = `p-${id}-in`;
        const jitter = ()=>(rand() - 0.5) * 0.0008;
        const inPunch = {
            id: inId,
            userId: u.id,
            attendanceDayId: id,
            type: "CHECK_IN",
            source: "MOBILE",
            serverTime: iso(date, Math.floor(inMin / 60), inMin % 60),
            deviceTime: iso(date, Math.floor(inMin / 60), inMin % 60 + (r > 0.95 ? 7 : 0)),
            siteId: site.id,
            location: {
                lat: site.center.lat + jitter(),
                lng: site.center.lng + jitter()
            },
            accuracyM: between(5, 38),
            distanceFromSiteM: between(4, (site.radiusM ?? 90) - 5),
            deviceId: devices.find((d)=>d.userId === u.id && d.status === "APPROVED")?.id ?? null,
            timeMismatch: r > 0.95,
            review: r > 0.97 ? "SUSPICIOUS" : r > 0.6 ? "VERIFIED" : "NONE"
        };
        punches.push(inPunch);
        const day = {
            ...base,
            checkInAt: inPunch.serverTime,
            checkInSiteId: site.id,
            checkInPunchId: inId,
            lateMinutes: Math.max(0, inMin - (sh * 60 + sm)),
            status: "PRESENT"
        };
        const stillIn = isToday && r < 0.85;
        if (stillIn) {
            day.status = day.lateMinutes > shift.graceMin ? "LATE" : "PRESENT";
            attendanceDays.push(day);
            continue;
        }
        const missed = !isToday && r > 0.9 && r < 0.93;
        const worked = missed ? shift.fullDayMin : r < 0.12 ? between(250, 420) : between(shift.fullDayMin, shift.fullDayMin + 70);
        const outMin = inMin + worked;
        const outId = `p-${id}-out`;
        punches.push({
            ...inPunch,
            id: outId,
            type: "CHECK_OUT",
            source: missed ? "AUTO" : "MOBILE",
            serverTime: iso(date, Math.floor(outMin / 60) % 24, outMin % 60),
            deviceTime: missed ? null : iso(date, Math.floor(outMin / 60) % 24, outMin % 60),
            location: missed ? null : {
                lat: site.center.lat + jitter(),
                lng: site.center.lng + jitter()
            },
            accuracyM: missed ? null : between(5, 35),
            distanceFromSiteM: missed ? null : between(4, 70),
            deviceId: missed ? null : inPunch.deviceId,
            timeMismatch: false,
            review: "NONE"
        });
        day.checkOutAt = iso(date, Math.floor(outMin / 60) % 24, outMin % 60);
        day.checkOutSiteId = site.id;
        day.checkOutPunchId = outId;
        day.workedMinutes = worked;
        day.isAutoCheckout = missed;
        day.earlyExitMinutes = Math.max(0, shift.fullDayMin - worked);
        let status = "PRESENT";
        if (missed) status = "MISSED_CHECKOUT";
        else if (worked < shift.halfDayMin) status = "ABSENT";
        else if (worked < shift.fullDayMin) status = "HALF_DAY";
        else if (day.lateMinutes > shift.graceMin) status = "LATE";
        day.status = status;
        day.isManuallyEdited = r > 0.4 && r < 0.42;
        attendanceDays.push(day);
    }
}
const REASONS = [
    "OUTSIDE_GEOFENCE",
    "OUTSIDE_GEOFENCE",
    "OUTSIDE_GEOFENCE",
    "LOW_ACCURACY",
    "LOW_ACCURACY",
    "MOCK_LOCATION",
    "LOCATION_OFF",
    "PERMISSION_DENIED",
    "DEVICE_NOT_APPROVED",
    "STALE_LOCATION",
    "OUTSIDE_SHIFT_WINDOW",
    "ALREADY_CHECKED_IN",
    "DEVICE_COMPROMISED",
    "SELFIE_INVALID"
];
const blockedAttempts = Array.from({
    length: 48
}, (_, i)=>{
    const u = trackedUsers[i * 5 % trackedUsers.length];
    const reason = REASONS[i % REASONS.length];
    const site = sites.find((s)=>s.id === u.primarySiteId);
    const date = addDays(TODAY, -Math.floor(i / 5));
    const client = reason === "LOCATION_OFF" || reason === "PERMISSION_DENIED";
    const dist = reason === "OUTSIDE_GEOFENCE" ? between(140, 2400) : between(10, 90);
    const dev = devices.find((d)=>d.userId === u.id);
    return {
        id: `ba${i + 1}`,
        userId: u.id,
        attemptType: i % 4 === 3 ? "CHECK_OUT" : "CHECK_IN",
        reason,
        serverTime: iso(date, between(8, 10), between(0, 59)),
        location: client ? null : {
            lat: site.center.lat + dist / 111000,
            lng: site.center.lng + 0.0004
        },
        accuracyM: client ? null : reason === "LOW_ACCURACY" ? between(70, 180) : between(6, 40),
        nearestSiteId: client ? null : site.id,
        distanceFromSiteM: client ? null : dist,
        deviceUid: dev?.deviceUid ?? "unknown",
        deviceModel: reason === "DEVICE_NOT_APPROVED" ? "Samsung Galaxy S23" : dev?.model ?? "Unknown",
        isMocked: reason === "MOCK_LOCATION",
        isRooted: reason === "DEVICE_COMPROMISED",
        source: client ? "CLIENT" : "SERVER",
        details: client ? {
            event: reason,
            os: dev?.osVersion,
            app_version: "1.1.0"
        } : {
            provider: reason === "MOCK_LOCATION" ? "gps (mock)" : "fused",
            fix_age_s: reason === "STALE_LOCATION" ? 94 : 3
        }
    };
});
const auditLogs = [
    {
        id: 5410,
        createdAt: `${TODAY}T05:42:10Z`,
        actorId: "u2",
        action: "EDIT_ATTENDANCE",
        entityType: "attendance_day",
        entityId: `ad-u12-2026-12-07`,
        entityLabel: "EMP0012 · 07 Dec",
        reason: "Forgot to check out — confirmed by supervisor",
        ipAddress: "10.0.4.21",
        before: {
            check_out_at: null,
            status: "MISSED_CHECKOUT"
        },
        after: {
            check_out_at: "2026-12-07T12:58:00Z",
            status: "PRESENT"
        }
    },
    {
        id: 5409,
        createdAt: `${TODAY}T05:30:02Z`,
        actorId: "u2",
        action: "APPROVE_DEVICE",
        entityType: "device",
        entityId: "dv14",
        entityLabel: "Redmi Note 13 · EMP0015",
        reason: "New phone, old one damaged",
        ipAddress: "10.0.4.21",
        before: {
            status: "PENDING"
        },
        after: {
            status: "APPROVED"
        }
    },
    {
        id: 5408,
        createdAt: `${TODAY}T04:55:23Z`,
        actorId: "u2",
        action: "LOGIN",
        entityType: "user",
        entityId: "u2",
        entityLabel: "Neha Vyas",
        reason: null,
        ipAddress: "10.0.4.21",
        before: null,
        after: null
    },
    {
        id: 5407,
        createdAt: `${TODAY}T04:12:40Z`,
        actorId: null,
        action: "LOGIN_FAILED",
        entityType: "user",
        entityId: "unknown",
        entityLabel: "admin@worktrack.in",
        reason: "Wrong password",
        ipAddress: "49.36.88.10",
        before: null,
        after: null
    },
    {
        id: 5406,
        createdAt: "2026-12-07T11:20:00Z",
        actorId: "u1",
        action: "UPDATE",
        entityType: "setting",
        entityId: "max_accuracy_m",
        entityLabel: "max_accuracy_m",
        reason: null,
        ipAddress: "10.0.4.8",
        before: {
            value: 40
        },
        after: {
            value: 50
        }
    },
    {
        id: 5405,
        createdAt: "2026-12-07T10:02:11Z",
        actorId: "u2",
        action: "CREATE",
        entityType: "site",
        entityId: "s4",
        entityLabel: "SG Highway Store",
        reason: null,
        ipAddress: "10.0.4.21",
        before: null,
        after: {
            code: "STR1",
            geofence_type: "CIRCLE",
            radius_m: 80
        }
    },
    {
        id: 5404,
        createdAt: "2026-12-07T09:45:51Z",
        actorId: "u2",
        action: "UPDATE",
        entityType: "user",
        entityId: "u18",
        entityLabel: "EMP0018",
        reason: null,
        ipAddress: "10.0.4.21",
        before: {
            status: "ACTIVE"
        },
        after: {
            status: "INACTIVE"
        }
    },
    {
        id: 5403,
        createdAt: "2026-12-07T08:30:00Z",
        actorId: "u2",
        action: "CREATE",
        entityType: "holiday",
        entityId: "h11",
        entityLabel: "Christmas",
        reason: null,
        ipAddress: "10.0.4.21",
        before: null,
        after: {
            holiday_date: "2026-12-25",
            is_optional: true
        }
    },
    {
        id: 5402,
        createdAt: "2026-12-06T12:14:09Z",
        actorId: "u2",
        action: "REVOKE_DEVICE",
        entityType: "device",
        entityId: "dv27",
        entityLabel: "Vivo Y36 · EMP0031",
        reason: "Phone replaced",
        ipAddress: "10.0.4.21",
        before: {
            status: "APPROVED"
        },
        after: {
            status: "REVOKED"
        }
    },
    {
        id: 5401,
        createdAt: "2026-12-06T07:02:44Z",
        actorId: "u3",
        action: "LOGIN",
        entityType: "user",
        entityId: "u3",
        entityLabel: "Mihir Thakkar",
        reason: null,
        ipAddress: "10.0.5.14",
        before: null,
        after: null
    },
    {
        id: 5400,
        createdAt: "2026-12-05T13:40:18Z",
        actorId: "u2",
        action: "UPDATE",
        entityType: "shift",
        entityId: "sh1",
        entityLabel: "General",
        reason: null,
        ipAddress: "10.0.4.21",
        before: {
            grace_min: 15
        },
        after: {
            grace_min: 10
        }
    },
    {
        id: 5399,
        createdAt: "2026-12-05T06:00:31Z",
        actorId: "u2",
        action: "IMPORT_USERS",
        entityType: "user",
        entityId: "bulk",
        entityLabel: "users_dec.csv",
        reason: null,
        ipAddress: "10.0.4.21",
        before: null,
        after: {
            created: 12,
            updated: 3,
            errors: 2
        }
    },
    {
        id: 5398,
        createdAt: "2026-12-04T09:12:00Z",
        actorId: "u2",
        action: "EDIT_ATTENDANCE",
        entityType: "attendance_day",
        entityId: "ad-u9-2026-12-03",
        entityLabel: "EMP0009 · 03 Dec",
        reason: "Site visit approved by manager",
        ipAddress: "10.0.4.21",
        before: {
            status: "ABSENT"
        },
        after: {
            status: "PRESENT"
        }
    },
    {
        id: 5397,
        createdAt: "2026-12-03T05:00:00Z",
        actorId: "u1",
        action: "DELETE",
        entityType: "holiday",
        entityId: "h0",
        entityLabel: "Test holiday",
        reason: null,
        ipAddress: "10.0.4.8",
        before: {
            holiday_date: "2026-12-03"
        },
        after: null
    }
];
const settings = [
    {
        key: "max_accuracy_m",
        value: 50,
        unit: "m",
        group: "Location",
        description: "Worst GPS accuracy accepted (site can override)"
    },
    {
        key: "max_location_age_s",
        value: 30,
        unit: "s",
        group: "Location",
        description: "Oldest accepted GPS fix"
    },
    {
        key: "default_radius_m",
        value: 100,
        unit: "m",
        group: "Location",
        description: "Default circle radius for new sites"
    },
    {
        key: "strict_accuracy_buffer",
        value: false,
        group: "Location",
        description: "Require accuracy circle fully inside fence"
    },
    {
        key: "early_checkin_min",
        value: 60,
        unit: "min",
        group: "Attendance",
        description: "Minutes before shift start check-in opens"
    },
    {
        key: "auto_checkout_after_min",
        value: 120,
        unit: "min",
        group: "Attendance",
        description: "Minutes after shift end to auto check-out"
    },
    {
        key: "phone_time_diff_flag_min",
        value: 5,
        unit: "min",
        group: "Attendance",
        description: "Flag punch when phone clock differs by more"
    },
    {
        key: "selfie_retention_days",
        value: 90,
        unit: "days",
        group: "Selfie",
        description: "Days before selfies are deleted"
    },
    {
        key: "auto_approve_first_device",
        value: true,
        group: "Devices",
        description: "First device of a new user is approved automatically"
    },
    {
        key: "otp_expiry_s",
        value: 300,
        unit: "s",
        group: "Security",
        description: "OTP validity"
    },
    {
        key: "otp_max_attempts",
        value: 3,
        group: "Security",
        description: "Wrong OTP tries before lock"
    },
    {
        key: "timezone",
        value: "Asia/Kolkata",
        group: "General",
        description: "Business timezone for dates and reports"
    }
];
const userById = (id)=>users.find((u)=>u.id === id);
const siteById = (id)=>sites.find((s)=>s.id === id);
const shiftById = (id)=>shifts.find((s)=>s.id === id);
const deptById = (id)=>departments.find((d)=>d.id === id);
const deviceById = (id)=>devices.find((d)=>d.id === id);
const punchById = (id)=>punches.find((p)=>p.id === id);
const todayDays = ()=>attendanceDays.filter((d)=>d.date === TODAY);
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/mock-utils.ts [app-client] (ecmascript)",((__turbopack_context__) => {


/** Helpers for the Phase 2 demo data files (deterministic, no shared random sequence). */ /** Stable 0..1 value for a string (FNV-1a). */ __turbopack_context__.s([
    "addDays",
    ()=>addDays,
    "distanceMeters",
    ()=>distanceMeters,
    "hash01",
    ()=>hash01,
    "istIso",
    ()=>istIso,
    "offsetPoint",
    ()=>offsetPoint,
    "plusMinutes",
    ()=>plusMinutes
]);
function hash01(s) {
    let h = 2166136261;
    for(let i = 0; i < s.length; i++){
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
}
function addDays(date, n) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}
function istIso(date, hh, mm) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCMinutes(hh * 60 + mm - 330);
    return d.toISOString();
}
const plusMinutes = (iso, n)=>new Date(Date.parse(iso) + n * 60000).toISOString();
function distanceMeters(a, b) {
    const R = 6371000;
    const toRad = (x)=>x * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}
function offsetPoint(p, meters, angle) {
    const dLat = meters * Math.cos(angle) / 111000;
    const dLng = meters * Math.sin(angle) / (111000 * Math.cos(p.lat * Math.PI / 180));
    return {
        lat: +(p.lat + dLat).toFixed(6),
        lng: +(p.lng + dLng).toFixed(6)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/admin-portal/src/lib/session.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "CURRENT_ADMIN",
    ()=>CURRENT_ADMIN
]);
const CURRENT_ADMIN = {
    id: "u1",
    name: "Siddhi Kapoor",
    email: "siddhi.kapoor@worktrack.in",
    role: "SUPER_ADMIN"
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
})]);})()

//# sourceMappingURL=admin-portal_src_19a--7aodawij._.js.map