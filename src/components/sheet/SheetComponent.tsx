import {format, parse, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay} from "date-fns";
import {da} from "date-fns/locale";
import {formatStr} from "../../models/FormatStr.tsx";
import {columnHeaders} from "../../models/SheetsAtom.tsx";
import {AllAttendees} from "./AllAttendees.tsx";
import {AllClasses} from "./AllClasses.tsx";
import {Fragment, useRef, useState} from "react";
import {useSheet} from "./useSheet.ts";
import {Link, useParams} from "react-router";
import type {Row} from "../../models/Row.tsx";
import type {SheetParams} from "../../models/SheetParams.tsx";
import {SheetToolbar} from "./SheetToolbar.tsx";
import {ExamRow} from "./ExamRow.tsx";
import {exportExamPlanToPdf} from "./examExport.ts";
import {CalendarView} from "./CalendarView.tsx";

const parseImportedDate = (dateStr: string): string => {
    const formats = [
        "dd/MM/yyyy HH:mm:ss",
        "yyyy-MM-dd HH:mm:ss",
        "yyyy/MM/dd HH:mm:ss",
        "MM/dd/yyyy HH:mm:ss",
        "dd-MM-yyyy HH:mm:ss",
        "yyyy-MM-dd HH:mm",
        "yyyy/MM/dd HH:mm",
        "dd/MM/yyyy HH:mm",
        "dd-MM-yyyy HH:mm",
        "MM/dd/yyyy HH:mm",
        "yyyy-MM-dd'T'HH:mm:ss",
        "yyyy-MM-dd'T'HH:mm",
        "yyyy-MM-dd",
        "yyyy/MM/dd",
        "dd/MM/yyyy",
        "dd-MM-yyyy",
        "MM/dd/yyyy"
    ];

    for (const fmt of formats) {
        try {
            const parsed = parse(dateStr.trim(), fmt, new Date());
            if (!isNaN(parsed.getTime())) {
                return format(parsed, formatStr);
            }
        } catch {
            continue;
        }
    }
    return format(new Date(), formatStr);
};

function PersonCalendar({exams, blockedDates}: {exams: Row[], blockedDates: {date: string; reason: string}[]}) {
    const earliest = exams.reduce((min, r) => {
        const d = parse(r.startDate, formatStr, new Date());
        return d < min ? d : min;
    }, new Date());
    const [month, setMonth] = useState(() => startOfMonth(earliest));

    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const calStart = startOfWeek(monthStart, {weekStartsOn: 1});
    const calEnd = endOfWeek(monthEnd, {weekStartsOn: 1});
    const days: Date[] = [];
    let d = calStart;
    while (d <= calEnd) { days.push(d); d = addDays(d, 1); }

    const getExamsForDay = (day: Date) => {
        const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
        return exams.filter(r => {
            const s = parse(r.startDate, formatStr, new Date());
            const e = parse(r.endDate, formatStr, new Date());
            const sDay = new Date(s.getFullYear(), s.getMonth(), s.getDate());
            const eDay = new Date(e.getFullYear(), e.getMonth(), e.getDate());
            return dayStart >= sDay && dayStart <= eDay;
        });
    };

    const getBlockedForDay = (day: Date) =>
        blockedDates.filter(bd => {
            const [y, m, dd] = bd.date.split('-').map(Number);
            return day.getFullYear() === y && day.getMonth() === m - 1 && day.getDate() === dd;
        });

    return (
        <div className="mt-2 border rounded p-1 bg-base-200" style={{width: 240}}>
            <div className="flex items-center justify-between mb-1">
                <button className="btn btn-xs btn-ghost" onClick={() => setMonth(subMonths(month, 1))}>&larr;</button>
                <span className="text-xs font-bold">{format(month, 'MMM yyyy', {locale: da})}</span>
                <button className="btn btn-xs btn-ghost" onClick={() => setMonth(addMonths(month, 1))}>&rarr;</button>
            </div>
            <div className="grid grid-cols-7 gap-px text-center">
                {['M','T','O','T','F','L','S'].map((wd, i) => <div key={i} className="text-[9px] font-bold">{wd}</div>)}
                {days.map(day => {
                    const busy = getExamsForDay(day);
                    const blocked = getBlockedForDay(day);
                    const inMonth = isSameMonth(day, month);
                    const isToday = isSameDay(day, new Date());
                    const titles = [
                        ...busy.map(r => r.examName || '(unavngivet)'),
                        ...blocked.map(b => `Blokeret: ${b.reason}`)
                    ];
                    return (
                        <div
                            key={day.toISOString()}
                            className={`text-[10px] leading-5 rounded ${!inMonth ? 'opacity-20' : ''} ${isToday ? 'ring-1 ring-primary' : ''} ${blocked.length > 0 ? 'bg-error/20 text-error font-bold' : busy.length > 0 ? 'bg-info/20 text-info font-bold' : ''}`}
                            title={titles.length ? titles.join('\n') : undefined}
                        >
                            {day.getDate()}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function SheetComponent() {
    const params = useParams<SheetParams>();
    const {rows, setRows, attendees, setAttendees, classes, setClasses, blockedDates, setBlockedDates, order, setOrder, groupBy, setGroupBy, columnOrder, setColumnOrder, columnWidths, setColumnWidths, hiddenColumns, setHiddenColumns, notes, setNotes} = useSheet(params.sheetId!);
    const dragCol = useRef<string | null>(null);
    const dragRow = useRef<string | null>(null);
    const resizeCol = useRef<{col: string, startX: number, startW: number} | null>(null);
    const [showAttendees, setShowAttendees] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [importText, setImportText] = useState('');
    const [showImportAttendees, setShowImportAttendees] = useState(false);
    const [importAttendeesText, setImportAttendeesText] = useState('');
    const [showImportClasses, setShowImportClasses] = useState(false);
    const [showBlockedDates, setShowBlockedDates] = useState(false);
    const [showCalendar, setShowCalendar] = useState(false);
    const [showColumns, setShowColumns] = useState(false);
    const [showPersonView, setShowPersonView] = useState(false);
    const visibleColumns = columnOrder.filter(c => !hiddenColumns.includes(c));
    const [newBlockedDate, setNewBlockedDate] = useState('');
    const [newBlockedReason, setNewBlockedReason] = useState('');

    const orderedRows: Row[] = [...rows].sort((a: Row, b: Row): number => {
        if (order === 'examName') {
            return a.examName.localeCompare(b.examName);
        }
        if (order === 'startDate') {
            return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        }
        return 0;
    });

    const handleRowChange = (uid: string, field: keyof Row, value: string | string[] | number | boolean | undefined) => {
        const duplicate = [...rows];
        const existing = duplicate.find(r => r.uid === uid)!;
        (existing[field] as typeof value) = value;
        setRows(duplicate);
    };

    const handleRowDrop = (targetUid: string) => {
        if (!dragRow.current || dragRow.current === targetUid) return;
        const currentList = order ? [...orderedRows] : [...rows];
        const fromIdx = currentList.findIndex(r => r.uid === dragRow.current);
        const toIdx = currentList.findIndex(r => r.uid === targetUid);
        const [moved] = currentList.splice(fromIdx, 1);
        currentList.splice(toIdx, 0, moved);
        setRows(currentList);
        setOrder('');
        dragRow.current = null;
    };

    const copyRowAsTable = async (row: Row) => {
        const dateInterval = `${row.startDate} - ${row.endDate}`;

        const tableData = [
            ['Fag/eksamen:', row.examName || ''],
            ['Antal ects point:', row.ects?.toString() || ''],
            ['Dato for eksamen:', dateInterval],
            ['Mdt/skr/projekt/:', row.examType || ''],
            ['Gruppeaflevering:', row.groupSubmission ? 'Ja' : 'Nej'],
            ['Dato og tidspunkt for aflevering af projekt:', row.wiseflowDeadline || ''],
            ['Ekstern censor:', row.eksternCensur ? 'Ja' : 'Nej'],
            ['Eksaminator/bedømmere:', row.attendees.join(', ')],
            ['Tilsyn (ja/nej - antal):', row.tilsyn ? 'Ja' : 'Nej'],
            ['Materiale til upload: opgave, oplæg, eksamensregler etc:', row.materialeUpload || ''],
            ['Lokale for eksamen', row.lokale || ''],
            ['Skal der bestilles forplejning:', row.forplejning || '']
        ];

        const textContent = tableData.map(([label, value]) => `${label}\t${value}`).join('\n');

        try {
            await navigator.clipboard.writeText(textContent);
            alert('Kopieret til udklipsholder!');
        } catch (err) {
            alert('Kunne ikke kopiere til udklipsholder');
        }
    };

    const handleImport = () => {
        const lines = importText.split('\n').filter(line => line.trim());
        const newRows: Row[] = lines
            .map(line => {
                const columns = line.split('\t');
                if (columns.length < 4) {
                    return null;
                }
                const [
                    examName,
                    participantsStr,
                    startDate,
                    endDate,
                    wiseflowDeadline,
                    klasse,
                    ectsStr,
                    examType,
                    groupSubmissionStr,
                    eksternCensurStr,
                    tilsynStr,
                    materialeUpload,
                    lokale,
                    forplejning
                ] = columns;
                const participants = participantsStr.split(',').map(p => p.trim()).filter(p => p);

                const row: Row = {
                    uid: crypto.randomUUID(),
                    examName: examName.trim(),
                    attendees: participants,
                    startDate: parseImportedDate(startDate),
                    endDate: parseImportedDate(endDate),
                    wiseflowDeadline: wiseflowDeadline?.trim() || '',
                    klasse: klasse?.trim() || '',
                    ects: ectsStr ? Number(ectsStr.trim()) : undefined,
                    examType: examType?.trim() || '',
                    groupSubmission: groupSubmissionStr?.toLowerCase().trim() === 'true' || groupSubmissionStr?.toLowerCase().trim() === 'ja',
                    eksternCensur: eksternCensurStr?.toLowerCase().trim() === 'true' || eksternCensurStr?.toLowerCase().trim() === 'ja',
                    tilsyn: tilsynStr?.toLowerCase().trim() === 'true' || tilsynStr?.toLowerCase().trim() === 'ja',
                    materialeUpload: materialeUpload?.trim() || '',
                    lokale: lokale?.trim() || '',
                    forplejning: forplejning?.trim() || ''
                };
                return row;
            })
            .filter((row): row is Row => row !== null);

        setRows([...rows, ...newRows]);
        setImportText('');
        setShowImport(false);
    };

    const handleImportAttendees = () => {
        const lines = importAttendeesText.split('\n')
            .map(line => line.trim())
            .filter(line => line && !attendees.includes(line));

        setAttendees([...attendees, ...lines]);
        setImportAttendeesText('');
        setShowImportAttendees(false);
    };

    const addNewRow = () => {
        setRows([...rows, {
            uid: crypto.randomUUID(),
            startDate: format(new Date(), formatStr),
            examName: '',
            endDate: format(new Date(), formatStr),
            attendees: [],
            wiseflowDeadline: '',
            klasse: '',
            ects: undefined,
            examType: '',
            groupSubmission: false,
            eksternCensur: false,
            tilsyn: false,
            materialeUpload: '',
            lokale: '',
            forplejning: '',
        }]);
    };

    const colCount = visibleColumns.length + 2;

    const handleResizeStart = (col: string, e: React.MouseEvent) => {
        e.preventDefault();
        const th = (e.target as HTMLElement).parentElement!;
        resizeCol.current = {col, startX: e.clientX, startW: th.offsetWidth};
        const onMove = (ev: MouseEvent) => {
            if (!resizeCol.current) return;
            const newW = Math.max(50, resizeCol.current.startW + ev.clientX - resizeCol.current.startX);
            setColumnWidths({...columnWidths, [resizeCol.current.col]: newW});
        };
        const onUp = () => {
            resizeCol.current = null;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    };

    const renderExamRow = (row: Row) => (
        <ExamRow
            key={row.uid}
            row={row}
            rows={rows}
            attendees={attendees}
            classes={classes}
            blockedDates={blockedDates}
            columnOrder={visibleColumns}
            columnWidths={columnWidths}
            onRowChange={handleRowChange}
            onDragStart={() => { dragRow.current = row.uid; }}
            onDragOver={e => e.preventDefault()}
            onDrop={() => handleRowDrop(row.uid)}
            onCopy={() => copyRowAsTable(row)}
            onDuplicate={() => setRows([...rows, {...row, uid: crypto.randomUUID()}])}
            onDelete={() => {
                if (confirm('Slet denne eksamen?')) {
                    setRows(rows.filter(r => r.uid !== row.uid));
                }
            }}
        />
    );

    return (
        <div className="min-h-screen bg-base-200">
            <div className="container mx-auto p-6 max-w-screen-2xl">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{params.sheetId}</h1>
                        <p className="text-sm text-base-content/70">{rows.length} eksamen{rows.length !== 1 ? 'er' : ''}</p>
                    </div>
                    <div className="flex gap-2">
                        <Link className="btn btn-ghost btn-sm" to={`/${params.sheetId}/skema`}>
                            → Skemaplanlægning
                        </Link>
                        <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => window.history.back()}
                        >
                            ← Tilbage
                        </button>
                    </div>
                </div>

                <div className="bg-base-100 rounded-lg shadow-xl p-4 mb-4">
                    <h3 className="font-semibold mb-2">Noter</h3>
                    <textarea
                        className="textarea textarea-bordered w-full h-24"
                        placeholder="Egne noter til planlægningen af denne sæson..."
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                    />
                </div>

                <div className="bg-base-100 rounded-lg shadow-xl p-4 mb-4">
                    <SheetToolbar
                        onAddRow={addNewRow}
                        showImport={showImport}
                        setShowImport={setShowImport}
                        showAttendees={showAttendees}
                        setShowAttendees={setShowAttendees}
                        showClasses={showImportClasses}
                        setShowClasses={setShowImportClasses}
                        showBlockedDates={showBlockedDates}
                        setShowBlockedDates={setShowBlockedDates}
                        showCalendar={showCalendar}
                        setShowCalendar={setShowCalendar}
                        showColumns={showColumns}
                        setShowColumns={setShowColumns}
                        showPersonView={showPersonView}
                        setShowPersonView={setShowPersonView}
                        attendeesCount={attendees.length}
                        classesCount={classes.length}
                        blockedDatesCount={blockedDates.length}
                        order={order}
                        setOrder={setOrder}
                        groupBy={groupBy}
                        setGroupBy={setGroupBy}
                        hiddenColumns={hiddenColumns}
                        setHiddenColumns={setHiddenColumns}
                        onExportPdf={() => exportExamPlanToPdf(params.sheetId!, rows, attendees)}
                    />

                    {showImport && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Importér eksamener fra regneark</h3>
                            <p className="text-sm text-base-content/70 mb-3">
                                Kopier kolonner fra regneark og indsæt herunder. Kolonner: Eksamensnavn, Bedømmere,
                                Starttid, Sluttid, Wiseflow afleveringsdato, Klasse, ECTS, Mdt/skr/projekt, Group submission, Ekstern
                                censur, Tilsyn, Materiale til upload, Lokale til eksamen, Bestilles forplejning (alle
                                efter de første 4 er valgfrie)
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
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-semibold">Administrer bedømmere</h3>
                                <button
                                    className="btn btn-sm btn-outline"
                                    onClick={() => setShowImportAttendees(!showImportAttendees)}
                                >
                                    Importér bedømmere
                                </button>
                            </div>
                            {showImportAttendees && (
                                <div className="mb-4 p-3 bg-base-300 rounded-lg">
                                    <p className="text-sm text-base-content/70 mb-2">
                                        Kopier bedømmere fra regneark (én per linje) og indsæt herunder:
                                    </p>
                                    <textarea
                                        className="textarea textarea-bordered w-full h-32 font-mono text-xs"
                                        placeholder="aup&#10;rpe&#10;fha&#10;..."
                                        value={importAttendeesText}
                                        onChange={e => setImportAttendeesText(e.target.value)}
                                    />
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            className="btn btn-primary btn-sm"
                                            onClick={handleImportAttendees}
                                            disabled={!importAttendeesText.trim()}
                                        >
                                            Importér
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => {
                                                setImportAttendeesText('');
                                                setShowImportAttendees(false);
                                            }}
                                        >
                                            Annuller
                                        </button>
                                    </div>
                                </div>
                            )}
                            <AllAttendees sheet={params.sheetId!}/>
                        </div>
                    )}

                    {showImportClasses && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Administrer klasser</h3>
                            <AllClasses sheet={params.sheetId!}/>
                        </div>
                    )}

                    {showBlockedDates && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Ikke tilladte dage</h3>
                            <div className="flex gap-2 mb-3">
                                <input
                                    type="date"
                                    className="input input-bordered input-sm"
                                    value={newBlockedDate}
                                    onChange={e => setNewBlockedDate(e.target.value)}
                                />
                                <input
                                    type="text"
                                    className="input input-bordered input-sm flex-1"
                                    placeholder="Årsag"
                                    value={newBlockedReason}
                                    onChange={e => setNewBlockedReason(e.target.value)}
                                />
                                <button
                                    className="btn btn-primary btn-sm"
                                    disabled={!newBlockedDate || !newBlockedReason}
                                    onClick={() => {
                                        setBlockedDates([...blockedDates, { date: newBlockedDate, reason: newBlockedReason }]);
                                        setNewBlockedDate('');
                                        setNewBlockedReason('');
                                    }}
                                >
                                    Tilføj
                                </button>
                            </div>
                            {blockedDates.map((bd, i) => (
                                <div key={i} className="flex items-center gap-2 mb-1">
                                    <span>{bd.date} — {bd.reason}</span>
                                    <button
                                        className="btn btn-xs btn-error"
                                        onClick={() => setBlockedDates(blockedDates.filter((_, j) => j !== i))}
                                    >
                                        Slet
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {showCalendar && <CalendarView rows={rows} blockedDates={blockedDates}/>}

                    {showPersonView && (
                        <div className="mt-4 p-4 bg-base-200 rounded-lg">
                            <h3 className="font-semibold mb-3">Eksamener per person</h3>
                            {attendees.length === 0 ? (
                                <p className="text-sm text-base-content/50">Ingen bedømmere tilføjet endnu</p>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {attendees.map(person => {
                                        const personExams = rows
                                            .filter(r => r.attendees.includes(person))
                                            .sort((a, b) => a.startDate.localeCompare(b.startDate));
                                        return (
                                            <div key={person} className="bg-base-100 rounded p-3">
                                                <h4 className="font-bold mb-2">{person} ({personExams.length})</h4>
                                                {personExams.length === 0 ? (
                                                    <p className="text-xs text-base-content/50">Ingen eksamener</p>
                                                ) : (
                                                    <>
                                                        <ul className="text-xs space-y-1">
                                                            {personExams.map(r => (
                                                                <li key={r.uid}>
                                                                    <span className="font-semibold">{r.examName || '(unavngivet)'}</span>
                                                                    {' — '}{r.startDate} → {r.endDate}
                                                                    {r.klasse && <span className="text-base-content/50"> [{r.klasse}]</span>}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                        <PersonCalendar exams={personExams} blockedDates={[]}/>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-base-100 rounded-lg shadow-xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="table table-pin-rows table-xs" style={{tableLayout: 'auto', width: 'max-content', minWidth: '100%'}}>
                            <thead>
                            <tr className="bg-base-300">
                                <th style={{width: '60px'}}>Status</th>
                                <th style={{width: '140px'}}>Handlinger</th>
                                {visibleColumns.map(col => (
                                    <th
                                        key={col}
                                        draggable
                                        onDragStart={() => { dragCol.current = col; }}
                                        onDragOver={e => e.preventDefault()}
                                        onDrop={() => {
                                            if (!dragCol.current || dragCol.current === col) return;
                                            const from = columnOrder.indexOf(dragCol.current);
                                            const to = columnOrder.indexOf(col);
                                            const next = [...columnOrder];
                                            next.splice(from, 1);
                                            next.splice(to, 0, dragCol.current);
                                            setColumnOrder(next);
                                            dragCol.current = null;
                                        }}
                                        style={{
                                            position: 'relative',
                                            cursor: 'grab',
                                            whiteSpace: 'nowrap',
                                            ...(columnWidths[col] ? {width: columnWidths[col], minWidth: columnWidths[col]} : {}),
                                        }}
                                    >
                                        {columnHeaders[col]}
                                        <div
                                            onMouseDown={e => handleResizeStart(col, e)}
                                            style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 5, cursor: 'col-resize'}}
                                        />
                                    </th>
                                ))}
                            </tr>
                            </thead>
                            <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={colCount} className="text-center py-12">
                                        <p className="text-base-content/50">Ingen eksamener endnu</p>
                                        <button
                                            className="btn btn-primary btn-sm mt-4"
                                            onClick={addNewRow}
                                        >
                                            Tilføj den første eksamen
                                        </button>
                                    </td>
                                </tr>
                            ) : groupBy ? (
                                (() => {
                                    const groups = orderedRows.reduce<Record<string, Row[]>>((acc, row) => {
                                        const key = (row[groupBy as keyof Row] as string) || '(ingen)';
                                        (acc[key] ||= []).push(row);
                                        return acc;
                                    }, {});
                                    const elements: React.ReactNode[] = [];
                                    for (const [group, groupRows] of Object.entries(groups)) {
                                        elements.push(
                                            <tr key={`group-${group}`} className="bg-base-300">
                                                <td colSpan={colCount} className="font-bold py-2">
                                                    {group} ({groupRows.length})
                                                </td>
                                            </tr>
                                        );
                                        for (const row of groupRows) elements.push(renderExamRow(row));
                                    }
                                    return elements;
                                })()
                            ) : (
                                orderedRows.map(row => renderExamRow(row))
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
