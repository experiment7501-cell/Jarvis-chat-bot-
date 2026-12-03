package com.jarvis.assistant;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.List;
import java.util.Locale;

/**
 * Native Android AccessibilityService that powers hands-free voice screen control:
 * scrolling, swiping Reels/Shorts, clicking buttons/text, typing, in-app search,
 * and Back/Home/Recents navigation across any app on the device.
 */
public class JarvisAccessibilityService extends AccessibilityService {
    private static volatile JarvisAccessibilityService instance;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    public static JarvisAccessibilityService getInstance() {
        return instance;
    }

    public static boolean isConnected() {
        return instance != null;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // On-demand node inspection is performed directly when JARVIS executes a UI command.
    }

    @Override
    public void onInterrupt() {
        // No persistent speech/audio stream held inside AccessibilityService.
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        if (instance == this) {
            instance = null;
        }
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        if (instance == this) {
            instance = null;
        }
        mainHandler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    public boolean performSwipe(String direction, int rawCount) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) {
            return false;
        }
        final int count = Math.max(1, Math.min(5, rawCount));
        final String dir = direction != null ? direction.trim().toLowerCase(Locale.ROOT) : "up";

        for (int i = 0; i < count; i++) {
            final long delayMs = i * 420L;
            mainHandler.postDelayed(() -> dispatchSingleSwipe(dir), delayMs);
        }
        return true;
    }

    private void dispatchSingleSwipe(String dir) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return;
        try {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            float w = dm.widthPixels;
            float h = dm.heightPixels;

            float startX = w * 0.50f;
            float startY = h * 0.76f;
            float endX = w * 0.50f;
            float endY = h * 0.24f;
            long durationMs = 300L;

            switch (dir) {
                case "down":
                    startX = w * 0.50f;
                    startY = h * 0.26f;
                    endX = w * 0.50f;
                    endY = h * 0.76f;
                    break;
                case "left":
                    startX = w * 0.82f;
                    startY = h * 0.50f;
                    endX = w * 0.18f;
                    endY = h * 0.50f;
                    durationMs = 260L;
                    break;
                case "right":
                    startX = w * 0.18f;
                    startY = h * 0.50f;
                    endX = w * 0.82f;
                    endY = h * 0.50f;
                    durationMs = 260L;
                    break;
                case "up":
                default:
                    startX = w * 0.50f;
                    startY = h * 0.76f;
                    endX = w * 0.50f;
                    endY = h * 0.24f;
                    break;
            }

            Path path = new Path();
            path.moveTo(startX, startY);
            path.lineTo(endX, endY);
            GestureDescription.StrokeDescription stroke =
                new GestureDescription.StrokeDescription(path, 0L, durationMs);
            GestureDescription gesture = new GestureDescription.Builder()
                .addStroke(stroke)
                .build();
            dispatchGesture(gesture, null, null);
        } catch (Exception ignored) {
        }
    }

    public boolean clickByText(String targetText) {
        if (targetText == null || targetText.trim().isEmpty()) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;

        String needle = targetText.trim().toLowerCase(Locale.ROOT);
        try {
            // 1. Fast built-in Android text search
            List<AccessibilityNodeInfo> matches = root.findAccessibilityNodeInfosByText(targetText.trim());
            if (matches != null) {
                for (AccessibilityNodeInfo candidate : matches) {
                    if (performClickOnNodeOrParent(candidate)) {
                        return true;
                    }
                }
            }

            // 2. Fallback recursive scan checking both text and contentDescription
            AccessibilityNodeInfo found = findNodeByTextOrDesc(root, needle);
            if (found != null) {
                return performClickOnNodeOrParent(found);
            }
            return false;
        } finally {
            safeRecycle(root);
        }
    }

    public boolean typeText(String text, boolean submit) {
        if (text == null) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;

        try {
            AccessibilityNodeInfo target = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            if (target == null || !target.isEditable()) {
                target = findFirstEditableNode(root);
            }
            if (target == null) return false;

            target.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
            target.performAction(AccessibilityNodeInfo.ACTION_CLICK);

            Bundle args = new Bundle();
            args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
            boolean typed = target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);

            if (typed && submit) {
                triggerSubmitOnNode(root, target);
            }
            return typed;
        } finally {
            safeRecycle(root);
        }
    }

    public boolean pressEnterOrSubmit() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            AccessibilityNodeInfo focused = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            return triggerSubmitOnNode(root, focused);
        } finally {
            safeRecycle(root);
        }
    }

    public boolean searchOnScreen(String query) {
        if (query == null || query.trim().isEmpty()) return false;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;

        try {
            // If an editable input is already focused or visible on screen, type & submit directly
            AccessibilityNodeInfo editable = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            if (editable != null && editable.isEditable()) {
                return typeText(query.trim(), true);
            }

            // Otherwise locate and click a Search icon/bar first, then type & submit after UI opens
            AccessibilityNodeInfo searchBtn = findSearchTriggerNode(root);
            if (searchBtn != null && performClickOnNodeOrParent(searchBtn)) {
                final String trimmedQuery = query.trim();
                mainHandler.postDelayed(() -> typeText(trimmedQuery, true), 480L);
                return true;
            }

            // Final fallback: type into first available editable box
            return typeText(query.trim(), true);
        } finally {
            safeRecycle(root);
        }
    }

    public boolean performGlobalNav(String navCommand) {
        if (navCommand == null) return false;
        switch (navCommand.trim().toLowerCase(Locale.ROOT)) {
            case "back":
                return performGlobalAction(GLOBAL_ACTION_BACK);
            case "home":
                return performGlobalAction(GLOBAL_ACTION_HOME);
            case "recents":
                return performGlobalAction(GLOBAL_ACTION_RECENTS);
            default:
                return false;
        }
    }

    private boolean triggerSubmitOnNode(AccessibilityNodeInfo root, AccessibilityNodeInfo focused) {
        if (focused != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            if (focused.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId())) {
                return true;
            }
        }
        String[] submitKeywords = new String[]{"search", "send", "go", "submit", "done"};
        for (String kw : submitKeywords) {
            AccessibilityNodeInfo btn = findNodeByTextOrDesc(root, kw);
            if (btn != null && btn != focused && performClickOnNodeOrParent(btn)) {
                return true;
            }
        }
        return false;
    }

    private boolean performClickOnNodeOrParent(AccessibilityNodeInfo node) {
        AccessibilityNodeInfo current = node;
        int depth = 0;
        while (current != null && depth < 6) {
            if (current.isClickable() && current.isEnabled()) {
                return current.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            }
            current = current.getParent();
            depth++;
        }
        return node != null && node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
    }

    private AccessibilityNodeInfo findNodeByTextOrDesc(AccessibilityNodeInfo node, String needleLower) {
        if (node == null) return null;
        CharSequence txt = node.getText();
        CharSequence desc = node.getContentDescription();
        if (txt != null && txt.toString().toLowerCase(Locale.ROOT).contains(needleLower)) {
            return node;
        }
        if (desc != null && desc.toString().toLowerCase(Locale.ROOT).contains(needleLower)) {
            return node;
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findNodeByTextOrDesc(child, needleLower);
                if (match != null) return match;
            }
        }
        return null;
    }

    private AccessibilityNodeInfo findFirstEditableNode(AccessibilityNodeInfo node) {
        if (node == null) return null;
        if (node.isEditable() && node.isVisibleToUser()) {
            return node;
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findFirstEditableNode(child);
                if (match != null) return match;
            }
        }
        return null;
    }

    private AccessibilityNodeInfo findSearchTriggerNode(AccessibilityNodeInfo node) {
        if (node == null) return null;
        String txt = node.getText() != null ? node.getText().toString().toLowerCase(Locale.ROOT) : "";
        String desc = node.getContentDescription() != null ? node.getContentDescription().toString().toLowerCase(Locale.ROOT) : "";
        String resId = node.getViewIdResourceName() != null ? node.getViewIdResourceName().toLowerCase(Locale.ROOT) : "";
        if ((txt.contains("search") || desc.contains("search") || resId.contains("search")) && node.isVisibleToUser()) {
            return node;
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findSearchTriggerNode(child);
                if (match != null) return match;
            }
        }
        return null;
    }

    private void safeRecycle(AccessibilityNodeInfo node) {
        try {
            if (node != null && Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                node.recycle();
            }
        } catch (Exception ignored) {
        }
    }
}
