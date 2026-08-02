import {breakSlot, splitTeachers, timeSlots, weekdayLabels, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, TimeSlot, Weekday} from "../../models/Schedule.tsx";

interface TeacherEntry {
    klasse: string;
    subject: string;
    room: string;
}

function entriesFor(schedules: ClassSchedule[], teacher: string, time: TimeSlot, day: Weekday): TeacherEntry[] {
    const entries: TeacherEntry[] = [];
    for (const s of schedules) {
        const lesson = s.cells[time]?.[day];
        if (lesson && splitTeachers(lesson.teacher).includes(teacher)) {
            entries.push({klasse: s.klasse, subject: lesson.subject, room: lesson.room});
        }
    }
    return entries;
}

function TeacherGrid({teacher, schedules}: { teacher: string; schedules: ClassSchedule[] }) {
    return (
        <table className="table table-xs border border-base-300">
            <thead>
            <tr className="bg-base-300">
                <th style={{width: 70}}>{teacher}</th>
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
                            const entries = entriesFor(schedules, teacher, time, day);
                            const conflict = entries.length > 1;
                            return (
                                <td key={day} className={`p-1 align-top ${conflict ? 'bg-error/20' : ''}`}>
                                    {entries.length === 0 ? (
                                        <div className="h-6"/>
                                    ) : (
                                        <div className="text-xs leading-tight space-y-1">
                                            {entries.map((e, i) => (
                                                <div key={i}>
                                                    <div className="font-semibold">{e.klasse} {e.subject}</div>
                                                    {e.room && <div className="text-base-content/50">{e.room}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </td>
                            );
                        })}
                    </tr>
                );
            })}
            </tbody>
        </table>
    );
}

export function TeacherSchedules({teachers, schedules}: { teachers: string[]; schedules: ClassSchedule[] }) {
    if (teachers.length === 0) {
        return <p className="text-sm text-base-content/50 text-center py-4">Ingen undervisere tilføjet endnu</p>;
    }
    return (
        <div className="grid gap-4 md:grid-cols-2">
            {teachers.map(teacher => (
                <div key={teacher} className="overflow-x-auto">
                    <TeacherGrid teacher={teacher} schedules={schedules}/>
                </div>
            ))}
        </div>
    );
}
