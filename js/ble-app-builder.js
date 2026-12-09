(function () {
    "use strict";

    const DEFAULT_SCREEN_W = 393;
    const DEFAULT_SCREEN_H = 852;
    const DEFAULT_PRESET = "iphone-16";
    const MIN_SCREEN_W = 240;
    const MAX_SCREEN_W = 1600;
    const MIN_SCREEN_H = 320;
    const MAX_SCREEN_H = 1600;
    const MIN_ZOOM = 0.5;
    const MAX_ZOOM = 2.0;
    const ZOOM_STEP = 0.1;
    const GRID_SIZE = 10;
    const STORAGE_KEY = "microblock_ble_app_builder_v1";
    const PROJECT_STORE_KEY = "microblock_ble_projects_v1";

    const DEVICE_PRESETS = {
        "iphone-se": { w: 375, h: 667 },
        "iphone-16": { w: 393, h: 852 },
        "iphone-16-pro-max": { w: 440, h: 956 },
        "pixel-9": { w: 412, h: 915 },
        "pixel-9-pro": { w: 427, h: 952 },
        "pixel-10": { w: 412, h: 924 },
        "galaxy-a55": { w: 360, h: 800 },
        "pixel-9-pro-fold": { w: 854, h: 788 },
        "galaxy-z-fold-6": { w: 690, h: 829 },
        "ipad-mini": { w: 768, h: 1024 },
        "ipad-pro-13": { w: 1024, h: 1366 },
        "surface-pro-10": { w: 912, h: 1368 },
        "nest-hub-max": { w: 1280, h: 800 }
    };

    const DEFAULT_BLE = {
        deviceNamePrefix: "LogicBot",
        filterByPrefix: false,
        serviceUuid: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
        rxCharUuid: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
        txCharUuid: "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
    };

    const DEFAULT_WIFI = {
        protocol: "ws", // "ws" | "http"
        host: "192.168.4.1",
        port: 81,
        path: "/",
        httpMethod: "GET" // "GET" | "POST"
    };

    /** Default geometry and properties for each supported widget type. */
    const WIDGET_SPECS = {
        button: {
            title: "Push Button",
            w: 150, h: 54, minW: 80, minH: 40,
            color: "#2563eb",
            label: "Toggle LED",
            props: { onPressCmd: "LED", onReleaseCmd: "", icon: "fa-bolt", targetScreenId: "" }
        },
        switch: {
            title: "Toggle Switch",
            w: 220, h: 54, minW: 140, minH: 44,
            color: "#10b981",
            label: "Headlight",
            props: { onCmd: "LIGHT_ON", offCmd: "LIGHT_OFF", state: false }
        },
        slider: {
            title: "Range Slider",
            w: 300, h: 66, minW: 160, minH: 56,
            color: "#3b82f6",
            label: "Motor Speed",
            props: { min: 0, max: 100, step: 5, value: 50, key: "SPEED", throttleMs: 80 }
        },
        dpad: {
            title: "D-Pad",
            w: 180, h: 180, minW: 140, minH: 140,
            color: "#3b82f6",
            label: "Robot D-Pad",
            props: {
                upCmd: "FWD",
                downCmd: "BACK",
                leftCmd: "LEFT",
                rightCmd: "RIGHT",
                stopCmd: "STOP",
                sendStopOnRelease: true
            }
        },
        display: {
            title: "Sensor Display",
            w: 150, h: 80, minW: 110, minH: 64,
            color: "#06b6d4",
            label: "Temperature",
            props: { bindKey: "TEMP", unit: "°C", defaultValue: "--", value: "--" }
        },
        led: {
            title: "Status LED",
            w: 160, h: 48, minW: 100, minH: 40,
            color: "#22c55e",
            label: "Board Status",
            props: { bindKey: "STATUS", onValue: "ON", isOn: false }
        },
        label: {
            title: "Label",
            w: 240, h: 40, minW: 80, minH: 28,
            color: "#f8fafc",
            label: "Robot Controls",
            props: { fontSize: 16, align: "left" }
        }
    };

    /** Built-in starter templates for Create Project from Template. */
    const PROJECT_TEMPLATES = [
        {
            id: "led_controller",
            name: "LED Controller",
            description: "Control an ESP32 LED with a push toggle button, a switch, and a live status indicator.",
            screen: { preset: "iphone-16", width: 393, height: 852 },
            widgets: [
                { id: "w_label_1", type: "label", label: "LED Controller", x: 20, y: 20, w: 350, h: 40, color: "#f8fafc", props: { fontSize: 20, align: "center" } },
                { id: "w_button_1", type: "button", label: "Toggle LED", x: 40, y: 80, w: 310, h: 60, color: "#2563eb", props: { onPressCmd: "LED", onReleaseCmd: "", icon: "fa-bolt", targetScreenId: "" } },
                { id: "w_switch_1", type: "switch", label: "Headlight Switch", x: 40, y: 160, w: 310, h: 56, color: "#10b981", props: { onCmd: "LIGHT_ON", offCmd: "LIGHT_OFF", state: false } },
                { id: "w_led_1", type: "led", label: "Board LED Status", x: 40, y: 240, w: 310, h: 52, color: "#22c55e", props: { bindKey: "STATUS", onValue: "ON", isOn: false } }
            ]
        },
        {
            id: "robot_car_4wd",
            name: "4WD Robot Car",
            description: "Drive a Bluetooth robot car using a 4-way + Stop D-Pad, speed slider, and horn button.",
            screen: { preset: "iphone-16", width: 393, height: 852 },
            widgets: [
                { id: "w_label_1", type: "label", label: "4WD Robot Car", x: 20, y: 20, w: 350, h: 40, color: "#f8fafc", props: { fontSize: 20, align: "center" } },
                { id: "w_dpad_1", type: "dpad", label: "Drive Pad", x: 80, y: 80, w: 230, h: 230, color: "#3b82f6", props: { upCmd: "FWD", downCmd: "BACK", leftCmd: "LEFT", rightCmd: "RIGHT", stopCmd: "STOP", sendStopOnRelease: true } },
                { id: "w_slider_1", type: "slider", label: "Motor Speed", x: 40, y: 330, w: 310, h: 70, color: "#3b82f6", props: { min: 0, max: 100, step: 5, value: 65, key: "SPEED", throttleMs: 80 } },
                { id: "w_button_1", type: "button", label: "Horn", x: 110, y: 420, w: 170, h: 54, color: "#f59e0b", props: { onPressCmd: "HORN_ON", onReleaseCmd: "HORN_OFF", icon: "fa-bolt", targetScreenId: "" } }
            ]
        },
        {
            id: "sensor_dashboard",
            name: "Sensor Dashboard",
            description: "Monitor live temperature and ultrasonic distance telemetry sent from the Logic Board.",
            screen: { preset: "iphone-16", width: 393, height: 852 },
            widgets: [
                { id: "w_label_1", type: "label", label: "Live Sensor Telemetry", x: 20, y: 20, w: 350, h: 40, color: "#f8fafc", props: { fontSize: 18, align: "center" } },
                { id: "w_display_1", type: "display", label: "Temperature", x: 30, y: 80, w: 160, h: 90, color: "#06b6d4", props: { bindKey: "TEMP", unit: "°C", defaultValue: "--", value: "--" } },
                { id: "w_display_2", type: "display", label: "Distance", x: 200, y: 80, w: 160, h: 90, color: "#a855f7", props: { bindKey: "DIST", unit: "cm", defaultValue: "--", value: "--" } },
                { id: "w_led_1", type: "led", label: "Sensor Active", x: 30, y: 190, w: 330, h: 52, color: "#22c55e", props: { bindKey: "STATUS", onValue: "ON", isOn: false } },
                { id: "w_button_1", type: "button", label: "Request Reading", x: 30, y: 260, w: 330, h: 54, color: "#2563eb", props: { onPressCmd: "READ", onReleaseCmd: "", icon: "fa-play", targetScreenId: "" } }
            ]
        }
    ];

    let projectStore = loadProjectStore();
    let appState = getActiveProject();
    let mode = "design"; // "design" | "run"
    let snapEnabled = true;
    let selectedWidgetId = null;
    let zoomMode = "fit"; // "fit" | numeric string ("1", "0.85", etc.)
    let currentScale = 1;
    let panX = 0;
    let panY = 0;
    let hasCustomPan = false;
    let currentView = "studio"; // "studio" | "projects"

    const DEFAULT_FONT_SIZES = {
        button: 14,
        switch: 13,
        slider: 12,
        dpad: 15,
        display: 24,
        led: 13,
        label: 16
    };

    function getWidgetFontSize(widget) {
        const raw = widget.fontSize ?? (widget.props && widget.props.fontSize) ?? DEFAULT_FONT_SIZES[widget.type] ?? 14;
        return clamp(Number(raw) || 14, 8, 48);
    }

    function setWidgetFontSize(widget, nextSize) {
        const clamped = clamp(Math.round(Number(nextSize) || 14), 8, 48);
        widget.fontSize = clamped;
        if (widget.props && widget.type === "label") {
            widget.props.fontSize = clamped;
        }
        return clamped;
    }

    // BLE & Wi-Fi runtime state
    const bleRuntime = {
        device: null,
        server: null,
        rxChar: null,
        txChar: null,
        connected: false,
        rxBuffer: "",
        writeQueue: Promise.resolve(),
        sliderTimers: new Map()
    };

    const wifiRuntime = {
        connected: false,
        protocol: "ws",
        socket: null,
        baseUrl: "",
        endpointLabel: ""
    };

    // Cached DOM references
    const dom = {
        appNameInput: document.getElementById("app-name-input"),
        btnOpenProjects: document.getElementById("btn-open-projects"),
        projectsMenuWrap: document.getElementById("projects-menu-wrap"),
        btnProjectsMenu: document.getElementById("btn-projects-menu"),
        projectsDropdown: document.getElementById("projects-dropdown"),
        projectImportInput: document.getElementById("project-import-input"),
        projectsView: document.getElementById("projects-view"),
        studioWorkspace: document.getElementById("studio-workspace"),
        pvBtnNew: document.getElementById("pv-btn-new"),
        pvBtnTemplate: document.getElementById("pv-btn-template"),
        pvBtnImport: document.getElementById("pv-btn-import"),
        pvBtnExport: document.getElementById("pv-btn-export"),
        pvBtnExportPwa: document.getElementById("pv-btn-export-pwa"),
        btnExportPwa: document.getElementById("btn-export-pwa"),
        pvBtnDelete: document.getElementById("pv-btn-delete"),
        pvBtnBackStudio: document.getElementById("pv-btn-back-studio"),
        pvSelectAll: document.getElementById("pv-select-all"),
        projectsTableBody: document.getElementById("projects-table-body"),
        modalOverlay: document.getElementById("studio-modal-overlay"),
        modalCard: document.getElementById("studio-modal-card"),
        modalTitle: document.getElementById("studio-modal-title"),
        modalBody: document.getElementById("studio-modal-body"),
        modalClose: document.getElementById("studio-modal-close"),
        modalCancel: document.getElementById("studio-modal-cancel"),
        modalOk: document.getElementById("studio-modal-ok"),
        phoneAppTitle: document.getElementById("phone-app-title"),
        phoneScreenName: document.getElementById("phone-screen-name"),
        appScreenSelect: document.getElementById("app-screen-select"),
        btnAddScreen: document.getElementById("btn-add-screen"),
        btnDeleteScreen: document.getElementById("btn-delete-screen"),
        btnModeDesign: document.getElementById("btn-mode-design"),
        btnModeRun: document.getElementById("btn-mode-run"),
        snapCheckbox: document.getElementById("snap-grid-checkbox"),
        btnClearCanvas: document.getElementById("btn-clear-canvas"),
        bleStatusPill: document.getElementById("ble-status-pill"),
        bleStatusText: document.getElementById("ble-status-text"),
        connectMenuWrap: document.getElementById("connect-menu-wrap"),
        connectDropdown: document.getElementById("connect-dropdown"),
        btnBleConnect: document.getElementById("btn-ble-connect"),
        phoneBleBadge: document.getElementById("phone-ble-badge"),
        phoneBleLabel: document.getElementById("phone-ble-label"),
        canvasBanner: document.getElementById("canvas-mode-banner"),
        screenPresetSelect: document.getElementById("screen-preset-select"),
        screenWidthInput: document.getElementById("screen-width-input"),
        screenHeightInput: document.getElementById("screen-height-input"),
        btnRotateScreen: document.getElementById("btn-rotate-screen"),
        btnZoomOut: document.getElementById("btn-zoom-out"),
        canvasZoomSelect: document.getElementById("canvas-zoom-select"),
        btnZoomIn: document.getElementById("btn-zoom-in"),
        btnZoomReset: document.getElementById("btn-zoom-reset"),
        phoneStage: document.getElementById("phone-stage"),
        phoneScaleWrap: document.getElementById("phone-scale-wrap"),
        phoneFrame: document.getElementById("phone-frame"),
        phoneCanvas: document.getElementById("phone-canvas"),
        emptyState: document.getElementById("canvas-empty-state"),
        inspectorTitle: document.getElementById("inspector-title"),
        inspectorActions: document.getElementById("inspector-widget-actions"),
        btnDuplicateWidget: document.getElementById("btn-duplicate-widget"),
        btnDeleteWidget: document.getElementById("btn-delete-widget"),
        inspectorBody: document.getElementById("inspector-body"),
        consoleLog: document.getElementById("ble-console-log"),
        btnClearLog: document.getElementById("btn-clear-log"),
        manualForm: document.getElementById("ble-manual-form"),
        manualInput: document.getElementById("ble-manual-input")
    };

    function createScreen(name = "Screen1", id = "screen_1", background = "#0f172a", widgets = []) {
        return { id, name, background, widgets };
    }

    function nextProjectId(projects) {
        let idx = 1;
        while (projects.some((p) => p.id === `proj_${idx}`)) {
            idx += 1;
        }
        return `proj_${idx}`;
    }

    function normalizeProject(raw, idx = 0) {
        const now = new Date().toISOString();
        const fallbackBg = (raw && raw.theme && raw.theme.background) || "#0f172a";
        let screens;
        if (raw && Array.isArray(raw.screens) && raw.screens.length > 0) {
            screens = raw.screens.map((s, sIdx) => ({
                id: s.id || `screen_${sIdx + 1}`,
                name: s.name || `Screen${sIdx + 1}`,
                background: s.background || fallbackBg,
                widgets: Array.isArray(s.widgets) ? s.widgets : []
            }));
        } else {
            const legacyWidgets = raw && Array.isArray(raw.widgets) ? raw.widgets : [];
            screens = [createScreen("Screen1", "screen_1", fallbackBg, legacyWidgets)];
        }
        const activeScreenId = screens.some((s) => s.id === (raw && raw.activeScreenId))
            ? raw.activeScreenId
            : screens[0].id;
        const name = (raw && (raw.name || raw.appName)) || `Project_${idx + 1}`;
        return {
            id: (raw && raw.id) || `proj_${idx + 1}`,
            name,
            appName: name,
            createdAt: (raw && raw.createdAt) || now,
            updatedAt: (raw && raw.updatedAt) || now,
            schemaVersion: "1.0",
            ble: { ...DEFAULT_BLE, ...((raw && raw.ble) || {}) },
            wifi: { ...DEFAULT_WIFI, ...((raw && raw.wifi) || {}) },
            screen: {
                preset: (raw && raw.screen && raw.screen.preset) || DEFAULT_PRESET,
                width: clamp(Number(raw && raw.screen && raw.screen.width) || DEFAULT_SCREEN_W, MIN_SCREEN_W, MAX_SCREEN_W),
                height: clamp(Number(raw && raw.screen && raw.screen.height) || DEFAULT_SCREEN_H, MIN_SCREEN_H, MAX_SCREEN_H)
            },
            theme: { background: "#0f172a", accent: "#3b82f6", ...((raw && raw.theme) || {}) },
            activeScreenId,
            screens,
            logicRules: raw && Array.isArray(raw.logicRules) ? raw.logicRules : []
        };
    }

    function createDefaultProject(name = "My LogicBot Controller", id = "proj_1") {
        return normalizeProject({ id, name, appName: name }, 0);
    }

    function loadProjectStore() {
        try {
            const rawStore = localStorage.getItem(PROJECT_STORE_KEY);
            if (rawStore) {
                const parsed = JSON.parse(rawStore);
                if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
                    const projects = parsed.projects.map((p, idx) => normalizeProject(p, idx));
                    const activeId = projects.some((p) => p.id === parsed.activeProjectId)
                        ? parsed.activeProjectId
                        : projects[0].id;
                    return { activeProjectId: activeId, projects };
                }
            }
            // Migrate existing single-project localStorage entry if present
            const legacyRaw = localStorage.getItem(STORAGE_KEY);
            if (legacyRaw) {
                const legacyParsed = JSON.parse(legacyRaw);
                const migrated = normalizeProject({ ...legacyParsed, id: "proj_1" }, 0);
                return { activeProjectId: migrated.id, projects: [migrated] };
            }
        } catch (_err) {
            // Fall through to default project
        }
        const initial = createDefaultProject();
        return { activeProjectId: initial.id, projects: [initial] };
    }

    function getActiveProject() {
        if (!projectStore.projects.length) {
            const fallback = createDefaultProject();
            projectStore.projects.push(fallback);
            projectStore.activeProjectId = fallback.id;
        }
        return projectStore.projects.find((p) => p.id === projectStore.activeProjectId) || projectStore.projects[0];
    }

    function getActiveScreen() {
        return appState.screens.find((s) => s.id === appState.activeScreenId) || appState.screens[0];
    }

    function getActiveWidgets() {
        return getActiveScreen().widgets;
    }

    function getAllWidgets() {
        return appState.screens.flatMap((s) => s.widgets);
    }

    function getCanvasSize() {
        return {
            w: appState.screen ? appState.screen.width : DEFAULT_SCREEN_W,
            h: appState.screen ? appState.screen.height : DEFAULT_SCREEN_H
        };
    }

    function saveState(touchModified = true) {
        if (touchModified && appState) {
            appState.updatedAt = new Date().toISOString();
        }
        try {
            localStorage.setItem(PROJECT_STORE_KEY, JSON.stringify(projectStore));
        } catch (_err) {
            // Ignore quota errors in private browsing.
        }
    }

    function snap(val) {
        return snapEnabled ? Math.round(val / GRID_SIZE) * GRID_SIZE : Math.round(val);
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function nextWidgetId(type) {
        const all = getAllWidgets();
        let idx = 1;
        while (all.some((w) => w.id === `w_${type}_${idx}`)) {
            idx += 1;
        }
        return `w_${type}_${idx}`;
    }

    function createWidget(type, x, y) {
        const spec = WIDGET_SPECS[type];
        if (!spec) return null;
        const { w: cw, h: ch } = getCanvasSize();
        const activeWidgets = getActiveWidgets();
        const w = Math.min(spec.w, cw);
        const h = Math.min(spec.h, ch);
        const posX = clamp(snap(x !== undefined ? x : 20), 0, cw - w);
        const posY = clamp(snap(y !== undefined ? y : 20 + (activeWidgets.length * 30) % Math.max(40, ch - h)), 0, ch - h);
        return {
            id: nextWidgetId(type),
            type,
            label: spec.label,
            x: posX,
            y: posY,
            w,
            h,
            color: spec.color,
            props: JSON.parse(JSON.stringify(spec.props))
        };
    }

    function getSelectedWidget() {
        return getActiveWidgets().find((w) => w.id === selectedWidgetId) || null;
    }

    function logConsole(message, level = "sys") {
        const line = document.createElement("div");
        line.className = `log-entry ${level}`;
        const time = new Date().toLocaleTimeString([], { hour12: false });
        line.textContent = `[${time}] ${message}`;
        dom.consoleLog.appendChild(line);
        dom.consoleLog.scrollTop = dom.consoleLog.scrollHeight;
    }

    // -------------------------------------------------------------------------
    // Rendering
    // -------------------------------------------------------------------------

    function syncThemeAndHeader() {
        const activeScreen = getActiveScreen();
        const projectName = appState.name || appState.appName || "Untitled Project";
        dom.appNameInput.value = projectName;
        dom.phoneAppTitle.textContent = projectName;
        dom.phoneScreenName.textContent = activeScreen.name;
        dom.pvBtnBackStudio.innerHTML = `<i class="fas fa-mobile-alt"></i> Back to Studio (${escapeHtml(projectName)})`;
        document.title = `${projectName} — Bluetooth App Builder`;
        dom.phoneCanvas.style.backgroundColor = activeScreen.background || appState.theme.background || "#0f172a";
        document.documentElement.style.setProperty("--accent", appState.theme.accent || "#3b82f6");
        renderScreensDropdown();
    }

    function escapeHtml(text) {
        return String(text || "").replace(/[&<>"']/g, (ch) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
        }[ch]));
    }

    function formatTimestamp(iso) {
        try {
            return new Date(iso).toLocaleString("en-US", {
                month: "short", day: "numeric", year: "numeric",
                hour: "numeric", minute: "2-digit", second: "2-digit"
            });
        } catch (_err) {
            return String(iso || "");
        }
    }

    function uniqueProjectName(baseName) {
        const clean = (baseName || "Project").trim();
        if (!projectStore.projects.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
            return clean;
        }
        let n = 2;
        while (projectStore.projects.some((p) => p.name.toLowerCase() === `${clean}_${n}`.toLowerCase())) {
            n += 1;
        }
        return `${clean}_${n}`;
    }

    function setProjectsDropdownOpen(isOpen) {
        dom.projectsMenuWrap.classList.toggle("open", isOpen);
        dom.btnProjectsMenu.setAttribute("aria-expanded", String(isOpen));
    }

    function showProjectsView() {
        currentView = "projects";
        setProjectsDropdownOpen(false);
        dom.studioWorkspace.style.display = "none";
        dom.projectsView.style.display = "flex";
        renderProjectsTable();
    }

    function showStudioView() {
        currentView = "studio";
        setProjectsDropdownOpen(false);
        dom.projectsView.style.display = "none";
        dom.studioWorkspace.style.display = "grid";
        updatePhoneScale();
    }

    function openProject(projectId) {
        const target = projectStore.projects.find((p) => p.id === projectId);
        if (!target) return;
        projectStore.activeProjectId = target.id;
        appState = target;
        selectedWidgetId = null;
        const { w, h } = getCanvasSize();
        syncThemeAndHeader();
        applyScreenSize(w, h, appState.screen && appState.screen.preset, false);
        renderInspector();
        saveState(false);
        showStudioView();
        logConsole(`Opened project "${appState.name}".`, "sys");
    }

    function renderProjectsTable() {
        dom.projectsTableBody.innerHTML = "";
        dom.pvSelectAll.checked = false;

        const sorted = [...projectStore.projects].sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );

        if (sorted.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 4;
            td.textContent = 'No projects yet. Click "+ New project" to create one.';
            tr.appendChild(td);
            dom.projectsTableBody.appendChild(tr);
            updateProjectsBulkButtons();
            return;
        }

        sorted.forEach((proj) => {
            const tr = document.createElement("tr");
            const tdCheck = document.createElement("td");
            tdCheck.className = "col-check";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "pv-row-check";
            cb.dataset.projectId = proj.id;
            cb.addEventListener("change", updateProjectsBulkButtons);
            tdCheck.appendChild(cb);

            const tdName = document.createElement("td");
            const nameBtn = document.createElement("button");
            nameBtn.type = "button";
            nameBtn.className = "project-row-name-btn";
            nameBtn.textContent = proj.name;
            nameBtn.addEventListener("click", () => openProject(proj.id));
            tdName.appendChild(nameBtn);
            if (proj.id === projectStore.activeProjectId) {
                const badge = document.createElement("span");
                badge.className = "project-active-badge";
                badge.textContent = "Open";
                tdName.appendChild(badge);
            }

            const tdCreated = document.createElement("td");
            tdCreated.textContent = formatTimestamp(proj.createdAt);

            const tdModified = document.createElement("td");
            tdModified.textContent = formatTimestamp(proj.updatedAt);

            tr.appendChild(tdCheck);
            tr.appendChild(tdName);
            tr.appendChild(tdCreated);
            tr.appendChild(tdModified);
            dom.projectsTableBody.appendChild(tr);
        });

        updateProjectsBulkButtons();
    }

    function getCheckedProjectIds() {
        return Array.from(dom.projectsTableBody.querySelectorAll(".pv-row-check:checked"))
            .map((cb) => cb.dataset.projectId);
    }

    function updateProjectsBulkButtons() {
        const checked = getCheckedProjectIds();
        dom.pvBtnDelete.disabled = checked.length === 0;
    }

    // -------------------------------------------------------------------------
    // Project Modals (New, Templates, Save As, Checkpoint)
    // -------------------------------------------------------------------------

    let modalConfirmHandler = null;

    function openStudioModal({ title, wide = false, okLabel = "OK", renderBody, onOk }) {
        dom.modalTitle.textContent = title;
        dom.modalCard.classList.toggle("wide", wide);
        dom.modalOk.textContent = okLabel;
        dom.modalBody.innerHTML = "";
        modalConfirmHandler = onOk;
        renderBody(dom.modalBody);
        dom.modalOverlay.style.display = "flex";
    }

    function closeStudioModal() {
        dom.modalOverlay.style.display = "none";
        dom.modalBody.innerHTML = "";
        modalConfirmHandler = null;
    }

    function openNewProjectModal() {
        let nameInput;
        let sizeSelect;
        let themeSelect;
        let errEl;

        openStudioModal({
            title: "Create new project",
            renderBody: (body) => {
                const nameGroup = createInputField("Project name:", "text", "", () => { errEl.textContent = ""; });
                nameInput = nameGroup.querySelector("input");
                nameInput.placeholder = "e.g. RobotController";
                body.appendChild(nameGroup);

                sizeSelect = createSelectField("Screen size:", "iphone-16", [
                    { label: "iPhone 16 (393 × 852)", value: "iphone-16" },
                    { label: "iPhone SE (375 × 667)", value: "iphone-se" },
                    { label: "Pixel 9 (412 × 915)", value: "pixel-9" },
                    { label: "iPad Mini (768 × 1024)", value: "ipad-mini" }
                ], () => {});
                body.appendChild(sizeSelect);

                themeSelect = createSelectField("Theme:", "#0f172a", [
                    { label: "Dark Slate (Default)", value: "#0f172a" },
                    { label: "Midnight Blue", value: "#0b1930" },
                    { label: "Deep Charcoal", value: "#18181b" }
                ], () => {});
                body.appendChild(themeSelect);

                errEl = document.createElement("div");
                errEl.className = "modal-error-text";
                body.appendChild(errEl);
                setTimeout(() => nameInput.focus(), 20);
            },
            onOk: () => {
                const rawName = nameInput.value.trim();
                if (!rawName) {
                    errEl.textContent = "Please enter a project name.";
                    nameInput.focus();
                    return;
                }
                if (projectStore.projects.some((p) => p.name.toLowerCase() === rawName.toLowerCase())) {
                    errEl.textContent = `A project named "${rawName}" already exists.`;
                    nameInput.focus();
                    return;
                }
                const presetKey = sizeSelect.querySelector("select").value;
                const dims = DEVICE_PRESETS[presetKey] || { w: DEFAULT_SCREEN_W, h: DEFAULT_SCREEN_H };
                const bg = themeSelect.querySelector("select").value;
                const now = new Date().toISOString();
                const proj = normalizeProject({
                    id: nextProjectId(projectStore.projects),
                    name: rawName,
                    appName: rawName,
                    createdAt: now,
                    updatedAt: now,
                    screen: { preset: presetKey, width: dims.w, height: dims.h },
                    theme: { background: bg, accent: "#3b82f6" },
                    screens: [createScreen("Screen1", "screen_1", bg, [])]
                });
                projectStore.projects.push(proj);
                saveState(false);
                closeStudioModal();
                openProject(proj.id);
            }
        });
    }

    function openTemplateModal() {
        let selectedTpl = PROJECT_TEMPLATES[0];
        let nameInput;
        let errEl;

        openStudioModal({
            title: "Create a Project from a Template",
            wide: true,
            renderBody: (body) => {
                const grid = document.createElement("div");
                grid.className = "template-picker-grid";
                const list = document.createElement("div");
                list.className = "template-list";
                const preview = document.createElement("div");
                preview.className = "template-preview-card";

                const renderPreview = () => {
                    preview.innerHTML = "";
                    const h3 = document.createElement("h3");
                    h3.textContent = selectedTpl.name;
                    const desc = document.createElement("p");
                    desc.textContent = selectedTpl.description;
                    const chips = document.createElement("div");
                    chips.className = "template-widget-chips";
                    selectedTpl.widgets.forEach((w) => {
                        const chip = document.createElement("span");
                        chip.className = "template-chip";
                        chip.textContent = `${w.label} (${w.type})`;
                        chips.appendChild(chip);
                    });
                    preview.appendChild(h3);
                    preview.appendChild(desc);
                    preview.appendChild(chips);
                    if (nameInput) nameInput.value = uniqueProjectName(selectedTpl.name);
                };

                PROJECT_TEMPLATES.forEach((tpl, idx) => {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = `template-list-item ${idx === 0 ? "active" : ""}`;
                    const strong = document.createElement("strong");
                    strong.textContent = tpl.name;
                    const small = document.createElement("small");
                    small.textContent = `${tpl.widgets.length} widgets`;
                    btn.appendChild(strong);
                    btn.appendChild(small);
                    btn.addEventListener("click", () => {
                        selectedTpl = tpl;
                        list.querySelectorAll(".template-list-item").forEach((el) => el.classList.remove("active"));
                        btn.classList.add("active");
                        renderPreview();
                    });
                    list.appendChild(btn);
                });

                grid.appendChild(list);
                grid.appendChild(preview);
                body.appendChild(grid);

                const nameGroup = createInputField("Project name:", "text", uniqueProjectName(selectedTpl.name), () => { errEl.textContent = ""; });
                nameInput = nameGroup.querySelector("input");
                body.appendChild(nameGroup);

                errEl = document.createElement("div");
                errEl.className = "modal-error-text";
                body.appendChild(errEl);

                renderPreview();
            },
            onOk: () => {
                const rawName = nameInput.value.trim();
                if (!rawName) {
                    errEl.textContent = "Please enter a project name.";
                    return;
                }
                if (projectStore.projects.some((p) => p.name.toLowerCase() === rawName.toLowerCase())) {
                    errEl.textContent = `A project named "${rawName}" already exists.`;
                    return;
                }
                const now = new Date().toISOString();
                const proj = normalizeProject({
                    id: nextProjectId(projectStore.projects),
                    name: rawName,
                    appName: rawName,
                    createdAt: now,
                    updatedAt: now,
                    screen: { ...selectedTpl.screen },
                    screens: [createScreen("Screen1", "screen_1", "#0f172a", JSON.parse(JSON.stringify(selectedTpl.widgets)))]
                });
                projectStore.projects.push(proj);
                saveState(false);
                closeStudioModal();
                openProject(proj.id);
            }
        });
    }

    function openSaveAsModal() {
        let nameInput;
        let errEl;
        const suggested = uniqueProjectName(`${appState.name}_copy`);

        openStudioModal({
            title: `Save As - ${appState.name}`,
            renderBody: (body) => {
                const nameGroup = createInputField("New name:", "text", suggested, () => { errEl.textContent = ""; });
                nameInput = nameGroup.querySelector("input");
                body.appendChild(nameGroup);
                errEl = document.createElement("div");
                errEl.className = "modal-error-text";
                body.appendChild(errEl);
                setTimeout(() => { nameInput.focus(); nameInput.select(); }, 20);
            },
            onOk: () => {
                const newName = nameInput.value.trim();
                if (!newName) {
                    errEl.textContent = "Please enter a name.";
                    return;
                }
                if (projectStore.projects.some((p) => p.name.toLowerCase() === newName.toLowerCase())) {
                    errEl.textContent = `A project named "${newName}" already exists.`;
                    return;
                }
                const now = new Date().toISOString();
                const cloned = normalizeProject({
                    ...JSON.parse(JSON.stringify(appState)),
                    id: nextProjectId(projectStore.projects),
                    name: newName,
                    appName: newName,
                    createdAt: now,
                    updatedAt: now
                });
                projectStore.projects.push(cloned);
                saveState(false);
                closeStudioModal();
                openProject(cloned.id);
            }
        });
    }

    function openCheckpointModal() {
        let nameInput;
        let errEl;
        const prefix = `${appState.name}_checkpoint`;
        const previous = projectStore.projects
            .filter((p) => p.name.startsWith(prefix))
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

        let idx = previous.length + 1;
        while (projectStore.projects.some((p) => p.name.toLowerCase() === `${prefix}${idx}`.toLowerCase())) {
            idx += 1;
        }
        const suggested = `${prefix}${idx}`;

        openStudioModal({
            title: `Checkpoint - ${appState.name}`,
            renderBody: (body) => {
                const lbl = document.createElement("div");
                lbl.className = "inspector-subtitle";
                lbl.textContent = "Previous checkpoints:";
                body.appendChild(lbl);

                const wrap = document.createElement("div");
                wrap.className = "checkpoint-table-wrap";
                const table = document.createElement("table");
                table.className = "checkpoint-table";
                table.innerHTML = "<thead><tr><th>Name</th><th>Date Created</th><th>Date Modified</th></tr></thead>";
                const tbody = document.createElement("tbody");
                if (previous.length === 0) {
                    const tr = document.createElement("tr");
                    const td = document.createElement("td");
                    td.colSpan = 3;
                    td.textContent = "No previous checkpoints yet.";
                    tr.appendChild(td);
                    tbody.appendChild(tr);
                } else {
                    previous.forEach((cp) => {
                        const tr = document.createElement("tr");
                        [cp.name, formatTimestamp(cp.createdAt), formatTimestamp(cp.updatedAt)].forEach((val) => {
                            const td = document.createElement("td");
                            td.textContent = val;
                            tr.appendChild(td);
                        });
                        tbody.appendChild(tr);
                    });
                }
                table.appendChild(tbody);
                wrap.appendChild(table);
                body.appendChild(wrap);

                const nameGroup = createInputField("Checkpoint name:", "text", suggested, () => { errEl.textContent = ""; });
                nameInput = nameGroup.querySelector("input");
                body.appendChild(nameGroup);
                errEl = document.createElement("div");
                errEl.className = "modal-error-text";
                body.appendChild(errEl);
                setTimeout(() => { nameInput.focus(); nameInput.select(); }, 20);
            },
            onOk: () => {
                const cpName = nameInput.value.trim();
                if (!cpName) {
                    errEl.textContent = "Please enter a checkpoint name.";
                    return;
                }
                if (projectStore.projects.some((p) => p.name.toLowerCase() === cpName.toLowerCase())) {
                    errEl.textContent = `A project named "${cpName}" already exists.`;
                    return;
                }
                const now = new Date().toISOString();
                const snapshot = normalizeProject({
                    ...JSON.parse(JSON.stringify(appState)),
                    id: nextProjectId(projectStore.projects),
                    name: cpName,
                    appName: cpName,
                    createdAt: now,
                    updatedAt: now
                });
                projectStore.projects.push(snapshot);
                saveState(false);
                closeStudioModal();
                logConsole(`Saved checkpoint "${cpName}".`, "sys");
                if (currentView === "projects") renderProjectsTable();
            }
        });
    }

    function triggerBlobDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function exportProjectJson(proj) {
        const blob = new Blob([JSON.stringify(proj, null, 2)], { type: "application/json" });
        const filename = `${(proj.name || "project").replace(/[^a-z0-9_-]/gi, "_")}.json`;
        triggerBlobDownload(blob, filename);
        logConsole(`Exported "${proj.name}.json".`, "sys");
    }

    function openExportPwaModal(proj) {
        const target = proj || appState;
        const totalWidgets = (target.screens || []).reduce((sum, s) => sum + (s.widgets ? s.widgets.length : 0), 0);

        openStudioModal({
            title: `Mobile PWA Export & Offline Install — ${target.name}`,
            wide: true,
            okLabel: "Download PWA (.zip)",
            renderBody: (body) => {
                const info = document.createElement("div");
                info.className = "template-preview-card";
                info.innerHTML = `
                    <h3>${escapeHtml(target.name)}</h3>
                    <p><strong>${target.screens.length}</strong> screen(s) &middot; <strong>${totalWidgets}</strong> widget(s) &middot; BLE prefix: <code>${escapeHtml((target.ble && target.ble.deviceNamePrefix) || "LogicBot")}</code></p>
                    <div class="template-widget-chips">
                        <span class="template-chip">index.html</span>
                        <span class="template-chip">app.js (BLE + Wi-Fi)</span>
                        <span class="template-chip">manifest.json</span>
                        <span class="template-chip">sw.js (Offline)</span>
                        <span class="template-chip">icon.svg</span>
                    </div>
                `;
                body.appendChild(info);

                const webBox = document.createElement("div");
                webBox.className = "template-preview-card";
                const PUBLIC_PLAYER_BASE = "https://mkori06.github.io/microblock-app-builder/";
                const isLocalOrInsecure = window.location.protocol !== "https:"
                    || window.location.hostname === "localhost"
                    || window.location.hostname === "127.0.0.1"
                    || window.location.hostname === "0.0.0.0";
                let shareUrl = "";
                if (window.BleAppPwaExporter && window.BleAppPwaExporter.encodeProjectToHash) {
                    const hashToken = window.BleAppPwaExporter.encodeProjectToHash(target);
                    const baseHref = isLocalOrInsecure ? PUBLIC_PLAYER_BASE : window.location.href;
                    shareUrl = new URL(`p.html#${hashToken}`, baseHref).href;
                }
                webBox.innerHTML = `
                    <h3><i class="fab fa-github"></i> Run / Install PWA via QR Code &amp; Link (No Server Required)</h3>
                    <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
                        <div id="share-qr-wrap" style="display:flex; flex-direction:column; align-items:center; gap:5px; background:#ffffff; padding:12px; border-radius:10px; flex-shrink:0;">
                            <canvas id="share-qr-canvas" width="220" height="220" style="display:block; image-rendering:pixelated;"></canvas>
                        </div>
                        <div style="flex:1; min-width:220px; display:flex; flex-direction:column; gap:10px;">
                            <p style="font-size:12px; color:#cbd5e1;">
                                Scan this QR code on your phone to open the live controller link, tap <strong>Install App</strong> (Chrome/Edge) to install it as a PWA, or tap <strong>PWA .zip</strong> on the player / below to download the offline package.
                            </p>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <button type="button" id="btn-open-standalone-app" class="modal-btn primary" ${shareUrl ? "" : "disabled"}>
                                    <i class="fas fa-external-link-alt"></i> Open App
                                </button>
                                <button type="button" id="btn-copy-app-link" class="modal-btn secondary" ${shareUrl ? "" : "disabled"}>
                                    <i class="fas fa-link"></i> Copy Link
                                </button>
                                <button type="button" id="btn-download-qr" class="modal-btn secondary" ${shareUrl ? "" : "disabled"}>
                                    <i class="fas fa-qrcode"></i> Download QR
                                </button>
                            </div>
                            <div id="web-share-status" style="font-size:12px; color:#94a3b8;"></div>
                        </div>
                    </div>
                `;
                body.appendChild(webBox);

                const qrWrap = webBox.querySelector("#share-qr-wrap");
                const qrCanvas = webBox.querySelector("#share-qr-canvas");
                const btnOpenApp = webBox.querySelector("#btn-open-standalone-app");
                const btnCopyLink = webBox.querySelector("#btn-copy-app-link");
                const btnDownloadQr = webBox.querySelector("#btn-download-qr");
                const webShareStatus = webBox.querySelector("#web-share-status");

                const renderQrIntoCanvas = () => {
                    if (!shareUrl) {
                        qrWrap.style.display = "none";
                        btnDownloadQr.disabled = true;
                        webShareStatus.textContent = "Share link unavailable (exporter module not loaded).";
                        webShareStatus.style.color = "#fcd34d";
                        return;
                    }
                    if (!window.QrCodeGenerator || !window.QrCodeGenerator.renderToCanvas) {
                        webShareStatus.textContent = "Loading QR generator...";
                        const s = document.createElement("script");
                        s.src = "js/qr-generator.js?v=6";
                        s.onload = () => {
                            if (window.QrCodeGenerator && window.QrCodeGenerator.renderToCanvas) {
                                renderQrIntoCanvas();
                            } else {
                                qrWrap.style.display = "none";
                                btnDownloadQr.disabled = true;
                                webShareStatus.textContent = "QR generator failed to initialize. Use Copy Link or Download PWA (.zip).";
                                webShareStatus.style.color = "#fcd34d";
                            }
                        };
                        s.onerror = () => {
                            qrWrap.style.display = "none";
                            btnDownloadQr.disabled = true;
                            webShareStatus.textContent = "Could not load QR generator script. Hard-refresh (Ctrl+Shift+R) and try again.";
                            webShareStatus.style.color = "#fcd34d";
                        };
                        document.head.appendChild(s);
                        return;
                    }
                    try {
                        const qrMeta = window.QrCodeGenerator.renderToCanvas(qrCanvas, shareUrl, { size: 220, margin: 4, maxDisplayPx: 260 });
                        qrWrap.style.display = "flex";
                        btnDownloadQr.disabled = false;
                        qrCanvas.title = `QR v${qrMeta.version} (${qrMeta.size}x${qrMeta.size}, ${qrMeta.byteLength} bytes)`;
                        const shareOrigin = new URL(shareUrl).origin;
                        webShareStatus.textContent = `QR v${qrMeta.version} (${qrMeta.size}×${qrMeta.size}, ${shareUrl.length} chars) → ${shareOrigin}/... Scan on your phone!`;
                        webShareStatus.style.color = "#94a3b8";
                    } catch (err) {
                        qrWrap.style.display = "none";
                        btnDownloadQr.disabled = true;
                        webShareStatus.textContent = `QR unavailable (${err.message}). Use Copy Link or Download PWA (.zip).`;
                        webShareStatus.style.color = "#fcd34d";
                    }
                };
                renderQrIntoCanvas();

                btnOpenApp.addEventListener("click", () => {
                    if (!shareUrl) return;
                    window.open(shareUrl, "_blank", "noopener");
                });

                btnDownloadQr.addEventListener("click", () => {
                    if (!qrCanvas) return;
                    qrCanvas.toBlob((blob) => {
                        if (!blob) return;
                        const slug = (window.BleAppPwaExporter && window.BleAppPwaExporter.slugify(target.name || target.appName)) || "logicbot-app";
                        triggerBlobDownload(blob, `${slug}-qr.png`);
                        webShareStatus.textContent = `Downloaded ${slug}-qr.png.`;
                        webShareStatus.style.color = "#6ee7b7";
                    }, "image/png");
                });

                btnCopyLink.addEventListener("click", async () => {
                    if (!shareUrl) return;
                    try {
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            await navigator.clipboard.writeText(shareUrl);
                        } else {
                            const tmp = document.createElement("textarea");
                            tmp.value = shareUrl;
                            tmp.style.position = "fixed";
                            tmp.style.opacity = "0";
                            document.body.appendChild(tmp);
                            tmp.select();
                            document.execCommand("copy");
                            tmp.remove();
                        }
                        webShareStatus.textContent = "Shareable standalone app link copied to clipboard.";
                        webShareStatus.style.color = "#6ee7b7";
                    } catch (_err) {
                        webShareStatus.textContent = "Copy failed — use Open Standalone App and copy the URL from the address bar.";
                        webShareStatus.style.color = "#fcd34d";
                    }
                });

                const usbBox = document.createElement("div");
                usbBox.className = "template-preview-card";
                usbBox.innerHTML = `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <h3><i class="fas fa-usb"></i> Install on Phone via USB (Local server.py)</h3>
                        <button type="button" id="btn-usb-refresh" class="mini-btn">Check Phone</button>
                    </div>
                    <p id="usb-adb-summary" style="color:#94a3b8;">Checking local server &amp; USB ADB status...</p>
                    <p id="usb-adb-steps" style="font-size:12px;">
                        1. Connect your Android phone via USB cable (enable <strong>USB Debugging</strong>).<br>
                        2. Click <strong>Push &amp; Open on Phone</strong> below — <code>server.py</code> forwards <code>localhost:8888</code> over USB and opens the app in Chrome.<br>
                        3. Tap <strong>Install App</strong> on your phone, then <strong>unplug the USB cable</strong> — it works 100% offline with Bluetooth!
                    </p>
                    <div id="usb-adb-actions" style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        <button type="button" id="btn-usb-pwa-install" class="modal-btn primary">
                            <i class="fas fa-mobile-alt"></i> Push &amp; Open on Phone (USB)
                        </button>
                        <button type="button" id="btn-usb-setup-adb" class="modal-btn secondary" style="display:none;">
                            <i class="fas fa-download"></i> Install ADB Tools
                        </button>
                    </div>
                    <div id="usb-pwa-status" style="font-size:12px; color:#cbd5e1;"></div>
                `;
                body.appendChild(usbBox);

                const summaryEl = usbBox.querySelector("#usb-adb-summary");
                const stepsEl = usbBox.querySelector("#usb-adb-steps");
                const actionsEl = usbBox.querySelector("#usb-adb-actions");
                const statusEl = usbBox.querySelector("#usb-pwa-status");
                const btnCheck = usbBox.querySelector("#btn-usb-refresh");
                const btnUsb = usbBox.querySelector("#btn-usb-pwa-install");
                const btnSetupAdb = usbBox.querySelector("#btn-usb-setup-adb");

                const checkAdbStatus = async () => {
                    summaryEl.textContent = "Checking local server & USB ADB status...";
                    summaryEl.style.color = "#94a3b8";
                    if (window.location.protocol === "file:") {
                        stepsEl.style.display = "none";
                        actionsEl.style.display = "none";
                        summaryEl.textContent = "Static file mode detected — USB/ADB push requires running python server.py locally. Use Download PWA (.zip) below.";
                        return;
                    }
                    try {
                        const res = await fetch("/api/pwa/adb-status");
                        const ctype = (res.headers.get("content-type") || "").toLowerCase();
                        if (!res.ok || !ctype.includes("application/json")) {
                            stepsEl.style.display = "none";
                            actionsEl.style.display = "none";
                            summaryEl.textContent = "Serverless mode (GitHub Pages / static host) — USB/ADB push is disabled without local server.py. Use Open Standalone App or Download PWA (.zip).";
                            return;
                        }
                        const data = await res.json();
                        stepsEl.style.display = "";
                        actionsEl.style.display = "flex";
                        if (!data.adbFound) {
                            summaryEl.innerHTML = 'ADB not installed yet. Click <strong>Install ADB Tools</strong> (or place <code>platform-tools-latest-windows.zip</code> in <code>tools/</code>).';
                            summaryEl.style.color = "#fcd34d";
                            btnSetupAdb.style.display = "inline-flex";
                            return;
                        }
                        btnSetupAdb.style.display = "none";
                        const ready = (data.devices || []).filter((d) => d.state === "device");
                        const unauth = (data.devices || []).filter((d) => d.state === "unauthorized");
                        if (ready.length > 0) {
                            summaryEl.textContent = `Phone ready over USB: ${ready[0].serial}`;
                            summaryEl.style.color = "#6ee7b7";
                        } else if (unauth.length > 0) {
                            summaryEl.textContent = "Phone detected — unlock phone and tap 'Allow USB debugging'.";
                            summaryEl.style.color = "#fcd34d";
                        } else {
                            summaryEl.textContent = "ADB ready, waiting for USB Android phone (enable USB Debugging).";
                            summaryEl.style.color = "#93c5fd";
                        }
                    } catch (_err) {
                        stepsEl.style.display = "none";
                        actionsEl.style.display = "none";
                        summaryEl.textContent = "Local server.py not running — USB/ADB push is unavailable in serverless mode. Use Open Standalone App or Download PWA (.zip).";
                    }
                };

                btnSetupAdb.addEventListener("click", async () => {
                    btnSetupAdb.disabled = true;
                    statusEl.textContent = "Installing ADB Platform Tools (checking local tools/ zip or downloading)...";
                    statusEl.style.color = "#93c5fd";
                    try {
                        const res = await fetch("/api/pwa/setup-adb", { method: "POST" });
                        const data = await res.json();
                        statusEl.textContent = data.message || (data.success ? "ADB installed!" : "ADB install failed.");
                        statusEl.style.color = data.success ? "#6ee7b7" : "#fca5a5";
                        logConsole(statusEl.textContent, data.success ? "sys" : "err");
                        await checkAdbStatus();
                    } catch (err) {
                        statusEl.textContent = `ADB setup failed: ${err.message}`;
                        statusEl.style.color = "#fca5a5";
                    } finally {
                        btnSetupAdb.disabled = false;
                    }
                });

                btnCheck.addEventListener("click", checkAdbStatus);

                btnUsb.addEventListener("click", async () => {
                    if (!window.BleAppPwaExporter) {
                        statusEl.textContent = "PWA exporter module not loaded.";
                        statusEl.style.color = "#fca5a5";
                        return;
                    }
                    btnUsb.disabled = true;
                    statusEl.textContent = "Publishing offline PWA to server.py...";
                    statusEl.style.color = "#93c5fd";
                    try {
                        const slug = window.BleAppPwaExporter.slugify(target.name || target.appName);
                        const files = window.BleAppPwaExporter.buildPwaFiles(target);
                        const pubRes = await fetch("/api/pwa/publish", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ slug, files })
                        });
                        const pubData = await pubRes.json();
                        if (!pubRes.ok || !pubData.success) {
                            throw new Error(pubData.message || "Failed to publish PWA");
                        }

                        statusEl.textContent = "Running adb reverse & opening app on phone...";
                        const adbRes = await fetch("/api/pwa/adb-install", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ slug: pubData.slug, url: pubData.localUrl })
                        });
                        const adbData = await adbRes.json();
                        if (!adbRes.ok || !adbData.success) {
                            statusEl.innerHTML = `${escapeHtml(adbData.message || "USB launch failed.")}<br>Published offline URL: <code>${escapeHtml(pubData.localUrl)}</code>`;
                            statusEl.style.color = "#fcd34d";
                            logConsole(`Offline PWA published at ${pubData.localUrl}. ${adbData.message || ""}`, "sys");
                        } else {
                            statusEl.innerHTML = `<strong>Opened on phone (${escapeHtml(adbData.deviceSerial)})!</strong><br>Tap <strong>Install App</strong> (or Chrome menu &rarr; Add to Home screen), then unplug USB — the app runs 100% offline.`;
                            statusEl.style.color = "#6ee7b7";
                            logConsole(adbData.message, "sys");
                        }
                    } catch (err) {
                        statusEl.textContent = `Error: ${err.message}`;
                        statusEl.style.color = "#fca5a5";
                        logConsole(`USB PWA install failed: ${err.message}`, "err");
                    } finally {
                        btnUsb.disabled = false;
                        checkAdbStatus();
                    }
                });

                checkAdbStatus();
            },
            onOk: async () => {
                if (!window.BleAppPwaExporter) {
                    logConsole("PWA exporter module not loaded.", "err");
                    return;
                }
                try {
                    const { blob, fileName } = await window.BleAppPwaExporter.exportProjectAsPwaZip(target);
                    triggerBlobDownload(blob, fileName);
                    closeStudioModal();
                    logConsole(`Exported Mobile PWA package "${fileName}".`, "sys");
                } catch (err) {
                    logConsole(`PWA export failed: ${err.message}`, "err");
                }
            }
        });
    }

    function deleteProjectsByIds(ids) {
        if (!ids || ids.length === 0) return false;
        const msg = ids.length === 1
            ? `Delete project "${(projectStore.projects.find((p) => p.id === ids[0]) || {}).name || "project"}"?`
            : `Delete ${ids.length} selected projects?`;
        if (!window.confirm(msg)) return false;

        projectStore.projects = projectStore.projects.filter((p) => !ids.includes(p.id));
        if (!projectStore.projects.some((p) => p.id === projectStore.activeProjectId)) {
            if (projectStore.projects.length > 0) {
                projectStore.activeProjectId = projectStore.projects[0].id;
                appState = projectStore.projects[0];
            } else {
                const fresh = createDefaultProject();
                projectStore.projects.push(fresh);
                projectStore.activeProjectId = fresh.id;
                appState = fresh;
            }
        }
        saveState(false);
        syncThemeAndHeader();
        renderCanvas();
        renderInspector();
        renderProjectsTable();
        return true;
    }

    function renderScreensDropdown() {
        const activeScreen = getActiveScreen();
        dom.appScreenSelect.innerHTML = "";
        appState.screens.forEach((scr) => {
            const opt = document.createElement("option");
            opt.value = scr.id;
            opt.textContent = scr.name;
            if (scr.id === activeScreen.id) opt.selected = true;
            dom.appScreenSelect.appendChild(opt);
        });
        const isPrimary = activeScreen.id === appState.screens[0].id;
        const canDelete = appState.screens.length > 1 && !isPrimary;
        dom.btnDeleteScreen.disabled = !canDelete;
        dom.btnDeleteScreen.title = isPrimary
            ? "Screen1 cannot be removed"
            : "Remove Current Screen (−)";
    }

    function switchScreen(screenId) {
        if (!appState.screens.some((s) => s.id === screenId)) return;
        appState.activeScreenId = screenId;
        selectedWidgetId = null;
        syncThemeAndHeader();
        renderCanvas();
        renderInspector();
        saveState();
    }

    function addNewScreen() {
        let num = appState.screens.length + 1;
        while (appState.screens.some((s) => s.name === `Screen${num}` || s.id === `screen_${num}`)) {
            num += 1;
        }
        const newScreen = createScreen(`Screen${num}`, `screen_${num}`, appState.theme.background || "#0f172a", []);
        appState.screens.push(newScreen);
        switchScreen(newScreen.id);
        logConsole(`Added ${newScreen.name}.`, "sys");
    }

    function deleteActiveScreen() {
        const activeScreen = getActiveScreen();
        if (appState.screens.length <= 1 || activeScreen.id === appState.screens[0].id) return;
        if (activeScreen.widgets.length > 0 && !window.confirm(`Delete "${activeScreen.name}" and its ${activeScreen.widgets.length} widget(s)?`)) {
            return;
        }
        const idx = appState.screens.findIndex((s) => s.id === activeScreen.id);
        appState.screens = appState.screens.filter((s) => s.id !== activeScreen.id);
        // Clear any button targetScreenId pointing to the deleted screen
        getAllWidgets().forEach((w) => {
            if (w.props && w.props.targetScreenId === activeScreen.id) {
                w.props.targetScreenId = "";
            }
        });
        const nextScreen = appState.screens[Math.max(0, idx - 1)] || appState.screens[0];
        switchScreen(nextScreen.id);
        logConsole(`Removed ${activeScreen.name}.`, "sys");
    }

    function findPresetForSize(w, h, preferredPreset) {
        if (preferredPreset && DEVICE_PRESETS[preferredPreset]) {
            const p = DEVICE_PRESETS[preferredPreset];
            if ((p.w === w && p.h === h) || (p.w === h && p.h === w)) {
                return preferredPreset;
            }
        }
        const match = Object.keys(DEVICE_PRESETS).find((key) => {
            const p = DEVICE_PRESETS[key];
            return p.w === w && p.h === h;
        });
        return match || "responsive";
    }

    function applyScreenSize(newW, newH, presetKey = null, persist = true) {
        const w = clamp(Math.round(Number(newW) || DEFAULT_SCREEN_W), MIN_SCREEN_W, MAX_SCREEN_W);
        const h = clamp(Math.round(Number(newH) || DEFAULT_SCREEN_H), MIN_SCREEN_H, MAX_SCREEN_H);
        const resolvedPreset = presetKey || findPresetForSize(w, h, appState.screen && appState.screen.preset);

        appState.screen = { preset: resolvedPreset, width: w, height: h };

        dom.phoneCanvas.style.width = `${w}px`;
        dom.phoneCanvas.style.height = `${h}px`;
        dom.screenWidthInput.value = String(w);
        dom.screenHeightInput.value = String(h);
        dom.screenPresetSelect.value = resolvedPreset;

        // Keep existing widgets inside the updated screen bounds across all screens
        getAllWidgets().forEach((widget) => {
            widget.w = Math.min(widget.w, w);
            widget.h = Math.min(widget.h, h);
            widget.x = clamp(widget.x, 0, w - widget.w);
            widget.y = clamp(widget.y, 0, h - widget.h);
        });

        renderCanvas();
        updatePhoneScale();
        if (persist) saveState();
    }

    function syncZoomControls() {
        if (!dom.canvasZoomSelect) return;
        const pct = Math.round(currentScale * 100);
        const presets = ["0.5", "0.75", "1", "1.25", "1.5", "2"];
        const customOpt = dom.canvasZoomSelect.querySelector('option[value="custom"]');

        if (zoomMode === "fit") {
            dom.canvasZoomSelect.value = "fit";
        } else {
            const matchedPreset = presets.find((p) => Math.abs(Number(p) - currentScale) < 0.005);
            if (matchedPreset) {
                dom.canvasZoomSelect.value = matchedPreset;
            } else if (customOpt) {
                customOpt.textContent = `${pct}%`;
                dom.canvasZoomSelect.value = "custom";
            }
        }

        if (dom.btnZoomOut) dom.btnZoomOut.disabled = currentScale <= MIN_ZOOM + 0.001;
        if (dom.btnZoomIn) dom.btnZoomIn.disabled = currentScale >= MAX_ZOOM - 0.001;
    }

    function applyPhoneTransform() {
        if (!dom.phoneScaleWrap) return;
        dom.phoneScaleWrap.style.transform = `translate(${Math.round(panX)}px, ${Math.round(panY)}px) scale(${currentScale})`;
    }

    function centerPhoneInStage(naturalW, naturalH) {
        if (!dom.phoneStage) return;
        const stageRect = dom.phoneStage.getBoundingClientRect();
        panX = (stageRect.width - naturalW * currentScale) / 2;
        panY = (stageRect.height - naturalH * currentScale) / 2;
        applyPhoneTransform();
    }

    function updatePhoneScale(recenter = false) {
        if (!dom.phoneStage || !dom.phoneFrame || !dom.phoneScaleWrap) return;
        const stageRect = dom.phoneStage.getBoundingClientRect();
        const availW = Math.max(200, stageRect.width - 40);
        const availH = Math.max(200, stageRect.height - 40);

        const naturalW = dom.phoneFrame.offsetWidth;
        const naturalH = dom.phoneFrame.offsetHeight;

        if (zoomMode === "fit") {
            currentScale = clamp(Math.min(1, availW / naturalW, availH / naturalH), 0.3, MAX_ZOOM);
            hasCustomPan = false;
            centerPhoneInStage(naturalW, naturalH);
        } else {
            currentScale = clamp(Number(zoomMode) || 1, MIN_ZOOM, MAX_ZOOM);
            if (recenter || !hasCustomPan) {
                centerPhoneInStage(naturalW, naturalH);
            } else {
                applyPhoneTransform();
            }
        }

        syncZoomControls();
    }

    function setZoomAtPoint(nextScale, clientX = null, clientY = null) {
        if (!dom.phoneStage || !dom.phoneFrame || !dom.phoneScaleWrap) return;
        const clampedScale = clamp(Math.round(nextScale * 1000) / 1000, MIN_ZOOM, MAX_ZOOM);
        const oldScale = currentScale;

        const stageRect = dom.phoneStage.getBoundingClientRect();
        const anchorX = clientX !== null ? clientX : (stageRect.left + stageRect.width / 2);
        const anchorY = clientY !== null ? clientY : (stageRect.top + stageRect.height / 2);

        const mx = anchorX - stageRect.left;
        const my = anchorY - stageRect.top;
        const contentX = (mx - panX) / oldScale;
        const contentY = (my - panY) / oldScale;

        zoomMode = String(clampedScale);
        currentScale = clampedScale;
        panX = mx - contentX * currentScale;
        panY = my - contentY * currentScale;
        hasCustomPan = true;

        applyPhoneTransform();
        syncZoomControls();
    }

    function resetZoomTo100() {
        zoomMode = "1";
        hasCustomPan = false;
        updatePhoneScale(true);
    }

    function setMode(nextMode) {
        mode = nextMode;
        const isDesign = mode === "design";
        dom.btnModeDesign.classList.toggle("active", isDesign);
        dom.btnModeRun.classList.toggle("active", !isDesign);
        dom.phoneCanvas.classList.toggle("design-mode", isDesign);
        dom.phoneCanvas.classList.toggle("run-mode", !isDesign);
        dom.phoneCanvas.classList.toggle("design-grid", isDesign && snapEnabled);
        dom.canvasBanner.className = `mode-banner ${isDesign ? "design" : "run"}`;
        dom.canvasBanner.innerHTML = isDesign
            ? '<i class="fas fa-arrows-alt"></i> Design Mode'
            : '<i class="fas fa-bolt"></i> Run / Test';
        renderCanvas();
    }

    function renderCanvas() {
        // Remove existing widget elements while preserving emptyState.
        Array.from(dom.phoneCanvas.querySelectorAll(".canvas-widget")).forEach((el) => el.remove());
        const widgets = getActiveWidgets();
        dom.emptyState.style.display = widgets.length === 0 ? "flex" : "none";

        widgets.forEach((widget) => {
            const el = buildWidgetElement(widget);
            dom.phoneCanvas.appendChild(el);
        });
    }

    function buildWidgetElement(widget) {
        const wrapper = document.createElement("div");
        wrapper.className = "canvas-widget";
        wrapper.dataset.widgetId = widget.id;
        if (mode === "design" && widget.id === selectedWidgetId) {
            wrapper.classList.add("selected");
        }
        wrapper.style.left = `${widget.x}px`;
        wrapper.style.top = `${widget.y}px`;
        wrapper.style.width = `${widget.w}px`;
        wrapper.style.height = `${widget.h}px`;

        const content = renderWidgetContent(widget);
        wrapper.appendChild(content);

        if (mode === "design") {
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "widget-delete-btn";
            delBtn.title = "Delete widget";
            delBtn.setAttribute("aria-label", "Delete widget");
            delBtn.innerHTML = "&times;";
            delBtn.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
            delBtn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                deleteWidgetById(widget.id);
            });
            wrapper.appendChild(delBtn);

            const handle = document.createElement("div");
            handle.className = "resize-handle";
            handle.title = "Drag to resize";
            handle.addEventListener("pointerdown", (e) => startResize(e, widget));
            wrapper.appendChild(handle);
            wrapper.addEventListener("pointerdown", (e) => startDragWidget(e, widget));
        }

        return wrapper;
    }

    function renderWidgetContent(widget) {
        const p = widget.props || {};
        const fontSize = getWidgetFontSize(widget);
        switch (widget.type) {
            case "button": {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "w-button-btn";
                btn.style.background = widget.color || "#2563eb";
                btn.style.fontSize = `${fontSize}px`;
                if (p.icon) {
                    const icon = document.createElement("i");
                    icon.className = `fas ${p.icon}`;
                    btn.appendChild(icon);
                }
                const span = document.createElement("span");
                span.textContent = widget.label;
                btn.appendChild(span);

                if (mode === "run") {
                    let isPressed = false;
                    const release = () => {
                        if (!isPressed) return;
                        isPressed = false;
                        btn.classList.remove("pressed");
                        if (p.onReleaseCmd) sendBleCommand(p.onReleaseCmd);
                    };
                    btn.addEventListener("pointerdown", (e) => {
                        e.preventDefault();
                        isPressed = true;
                        btn.classList.add("pressed");
                        if (p.onPressCmd) sendBleCommand(p.onPressCmd);
                    });
                    btn.addEventListener("pointerup", () => {
                        release();
                        if (p.targetScreenId) {
                            switchScreen(p.targetScreenId);
                        }
                    });
                    btn.addEventListener("pointerleave", release);
                    btn.addEventListener("pointercancel", release);
                }
                return btn;
            }
            case "switch": {
                const card = document.createElement("div");
                card.className = "w-switch-card";
                const lbl = document.createElement("span");
                lbl.className = "w-switch-label";
                lbl.style.fontSize = `${fontSize}px`;
                lbl.textContent = widget.label;

                const pill = document.createElement("button");
                pill.type = "button";
                pill.className = `w-switch-pill ${p.state ? "on" : ""}`;
                pill.style.background = p.state ? (widget.color || "#10b981") : "#475569";
                const knob = document.createElement("span");
                knob.className = "w-switch-knob";
                pill.appendChild(knob);

                if (mode === "run") {
                    pill.addEventListener("click", () => {
                        p.state = !p.state;
                        pill.classList.toggle("on", p.state);
                        pill.style.background = p.state ? (widget.color || "#10b981") : "#475569";
                        const cmd = p.state ? p.onCmd : p.offCmd;
                        if (cmd) sendBleCommand(cmd);
                        saveState();
                    });
                }

                card.appendChild(lbl);
                card.appendChild(pill);
                return card;
            }
            case "slider": {
                const card = document.createElement("div");
                card.className = "w-slider-card";
                const top = document.createElement("div");
                top.className = "w-slider-top";
                top.style.fontSize = `${fontSize}px`;
                const lbl = document.createElement("span");
                lbl.textContent = widget.label;
                const valEl = document.createElement("span");
                valEl.className = "w-slider-val";
                valEl.textContent = String(p.value ?? 50);
                top.appendChild(lbl);
                top.appendChild(valEl);

                const range = document.createElement("input");
                range.type = "range";
                range.className = "w-slider-range";
                range.min = String(p.min ?? 0);
                range.max = String(p.max ?? 100);
                range.step = String(p.step ?? 1);
                range.value = String(p.value ?? 50);
                range.style.accentColor = widget.color || "#3b82f6";

                if (mode === "design") {
                    range.tabIndex = -1;
                    range.style.pointerEvents = "none";
                } else {
                    range.addEventListener("input", () => {
                        p.value = Number(range.value);
                        valEl.textContent = range.value;
                        sendThrottledSlider(widget);
                    });
                    range.addEventListener("change", () => {
                        p.value = Number(range.value);
                        valEl.textContent = range.value;
                        flushSlider(widget);
                        saveState();
                    });
                }

                card.appendChild(top);
                card.appendChild(range);
                return card;
            }
            case "dpad": {
                const pad = document.createElement("div");
                pad.className = "w-dpad";
                const dirs = [
                    { cls: "dpad-up", icon: "▲", cmdKey: "upCmd", isStop: false },
                    { cls: "dpad-left", icon: "◀", cmdKey: "leftCmd", isStop: false },
                    { cls: "dpad-stop", icon: "STOP", cmdKey: "stopCmd", isStop: true },
                    { cls: "dpad-right", icon: "▶", cmdKey: "rightCmd", isStop: false },
                    { cls: "dpad-down", icon: "▼", cmdKey: "downCmd", isStop: false }
                ];
                dirs.forEach((d) => {
                    const b = document.createElement("button");
                    b.type = "button";
                    b.className = `dpad-btn ${d.cls}`;
                    b.style.fontSize = d.isStop ? `${Math.max(9, Math.round(fontSize * 0.72))}px` : `${fontSize}px`;
                    b.textContent = d.icon;
                    if (mode === "run") {
                        let active = false;
                        const onUp = () => {
                            if (!active) return;
                            active = false;
                            b.classList.remove("pressed");
                            if (!d.isStop && p.sendStopOnRelease && p.stopCmd) {
                                sendBleCommand(p.stopCmd);
                            }
                        };
                        b.addEventListener("pointerdown", (e) => {
                            e.preventDefault();
                            active = true;
                            b.classList.add("pressed");
                            if (p[d.cmdKey]) sendBleCommand(p[d.cmdKey]);
                        });
                        b.addEventListener("pointerup", onUp);
                        b.addEventListener("pointerleave", onUp);
                        b.addEventListener("pointercancel", onUp);
                    }
                    pad.appendChild(b);
                });
                return pad;
            }
            case "display": {
                const card = document.createElement("div");
                card.className = "w-display-card";
                const lbl = document.createElement("div");
                lbl.className = "w-display-label";
                lbl.style.fontSize = `${Math.max(10, Math.round(fontSize * 0.5))}px`;
                lbl.textContent = widget.label;
                const reading = document.createElement("div");
                reading.className = "w-display-reading";
                const valEl = document.createElement("span");
                valEl.className = "w-display-value";
                valEl.style.color = widget.color || "#06b6d4";
                valEl.style.fontSize = `${fontSize}px`;
                valEl.textContent = p.value ?? p.defaultValue ?? "--";
                const unitEl = document.createElement("span");
                unitEl.className = "w-display-unit";
                unitEl.style.fontSize = `${Math.max(11, Math.round(fontSize * 0.55))}px`;
                unitEl.textContent = p.unit || "";
                reading.appendChild(valEl);
                reading.appendChild(unitEl);
                card.appendChild(lbl);
                card.appendChild(reading);
                return card;
            }
            case "led": {
                const card = document.createElement("div");
                card.className = "w-led-card";
                const bulb = document.createElement("span");
                bulb.className = "w-led-bulb";
                if (p.isOn) {
                    const glow = widget.color || "#22c55e";
                    bulb.style.background = glow;
                    bulb.style.boxShadow = `0 0 14px ${glow}`;
                }
                const lbl = document.createElement("span");
                lbl.className = "w-led-label";
                lbl.style.fontSize = `${fontSize}px`;
                lbl.textContent = widget.label;
                card.appendChild(bulb);
                card.appendChild(lbl);
                return card;
            }
            case "label":
            default: {
                const box = document.createElement("div");
                box.className = "w-label-box";
                box.style.color = widget.color || "#f8fafc";
                box.style.fontSize = `${fontSize}px`;
                box.style.justifyContent = p.align === "center" ? "center" : p.align === "right" ? "flex-end" : "flex-start";
                box.textContent = widget.label;
                return box;
            }
        }
    }

    // -------------------------------------------------------------------------
    // Design Mode Drag & Resize
    // -------------------------------------------------------------------------

    function deleteWidgetById(widgetId) {
        if (!widgetId) return;
        const activeScreen = getActiveScreen();
        activeScreen.widgets = activeScreen.widgets.filter((w) => w.id !== widgetId);
        if (selectedWidgetId === widgetId) {
            selectedWidgetId = null;
        }
        renderCanvas();
        renderInspector();
        saveState();
    }

    function selectWidget(id) {
        selectedWidgetId = id;
        renderCanvas();
        renderInspector();
    }

    function startDragWidget(e, widget) {
        if (mode !== "design" || e.button !== 0 || e.target.classList.contains("resize-handle") || e.target.closest(".widget-delete-btn")) return;
        e.preventDefault();
        selectWidget(widget.id);

        const startX = e.clientX;
        const startY = e.clientY;
        const origX = widget.x;
        const origY = widget.y;

        const onMove = (ev) => {
            const { w: cw, h: ch } = getCanvasSize();
            const dx = (ev.clientX - startX) / currentScale;
            const dy = (ev.clientY - startY) / currentScale;
            widget.x = clamp(snap(origX + dx), 0, cw - widget.w);
            widget.y = clamp(snap(origY + dy), 0, ch - widget.h);
            const node = dom.phoneCanvas.querySelector(`[data-widget-id="${widget.id}"]`);
            if (node) {
                node.style.left = `${widget.x}px`;
                node.style.top = `${widget.y}px`;
            }
            syncInspectorGeometry(widget);
        };

        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            saveState();
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    }

    function startResize(e, widget) {
        if (mode !== "design" || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        const spec = WIDGET_SPECS[widget.type];
        const startX = e.clientX;
        const startY = e.clientY;
        const origW = widget.w;
        const origH = widget.h;

        const onMove = (ev) => {
            const { w: cw, h: ch } = getCanvasSize();
            const dx = (ev.clientX - startX) / currentScale;
            const dy = (ev.clientY - startY) / currentScale;
            widget.w = clamp(snap(origW + dx), spec.minW, cw - widget.x);
            widget.h = clamp(snap(origH + dy), spec.minH, ch - widget.y);
            const node = dom.phoneCanvas.querySelector(`[data-widget-id="${widget.id}"]`);
            if (node) {
                node.style.width = `${widget.w}px`;
                node.style.height = `${widget.h}px`;
            }
            syncInspectorGeometry(widget);
        };

        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            saveState();
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    }

    function syncInspectorGeometry(widget) {
        if (selectedWidgetId !== widget.id) return;
        ["x", "y", "w", "h"].forEach((key) => {
            const input = dom.inspectorBody.querySelector(`[data-geom="${key}"]`);
            if (input) input.value = String(widget[key]);
        });
    }

    // -------------------------------------------------------------------------
    // Inspector Rendering
    // -------------------------------------------------------------------------

    function renderInspector() {
        const widget = getSelectedWidget();
        dom.inspectorBody.innerHTML = "";

        if (!widget) {
            dom.inspectorTitle.textContent = "App & BLE Settings";
            dom.inspectorActions.style.display = "none";
            renderAppSettingsInspector();
            return;
        }

        const spec = WIDGET_SPECS[widget.type];
        dom.inspectorTitle.textContent = `${spec.title} Properties`;
        dom.inspectorActions.style.display = "flex";

        // Common label & color
        const commonRow = document.createElement("div");
        commonRow.className = "form-row";
        commonRow.appendChild(createInputField("Label", "text", widget.label, (v) => {
            widget.label = v;
            updateCanvasAndSave();
        }));
        commonRow.appendChild(createInputField("Color", "color", widget.color, (v) => {
            widget.color = v;
            updateCanvasAndSave();
        }));
        dom.inspectorBody.appendChild(commonRow);

        // Universal Font Size (px) stepper for all widgets
        const fontGroup = document.createElement("div");
        fontGroup.className = "form-group";
        const fontLabel = document.createElement("label");
        fontLabel.textContent = "Font Size (px)";
        const fontStepper = document.createElement("div");
        fontStepper.className = "font-size-stepper";
        const btnFontDec = document.createElement("button");
        btnFontDec.type = "button";
        btnFontDec.className = "font-step-btn";
        btnFontDec.textContent = "A−";
        btnFontDec.title = "Decrease font size";
        const fontInput = document.createElement("input");
        fontInput.type = "number";
        fontInput.min = "8";
        fontInput.max = "48";
        fontInput.value = String(getWidgetFontSize(widget));
        const btnFontInc = document.createElement("button");
        btnFontInc.type = "button";
        btnFontInc.className = "font-step-btn";
        btnFontInc.textContent = "A+";
        btnFontInc.title = "Increase font size";

        const applyFont = (sizeVal) => {
            const updated = setWidgetFontSize(widget, sizeVal);
            fontInput.value = String(updated);
            updateCanvasAndSave();
        };
        btnFontDec.addEventListener("click", () => applyFont(getWidgetFontSize(widget) - 2));
        btnFontInc.addEventListener("click", () => applyFont(getWidgetFontSize(widget) + 2));
        fontInput.addEventListener("change", () => applyFont(fontInput.value));
        fontInput.addEventListener("input", () => {
            const n = Number(fontInput.value);
            if (n >= 8 && n <= 48) {
                setWidgetFontSize(widget, n);
                updateCanvasAndSave();
            }
        });

        fontStepper.appendChild(btnFontDec);
        fontStepper.appendChild(fontInput);
        fontStepper.appendChild(btnFontInc);
        fontGroup.appendChild(fontLabel);
        fontGroup.appendChild(fontStepper);
        dom.inspectorBody.appendChild(fontGroup);

        // Geometry row
        const geomGroup = document.createElement("div");
        geomGroup.className = "form-group";
        const geomLabel = document.createElement("label");
        geomLabel.textContent = "Position & Size (px)";
        const geomRow = document.createElement("div");
        geomRow.className = "form-row-4";
        ["x", "y", "w", "h"].forEach((k) => {
            const input = document.createElement("input");
            input.type = "number";
            input.dataset.geom = k;
            input.value = String(widget[k]);
            input.title = k.toUpperCase();
            input.addEventListener("input", () => {
                const { w: cw, h: ch } = getCanvasSize();
                const num = Number(input.value) || 0;
                if (k === "x") widget.x = clamp(num, 0, cw - widget.w);
                if (k === "y") widget.y = clamp(num, 0, ch - widget.h);
                if (k === "w") widget.w = clamp(num, spec.minW, cw - widget.x);
                if (k === "h") widget.h = clamp(num, spec.minH, ch - widget.y);
                updateCanvasAndSave();
            });
            geomRow.appendChild(input);
        });
        geomGroup.appendChild(geomLabel);
        geomGroup.appendChild(geomRow);
        dom.inspectorBody.appendChild(geomGroup);

        addDivider(dom.inspectorBody, "BLE & Widget Config");
        renderTypeSpecificInspector(widget);
    }

    function renderAppSettingsInspector() {
        const activeScreen = getActiveScreen();
        addDivider(dom.inspectorBody, `Screen: ${activeScreen.name}`);
        const screenRow = document.createElement("div");
        screenRow.className = "form-row";
        screenRow.appendChild(createInputField("Screen Name", "text", activeScreen.name, (v) => {
            const clean = v.trim();
            if (!clean) return;
            activeScreen.name = clean;
            syncThemeAndHeader();
            saveState();
        }));
        screenRow.appendChild(createInputField("Screen Background", "color", activeScreen.background || appState.theme.background, (v) => {
            activeScreen.background = v;
            syncThemeAndHeader();
            saveState();
        }));
        dom.inspectorBody.appendChild(screenRow);

        addDivider(dom.inspectorBody, "App & BLE Settings");
        dom.inspectorBody.appendChild(createInputField("Device Name Prefix", "text", appState.ble.deviceNamePrefix, (v) => {
            appState.ble.deviceNamePrefix = v.trim();
            saveState();
        }));

        const prefixToggle = createCheckboxField("Filter scan by device name prefix", !!appState.ble.filterByPrefix, (checked) => {
            appState.ble.filterByPrefix = checked;
            saveState();
        });
        dom.inspectorBody.appendChild(prefixToggle);

        dom.inspectorBody.appendChild(createInputField("Accent Color", "color", appState.theme.accent, (v) => {
            appState.theme.accent = v;
            syncThemeAndHeader();
            saveState();
        }));

        addDivider(dom.inspectorBody, "Nordic UART UUIDs");
        dom.inspectorBody.appendChild(createInputField("Service UUID", "text", appState.ble.serviceUuid, (v) => {
            appState.ble.serviceUuid = v.trim() || DEFAULT_BLE.serviceUuid;
            saveState();
        }));
        dom.inspectorBody.appendChild(createInputField("RX Characteristic (App → Board)", "text", appState.ble.rxCharUuid, (v) => {
            appState.ble.rxCharUuid = v.trim() || DEFAULT_BLE.rxCharUuid;
            saveState();
        }));
        dom.inspectorBody.appendChild(createInputField("TX Characteristic (Board → App)", "text", appState.ble.txCharUuid, (v) => {
            appState.ble.txCharUuid = v.trim() || DEFAULT_BLE.txCharUuid;
            saveState();
        }));

        addDivider(dom.inspectorBody, "Wi-Fi Connection Settings");
        dom.inspectorBody.appendChild(createSelectField("Wi-Fi Protocol", appState.wifi.protocol || "ws", [
            { label: "WebSocket (ws:// — Real-time RX/TX)", value: "ws" },
            { label: "HTTP (http:// — ESP32 Web Server)", value: "http" }
        ], (v) => {
            appState.wifi.protocol = v;
            if (v === "ws" && appState.wifi.port === 80) appState.wifi.port = 81;
            if (v === "http" && appState.wifi.port === 81) appState.wifi.port = 80;
            if (v === "http" && appState.wifi.path === "/") appState.wifi.path = "/cmd";
            if (v === "ws" && appState.wifi.path === "/cmd") appState.wifi.path = "/";
            saveState();
            renderInspector();
        }));
        {
            const wifiRow = document.createElement("div");
            wifiRow.className = "form-row";
            wifiRow.appendChild(createInputField("Board IP / Host", "text", appState.wifi.host, (v) => {
                appState.wifi.host = v.trim();
                saveState();
            }));
            wifiRow.appendChild(createInputField("Port", "number", appState.wifi.port, (v) => {
                appState.wifi.port = clamp(Number(v) || 81, 1, 65535);
                saveState();
            }));
            dom.inspectorBody.appendChild(wifiRow);
        }
        dom.inspectorBody.appendChild(createInputField("Path (e.g. / or /cmd)", "text", appState.wifi.path, (v) => {
            appState.wifi.path = v.trim() || "/";
            saveState();
        }));
    }

    function renderTypeSpecificInspector(widget) {
        const p = widget.props;
        switch (widget.type) {
            case "button":
                dom.inspectorBody.appendChild(createInputField("On Press Command (BLE TX)", "text", p.onPressCmd, (v) => {
                    p.onPressCmd = v;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createInputField("On Release Command (optional)", "text", p.onReleaseCmd, (v) => {
                    p.onReleaseCmd = v;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createSelectField("Icon", p.icon || "", [
                    { label: "None", value: "" },
                    { label: "Bolt", value: "fa-bolt" },
                    { label: "Power", value: "fa-power-off" },
                    { label: "Lightbulb", value: "fa-lightbulb" },
                    { label: "Play", value: "fa-play" },
                    { label: "Stop", value: "fa-stop" },
                    { label: "Rocket", value: "fa-rocket" }
                ], (v) => {
                    p.icon = v;
                    updateCanvasAndSave();
                }));
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "switch":
                dom.inspectorBody.appendChild(createInputField("ON Command", "text", p.onCmd, (v) => {
                    p.onCmd = v;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createInputField("OFF Command", "text", p.offCmd, (v) => {
                    p.offCmd = v;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createCheckboxField("Default ON", !!p.state, (checked) => {
                    p.state = checked;
                    updateCanvasAndSave();
                }));
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "slider":
                dom.inspectorBody.appendChild(createInputField("BLE Key (sends KEY:VALUE)", "text", p.key, (v) => {
                    p.key = v.trim();
                    saveState();
                }));
                {
                    const row = document.createElement("div");
                    row.className = "form-row";
                    row.appendChild(createInputField("Min", "number", p.min, (v) => {
                        p.min = Number(v);
                        updateCanvasAndSave();
                    }));
                    row.appendChild(createInputField("Max", "number", p.max, (v) => {
                        p.max = Number(v);
                        updateCanvasAndSave();
                    }));
                    dom.inspectorBody.appendChild(row);
                }
                {
                    const row = document.createElement("div");
                    row.className = "form-row";
                    row.appendChild(createInputField("Step", "number", p.step, (v) => {
                        p.step = Math.max(1, Number(v) || 1);
                        updateCanvasAndSave();
                    }));
                    row.appendChild(createInputField("Throttle (ms)", "number", p.throttleMs ?? 80, (v) => {
                        p.throttleMs = clamp(Number(v) || 80, 50, 500);
                        saveState();
                    }));
                    dom.inspectorBody.appendChild(row);
                }
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "dpad":
                {
                    const row1 = document.createElement("div");
                    row1.className = "form-row";
                    row1.appendChild(createInputField("Up Command", "text", p.upCmd, (v) => { p.upCmd = v; saveState(); }));
                    row1.appendChild(createInputField("Down Command", "text", p.downCmd, (v) => { p.downCmd = v; saveState(); }));
                    dom.inspectorBody.appendChild(row1);

                    const row2 = document.createElement("div");
                    row2.className = "form-row";
                    row2.appendChild(createInputField("Left Command", "text", p.leftCmd, (v) => { p.leftCmd = v; saveState(); }));
                    row2.appendChild(createInputField("Right Command", "text", p.rightCmd, (v) => { p.rightCmd = v; saveState(); }));
                    dom.inspectorBody.appendChild(row2);
                }
                dom.inspectorBody.appendChild(createInputField("Stop Command", "text", p.stopCmd, (v) => {
                    p.stopCmd = v;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createCheckboxField("Send Stop when arrow released", !!p.sendStopOnRelease, (checked) => {
                    p.sendStopOnRelease = checked;
                    saveState();
                }));
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "display":
                dom.inspectorBody.appendChild(createInputField("Bind Telemetry Key (e.g. TEMP)", "text", p.bindKey, (v) => {
                    p.bindKey = v.trim();
                    saveState();
                }));
                {
                    const row = document.createElement("div");
                    row.className = "form-row";
                    row.appendChild(createInputField("Unit", "text", p.unit, (v) => {
                        p.unit = v;
                        updateCanvasAndSave();
                    }));
                    row.appendChild(createInputField("Default Text", "text", p.defaultValue, (v) => {
                        p.defaultValue = v;
                        p.value = v;
                        updateCanvasAndSave();
                    }));
                    dom.inspectorBody.appendChild(row);
                }
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "led":
                dom.inspectorBody.appendChild(createInputField("Bind Telemetry Key (e.g. STATUS)", "text", p.bindKey, (v) => {
                    p.bindKey = v.trim();
                    saveState();
                }));
                dom.inspectorBody.appendChild(createInputField("ON Trigger Value (e.g. ON or 1)", "text", p.onValue, (v) => {
                    p.onValue = v.trim();
                    saveState();
                }));
                dom.inspectorBody.appendChild(createCheckboxField("Preview ON State", !!p.isOn, (checked) => {
                    p.isOn = checked;
                    updateCanvasAndSave();
                }));
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;

            case "label":
                dom.inspectorBody.appendChild(createSelectField("Align", p.align || "left", [
                    { label: "Left", value: "left" },
                    { label: "Center", value: "center" },
                    { label: "Right", value: "right" }
                ], (v) => {
                    p.align = v;
                    updateCanvasAndSave();
                }));
                dom.inspectorBody.appendChild(createSelectField("Open Screen on Click (optional)", p.targetScreenId || "", [
                    { label: "None", value: "" },
                    ...appState.screens.map((s) => ({ label: s.name, value: s.id }))
                ], (v) => {
                    p.targetScreenId = v;
                    saveState();
                }));
                break;
        }
    }

    function createInputField(labelText, type, value, onChange) {
        const group = document.createElement("div");
        group.className = "form-group";
        const label = document.createElement("label");
        label.textContent = labelText;
        const input = document.createElement("input");
        input.type = type;
        input.value = value !== undefined && value !== null ? String(value) : "";
        input.addEventListener("input", () => onChange(input.value));
        group.appendChild(label);
        group.appendChild(input);
        return group;
    }

    function createSelectField(labelText, value, options, onChange) {
        const group = document.createElement("div");
        group.className = "form-group";
        const label = document.createElement("label");
        label.textContent = labelText;
        const select = document.createElement("select");
        options.forEach((opt) => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.label;
            if (opt.value === value) option.selected = true;
            select.appendChild(option);
        });
        select.addEventListener("change", () => onChange(select.value));
        group.appendChild(label);
        group.appendChild(select);
        return group;
    }

    function createCheckboxField(labelText, checked, onChange) {
        const label = document.createElement("label");
        label.className = "checkbox-row";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = checked;
        input.addEventListener("change", () => onChange(input.checked));
        const span = document.createElement("span");
        span.textContent = labelText;
        label.appendChild(input);
        label.appendChild(span);
        return label;
    }

    function addDivider(container, title) {
        const div = document.createElement("div");
        div.className = "inspector-divider";
        container.appendChild(div);
        if (title) {
            const sub = document.createElement("div");
            sub.className = "inspector-subtitle";
            sub.textContent = title;
            container.appendChild(sub);
        }
    }

    function updateCanvasAndSave() {
        renderCanvas();
        saveState();
    }

    // -------------------------------------------------------------------------
    // Web Bluetooth & Wi-Fi Connection Manager & Telemetry
    // -------------------------------------------------------------------------

    function isAnyConnected() {
        return bleRuntime.connected || wifiRuntime.connected;
    }

    function setConnectDropdownOpen(isOpen) {
        dom.connectMenuWrap.classList.toggle("open", isOpen);
        dom.btnBleConnect.setAttribute("aria-expanded", String(isOpen));
    }

    function updateBleUi(status, deviceName = "", transport = "ble") {
        dom.bleStatusPill.className = `ble-status-pill ${status}`;
        dom.phoneBleBadge.className = `phone-ble-badge ${status}`;
        dom.btnBleConnect.classList.toggle("connected", status === "connected");

        if (status === "connected") {
            const prefix = transport === "wifi" ? "Wi-Fi" : "BLE";
            const iconCls = transport === "wifi" ? "fas fa-wifi" : "fab fa-bluetooth-b";
            dom.bleStatusText.innerHTML = `<i class="${iconCls}"></i> ${escapeHtml(prefix)}: ${escapeHtml(deviceName || "Connected")}`;
            dom.btnBleConnect.innerHTML = '<i class="fas fa-unlink"></i><span>Disconnect</span>';
            dom.phoneBleLabel.textContent = deviceName ? `${prefix}: ${deviceName}` : "Connected";
        } else if (status === "connecting") {
            const label = transport === "wifi" ? "Connecting Wi-Fi..." : "Connecting BLE...";
            dom.bleStatusText.textContent = label;
            dom.phoneBleLabel.textContent = "Connecting...";
        } else {
            dom.bleStatusText.textContent = "Disconnected";
            dom.btnBleConnect.innerHTML = '<i class="fas fa-plug"></i><span>Connect</span><i class="fas fa-caret-down"></i>';
            dom.phoneBleLabel.textContent = "Connect";
        }
    }

    function disconnectActiveConnection() {
        if (bleRuntime.connected) disconnectBle();
        if (wifiRuntime.connected || wifiRuntime.socket) disconnectWifi();
    }

    function buildWifiUrl(cfg) {
        const proto = cfg.protocol === "http" ? "http" : "ws";
        const host = (cfg.host || DEFAULT_WIFI.host).trim();
        const port = clamp(Number(cfg.port) || (proto === "http" ? 80 : 81), 1, 65535);
        const rawPath = (cfg.path || "/").trim();
        const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
        return `${proto}://${host}:${port}${path}`;
    }

    function openWifiConnectModal() {
        const w = appState.wifi || { ...DEFAULT_WIFI };
        let protoSelectEl;
        let hostInputEl;
        let portInputEl;
        let pathInputEl;
        let methodSelectEl;
        let previewEl;
        let errEl;

        const updatePreview = () => {
            if (!previewEl) return;
            const url = buildWifiUrl({
                protocol: protoSelectEl.value,
                host: hostInputEl.value,
                port: portInputEl.value,
                path: pathInputEl.value
            });
            previewEl.textContent = `Endpoint: ${url}`;
            if (methodSelectEl) {
                methodSelectEl.closest(".form-group").style.display = protoSelectEl.value === "http" ? "flex" : "none";
            }
        };

        openStudioModal({
            title: "Connect via Wi-Fi",
            okLabel: "Connect",
            renderBody: (body) => {
                const protoGroup = createSelectField("Connection Type:", w.protocol || "ws", [
                    { label: "WebSocket (ws:// — Real-time RX/TX)", value: "ws" },
                    { label: "HTTP (http:// — ESP32 Web Server)", value: "http" }
                ], (val) => {
                    if (val === "http" && (portInputEl.value === "81" || !portInputEl.value)) {
                        portInputEl.value = "80";
                        if (pathInputEl.value === "/") pathInputEl.value = "/cmd";
                    } else if (val === "ws" && (portInputEl.value === "80" || !portInputEl.value)) {
                        portInputEl.value = "81";
                        if (pathInputEl.value === "/cmd") pathInputEl.value = "/";
                    }
                    updatePreview();
                });
                protoSelectEl = protoGroup.querySelector("select");
                body.appendChild(protoGroup);

                const row = document.createElement("div");
                row.className = "form-row";
                const hostGroup = createInputField("Board IP / Hostname:", "text", w.host || "192.168.4.1", () => {
                    errEl.textContent = "";
                    updatePreview();
                });
                hostInputEl = hostGroup.querySelector("input");
                hostInputEl.placeholder = "192.168.4.1 or 192.168.1.50";

                const portGroup = createInputField("Port:", "number", w.port || (w.protocol === "http" ? 80 : 81), updatePreview);
                portInputEl = portGroup.querySelector("input");
                row.appendChild(hostGroup);
                row.appendChild(portGroup);
                body.appendChild(row);

                const pathGroup = createInputField("Path:", "text", w.path || "/", updatePreview);
                pathInputEl = pathGroup.querySelector("input");
                body.appendChild(pathGroup);

                const methodGroup = createSelectField("HTTP Command Mode:", w.httpMethod || "GET", [
                    { label: "GET (?cmd=COMMAND)", value: "GET" },
                    { label: "POST (Plain text body)", value: "POST" }
                ], () => {});
                methodSelectEl = methodGroup.querySelector("select");
                body.appendChild(methodGroup);

                previewEl = document.createElement("div");
                previewEl.className = "panel-hint";
                previewEl.style.fontFamily = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
                body.appendChild(previewEl);

                errEl = document.createElement("div");
                errEl.className = "modal-error-text";
                body.appendChild(errEl);

                updatePreview();
                setTimeout(() => { hostInputEl.focus(); hostInputEl.select(); }, 20);
            },
            onOk: () => {
                const host = hostInputEl.value.trim();
                if (!host) {
                    errEl.textContent = "Please enter the board IP address or hostname.";
                    hostInputEl.focus();
                    return;
                }
                appState.wifi = {
                    protocol: protoSelectEl.value,
                    host,
                    port: clamp(Number(portInputEl.value) || (protoSelectEl.value === "http" ? 80 : 81), 1, 65535),
                    path: pathInputEl.value.trim() || "/",
                    httpMethod: methodSelectEl.value || "GET"
                };
                saveState();
                if (selectedWidgetId === null) renderInspector();
                closeStudioModal();
                connectWifi();
            }
        });
    }

    async function connectWifi() {
        disconnectActiveConnection();
        const cfg = appState.wifi || DEFAULT_WIFI;
        const url = buildWifiUrl(cfg);
        wifiRuntime.protocol = cfg.protocol === "http" ? "http" : "ws";
        wifiRuntime.baseUrl = url;
        wifiRuntime.endpointLabel = cfg.host;

        updateBleUi("connecting", cfg.host, "wifi");
        logConsole(`Connecting to Wi-Fi (${url})...`, "sys");
        if (window.location.protocol === "https:") {
            logConsole("Note: Browsers on HTTPS (such as GitHub Pages) may block insecure ws:// or http:// local board connections. Use Bluetooth (BLE) on HTTPS, or run locally via server.py.", "sys");
        }

        if (wifiRuntime.protocol === "ws") {
            try {
                const ws = new WebSocket(url);
                wifiRuntime.socket = ws;

                ws.onopen = () => {
                    wifiRuntime.connected = true;
                    updateBleUi("connected", cfg.host, "wifi");
                    logConsole(`Wi-Fi WebSocket connected to ${url}.`, "sys");
                };

                ws.onmessage = (event) => {
                    const text = typeof event.data === "string" ? event.data : "";
                    text.split(/\r?\n/).forEach((rawLine) => {
                        const line = rawLine.trim();
                        if (!line) return;
                        logConsole(`RX (Wi-Fi) <- ${line}`, "rx");
                        applyIncomingTelemetry(line);
                    });
                };

                ws.onerror = () => {
                    logConsole(`Wi-Fi WebSocket error connecting to ${url}.`, "err");
                };

                ws.onclose = () => {
                    const wasConnected = wifiRuntime.connected;
                    wifiRuntime.connected = false;
                    wifiRuntime.socket = null;
                    if (!bleRuntime.connected) {
                        updateBleUi("disconnected");
                    }
                    logConsole(wasConnected ? "Wi-Fi WebSocket disconnected." : "Wi-Fi WebSocket closed before connecting.", "err");
                };
            } catch (err) {
                wifiRuntime.connected = false;
                wifiRuntime.socket = null;
                updateBleUi("disconnected");
                logConsole(`Wi-Fi WebSocket failed: ${err.message}`, "err");
            }
            return;
        }

        // HTTP reachability check (CORS first, then no-cors fallback for simple ESP32 servers)
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        try {
            await fetch(url, { method: "GET", mode: "no-cors", signal: controller.signal });
            clearTimeout(timer);
            wifiRuntime.connected = true;
            updateBleUi("connected", cfg.host, "wifi");
            logConsole(`Wi-Fi HTTP ready at ${url}.`, "sys");
        } catch (err) {
            clearTimeout(timer);
            wifiRuntime.connected = false;
            updateBleUi("disconnected");
            logConsole(`Wi-Fi HTTP connection failed (${url}): ${err.message}`, "err");
        }
    }

    function disconnectWifi() {
        if (wifiRuntime.socket) {
            try {
                wifiRuntime.socket.close();
            } catch (_err) {
                // Ignore close errors
            }
            wifiRuntime.socket = null;
        }
        const wasConnected = wifiRuntime.connected;
        wifiRuntime.connected = false;
        if (!bleRuntime.connected) {
            updateBleUi("disconnected");
        }
        if (wasConnected) {
            logConsole("Wi-Fi disconnected.", "err");
        }
    }

    async function connectBle() {
        disconnectWifi();
        if (!navigator.bluetooth) {
            logConsole("Web Bluetooth is not supported in this browser. Use Chrome or Edge over localhost/HTTPS.", "err");
            return;
        }

        const serviceUuid = (appState.ble.serviceUuid || DEFAULT_BLE.serviceUuid).toLowerCase();
        const rxCharUuid = (appState.ble.rxCharUuid || DEFAULT_BLE.rxCharUuid).toLowerCase();
        const txCharUuid = (appState.ble.txCharUuid || DEFAULT_BLE.txCharUuid).toLowerCase();

        try {
            updateBleUi("connecting", "", "ble");
            const filter = { services: [serviceUuid] };
            if (appState.ble.filterByPrefix && appState.ble.deviceNamePrefix) {
                filter.namePrefix = appState.ble.deviceNamePrefix;
            }
            logConsole("Scanning for Nordic UART BLE devices...", "sys");

            const device = await navigator.bluetooth.requestDevice({
                filters: [filter],
                optionalServices: [serviceUuid]
            });

            bleRuntime.device = device;
            device.addEventListener("gattserverdisconnected", handleBleDisconnected);
            logConsole(`Selected device: ${device.name || device.id}`, "sys");

            const server = await device.gatt.connect();
            bleRuntime.server = server;

            const service = await server.getPrimaryService(serviceUuid);
            bleRuntime.rxChar = await service.getCharacteristic(rxCharUuid);

            try {
                bleRuntime.txChar = await service.getCharacteristic(txCharUuid);
                await bleRuntime.txChar.startNotifications();
                bleRuntime.txChar.addEventListener("characteristicvaluechanged", handleBleNotification);
                logConsole("Subscribed to TX notifications.", "sys");
            } catch (txErr) {
                logConsole(`TX notify unavailable (${txErr.message}); write-only mode active.`, "sys");
            }

            bleRuntime.connected = true;
            bleRuntime.rxBuffer = "";
            updateBleUi("connected", device.name || "BLE Device", "ble");
            logConsole("BLE connected and ready.", "sys");
        } catch (err) {
            bleRuntime.connected = false;
            updateBleUi("disconnected");
            logConsole(`BLE connection failed: ${err.message}`, "err");
        }
    }

    function disconnectBle() {
        if (bleRuntime.device && bleRuntime.device.gatt && bleRuntime.device.gatt.connected) {
            logConsole("Disconnecting BLE device...", "sys");
            bleRuntime.device.gatt.disconnect();
        } else {
            handleBleDisconnected();
        }
    }

    function handleBleDisconnected() {
        if (bleRuntime.txChar) {
            bleRuntime.txChar.removeEventListener("characteristicvaluechanged", handleBleNotification);
        }
        bleRuntime.connected = false;
        bleRuntime.server = null;
        bleRuntime.rxChar = null;
        bleRuntime.txChar = null;
        bleRuntime.rxBuffer = "";
        if (!wifiRuntime.connected && !wifiRuntime.socket) {
            updateBleUi("disconnected");
        }
        logConsole("BLE device disconnected.", "err");
    }

    function handleBleNotification(event) {
        const decoder = new TextDecoder("utf-8");
        const chunk = decoder.decode(event.target.value);
        bleRuntime.rxBuffer += chunk;

        const lines = bleRuntime.rxBuffer.split(/\r?\n/);
        bleRuntime.rxBuffer = lines.pop() || "";

        lines.forEach((rawLine) => {
            const line = rawLine.trim();
            if (!line) return;
            logConsole(`RX <- ${line}`, "rx");
            applyIncomingTelemetry(line);
        });
    }

    function applyIncomingTelemetry(line) {
        const sepIdx = line.indexOf(":");
        const key = sepIdx > 0 ? line.slice(0, sepIdx).trim() : line;
        const val = sepIdx > 0 ? line.slice(sepIdx + 1).trim() : line;
        let changed = false;

        getAllWidgets().forEach((w) => {
            if (w.type === "display" && w.props.bindKey && w.props.bindKey === key) {
                w.props.value = val;
                changed = true;
            } else if (w.type === "led" && w.props.bindKey && w.props.bindKey === key) {
                const target = String(w.props.onValue || "ON").toLowerCase();
                const norm = val.toLowerCase();
                w.props.isOn = norm === target || norm === "1" || norm === "true" || norm === "on";
                changed = true;
            }
        });

        if (changed) renderCanvas();
    }

    function sendBleCommand(rawCommand) {
        const text = String(rawCommand || "").trim();
        if (!text) return;

        const payload = text.endsWith("\n") ? text : `${text}\n`;
        logConsole(`TX -> ${text}`, "tx");

        if (bleRuntime.connected && bleRuntime.rxChar) {
            const bytes = new TextEncoder().encode(payload);
            // Serialize writes so rapid UI events never overlap GATT operations.
            bleRuntime.writeQueue = bleRuntime.writeQueue
                .then(async () => {
                    if (!bleRuntime.rxChar) return;
                    if (bleRuntime.rxChar.properties && bleRuntime.rxChar.properties.writeWithoutResponse && bleRuntime.rxChar.writeValueWithoutResponse) {
                        await bleRuntime.rxChar.writeValueWithoutResponse(bytes);
                    } else {
                        await bleRuntime.rxChar.writeValue(bytes);
                    }
                })
                .catch((err) => {
                    logConsole(`BLE TX error: ${err.message}`, "err");
                });
            return;
        }

        if (wifiRuntime.connected) {
            if (wifiRuntime.protocol === "ws" && wifiRuntime.socket && wifiRuntime.socket.readyState === WebSocket.OPEN) {
                try {
                    wifiRuntime.socket.send(payload);
                } catch (err) {
                    logConsole(`Wi-Fi TX error: ${err.message}`, "err");
                }
                return;
            }
            if (wifiRuntime.protocol === "http") {
                const cfg = appState.wifi || DEFAULT_WIFI;
                const base = wifiRuntime.baseUrl;
                const isPost = cfg.httpMethod === "POST";
                const targetUrl = isPost
                    ? base
                    : `${base}${base.includes("?") ? "&" : "?"}cmd=${encodeURIComponent(text)}`;
                const opts = isPost
                    ? { method: "POST", body: text }
                    : { method: "GET" };

                fetch(targetUrl, opts)
                    .then(async (res) => {
                        const body = (await res.text()).trim();
                        if (body) {
                            body.split(/\r?\n/).forEach((line) => {
                                const clean = line.trim();
                                if (!clean) return;
                                logConsole(`RX (Wi-Fi) <- ${clean}`, "rx");
                                applyIncomingTelemetry(clean);
                            });
                        }
                    })
                    .catch(() => {
                        // Retry with no-cors in case ESP32 server omits CORS headers
                        fetch(targetUrl, { ...opts, mode: "no-cors" }).catch((err) => {
                            logConsole(`Wi-Fi HTTP TX error: ${err.message}`, "err");
                        });
                    });
                return;
            }
        }

        logConsole("Not connected to Bluetooth or Wi-Fi (command logged locally).", "sys");
    }

    function sendThrottledSlider(widget) {
        const p = widget.props;
        const interval = clamp(Number(p.throttleMs) || 80, 50, 500);
        const existing = bleRuntime.sliderTimers.get(widget.id) || { lastSent: 0, timer: null };
        const now = Date.now();

        const transmit = () => {
            existing.lastSent = Date.now();
            existing.timer = null;
            const key = (p.key || "VAL").trim();
            sendBleCommand(`${key}:${p.value}`);
        };

        if (now - existing.lastSent >= interval) {
            if (existing.timer) clearTimeout(existing.timer);
            transmit();
        } else if (!existing.timer) {
            existing.timer = setTimeout(transmit, interval - (now - existing.lastSent));
        }
        bleRuntime.sliderTimers.set(widget.id, existing);
    }

    function flushSlider(widget) {
        const existing = bleRuntime.sliderTimers.get(widget.id);
        if (existing && existing.timer) {
            clearTimeout(existing.timer);
            existing.timer = null;
        }
        const key = (widget.props.key || "VAL").trim();
        sendBleCommand(`${key}:${widget.props.value}`);
    }

    // -------------------------------------------------------------------------
    // Event Wiring
    // -------------------------------------------------------------------------

    function bindEvents() {
        dom.appNameInput.addEventListener("input", () => {
            const val = dom.appNameInput.value;
            appState.name = val || "Untitled Project";
            appState.appName = appState.name;
            dom.phoneAppTitle.textContent = appState.name;
            dom.pvBtnBackStudio.innerHTML = `<i class="fas fa-mobile-alt"></i> Back to Studio (${escapeHtml(appState.name)})`;
            document.title = `${appState.name} — Bluetooth App Builder`;
            saveState();
        });

        dom.btnOpenProjects.addEventListener("click", () => {
            if (currentView === "projects") {
                showStudioView();
            } else {
                showProjectsView();
            }
        });

        dom.btnProjectsMenu.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = dom.projectsMenuWrap.classList.contains("open");
            setProjectsDropdownOpen(!isOpen);
        });

        document.addEventListener("click", (e) => {
            if (!dom.projectsMenuWrap.contains(e.target)) {
                setProjectsDropdownOpen(false);
            }
            if (!dom.connectMenuWrap.contains(e.target) && !dom.phoneBleBadge.contains(e.target)) {
                setConnectDropdownOpen(false);
            }
        });

        dom.projectsDropdown.addEventListener("click", (e) => {
            const item = e.target.closest("[data-action]");
            if (!item) return;
            const action = item.dataset.action;
            setProjectsDropdownOpen(false);
            switch (action) {
                case "my-projects":
                    showProjectsView();
                    break;
                case "new-project":
                    openNewProjectModal();
                    break;
                case "new-from-template":
                    openTemplateModal();
                    break;
                case "import-project":
                    dom.projectImportInput.click();
                    break;
                case "delete-project":
                    if (deleteProjectsByIds([appState.id])) {
                        showProjectsView();
                    }
                    break;
                case "save-project":
                    saveState(true);
                    logConsole(`Saved project "${appState.name}".`, "sys");
                    showProjectsView();
                    break;
                case "save-as":
                    openSaveAsModal();
                    break;
                case "checkpoint":
                    openCheckpointModal();
                    break;
                case "export-project":
                    exportProjectJson(appState);
                    break;
                case "export-pwa":
                    openExportPwaModal(appState);
                    break;
            }
        });

        dom.projectImportInput.addEventListener("change", async (e) => {
            const file = e.target.files && e.target.files[0];
            dom.projectImportInput.value = "";
            if (!file) return;
            try {
                const text = await file.text();
                const parsed = JSON.parse(text);
                const baseName = parsed.name || parsed.appName || file.name.replace(/\.json$/i, "");
                const now = new Date().toISOString();
                const imported = normalizeProject({
                    ...parsed,
                    id: nextProjectId(projectStore.projects),
                    name: uniqueProjectName(baseName),
                    appName: uniqueProjectName(baseName),
                    createdAt: now,
                    updatedAt: now
                });
                projectStore.projects.push(imported);
                saveState(false);
                openProject(imported.id);
            } catch (err) {
                logConsole(`Import failed: ${err.message}`, "err");
            }
        });

        // Projects View toolbar actions
        dom.pvBtnNew.addEventListener("click", openNewProjectModal);
        dom.pvBtnTemplate.addEventListener("click", openTemplateModal);
        dom.pvBtnImport.addEventListener("click", () => dom.projectImportInput.click());
        dom.pvBtnExport.addEventListener("click", () => {
            const checked = getCheckedProjectIds();
            const targets = checked.length > 0
                ? projectStore.projects.filter((p) => checked.includes(p.id))
                : [appState];
            targets.forEach(exportProjectJson);
        });
        dom.pvBtnExportPwa.addEventListener("click", () => {
            const checked = getCheckedProjectIds();
            const target = checked.length > 0
                ? (projectStore.projects.find((p) => p.id === checked[0]) || appState)
                : appState;
            openExportPwaModal(target);
        });
        dom.btnExportPwa.addEventListener("click", () => openExportPwaModal(appState));
        dom.pvBtnDelete.addEventListener("click", () => deleteProjectsByIds(getCheckedProjectIds()));
        dom.pvBtnBackStudio.addEventListener("click", showStudioView);
        dom.pvSelectAll.addEventListener("change", () => {
            const checked = dom.pvSelectAll.checked;
            dom.projectsTableBody.querySelectorAll(".pv-row-check").forEach((cb) => { cb.checked = checked; });
            updateProjectsBulkButtons();
        });

        // Modal wiring
        dom.modalClose.addEventListener("click", closeStudioModal);
        dom.modalCancel.addEventListener("click", closeStudioModal);
        dom.modalOk.addEventListener("click", () => {
            if (typeof modalConfirmHandler === "function") modalConfirmHandler();
        });
        dom.modalOverlay.addEventListener("click", (e) => {
            if (e.target === dom.modalOverlay) closeStudioModal();
        });
        dom.modalBody.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && e.target && e.target.tagName === "INPUT") {
                e.preventDefault();
                if (typeof modalConfirmHandler === "function") modalConfirmHandler();
            }
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                setProjectsDropdownOpen(false);
                setConnectDropdownOpen(false);
                if (dom.modalOverlay.style.display === "flex") closeStudioModal();
            }
        });

        dom.btnModeDesign.addEventListener("click", () => setMode("design"));
        dom.btnModeRun.addEventListener("click", () => setMode("run"));

        dom.snapCheckbox.addEventListener("change", () => {
            snapEnabled = dom.snapCheckbox.checked;
            dom.phoneCanvas.classList.toggle("design-grid", mode === "design" && snapEnabled);
        });

        dom.btnClearCanvas.addEventListener("click", () => {
            const activeScreen = getActiveScreen();
            if (activeScreen.widgets.length === 0) return;
            activeScreen.widgets = [];
            selectedWidgetId = null;
            renderCanvas();
            renderInspector();
            saveState();
            logConsole(`Cleared widgets on ${activeScreen.name}.`, "sys");
        });

        dom.appScreenSelect.addEventListener("change", () => switchScreen(dom.appScreenSelect.value));
        dom.btnAddScreen.addEventListener("click", addNewScreen);
        dom.btnDeleteScreen.addEventListener("click", deleteActiveScreen);

        dom.btnBleConnect.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isAnyConnected()) {
                disconnectActiveConnection();
                return;
            }
            const isOpen = dom.connectMenuWrap.classList.contains("open");
            setConnectDropdownOpen(!isOpen);
        });

        dom.connectDropdown.addEventListener("click", (e) => {
            const item = e.target.closest("[data-connect-action]");
            if (!item) return;
            const action = item.dataset.connectAction;
            setConnectDropdownOpen(false);
            if (action === "ble") {
                connectBle();
            } else if (action === "wifi") {
                openWifiConnectModal();
            }
        });

        dom.phoneBleBadge.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isAnyConnected()) {
                disconnectActiveConnection();
                return;
            }
            setConnectDropdownOpen(true);
        });

        dom.btnDeleteWidget.addEventListener("click", () => {
            deleteWidgetById(selectedWidgetId);
        });

        dom.btnDuplicateWidget.addEventListener("click", () => {
            const orig = getSelectedWidget();
            if (!orig) return;
            const { w: cw, h: ch } = getCanvasSize();
            const copy = JSON.parse(JSON.stringify(orig));
            copy.id = nextWidgetId(orig.type);
            copy.x = clamp(orig.x + 20, 0, cw - copy.w);
            copy.y = clamp(orig.y + 20, 0, ch - copy.h);
            getActiveWidgets().push(copy);
            selectedWidgetId = copy.id;
            renderCanvas();
            renderInspector();
            saveState();
        });

        dom.screenPresetSelect.addEventListener("change", () => {
            const val = dom.screenPresetSelect.value;
            if (val === "responsive") {
                appState.screen.preset = "responsive";
                saveState();
                dom.screenWidthInput.focus();
                return;
            }
            const preset = DEVICE_PRESETS[val];
            if (preset) {
                applyScreenSize(preset.w, preset.h, val);
            }
        });

        const applyCustomInputs = () => applyScreenSize(dom.screenWidthInput.value, dom.screenHeightInput.value, "responsive");
        dom.screenWidthInput.addEventListener("change", applyCustomInputs);
        dom.screenHeightInput.addEventListener("change", applyCustomInputs);

        dom.btnRotateScreen.addEventListener("click", () => {
            const { w, h } = getCanvasSize();
            const currentPreset = appState.screen && appState.screen.preset;
            applyScreenSize(h, w, currentPreset);
        });

        dom.canvasZoomSelect.addEventListener("change", () => {
            const val = dom.canvasZoomSelect.value;
            if (val === "fit") {
                zoomMode = "fit";
                updatePhoneScale();
            } else if (val !== "custom") {
                setZoomAtPoint(Number(val));
            }
        });

        dom.btnZoomIn.addEventListener("click", () => {
            const base = currentScale < MIN_ZOOM ? MIN_ZOOM : currentScale;
            setZoomAtPoint(base + ZOOM_STEP);
        });

        dom.btnZoomOut.addEventListener("click", () => {
            setZoomAtPoint(currentScale - ZOOM_STEP);
        });

        dom.btnZoomReset.addEventListener("click", resetZoomTo100);

        // Mouse-wheel zoom around the pointer while preventing page scroll over the canvas
        dom.phoneStage.addEventListener("wheel", (e) => {
            e.preventDefault();
            if (e.deltaY === 0) return;
            const rawDelta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120);
            const factor = 1 - rawDelta * 0.0012;
            const nextScale = clamp(currentScale * factor, MIN_ZOOM, MAX_ZOOM);
            if (Math.abs(nextScale - currentScale) < 0.0005) return;
            setZoomAtPoint(nextScale, e.clientX, e.clientY);
        }, { passive: false });

        // Canvas panning (middle-click drag, Space + drag, or stage background drag)
        let spacePanning = false;
        const isTypingTarget = (target) => {
            const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
            return tag === "input" || tag === "textarea" || tag === "select";
        };

        document.addEventListener("keydown", (e) => {
            if (e.code === "Space" && currentView === "studio" && !isTypingTarget(e.target) && dom.modalOverlay.style.display !== "flex") {
                if (!spacePanning) {
                    spacePanning = true;
                    dom.phoneStage.classList.add("pan-ready");
                }
                e.preventDefault();
            }
        });

        document.addEventListener("keyup", (e) => {
            if (e.code === "Space" && spacePanning) {
                spacePanning = false;
                dom.phoneStage.classList.remove("pan-ready");
            }
        });

        window.addEventListener("blur", () => {
            spacePanning = false;
            dom.phoneStage.classList.remove("pan-ready");
        });

        // Suppress native browser middle-click autoscroll circle over the stage
        dom.phoneStage.addEventListener("mousedown", (e) => {
            if (e.button === 1) e.preventDefault();
        }, { capture: true });

        dom.phoneStage.addEventListener("pointerdown", (e) => {
            const isMobileShell =
                e.target === dom.phoneStage ||
                e.target === dom.phoneScaleWrap ||
                e.target === dom.phoneFrame ||
                e.target.closest(".phone-notch") ||
                e.target.closest(".phone-home-bar") ||
                (e.target.closest(".phone-app-topbar") && !e.target.closest("#phone-ble-badge"));

            const shouldPan = e.button === 1 || (e.button === 0 && (spacePanning || isMobileShell));
            if (!shouldPan) return;

            e.preventDefault();
            e.stopPropagation();
            dom.phoneStage.classList.add("panning");
            const startX = e.clientX;
            const startY = e.clientY;
            const startPanX = panX;
            const startPanY = panY;

            const onPanMove = (ev) => {
                panX = startPanX + (ev.clientX - startX);
                panY = startPanY + (ev.clientY - startY);
                hasCustomPan = true;
                applyPhoneTransform();
            };

            const onPanEnd = () => {
                dom.phoneStage.classList.remove("panning");
                window.removeEventListener("pointermove", onPanMove);
                window.removeEventListener("pointerup", onPanEnd);
                window.removeEventListener("pointercancel", onPanEnd);
            };

            window.addEventListener("pointermove", onPanMove);
            window.addEventListener("pointerup", onPanEnd);
            window.addEventListener("pointercancel", onPanEnd);
        }, { capture: true });

        window.addEventListener("resize", updatePhoneScale);

        // Deselect when clicking empty canvas background in Design Mode
        dom.phoneCanvas.addEventListener("pointerdown", (e) => {
            if (mode === "design" && e.target === dom.phoneCanvas) {
                selectWidget(null);
            }
        });

        // Keyboard delete for selected widget
        document.addEventListener("keydown", (e) => {
            if (mode !== "design" || !selectedWidgetId) return;
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
            if (tag === "input" || tag === "textarea" || tag === "select") return;
            if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                dom.btnDeleteWidget.click();
            }
        });

        // Palette drag-and-drop + click-to-add
        document.querySelectorAll(".palette-item").forEach((item) => {
            const type = item.dataset.widgetType;
            item.addEventListener("dragstart", (e) => {
                e.dataTransfer.setData("text/widget-type", type);
                e.dataTransfer.effectAllowed = "copy";
            });
            item.addEventListener("click", () => {
                if (mode !== "design") setMode("design");
                const widget = createWidget(type);
                if (!widget) return;
                getActiveWidgets().push(widget);
                selectedWidgetId = widget.id;
                renderCanvas();
                renderInspector();
                saveState();
            });
        });

        dom.phoneCanvas.addEventListener("dragover", (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            dom.phoneCanvas.classList.add("drag-over");
        });

        dom.phoneCanvas.addEventListener("dragleave", () => {
            dom.phoneCanvas.classList.remove("drag-over");
        });

        dom.phoneCanvas.addEventListener("drop", (e) => {
            e.preventDefault();
            dom.phoneCanvas.classList.remove("drag-over");
            const type = e.dataTransfer.getData("text/widget-type");
            if (!type || !WIDGET_SPECS[type]) return;
            if (mode !== "design") setMode("design");

            const rect = dom.phoneCanvas.getBoundingClientRect();
            const spec = WIDGET_SPECS[type];
            const dropX = (e.clientX - rect.left) / currentScale - spec.w / 2;
            const dropY = (e.clientY - rect.top) / currentScale - spec.h / 2;

            const widget = createWidget(type, dropX, dropY);
            getActiveWidgets().push(widget);
            selectedWidgetId = widget.id;
            renderCanvas();
            renderInspector();
            saveState();
        });

        dom.btnClearLog.addEventListener("click", () => {
            dom.consoleLog.innerHTML = "";
            logConsole("Console cleared.", "sys");
        });

        dom.manualForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const cmd = dom.manualInput.value.trim();
            if (!cmd) return;
            sendBleCommand(cmd);
            dom.manualInput.value = "";
        });
    }

    function init() {
        const { w, h } = getCanvasSize();
        const preset = appState.screen && appState.screen.preset;
        syncThemeAndHeader();
        bindEvents();
        setMode("design");
        applyScreenSize(w, h, preset, false);
        renderInspector();
        logConsole("Bluetooth App Builder ready. Drag widgets or switch to Run Mode to test.", "sys");
    }

    init();
})();
