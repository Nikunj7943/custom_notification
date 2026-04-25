// custom_notification/public/js/notification_badge.js
// Adds a red dot badge on the Frappe bell icon for unread Notification Logs

(function () {
    "use strict";

    const STYLE_ID = "custom-notif-badge-style";
    const DOT_ID = "custom-notif-dot";
    const REFRESH_INTERVAL = 60000; // 60 seconds

    /* ── 1. Inject CSS once ───────────────────────────────────────── */
    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = `
            #${DOT_ID} {
                position    : absolute;
                top         : 4px;
                right       : 4px;
                width       : 9px;
                height      : 9px;
                background  : #e74c3c;
                border-radius: 50%;
                border      : 2px solid #fff;
                display     : none;
                z-index     : 9999;
                pointer-events: none;
                box-shadow  : 0 0 0 1px rgba(231,76,60,0.4);
            }
            #${DOT_ID}.visible {
                display: block;
            }
        `;
        document.head.appendChild(style);
    }

    /* ── 2. Find the bell icon in the navbar ─────────────────────── */
    function getBellIcon() {
        // Frappe v15/v16 uses multiple possible structures — try all
        return (
            document.querySelector(".navbar .nav-notifications .btn") ||
            document.querySelector(".navbar .nav-item .notifications-icon") ||
            document.querySelector(".navbar [data-toggle='dropdown'] .octicon-bell") ||
            document.querySelector(".navbar .nav-link svg.octicon-bell") ||
            document.querySelector(".navbar .notifications-seen") ||
            // Generic fallback: any nav-link inside navbar containing an SVG bell
            [...document.querySelectorAll(".navbar .nav-link")].find(el =>
                el.innerHTML.includes("bell") || el.title?.toLowerCase().includes("notif")
            )
        );
    }

    /* ── 3. Attach the dot to the bell icon ──────────────────────── */
    function attachDot() {
        if (document.getElementById(DOT_ID)) return; // already attached

        const bell = getBellIcon();
        if (!bell) return;

        const dot = document.createElement("span");
        dot.id = DOT_ID;

        // Bell's parent wrapper needs relative positioning
        const wrapper = bell.closest(".nav-item") || bell.parentElement;
        if (wrapper) {
            wrapper.style.position = "relative";
            wrapper.appendChild(dot);
        }
    }

    /* ── 4. Show or hide the dot ─────────────────────────────────── */
    function setDotVisible(visible) {
        const dot = document.getElementById(DOT_ID);
        if (!dot) return;
        dot.classList.toggle("visible", visible);
    }

    /* ── 5. Fetch unread notification count ──────────────────────── */
    function checkUnreadNotifications() {
        if (!frappe || !frappe.session || !frappe.session.user) return;

        frappe.db
            .count("Notification Log", {
                filters: {
                    for_user: frappe.session.user,
                    read: 0,
                },
            })
            .then(function (count) {
                setDotVisible(count > 0);
            })
            .catch(function (err) {
                console.warn("[custom_notification] count error:", err);
            });
    }

    /* ── 6. Hide dot when user opens the notification panel ──────── */
    function bindPanelOpen() {
        document.addEventListener("click", function (e) {
            const bell = getBellIcon();
            if (bell && bell.contains(e.target)) {
                // Mark as seen visually after a small delay
                setTimeout(function () {
                    setDotVisible(false);
                }, 800);
            }
        });
    }

    /* ── 7. Main init ────────────────────────────────────────────── */
    function init() {
        injectStyle();
        attachDot();
        checkUnreadNotifications();
        bindPanelOpen();

        // Re-check periodically
        setInterval(function () {
            attachDot(); // re-attach if navbar re-rendered
            checkUnreadNotifications();
        }, REFRESH_INTERVAL);
    }

    /* ── 8. Boot: wait for Frappe desk to fully load ─────────────── */
    if (typeof frappe !== "undefined" && frappe.after_ajax) {
        frappe.after_ajax(function () {
            setTimeout(init, 1200);
        });
    } else {
        document.addEventListener("DOMContentLoaded", function () {
            setTimeout(init, 2000);
        });
    }

    /* ── 9. Re-run on every page navigation ──────────────────────── */
    $(document).on("page-change", function () {
        setTimeout(function () {
            attachDot();
            checkUnreadNotifications();
        }, 600);
    });
})();

