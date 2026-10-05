import {useAtom} from "jotai";
import {createBrowserRouter, RouterProvider, useNavigate} from "react-router";
import {useEffect, useRef, useState} from "react";
import SheetComponent from "./sheet/SheetComponent.tsx";
import ScheduleComponent from "./schedule/ScheduleComponent.tsx";
import {type Sheet, SheetsAtom} from "../models/SheetsAtom.tsx";

function saveSheets(sheets: Sheet[]) {
    fetch('/api/sheets', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('writeToken') || ''}`,
        },
        body: JSON.stringify(sheets),
    }).then(res => {
        if (res.status !== 401) return;
        const token = window.prompt('Skriveadgang: indtast adgangskode');
        if (!token) return;
        localStorage.setItem('writeToken', token);
        saveSheets(sheets);
    });
}

function fetchSheets(): Promise<Sheet[]> {
    return fetch('/api/sheets')
        .then(res => {
            if (!res.ok) throw new Error(`GET /api/sheets failed: ${res.status}`);
            return res.json();
        })
        .catch(() => new Promise(resolve => setTimeout(resolve, 1000)).then(fetchSheets));
}

const router = createBrowserRouter([
    {
        path: '/',
        element: <Home/>
    },
    {
        path: '/:sheetId',
        element: <SheetComponent/>
    },
    {
        path: '/:sheetId/skema',
        element: <ScheduleComponent/>
    }
]);

export default function App() {
    const [sheets, setSheets] = useAtom(SheetsAtom);
    const [loaded, setLoaded] = useState(false);
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastSaved = useRef<string | null>(null);

    useEffect(() => {
        fetchSheets()
            .then(data => {
                lastSaved.current = JSON.stringify(data);
                setSheets(data);
                setLoaded(true);
            });
    }, []);

    useEffect(() => {
        if (!loaded) return;
        const serialized = JSON.stringify(sheets);
        if (serialized === lastSaved.current) return;
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            lastSaved.current = serialized;
            saveSheets(sheets);
        }, 500);
    }, [sheets, loaded]);

    if (!loaded) {
        return (
            <div className="min-h-screen bg-base-200 flex items-center justify-center">
                <span className="loading loading-spinner loading-lg"/>
            </div>
        );
    }

    return <div>
        <RouterProvider router={router}/>
    </div>;
}

export function Home() {
    const [sheets, setSheets] = useAtom(SheetsAtom);
    const navigate = useNavigate();
    const [newSheetName, setNewSheetName] = useState('');

    return (
        <div className="min-h-screen bg-base-200">
            <div className="container mx-auto p-8">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold mb-2">Koordineringsredskabet over dem alle</h1>
                    <p className="text-base-content/70">Vælg sæson</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    {sheets.map(sheet => (
                        <div key={sheet.name} className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow">
                            <div className="card-body">
                                <h2 className="card-title text-xl">{sheet.name}</h2>
                                <p className="text-sm text-base-content/60">
                                    {(sheet.rows || []).length} eksamen{(sheet.rows || []).length !== 1 ? 'er' : ''}
                                    {(sheet.assessors || []).length > 0 && ` · ${(sheet.assessors || []).length} bedømmere`}
                                </p>
                                <p className="text-sm text-base-content/60">
                                    {(sheet.schedules || []).length} skema{(sheet.schedules || []).length !== 1 ? 'er' : ''}
                                </p>
                                <div className="card-actions justify-end mt-4">
                                    <button
                                        className="btn btn-primary btn-sm"
                                        onClick={() => navigate('/' + sheet.name)}
                                    >
                                        Eksamensplan
                                    </button>
                                    <button
                                        className="btn btn-outline btn-sm"
                                        onClick={() => navigate('/' + sheet.name + '/skema')}
                                    >
                                        Skema
                                    </button>
                                    <div className="dropdown dropdown-end">
                                        <label tabIndex={0} className="btn btn-ghost btn-sm">⋮</label>
                                        <ul tabIndex={0}
                                            className="dropdown-content menu p-2 shadow-lg bg-base-100 rounded-box w-52 z-10">
                                            <li>
                                                <button onClick={() => {
                                                    const newName = window.prompt('Nyt navn til sæsonen', sheet.name)?.trim();
                                                    if (!newName || newName === sheet.name) return;
                                                    if (sheets.some(s => s.name === newName)) {
                                                        alert(`En sæson med navnet "${newName}" findes allerede`);
                                                        return;
                                                    }
                                                    setSheets(sheets.map(s => s.name === sheet.name ? {...s, name: newName} : s));
                                                }}>
                                                    Omdøb
                                                </button>
                                            </li>
                                            <li>
                                                <button onClick={() => {
                                                    const d1: Sheet = {...sheet, name: sheet.name + '-kopi'}
                                                    const duplicate = [...sheets, d1];
                                                    setSheets(duplicate)
                                                }}>
                                                    Dupliker
                                                </button>
                                            </li>
                                            <li>
                                                <button onClick={() => {
                                                    if (confirm(`Er du sikker på at du vil slette "${sheet.name}"?`)) {
                                                        setSheets(sheets.filter(s => s.name !== sheet.name))
                                                    }
                                                }} className="text-error">
                                                    Slet
                                                </button>
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    <div
                        className="card bg-base-100 shadow-xl border-2 border-dashed border-base-300 hover:border-primary transition-colors">
                        <div className="card-body items-center justify-center">
                            <div className="text-6xl text-base-300 mb-4">+</div>
                            <h3 className="card-title text-lg">Ny sæson</h3>
                            <input
                                type="text"
                                placeholder="f.eks. dmusommer26"
                                className="input input-bordered input-sm w-full max-w-xs mt-2"
                                value={newSheetName}
                                onChange={(e) => setNewSheetName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && newSheetName.trim()) {
                                        setSheets([...sheets, {
                                            name: newSheetName.trim(),
                                            rows: [],
                                            assessors: [],
                                            classes: [],
                                            blockedDates: [],
                                            order: 'examName',
                                            groupBy: '',
                                            rooms: [],
                                            schedules: []
                                        }]);
                                        setNewSheetName('');
                                    }
                                }}
                            />
                            <button
                                className="btn btn-primary btn-sm mt-2"
                                disabled={!newSheetName.trim()}
                                onClick={() => {
                                    if (newSheetName.trim()) {
                                        setSheets([...sheets, {
                                            name: newSheetName.trim(),
                                            rows: [],
                                            assessors: [],
                                            classes: [],
                                            blockedDates: [],
                                            order: 'examName',
                                            groupBy: '',
                                            rooms: [],
                                            schedules: []
                                        }]);
                                        setNewSheetName('');
                                    }
                                }}
                            >
                                Opret
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex gap-2 mt-8">
                    <button
                        className="btn btn-sm btn-outline"
                        onClick={() => {
                            const blob = new Blob([JSON.stringify(sheets, null, 2)], {type: 'application/json'});
                            const a = document.createElement('a');
                            a.href = URL.createObjectURL(blob);
                            a.download = 'examsheets.json';
                            a.click();
                        }}
                    >
                        Eksportér JSON
                    </button>
                    <button
                        className="btn btn-sm btn-outline"
                        onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '.json';
                            input.onchange = () => {
                                const file = input.files?.[0];
                                if (!file) return;
                                file.text().then(text => {
                                    const parsed = JSON.parse(text) as Sheet[];
                                    setSheets(parsed);
                                });
                            };
                            input.click();
                        }}
                    >
                        Importér JSON
                    </button>
                </div>
            </div>
        </div>
    );
}