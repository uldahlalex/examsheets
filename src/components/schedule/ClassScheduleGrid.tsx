import {useRef, useState} from "react";
import {breakSlot, splitTeachers, timeSlots, weekdayLabels, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";
import {getConflicts, getUnknownTeachers, type ConflictInfo} from "./scheduleConflicts.ts";
import type {CellDiff} from "./scheduleDiff.ts";
import {parseLesson} from "./scheduleImport.ts";

function formatLesson(lesson: Lesson): string {
    return `${lesson.teacher} ${lesson.subject}`.trim();
}

const diffColors = {added: 'bg-success/20', removed: 'bg-error/20', changed: 'bg-info/20'};

function CellContent({lesson}: { lesson: Lesson | undefined }) {
    if (!lesson) return <div className="h-6"/>;
    return (
        <div className="text-xs leading-tight">
            <div className="font-semibold">{lesson.teacher} {lesson.subject}</div>
            {lesson.room && <div className="text-base-content/50">{lesson.room}</div>}
        </div>
    );
}

function ScheduleCell({lesson, conflict, unknownTeachers, diff, teachers, onSave, onDragStartCell, onDropCell}: {
    lesson: Lesson | undefined;
    conflict: ConflictInfo;
    unknownTeachers: string[];
    diff: CellDiff | undefined;
    teachers: string[];
    onSave: (lesson: Lesson | undefined) => void;
    onDragStartCell: () => void;
    onDropCell: () => void;
}) {
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);

    const startEdit = () => {
        setText(lesson ? `${splitTeachers(lesson.teacher).join(' ')} ${lesson.subject} ${lesson.room}`.trim() : '');
        setEditing(true);
    };

    const commit = () => {
        setEditing(false);
        const parsed = parseLesson(text, teachers);
        if (!parsed.teacher && !parsed.subject) {
            onSave(undefined);
            return;
        }
        onSave(parsed);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setEditing(false);
    };

    if (editing) {
        return (
            <td className="p-1 align-top" style={{minWidth: 110}}>
                <input
                    autoFocus
                    className="input input-bordered input-xs w-full"
                    placeholder="fx jle sco a11"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={commit}
                />
            </td>
        );
    }

    const dragProps = {
        draggable: !!lesson,
        onDragStart: () => {
            setIsDragging(true);
            onDragStartCell();
        },
        onDragEnd: () => setIsDragging(false),
        onDragOver: (e: React.DragEvent) => e.preventDefault(),
        onDragEnter: () => setIsDragOver(true),
        onDragLeave: () => setIsDragOver(false),
        onDrop: () => {
            setIsDragOver(false);
            onDropCell();
        },
    };
    const dragClasses = `${isDragging ? 'opacity-40' : ''} ${isDragOver ? 'ring-2 ring-primary ring-inset' : ''}`;

    if (diff) {
        const displayLesson = diff.type === 'removed' ? diff.before : lesson;
        const diffTip = diff.type === 'added' ? 'Tilføjet siden sammenligning'
            : diff.type === 'removed' ? `Fjernet siden sammenligning: ${formatLesson(diff.before!)}`
            : `Ændret siden sammenligning: ${formatLesson(diff.before!)} → ${formatLesson(diff.after!)}`;

        return (
            <td className={`p-1 align-top cursor-pointer ${diffColors[diff.type]} ${dragClasses}`} onClick={startEdit} {...dragProps}>
                <div className="tooltip tooltip-right w-full" data-tip={diffTip}>
                    <CellContent lesson={displayLesson}/>
                </div>
            </td>
        );
    }

    const hasConflict = conflict.teacherConflicts.length > 0 || conflict.roomConflicts.length > 0;
    const hasUnknownTeacher = unknownTeachers.length > 0;
    const missingTeacher = !!lesson && splitTeachers(lesson.teacher).length === 0;
    if (!hasConflict && !hasUnknownTeacher && !missingTeacher) {
        return (
            <td className={`p-1 align-top cursor-pointer hover:bg-base-200 ${dragClasses}`} onClick={startEdit} {...dragProps}>
                <CellContent lesson={lesson}/>
            </td>
        );
    }

    const tip = [
        ...conflict.teacherConflicts.map(k => `Underviser optaget: ${k}`),
        ...conflict.roomConflicts.map(k => `Lokale optaget: ${k}`),
        ...unknownTeachers.map(t => `Ukendt underviser: ${t}`),
        ...(missingTeacher ? ['Ingen underviser'] : []),
    ].join('\n');

    return (
        <td className={`p-1 align-top cursor-pointer ${hasConflict ? 'bg-error/20' : 'bg-warning/20'} ${dragClasses}`} onClick={startEdit} {...dragProps}>
            <div className="tooltip tooltip-right w-full" data-tip={tip}>
                <CellContent lesson={lesson}/>
            </div>
        </td>
    );
}

export function ClassScheduleGrid({klasse, schedule, schedules, teachers, cellDiffs, onSetLesson, onMoveLesson}: {
    klasse: string;
    schedule: ClassSchedule | undefined;
    schedules: ClassSchedule[];
    teachers: string[];
    cellDiffs?: Map<string, CellDiff>;
    onSetLesson: (day: Weekday, time: TimeSlot, lesson: Lesson | undefined) => void;
    onMoveLesson: (from: { day: Weekday, time: TimeSlot }, to: { day: Weekday, time: TimeSlot }) => void;
}) {
    const dragSource = useRef<{ time: TimeSlot; day: Weekday } | null>(null);

    const handleDrop = (time: TimeSlot, day: Weekday) => {
        const source = dragSource.current;
        dragSource.current = null;
        if (!source) return;
        if (source.time === time && source.day === day) return;
        const targetLesson = schedule?.cells[time]?.[day];
        if (targetLesson && !window.confirm('Overskriv indhold i denne celle?')) return;
        onMoveLesson(source, {day, time});
    };

    return (
        <div className="overflow-x-auto">
            <table className="table table-xs border border-base-300">
                <thead>
                <tr className="bg-base-300">
                    <th style={{width: 70}}>{klasse}</th>
                    {weekdays.map(day => <th key={day}>{weekdayLabels[day]}</th>)}
                </tr>
                </thead>
                <tbody>
                {timeSlots.map(time => {
                    if (time === breakSlot) {
                        return (
                            <tr key={time} className="bg-base-300">
                                <td className="text-center text-xs font-semibold text-base-content/50">{time}</td>
                                <td colSpan={weekdays.length}
                                    className="text-center text-xs text-base-content/40">Pause
                                </td>
                            </tr>
                        );
                    }
                    return (
                        <tr key={time}>
                            <td className="text-center text-xs font-semibold align-top">{time}</td>
                            {weekdays.map(day => {
                                const lesson = schedule?.cells[time]?.[day];
                                const conflict = lesson
                                    ? getConflicts(schedules, klasse, day, time, lesson)
                                    : {teacherConflicts: [], roomConflicts: []};
                                const unknownTeachers = lesson ? getUnknownTeachers(lesson.teacher, teachers) : [];
                                const diff = cellDiffs?.get(`${time}|${day}`);
                                return (
                                    <ScheduleCell
                                        key={day}
                                        lesson={lesson}
                                        conflict={conflict}
                                        unknownTeachers={unknownTeachers}
                                        diff={diff}
                                        teachers={teachers}
                                        onSave={l => onSetLesson(day, time, l)}
                                        onDragStartCell={() => {
                                            dragSource.current = {time, day};
                                        }}
                                        onDropCell={() => handleDrop(time, day)}
                                    />
                                );
                            })}
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}
