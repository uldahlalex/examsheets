import {useEffect, useMemo, useState} from "react";
import {useAtom} from "jotai";
import {Link, useParams} from "react-router";
import type {SheetParams} from "../../models/SheetParams.tsx";
import {SheetsAtom} from "../../models/SheetsAtom.tsx";
import {useSheet} from "../sheet/useSheet.ts";
import {AllAttendees} from "../sheet/AllAttendees.tsx";
import {AllClasses} from "../sheet/AllClasses.tsx";
import {AllRooms} from "./AllRooms.tsx";
import {ClassScheduleGrid} from "./ClassScheduleGrid.tsx";
import {TeacherSchedules} from "./TeacherSchedules.tsx";
import {parseScheduleImport, reparseMissingTeachers} from "./scheduleImport.ts";
import {diffSeasons, type CellDiff} from "./scheduleDiff.ts";
import {exportScheduleToPdf} from "./scheduleExport.ts";
import {listViolations} from "./scheduleConflicts.ts";
import {weekdayLabels} from "../../models/Schedule.tsx";

export default function ScheduleComponent() {
    const params = useParams<SheetParams>();
    const {classes, attendees, rooms, schedules, setSchedules, scheduleNotes, setScheduleNotes, setLesson, setKlasseCells, moveLesson} = useSheet(params.sheetId!);
    const [allSheets] = useAtom(SheetsAtom);
    const [showAttendees, setShowAttendees] = useState(false);
    const [showClasses, setShowClasses] = useState(false);
    const [showRooms, setShowRooms] = useState(false);
    const [showTeacherView, setShowTeacherView] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [importText, setImportText] = useState('');
    const [activeKlasse, setActiveKlasse] = useState('');
    const [showCompare, setShowCompare] = useState(false);
    const [compareWith, setCompareWith] = useState('');
    const [showViolations, setShowViolations] = useState(false);

    useEffect(() => {
        const reparsed = reparseMissingTeachers(schedules, attendees);
        if (reparsed) setSchedules(reparsed);
    }, [schedules, attendees]);

    const violations = useMemo(() => listViolations(schedules, attendees), [schedules, attendees]);
    const errorCount = violations.filter(v => v.severity === 'error').length;

    const currentKlasse = activeKlasse && classes.includes(activeKlasse) ? activeKlasse : classes[0] || '';
    const currentSchedule = schedules.find(s => s.klasse === currentKlasse);

    const handleImport = () => {
        setKlasseCells(currentKlasse, parseScheduleImport(importText, attendees));
        setImportText('');
        setShowImport(false);
    };

    const diff = useMemo(() => {
        const baseline = allSheets.find(s => s.name === compareWith);
        const current = allSheets.find(s => s.name === params.sheetId);
        return baseline && current ? diffSeasons(baseline, current) : null;
    }, [compareWith, allSheets, params.sheetId]);

    const cellDiffs = useMemo(() => {
        const map = new Map<string, CellDiff>();
        diff?.cellChanges.filter(d => d.klasse === currentKlasse).forEach(d => map.set(`${d.time}|${d.day}`, d));
        return map;
    }, [diff, currentKlasse]);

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
                    <h3 className="font-semibold mb-2">Noter</h3>
                    <textarea
                        className="textarea textarea-bordered w-full h-24"
                        placeholder="Egne noter til skemaplanlægningen af denne sæson..."
                        value={scheduleNotes}
                        onChange={e => setScheduleNotes(e.target.value)}
                    />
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
                        <button
                            className={`btn btn-sm ${showCompare ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setShowCompare(!showCompare)}
                            disabled={allSheets.length < 2}
                        >
                            Sammenlign sæsoner
                        </button>
                        <button
                            className="btn btn-sm btn-outline"
                            onClick={() => exportScheduleToPdf(params.sheetId!, classes, attendees, schedules)}
                            disabled={classes.length === 0}
                        >
                            Eksportér PDF
                        </button>
                        <button
                            className={`btn btn-sm ${showViolations ? 'btn-active' : 'btn-outline'}`}
                            onClick={() => setShowViolations(!showViolations)}
                        >
                            Problemer
                            <span className={`badge badge-sm ${errorCount > 0 ? 'badge-error' : violations.length > 0 ? 'badge-warning' : 'badge-success'}`}>
                                {violations.length}
                            </span>
                        </button>
                    </div>

                    {showViolations && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Problemer i {params.sheetId}</h3>
                            {violations.length === 0 && (
                                <p className="text-sm text-base-content/60">Ingen problemer fundet</p>
                            )}
                            <ul className="text-sm space-y-1">
                                {violations.map((v, i) => (
                                    <li key={i}>
                                        <button
                                            className={`link link-hover ${v.severity === 'error' ? 'text-error' : 'text-warning'}`}
                                            onClick={() => {
                                                setShowTeacherView(false);
                                                setActiveKlasse(v.klasse);
                                            }}
                                        >
                                            {v.klasse} · {weekdayLabels[v.day]} {v.time}
                                        </button>
                                        {' — '}{v.message}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {showCompare && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Sammenlign med</h3>
                            <div className="flex items-center gap-2 mb-3">
                                <select
                                    className="select select-bordered select-sm"
                                    value={compareWith}
                                    onChange={e => setCompareWith(e.target.value)}
                                >
                                    <option value="">Vælg sæson…</option>
                                    {allSheets.filter(s => s.name !== params.sheetId).map(s => (
                                        <option key={s.name} value={s.name}>{s.name}</option>
                                    ))}
                                </select>
                                {compareWith && (
                                    <button className="btn btn-ghost btn-sm" onClick={() => setCompareWith('')}>
                                        Ryd sammenligning
                                    </button>
                                )}
                            </div>
                            {diff && (
                                <div className="text-sm space-y-1">
                                    {(diff.classes.added.length > 0 || diff.classes.removed.length > 0) && (
                                        <p>
                                            Hold:
                                            {diff.classes.added.length > 0 && <span className="text-success"> + {diff.classes.added.join(', ')}</span>}
                                            {diff.classes.removed.length > 0 && <span className="text-error"> − {diff.classes.removed.join(', ')}</span>}
                                        </p>
                                    )}
                                    {(diff.teachers.added.length > 0 || diff.teachers.removed.length > 0) && (
                                        <p>
                                            Undervisere:
                                            {diff.teachers.added.length > 0 && <span className="text-success"> + {diff.teachers.added.join(', ')}</span>}
                                            {diff.teachers.removed.length > 0 && <span className="text-error"> − {diff.teachers.removed.join(', ')}</span>}
                                        </p>
                                    )}
                                    {(diff.rooms.added.length > 0 || diff.rooms.removed.length > 0) && (
                                        <p>
                                            Lokaler:
                                            {diff.rooms.added.length > 0 && <span className="text-success"> + {diff.rooms.added.join(', ')}</span>}
                                            {diff.rooms.removed.length > 0 && <span className="text-error"> − {diff.rooms.removed.join(', ')}</span>}
                                        </p>
                                    )}
                                    {diff.classes.added.length === 0 && diff.classes.removed.length === 0 &&
                                        diff.teachers.added.length === 0 && diff.teachers.removed.length === 0 &&
                                        diff.rooms.added.length === 0 && diff.rooms.removed.length === 0 &&
                                        diff.cellChanges.length === 0 && (
                                            <p className="text-base-content/50">Ingen ændringer fundet</p>
                                        )}
                                </div>
                            )}
                        </div>
                    )}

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
                                cellDiffs={cellDiffs}
                                onSetLesson={(day, time, lesson) => setLesson(currentKlasse, day, time, lesson)}
                                onMoveLesson={(from, to) => moveLesson(currentKlasse, from, to)}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
