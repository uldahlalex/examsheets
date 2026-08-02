import {useState} from "react";
import {breakSlot, timeSlots, weekdayLabels, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";
import {getConflicts, getUnknownTeachers, type ConflictInfo} from "./scheduleConflicts.ts";

function CellContent({lesson}: { lesson: Lesson | undefined }) {
    if (!lesson) return <div className="h-6"/>;
    return (
        <div className="text-xs leading-tight">
            <div className="font-semibold">{lesson.teacher} {lesson.subject}</div>
            {lesson.room && <div className="text-base-content/50">{lesson.room}</div>}
        </div>
    );
}

function ScheduleCell({lesson, conflict, unknownTeachers, onSave}: {
    lesson: Lesson | undefined;
    conflict: ConflictInfo;
    unknownTeachers: string[];
    onSave: (lesson: Lesson | undefined) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [teacher, setTeacher] = useState(lesson?.teacher || '');
    const [subject, setSubject] = useState(lesson?.subject || '');
    const [room, setRoom] = useState(lesson?.room || '');

    const startEdit = () => {
        setTeacher(lesson?.teacher || '');
        setSubject(lesson?.subject || '');
        setRoom(lesson?.room || '');
        setEditing(true);
    };

    const commit = () => {
        setEditing(false);
        if (!teacher.trim() && !subject.trim()) {
            onSave(undefined);
            return;
        }
        onSave({teacher: teacher.trim(), subject: subject.trim(), room: room.trim()});
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setEditing(false);
    };

    if (editing) {
        return (
            <td className="p-1 align-top" style={{minWidth: 110}}>
                <div
                    className="flex flex-col gap-0.5"
                    onBlur={e => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) commit();
                    }}
                >
                    <input
                        autoFocus
                        list="teacher-options"
                        className="input input-bordered input-xs w-full"
                        placeholder="Underviser"
                        value={teacher}
                        onChange={e => setTeacher(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <input
                        className="input input-bordered input-xs w-full"
                        placeholder="Fag"
                        value={subject}
                        onChange={e => setSubject(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <input
                        list="room-options"
                        className="input input-bordered input-xs w-full"
                        placeholder="Lokale"
                        value={room}
                        onChange={e => setRoom(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                </div>
            </td>
        );
    }

    const hasConflict = conflict.teacherConflicts.length > 0 || conflict.roomConflicts.length > 0;
    const hasUnknownTeacher = unknownTeachers.length > 0;
    if (!hasConflict && !hasUnknownTeacher) {
        return (
            <td className="p-1 align-top cursor-pointer hover:bg-base-200" onClick={startEdit}>
                <CellContent lesson={lesson}/>
            </td>
        );
    }

    const tip = [
        ...conflict.teacherConflicts.map(k => `Underviser optaget: ${k}`),
        ...conflict.roomConflicts.map(k => `Lokale optaget: ${k}`),
        ...unknownTeachers.map(t => `Ukendt underviser: ${t}`),
    ].join('\n');

    return (
        <td className={`p-1 align-top cursor-pointer ${hasConflict ? 'bg-error/20' : 'bg-warning/20'}`} onClick={startEdit}>
            <div className="tooltip tooltip-right w-full" data-tip={tip}>
                <CellContent lesson={lesson}/>
            </div>
        </td>
    );
}

export function ClassScheduleGrid({klasse, schedule, schedules, teachers, rooms, onSetLesson}: {
    klasse: string;
    schedule: ClassSchedule | undefined;
    schedules: ClassSchedule[];
    teachers: string[];
    rooms: string[];
    onSetLesson: (day: Weekday, time: TimeSlot, lesson: Lesson | undefined) => void;
}) {
    return (
        <div className="overflow-x-auto">
            <datalist id="teacher-options">
                {teachers.map(t => <option key={t} value={t}/>)}
            </datalist>
            <datalist id="room-options">
                {rooms.map(r => <option key={r} value={r}/>)}
            </datalist>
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
                                return (
                                    <ScheduleCell
                                        key={day}
                                        lesson={lesson}
                                        conflict={conflict}
                                        unknownTeachers={unknownTeachers}
                                        onSave={l => onSetLesson(day, time, l)}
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
