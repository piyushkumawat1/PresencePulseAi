/**
 * PresencePulse Bluetooth Service — Real-World Implementation
 *
 * How it works (Web Bluetooth API, Chrome/Edge 85+):
 *
 * 1. PAIR:   navigator.bluetooth.requestDevice()
 *            → Opens the OS-native Bluetooth picker showing REAL nearby devices
 *            → User selects a device → we store its ID in localStorage
 *
 * 2. SCAN:   navigator.bluetooth.getDevices()
 *            → Returns previously-granted devices (no user gesture needed)
 *            → For each, try GATT connect with 3s timeout → success = in range
 *
 * 3. RANGE:  device.gatt.connect() + timeout
 *            → If connect resolves → device IS nearby
 *            → If connect times out / throws → device is out of range
 *
 * 4. PERSIST: device IDs saved to localStorage → survives page refresh
 *
 * Firefox/Safari: no Web Bluetooth → simulation mode with realistic mock data
 */

// ── Global type declarations (Web Bluetooth not in default TS lib) ────────────
declare global {
    interface BluetoothCharacteristic { readValue(): Promise<DataView>; }
    interface BluetoothRemoteGATTService { getCharacteristic(c: string | number): Promise<BluetoothCharacteristic>; }
    interface BluetoothRemoteGATTServer {
        connected: boolean;
        connect(): Promise<BluetoothRemoteGATTServer>;
        disconnect(): void;
        getPrimaryService(service: string | number): Promise<BluetoothRemoteGATTService>;
    }
    interface BluetoothDevice {
        id: string;
        name?: string;
        gatt?: BluetoothRemoteGATTServer;
        addEventListener(type: string, listener: EventListenerOrEventListenerObject): void;
    }
    interface Bluetooth {
        getDevices?(): Promise<BluetoothDevice[]>;
        requestDevice(options: {
            acceptAllDevices?: boolean;
            filters?: Array<{ name?: string; namePrefix?: string; services?: string[] }>;
            optionalServices?: string[];
        }): Promise<BluetoothDevice>;
    }
    interface Navigator { bluetooth: Bluetooth; }
}

// ── Public types ──────────────────────────────────────────────────────────────
export interface BTDevice {
    id: string;
    name: string;
    connected: boolean;   // in-range AND GATT-connected
    inRange: boolean;     // true if GATT ping succeeded
    simulated?: boolean;
}

export interface BTScanResult {
    supported: boolean;
    simulated: boolean;
    enabled: boolean;
    devices: BTDevice[];
    socialContext: boolean;  // true when >= 2 devices in range
    error?: string;
}

export type SocialLevel = {
    label: "Alone" | "Semi-social" | "Social";
    description: string;
    suppress: boolean;
    color: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────
const STORAGE_KEY = "presencepulse_bt_devices"; // device IDs granted
const NAMES_KEY = "presencepulse_bt_names";   // custom/resolved names
const GATT_TIMEOUT_MS = 3000;

// ── Simulation pool (Firefox/Safari fallback) ─────────────────────────────────
const SIM_POOL: BTDevice[] = [
    { id: "sim-001", name: "Rahul's OnePlus 12", connected: true, inRange: true, simulated: true },
    { id: "sim-002", name: "Priya's MacBook Pro", connected: true, inRange: true, simulated: true },
    { id: "sim-003", name: "Galaxy Watch 6", connected: false, inRange: true, simulated: true },
    { id: "sim-004", name: "JBL Flip 6", connected: false, inRange: false, simulated: true },
    { id: "sim-005", name: "Ananya's iPhone 15", connected: true, inRange: true, simulated: true },
    { id: "sim-006", name: "boAt Airdopes 141", connected: false, inRange: false, simulated: true },
];

// ── Browser support ───────────────────────────────────────────────────────────
export function isBluetoothSupported(): boolean {
    return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

// ── Persistence helpers ───────────────────────────────────────────────────────
function saveDeviceId(id: string): void {
    try {
        const stored = getStoredIds();
        stored[id] = true;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch { /* private browsing */ }
}

function getStoredIds(): Record<string, boolean> {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

/** Save a human-readable name for a device ID */
export function saveDeviceName(id: string, name: string): void {
    try {
        const names = getSavedNames();
        names[id] = name;
        localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch { /* empty */ }
}

/** Retrieve all saved names */
function getSavedNames(): Record<string, string> {
    try { return JSON.parse(localStorage.getItem(NAMES_KEY) || "{}"); } catch { return {}; }
}

/** Get saved name for a specific device ID */
export function getSavedName(id: string): string | null {
    return getSavedNames()[id] ?? null;
}

/** Let the user rename a device — persists to localStorage */
export function renameDevice(id: string, newName: string): void {
    saveDeviceName(id, newName);
}

function clearStoredDevices(): void {
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(NAMES_KEY);
    } catch { /* empty */ }
}

// ── GATT range ping ───────────────────────────────────────────────────────────
/**
 * Try GATT connect with timeout. Returns the server if in range, null otherwise.
 */
async function connectWithTimeout(device: BluetoothDevice): Promise<BluetoothRemoteGATTServer | null> {
    if (!device.gatt) return null;
    return new Promise((resolve) => {
        const timer = setTimeout(() => resolve(null), GATT_TIMEOUT_MS);
        device.gatt!.connect()
            .then((server) => { clearTimeout(timer); resolve(server); })
            .catch(() => { clearTimeout(timer); resolve(null); });
    });
}

/**
 * Read the real device name via GATT Generic Access Service (0x1800 / char 0x2A00).
 * Many phones/laptops block this — returns null when not accessible.
 */
async function readGattDeviceName(server: BluetoothRemoteGATTServer): Promise<string | null> {
    try {
        const svc = await server.getPrimaryService("generic_access"); // 0x1800
        const char = await svc.getCharacteristic(0x2A00);              // Device Name
        const val = await char.readValue();
        const name = new TextDecoder().decode(val).trim();
        return name.length > 0 ? name : null;
    } catch {
        return null; // device doesn't expose Generic Access
    }
}

/** Ping-only helper (for re-scan, no name reading). */
async function pingDevice(device: BluetoothDevice): Promise<boolean> {
    const server = await connectWithTimeout(device);
    if (server) { server.disconnect(); return true; }
    return false;
}

/**
 * Generate a short friendly name when the real name is unavailable.
 * e.g. "2F:36:8C:B0:0E:96" → "BT Device 2F:36"
 */
function friendlyFallbackName(deviceId: string): string {
    // deviceId is either a MAC-like string or a UUID — take first 5 chars
    const short = deviceId.replace(/[^A-Za-z0-9:]/g, "").slice(0, 5).toUpperCase();
    return `BT Device ${short}`;
}

// ── Simulation mode ───────────────────────────────────────────────────────────
export async function getSimulatedDevices(): Promise<BTScanResult> {
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 400));
    const count = 2 + Math.floor(Math.random() * 3); // always 2-4
    const devices = [...SIM_POOL].sort(() => Math.random() - 0.5).slice(0, count);
    return { supported: false, simulated: true, enabled: true, devices, socialContext: devices.filter(d => d.inRange).length >= 2 };
}

// ── Primary scan ──────────────────────────────────────────────────────────────
/**
 * Main scan function.
 * Chrome/Edge: getDevices() + GATT ping each one → real in-range detection
 * Firefox/Safari: simulation mode
 */
export async function getPairedDevices(): Promise<BTScanResult> {
    if (!isBluetoothSupported()) {
        return getSimulatedDevices();
    }

    try {
        let rawDevices: BluetoothDevice[] = [];

        if (navigator.bluetooth.getDevices) {
            // Chrome 85+: get all previously-granted devices without a dialog
            rawDevices = await navigator.bluetooth.getDevices();
        } else {
            // Fallback: no devices without a user gesture
            return {
                supported: true, simulated: false, enabled: true,
                devices: [], socialContext: false,
                error: "Click 'Pair Device' to scan for real nearby Bluetooth devices.",
            };
        }

        // For each device, ping it to check if it's in range
        const results: BTDevice[] = await Promise.all(
            rawDevices.map(async (d) => {
                const inRange = await pingDevice(d);
                // Use the best name available
                const name = d.name || getSavedName(d.id) || friendlyFallbackName(d.id);
                return {
                    id: d.id,
                    name,
                    connected: d.gatt?.connected ?? false,
                    inRange,
                    simulated: false,
                };
            })
        );

        const inRangeCount = results.filter((d) => d.inRange).length;

        return {
            supported: true, simulated: false, enabled: true,
            devices: results,
            socialContext: inRangeCount >= 2,
        };
    } catch (err: unknown) {
        return {
            supported: true, simulated: false, enabled: false,
            devices: [], socialContext: false,
            error: err instanceof Error ? err.message : "Bluetooth scan failed",
        };
    }
}

// ── Pair new device ───────────────────────────────────────────────────────────
/**
 * Opens the OS-native Bluetooth picker showing REAL nearby BT devices.
 * Name resolution order:
 *   1. device.name (if the device advertises it)
 *   2. GATT Generic Access characteristic 0x2A00 (Device Name)
 *   3. Previously saved custom name in localStorage
 *   4. Friendly short fallback: "BT Device 2F:36"
 *
 * Sim mode: returns a random mock device instantly.
 */
export async function pairDevice(simMode: boolean = false): Promise<BTDevice | null> {
    if (simMode || !isBluetoothSupported()) {
        await new Promise((r) => setTimeout(r, 600));
        return SIM_POOL[Math.floor(Math.random() * SIM_POOL.length)];
    }

    try {
        // Step 1: open the OS Bluetooth picker  (shows real nearby devices)
        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: ["generic_access"], // lets us read 0x2A00 Device Name
        });

        // Step 2: try GATT connect to (a) resolve name, (b) check in-range
        let inRange = false;
        let gattName: string | null = null;
        const server = await connectWithTimeout(device);
        if (server) {
            inRange = true;
            gattName = await readGattDeviceName(server); // null for phones/laptops
            server.disconnect();
        }

        // Step 3: resolve best available name
        const resolvedName =
            device.name ||             // advertised BLE name (smartwatch, IoT devices)
            gattName ||                // GATT Generic Access name
            getSavedName(device.id) || // previously saved custom name
            friendlyFallbackName(device.id); // "BT Device 2F:36"

        // Step 4: persist
        saveDeviceId(device.id);
        saveDeviceName(device.id, resolvedName);

        return {
            id: device.id,
            name: resolvedName,
            connected: device.gatt?.connected ?? false,
            inRange,
        };
    } catch {
        return null; // user cancelled picker
    }
}

// ── Remove a device ───────────────────────────────────────────────────────────
export function forgetDevice(id: string): void {
    try {
        const ids = getStoredIds();
        delete ids[id];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
        const names = getSavedNames();
        delete names[id];
        localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch { /* empty */ }
}

/** Clear all stored devices (used by Reset Data) */
export function clearAllDevices(): void {
    clearStoredDevices();
}

// ── Social context classification ─────────────────────────────────────────────
/** Mirrors Android: pairedDevices.size >= 2 && inRange → socialContext = true */
export function getSocialContext(devices: BTDevice[]): SocialLevel {
    const inRange = devices.filter((d) => d.inRange).length;
    if (inRange === 0) return { label: "Alone", description: "No nearby devices detected", suppress: false, color: "#71717a" };
    if (inRange === 1) return { label: "Semi-social", description: "1 device in range — light social context", suppress: false, color: "#f59e0b" };
    return { label: "Social", description: `${inRange} devices in range — social environment`, suppress: true, color: "#22c55e" };
}