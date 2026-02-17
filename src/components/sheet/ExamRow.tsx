import type {Row} from "../../models/Row.tsx";
import {format, parse} from "date-fns";
import {formatStr} from "../../models/FormatStr.tsx";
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
    const renderCell = (col: string) => {
        switch (col) {
            case 'examName':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.examName} onChange={e => onRowChange(row.uid, 'examName', e.target.value)} placeholder="Eksamensnavn"/>;
            case 'attendees':
                return <input type="text" className="input input-bordered input-sm w-full" value={row.attendees.join(', ')} onChange={e => onRowChange(row.uid, 'attendees', e.target.value.split(',').map(s => s.trim()))} placeholder="Adskil med komma"/>;
            case 'startDate':
                return <input type="datetime-local" className="input input-bordered input-sm w-full" value={toDatetimeLocal(row.startDate)} onChange={e => onRowChange(row.uid, 'startDate', fromDatetimeLocal(e.target.value))}/>;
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
