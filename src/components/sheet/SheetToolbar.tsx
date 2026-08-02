import {columnHeaders, defaultColumnOrder} from "../../models/SheetsAtom.tsx";

interface SheetToolbarProps {
    onAddRow: () => void;
    showImport: boolean;
    setShowImport: (show: boolean) => void;
    showAttendees: boolean;
    setShowAttendees: (show: boolean) => void;
    showClasses: boolean;
    setShowClasses: (show: boolean) => void;
    showBlockedDates: boolean;
    setShowBlockedDates: (show: boolean) => void;
    showCalendar: boolean;
    setShowCalendar: (show: boolean) => void;
    showColumns: boolean;
    setShowColumns: (show: boolean) => void;
    showPersonView: boolean;
    setShowPersonView: (show: boolean) => void;
    attendeesCount: number;
    classesCount: number;
    blockedDatesCount: number;
    order: string;
    setOrder: (order: string) => void;
    groupBy: string;
    setGroupBy: (groupBy: string) => void;
    hiddenColumns: string[];
    setHiddenColumns: (cols: string[]) => void;
    onExportPdf: () => void;
}

export function SheetToolbar({
    onAddRow,
    showImport,
    setShowImport,
    showAttendees,
    setShowAttendees,
    showClasses,
    setShowClasses,
    showBlockedDates,
    setShowBlockedDates,
    showCalendar,
    setShowCalendar,
    showColumns,
    setShowColumns,
    attendeesCount,
    classesCount,
    blockedDatesCount,
    order,
    setOrder,
    groupBy,
    setGroupBy,
    hiddenColumns,
    setHiddenColumns,
    showPersonView,
    setShowPersonView,
    onExportPdf
}: SheetToolbarProps) {
    return (
        <div className="flex flex-wrap gap-2">
            <button
                className="btn btn-primary btn-sm"
                onClick={onAddRow}
            >
                + Ny eksamen
            </button>
            <button
                className="btn btn-sm btn-outline"
                onClick={() => setShowImport(!showImport)}
            >
                Importér fra regneark
            </button>
            <button
                className="btn btn-sm btn-outline"
                onClick={() => setShowAttendees(!showAttendees)}
            >
                Bedømmere ({attendeesCount})
            </button>
            <button
                className="btn btn-sm btn-outline"
                onClick={() => setShowClasses(!showClasses)}
            >
                Klasser ({classesCount})
            </button>
            <button
                className="btn btn-sm btn-outline"
                onClick={() => setShowBlockedDates(!showBlockedDates)}
            >
                Ikke tilladte dage ({blockedDatesCount})
            </button>
            <button
                className={`btn btn-sm ${showCalendar ? 'btn-active' : 'btn-outline'}`}
                onClick={() => setShowCalendar(!showCalendar)}
            >
                Kalender
            </button>
            <select
                className="select select-bordered select-sm"
                value={order}
                onChange={e => setOrder(e.target.value)}
            >
                <option value="">Manuel sortering</option>
                <option value="examName">Sortér efter navn</option>
                <option value="startDate">Sortér efter startdato</option>
            </select>
            <select
                className="select select-bordered select-sm"
                value={groupBy}
                onChange={e => setGroupBy(e.target.value)}
            >
                <option value="">Ingen gruppering</option>
                <option value="klasse">Gruppér efter klasse</option>
                <option value="examType">Gruppér efter eksamenstype</option>
                <option value="lokale">Gruppér efter lokale</option>
            </select>
            <button
                className={`btn btn-sm ${showPersonView ? 'btn-active' : 'btn-outline'}`}
                onClick={() => setShowPersonView(!showPersonView)}
            >
                Per person
            </button>
            <button
                className={`btn btn-sm ${showColumns ? 'btn-active' : 'btn-outline'}`}
                onClick={() => setShowColumns(!showColumns)}
            >
                Kolonner
            </button>
            <button className="btn btn-sm btn-outline" onClick={onExportPdf}>
                Eksportér PDF
            </button>
            {showColumns && (
                <div className="flex flex-wrap gap-2">
                    {defaultColumnOrder.map(col => (
                        <label key={col} className="flex items-center gap-1 text-xs cursor-pointer">
                            <input
                                type="checkbox"
                                className="checkbox checkbox-xs"
                                checked={!hiddenColumns.includes(col)}
                                onChange={e => {
                                    if (e.target.checked) {
                                        setHiddenColumns(hiddenColumns.filter(c => c !== col));
                                    } else {
                                        setHiddenColumns([...hiddenColumns, col]);
                                    }
                                }}
                            />
                            {columnHeaders[col]}
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
