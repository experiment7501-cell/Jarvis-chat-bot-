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

    // One-shot armed WhatsApp auto-send state (expires automatically after 7 seconds)
    private volatile boolean whatsAppAutoSendArmed = false;
    private volatile long whatsAppAutoSendExpiresAt = 0L;
    private final Runnable whatsAppSendPollRunnable = new Runnable() {
        @Override
        public void run() {
            if (!whatsAppAutoSendArmed) return;
            if (System.currentTimeMillis() > whatsAppAutoSendExpiresAt) {
                whatsAppAutoSendArmed = false;
                return;
            }
            if (tryClickWhatsAppSendButton()) {
                whatsAppAutoSendArmed = false;
                return;
            }
            mainHandler.postDelayed(this, 320L);
        }
    };

    // One-shot armed YouTube first-video auto-play state (expires automatically after 9 seconds)
    private volatile boolean youTubeAutoPlayArmed = false;
    private volatile long youTubeAutoPlayExpiresAt = 0L;
    private final Runnable youTubePlayPollRunnable = new Runnable() {
        @Override
        public void run() {
            if (!youTubeAutoPlayArmed) return;
            if (System.currentTimeMillis() > youTubeAutoPlayExpiresAt) {
                youTubeAutoPlayArmed = false;
                return;
            }
            if (tryClickYouTubeFirstVideo()) {
                youTubeAutoPlayArmed = false;
                return;
            }
            mainHandler.postDelayed(this, 420L);
        }
    };

    // Multi-step armed Instagram DM auto-send state (expires automatically after 11 seconds)
    private volatile boolean instagramAutoSendArmed = false;
    private volatile long instagramAutoSendExpiresAt = 0L;
    private volatile String instagramTargetMessage = "";
    private volatile boolean instagramTypedAlready = false;
    private final Runnable instagramSendPollRunnable = new Runnable() {
        @Override
        public void run() {
            if (!instagramAutoSendArmed) return;
            if (System.currentTimeMillis() > instagramAutoSendExpiresAt) {
                instagramAutoSendArmed = false;
                return;
            }
            if (tryAdvanceInstagramDmFlow()) {
                instagramAutoSendArmed = false;
                return;
            }
            mainHandler.postDelayed(this, 420L);
        }
    };

    public static JarvisAccessibilityService getInstance() {
        return instance;
    }

    public static boolean isConnected() {
        return instance != null;
    }

    public static boolean armWhatsAppAutoSend() {
        JarvisAccessibilityService svc = instance;
        if (svc == null) return false;
        svc.armWhatsAppAutoSendInternal();
        return true;
    }

    public static boolean armYouTubeAutoPlay() {
        JarvisAccessibilityService svc = instance;
        if (svc == null) return false;
        svc.armYouTubeAutoPlayInternal();
        return true;
    }

    public static boolean armInstagramAutoSend(String message) {
        JarvisAccessibilityService svc = instance;
        if (svc == null) return false;
        svc.armInstagramAutoSendInternal(message != null ? message : "");
        return true;
    }

    private void armWhatsAppAutoSendInternal() {
        whatsAppAutoSendArmed = true;
        whatsAppAutoSendExpiresAt = System.currentTimeMillis() + 7000L;
        mainHandler.removeCallbacks(whatsAppSendPollRunnable);
        // Start polling after 450ms so WhatsApp chat window finishes opening
        mainHandler.postDelayed(whatsAppSendPollRunnable, 450L);
    }

    private void armYouTubeAutoPlayInternal() {
        youTubeAutoPlayArmed = true;
        youTubeAutoPlayExpiresAt = System.currentTimeMillis() + 9000L;
        mainHandler.removeCallbacks(youTubePlayPollRunnable);
        // Wait 1.6s for YouTube search results to render before tapping the first video
        mainHandler.postDelayed(youTubePlayPollRunnable, 1600L);
    }

    private void armInstagramAutoSendInternal(String message) {
        instagramAutoSendArmed = true;
        instagramAutoSendExpiresAt = System.currentTimeMillis() + 11000L;
        instagramTargetMessage = message.trim();
        instagramTypedAlready = false;
        mainHandler.removeCallbacks(instagramSendPollRunnable);
        mainHandler.postDelayed(instagramSendPollRunnable, 900L);
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (whatsAppAutoSendArmed) {
            if (System.currentTimeMillis() > whatsAppAutoSendExpiresAt) {
                whatsAppAutoSendArmed = false;
                mainHandler.removeCallbacks(whatsAppSendPollRunnable);
            } else {
                CharSequence pkg = event != null ? event.getPackageName() : null;
                if (pkg != null) {
                    String pkgStr = pkg.toString();
                    if ("com.whatsapp".equals(pkgStr) || "com.whatsapp.w4b".equals(pkgStr)) {
                        if (tryClickWhatsAppSendButton()) {
                            whatsAppAutoSendArmed = false;
                            mainHandler.removeCallbacks(whatsAppSendPollRunnable);
                        }
                    }
                }
            }
        }

        if (youTubeAutoPlayArmed) {
            if (System.currentTimeMillis() > youTubeAutoPlayExpiresAt) {
                youTubeAutoPlayArmed = false;
                mainHandler.removeCallbacks(youTubePlayPollRunnable);
            }
        }

        if (instagramAutoSendArmed) {
            if (System.currentTimeMillis() > instagramAutoSendExpiresAt) {
                instagramAutoSendArmed = false;
                mainHandler.removeCallbacks(instagramSendPollRunnable);
            }
        }
    }

    private boolean tryClickYouTubeFirstVideo() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            CharSequence rootPkg = root.getPackageName();
            if (rootPkg == null || !"com.google.android.youtube".equals(rootPkg.toString())) {
                return false;
            }
            DisplayMetrics dm = getResources().getDisplayMetrics();
            int minTopPx = (int) (dm.heightPixels * 0.20f);
            int maxTopPx = (int) (dm.heightPixels * 0.68f);

            AccessibilityNodeInfo videoNode = findYouTubeFirstVideoNode(root, minTopPx, maxTopPx);
            if (videoNode != null && performClickOnNodeOrParent(videoNode)) {
                return true;
            }

            // Fallback: tap the center of the first video result card area
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                float tapX = dm.widthPixels * 0.48f;
                float tapY = dm.heightPixels * 0.34f;
                Path tapPath = new Path();
                tapPath.moveTo(tapX, tapY);
                GestureDescription.StrokeDescription stroke =
                    new GestureDescription.StrokeDescription(tapPath, 0L, 60L);
                dispatchGesture(new GestureDescription.Builder().addStroke(stroke).build(), null, null);
                return true;
            }
            return false;
        } catch (Exception ignored) {
            return false;
        } finally {
            safeRecycle(root);
        }
    }

    private AccessibilityNodeInfo findYouTubeFirstVideoNode(
        AccessibilityNodeInfo node,
        int minTopPx,
        int maxTopPx
    ) {
        if (node == null) return null;
        if (node.isVisibleToUser() && node.isClickable()) {
            android.graphics.Rect bounds = new android.graphics.Rect();
            node.getBoundsInScreen(bounds);
            if (bounds.top >= minTopPx && bounds.top <= maxTopPx && bounds.height() > 120 && bounds.width() > 240) {
                CharSequence desc = node.getContentDescription();
                CharSequence txt = node.getText();
                String combined = ((desc != null ? desc.toString() : "") + " " + (txt != null ? txt.toString() : ""))
                    .toLowerCase(Locale.ROOT);
                // Skip filter chips ("All", "Shorts", "Videos", "Unwatched")
                if (combined.length() > 18 && !combined.equals("search")) {
                    return node;
                }
            }
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findYouTubeFirstVideoNode(child, minTopPx, maxTopPx);
                if (match != null) return match;
            }
        }
        return null;
    }

    private boolean tryAdvanceInstagramDmFlow() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            CharSequence rootPkg = root.getPackageName();
            if (rootPkg == null || !"com.instagram.android".equals(rootPkg.toString())) {
                return false;
            }

            // Step 1: If a message input box is visible on screen, type the message and tap Send
            AccessibilityNodeInfo input = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            if (input == null || !input.isEditable()) {
                input = findFirstEditableNode(root);
            }

            if (input != null) {
                if (!instagramTypedAlready && !instagramTargetMessage.isEmpty()) {
                    input.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                    input.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                    Bundle args = new Bundle();
                    args.putCharSequence(
                        AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,
                        instagramTargetMessage
                    );
                    if (input.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)) {
                        instagramTypedAlready = true;
                    }
                }
                if (instagramTypedAlready || instagramTargetMessage.isEmpty()) {
                    AccessibilityNodeInfo sendBtn = findNodeByExactOrDesc(root, new String[]{"send", "bhejein"});
                    if (sendBtn != null && sendBtn != input && performClickOnNodeOrParent(sendBtn)) {
                        return true;
                    }
                    if (triggerSubmitOnNode(root, input)) {
                        return true;
                    }
                }
                return false;
            }

            // Step 2: If we are on a user profile screen, click "Message" button to open the DM thread
            AccessibilityNodeInfo messageBtn = findNodeByExactOrDesc(root, new String[]{"message"});
            if (messageBtn != null && performClickOnNodeOrParent(messageBtn)) {
                return false; // Wait for next poll to type & send inside the thread
            }
            return false;
        } catch (Exception ignored) {
            return false;
        } finally {
            safeRecycle(root);
        }
    }

    private AccessibilityNodeInfo findNodeByExactOrDesc(AccessibilityNodeInfo node, String[] targets) {
        if (node == null) return null;
        if (node.isVisibleToUser()) {
            String txt = node.getText() != null ? node.getText().toString().trim().toLowerCase(Locale.ROOT) : "";
            String desc = node.getContentDescription() != null
                ? node.getContentDescription().toString().trim().toLowerCase(Locale.ROOT)
                : "";
            for (String t : targets) {
                if (t.equals(txt) || t.equals(desc)) {
                    return node;
                }
            }
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findNodeByExactOrDesc(child, targets);
                if (match != null) return match;
            }
        }
        return null;
    }

    private boolean tryClickWhatsAppSendButton() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;
        try {
            CharSequence rootPkg = root.getPackageName();
            if (rootPkg == null) return false;
            String pkg = rootPkg.toString();
            if (!"com.whatsapp".equals(pkg) && !"com.whatsapp.w4b".equals(pkg)) {
                return false;
            }

            // 1. Look up by official WhatsApp Send view IDs first
            String[] sendViewIds = new String[]{
                pkg + ":id/send",
                pkg + ":id/send_container"
            };
            for (String viewId : sendViewIds) {
                List<AccessibilityNodeInfo> byId = root.findAccessibilityNodeInfosByViewId(viewId);
                if (byId != null) {
                    for (AccessibilityNodeInfo node : byId) {
                        if (node != null && node.isVisibleToUser() && performClickOnNodeOrParent(node)) {
                            return true;
                        }
                    }
                }
            }

            // 2. Fallback: look for visible button with contentDescription "Send"
            AccessibilityNodeInfo sendDescNode = findWhatsAppSendNodeByDescription(root);
            if (sendDescNode != null && performClickOnNodeOrParent(sendDescNode)) {
                return true;
            }
            return false;
        } catch (Exception ignored) {
            return false;
        } finally {
            safeRecycle(root);
        }
    }

    private AccessibilityNodeInfo findWhatsAppSendNodeByDescription(AccessibilityNodeInfo node) {
        if (node == null) return null;
        if (node.isVisibleToUser()) {
            CharSequence desc = node.getContentDescription();
            if (desc != null) {
                String d = desc.toString().trim().toLowerCase(Locale.ROOT);
                if ("send".equals(d) || "bhejein".equals(d) || "भेजें".equals(d)) {
                    return node;
                }
            }
            String resId = node.getViewIdResourceName();
            if (resId != null && resId.toLowerCase(Locale.ROOT).endsWith(":id/send")) {
                return node;
            }
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                AccessibilityNodeInfo match = findWhatsAppSendNodeByDescription(child);
                if (match != null) return match;
            }
        }
        return null;
    }

    @Override
    public void onInterrupt() {
        // No persistent speech/audio stream held inside AccessibilityService.
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        whatsAppAutoSendArmed = false;
        mainHandler.removeCallbacks(whatsAppSendPollRunnable);
        if (instance == this) {
            instance = null;
        }
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        whatsAppAutoSendArmed = false;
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
