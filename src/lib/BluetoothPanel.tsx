"use client";

import { useState, useEffect } from "react";

import {
    pairDevice,
    getPairedDevices,
    getSocialContext,
    BTDevice
} from "./bluetoothService";


export default function BluetoothPanel() {

    const [enabled, setEnabled] = useState(false);

    const [devices, setDevices] = useState<BTDevice[]>([]);

    const [loading, setLoading] = useState(false);

    const social = getSocialContext(devices);


    // Toggle Bluetooth
    async function toggleBluetooth() {

        if (!enabled) {

            setLoading(true);

            const scan = await getPairedDevices();

            setDevices(scan.devices);

            setLoading(false);
        }

        setEnabled(!enabled);
    }


    // Pair device
    async function handlePair() {

        setLoading(true);

        const device = await pairDevice();

        if (device) {
            setDevices(prev => [...prev, device]);
        }

        setLoading(false);
    }


    async function handleRescan() {
        setLoading(true);
        const result = await getPairedDevices();
        setDevices(result.devices);
        setLoading(false);
    }


    return (

        <div style={{ padding: 20, border: "1px solid gray", borderRadius: 10 }}>

            <h2>Bluetooth Social Context</h2>

            <button onClick={toggleBluetooth}>
                {enabled ? "Disable" : "Enable"}
            </button>


            <br /><br />

            {enabled && (

                <>
                    <button onClick={handlePair}>
                        Pair Device
                    </button>

                    <button onClick={handleRescan}>
                        Rescan
                    </button>

                    <br /><br />

                    {loading && <div>Scanning...</div>}

                    <div>

                        <strong>
                            {social.label}
                        </strong>

                        <div>
                            {social.description}
                        </div>

                    </div>

                    <br />

                    <div>

                        {devices.length === 0 && (
                            <div>No devices found</div>
                        )}

                        {devices.map(device => (

                            <div key={device.id}>

                                {device.name}
                                {" "}
                                {device.connected ? "🟢" : "⚪"}

                            </div>

                        ))}

                    </div>

                </>
            )}

        </div>
    );
}