import {useState} from "react";
import type {Row} from "../../models/Row.tsx";
import {format, parse, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay} from "date-fns";
import {formatStr} from "../../models/FormatStr.tsx";
import {da} from "date-fns/locale";
import ValidationErrors from "./ValidationErrors.tsx";

const toDatetimeLocal = (dateStr: string): string => {
    try {
        const parsed = parse(dateStr, formatStr, new Date());
        return format(parsed, "yyyy-MM-dd'T'HH:mm");
    } catch {
        return dateStr;
    }
};

const fromDatetimeLocal = (datetimeLocal: string): string => {
    try {
        const parsed = parse(datetimeLocal, "yyyy-MM-dd'T'HH:mm", new Date());
        return format(parsed, formatStr);
    } catch {
        return datetimeLocal;
    }
};

interface ExamRowProps {
    row: Row;
    rows: Row[];
    attendees: string[];
    classes: string[];
    blockedDates: { date: string; reason: string }[];
    columnOrder: string[];
    columnWidths: Record<string, number>;
    onRowChange: (uid: string, field: keyof Row, value: string | string[] | number | boolean | undefined) => void;
    onDragStart: () => void;
    onDragOver: (e: React.DragEvent) => void;
    onDrop: () => void;
    onCopy: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
}

function MiniAvailability({row, rows, blockedDates}: {row: Row, rows: Row[], blockedDates: {date: string; reason: string}[]}) {
    const startDate = parse(row.startDate, formatStr, new Date());
    const [month, setMonth] = useState(() => isNaN(startDate.getTime()) ? new Date() : startOfMonth(startDate));

    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const calStart = startOfWeek(monthStart, {weekStartsOn: 1});
    const calEnd = endOfWeek(monthEnd, {weekStartsOn: 1});
    const days: Date[] = [];
    let d = calStart;
    while (d <= calEnd) { days.push(d); d = addDays(d, 1); }

    const otherExams = rows.filter(r => r.uid !== row.uid && r.attendees.some(a => row.attendees.includes(a)));

    const getBusyForDay = (day: Date) => {
        const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
        return otherExams.filter(r => {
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
        <div className="mt-1 border rounded p-1 bg-base-100" style={{width: 260}}>
            <div className="flex items-center justify-between mb-1">
                <button className="btn btn-xs btn-ghost" onClick={() => setMonth(subMonths(month, 1))}>&larr;</button>
                <span className="text-xs font-bold">{format(month, 'MMM yyyy', {locale: da})}</span>
                <button className="btn btn-xs btn-ghost" onClick={() => setMonth(addMonths(month, 1))}>&rarr;</button>
            </div>
            <div className="grid grid-cols-7 gap-px text-center">
                {['M','T','O','T','F','L','S'].map((wd, i) => <div key={i} className="text-[9px] font-bold">{wd}</div>)}
                {days.map(day => {
                    const busy = getBusyForDay(day);
                    const blocked = getBlockedForDay(day);
                    const inMonth = isSameMonth(day, month);
                    const isToday = isSameDay(day, new Date());
                    const hasBusy = busy.length > 0 || blocked.length > 0;
                    const titles = [
                        ...busy.map(r => `${r.examName || 'Unavngivet'} (${r.attendees.filter(a => row.attendees.includes(a)).join(', ')})`),
                        ...blocked.map(b => `Blokeret: ${b.reason}`)
                    ];
                    return (
                        <div
                            key={day.toISOString()}
                            className={`text-[10px] leading-5 rounded ${!inMonth ? 'opacity-20' : ''} ${isToday ? 'ring-1 ring-primary' : ''} ${hasBusy ? 'bg-error/20 text-error font-bold' : ''}`}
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

export function ExamRow({
    row,
    rows,
    attendees,
    classes,
    blockedDates,
    columnOrder,
    columnWidths,
    onRowChange,
    onDragStart,
    onDragOver,
    onDrop,
    onCopy,
    onDuplicate,
    onDelete
}: ExamRowProps) {
    const [showAvail, setShowAvail] = useState(false);

    const renderCell = (col: string) => {
        switch (col) {
            case 'examName':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.examName} onChange={e => onRowChange(row.uid, 'examName', e.target.value)} placeholder="Eksamensnavn"/>;
            case 'attendees':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.attendees.join(', ')} onChange={e => onRowChange(row.uid, 'attendees', e.target.value.split(',').map(s => s.trim()))} placeholder="Adskil med komma"/>;
            case 'startDate':
                return (
                    <div>
                        <div className="flex gap-1">
                            <input type="datetime-local" className="input input-bordered input-sm flex-1" value={toDatetimeLocal(row.startDate)} onChange={e => onRowChange(row.uid, 'startDate', fromDatetimeLocal(e.target.value))}/>
                            <button className={`btn btn-xs ${showAvail ? 'btn-active' : 'btn-ghost'}`} onClick={() => setShowAvail(!showAvail)} title="Vis tilgængelighed">?</button>
                        </div>
                        {showAvail && <MiniAvailability row={row} rows={rows} blockedDates={blockedDates}/>}
                    </div>
                );
            case 'endDate':
                return <input type="datetime-local" className="input input-bordered input-sm w-full" value={toDatetimeLocal(row.endDate)} onChange={e => onRowChange(row.uid, 'endDate', fromDatetimeLocal(e.target.value))}/>;
            case 'wiseflowDeadline':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.wiseflowDeadline || ''} onChange={e => onRowChange(row.uid, 'wiseflowDeadline', e.target.value)} placeholder="f.eks. starten af januar"/>;
            case 'klasse':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.klasse || ''} onChange={e => onRowChange(row.uid, 'klasse', e.target.value)} placeholder="Klasse"/>;
            case 'ects':
                return <input type="number" className="input input-bordered input-sm w-full" value={row.ects || ''} onChange={e => onRowChange(row.uid, 'ects', e.target.value ? Number(e.target.value) : undefined)} placeholder="ECTS"/>;
            case 'examType':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.examType || ''} onChange={e => onRowChange(row.uid, 'examType', e.target.value)} placeholder="Mdt/skr/projekt"/>;
            case 'groupSubmission':
                return <input type="checkbox" className="checkbox checkbox-sm" checked={row.groupSubmission || false} onChange={e => onRowChange(row.uid, 'groupSubmission', e.target.checked)}/>;
            case 'eksternCensur':
                return <input type="checkbox" className="checkbox checkbox-sm" checked={row.eksternCensur || false} onChange={e => onRowChange(row.uid, 'eksternCensur', e.target.checked)}/>;
            case 'tilsyn':
                return <input type="checkbox" className="checkbox checkbox-sm" checked={row.tilsyn || false} onChange={e => onRowChange(row.uid, 'tilsyn', e.target.checked)}/>;
            case 'materialeUpload':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.materialeUpload || ''} onChange={e => onRowChange(row.uid, 'materialeUpload', e.target.value)} placeholder="Materiale"/>;
            case 'lokale':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.lokale || ''} onChange={e => onRowChange(row.uid, 'lokale', e.target.value)} placeholder="Lokale"/>;
            case 'forplejning':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.forplejning || ''} onChange={e => onRowChange(row.uid, 'forplejning', e.target.value)} placeholder="Forplejning"/>;
        }
    };

    return (
        <tr className="hover:bg-base-200" draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}>
            <td>
                {ValidationErrors(row, rows, attendees, classes, blockedDates)}
            </td>
            <td>
                <div className="flex gap-1 flex-wrap">
                    <span className="btn btn-square btn-xs btn-ghost cursor-grab" title="Træk for at flytte">☰</span>
                    <button className="btn btn-square btn-xs btn-info" onClick={onCopy} title="Kopiér til kontor">📋</button>
                    <button className="btn btn-square btn-xs btn-ghost" onClick={onDuplicate} title="Dupliker">+</button>
                    <button className="btn btn-square btn-xs btn-error" onClick={onDelete} title="Slet">×</button>
                </div>
            </td>
            {columnOrder.map(col => (
                <td key={col} style={columnWidths[col] ? {width: columnWidths[col], minWidth: columnWidths[col]} : undefined}>
                    {renderCell(col)}
                </td>
            ))}
        </tr>
    );
}
