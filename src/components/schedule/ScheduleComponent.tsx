import {useState} from "react";
import {Link, useParams} from "react-router";
import type {SheetParams} from "../../models/SheetParams.tsx";
import {useSheet} from "../sheet/useSheet.ts";
import {AllAttendees} from "../sheet/AllAttendees.tsx";
import {AllClasses} from "../sheet/AllClasses.tsx";
import {AllRooms} from "./AllRooms.tsx";
import {ClassScheduleGrid} from "./ClassScheduleGrid.tsx";
import {TeacherSchedules} from "./TeacherSchedules.tsx";
import {parseScheduleImport} from "./scheduleImport.ts";

export default function ScheduleComponent() {
    const params = useParams<SheetParams>();
    const {classes, attendees, rooms, schedules, setLesson, setKlasseCells} = useSheet(params.sheetId!);
    const [showAttendees, setShowAttendees] = useState(false);
    const [showClasses, setShowClasses] = useState(false);
    const [showRooms, setShowRooms] = useState(false);
    const [showTeacherView, setShowTeacherView] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [importText, setImportText] = useState('');
    const [activeKlasse, setActiveKlasse] = useState('');

    const currentKlasse = activeKlasse && classes.includes(activeKlasse) ? activeKlasse : classes[0] || '';
    const currentSchedule = schedules.find(s => s.klasse === currentKlasse);

    const handleImport = () => {
        setKlasseCells(currentKlasse, parseScheduleImport(importText, attendees));
        setImportText('');
        setShowImport(false);
    };

    return (
        <div className="min-h-screen bg-base-200">
            <div className="container mx-auto p-6 max-w-screen-2xl">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{params.sheetId} — Skemaplanlægning</h1>
                        <p className="text-sm text-base-content/70">{classes.length} hold</p>
                    </div>
                    <div className="flex gap-2">
                        <Link className="btn btn-ghost btn-sm" to={`/${params.sheetId}`}>
                            → Eksamensplan
                        </Link>
                        <button className="btn btn-ghost btn-sm" onClick={() => window.history.back()}>
                            ← Tilbage
                        </button>
                    </div>
                </div>

                <div className="bg-base-100 rounded-lg shadow-xl p-4 mb-4">
                    <div className="flex flex-wrap gap-2">
                        <button className="btn btn-sm btn-outline" onClick={() => setShowAttendees(!showAttendees)}>
                            Undervisere ({attendees.length})
                        </button>
                        <button className="btn btn-sm btn-outline" onClick={() => setShowClasses(!showClasses)}>
                            Hold ({classes.length})
                        </button>
                        <button className="btn btn-sm btn-outline" onClick={() => setShowRooms(!showRooms)}>
                            Lokaler ({rooms.length})
                        </button>
                        <button
                            className={`btn btn-sm ${showTeacherView ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setShowTeacherView(!showTeacherView)}
                        >
                            Individuelle skemaer
                        </button>
                        <button
                            className="btn btn-sm btn-outline"
                            onClick={() => setShowImport(!showImport)}
                            disabled={!currentKlasse}
                        >
                            Importér fra regneark
                        </button>
                    </div>

                    {showImport && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Importér skema fra regneark til {currentKlasse}</h3>
                            <p className="text-sm text-base-content/70 mb-3">
                                Kopier hele ugeskemaet (tidspunkt + Mandag-Fredag) fra regneark og indsæt herunder.
                                Erstatter hele ugen for {currentKlasse}.
                            </p>
                            <textarea
                                className="textarea textarea-bordered w-full h-32 font-mono text-xs"
                                placeholder="Indsæt data fra regneark her..."
                                value={importText}
                                onChange={e => setImportText(e.target.value)}
                            />
                            <div className="flex gap-2 mt-3">
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={handleImport}
                                    disabled={!importText.trim()}
                                >
                                    Importér
                                </button>
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => {
                                        setImportText('');
                                        setShowImport(false);
                                    }}
                                >
                                    Annuller
                                </button>
                            </div>
                        </div>
                    )}

                    {showAttendees && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Administrer undervisere</h3>
                            <AllAttendees sheet={params.sheetId!} label="underviser"/>
                        </div>
                    )}

                    {showClasses && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Administrer hold</h3>
                            <AllClasses sheet={params.sheetId!}/>
                        </div>
                    )}

                    {showRooms && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Administrer lokaler</h3>
                            <AllRooms sheet={params.sheetId!}/>
                        </div>
                    )}
                </div>

                <div className="bg-base-100 rounded-lg shadow-xl p-4">
                    {showTeacherView && <TeacherSchedules teachers={attendees} schedules={schedules}/>}

                    {!showTeacherView && classes.length === 0 && (
                        <p className="text-base-content/50 text-center py-12">
                            Tilføj mindst ét hold for at komme i gang.
                        </p>
                    )}

                    {!showTeacherView && classes.length > 0 && (
                        <>
                            <div className="tabs tabs-box mb-4 flex-wrap">
                                {classes.map(klasse => (
                                    <button
                                        key={klasse}
                                        className={`tab ${klasse === currentKlasse ? 'tab-active' : ''}`}
                                        onClick={() => setActiveKlasse(klasse)}
                                    >
                                        {klasse}
                                    </button>
                                ))}
                            </div>
                            <ClassScheduleGrid
                                klasse={currentKlasse}
                                schedule={currentSchedule}
                                schedules={schedules}
                                teachers={attendees}
                                rooms={rooms}
                                onSetLesson={(day, time, lesson) => setLesson(currentKlasse, day, time, lesson)}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
