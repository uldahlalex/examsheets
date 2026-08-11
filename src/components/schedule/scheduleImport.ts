import {timeSlots, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, Lesson, TimeSlot} from "../../models/Schedule.tsx";

export function parseLesson(text: string, knownTeachers: string[]): Lesson {
    const tokens = text.trim().split(/\s+/);

    if (tokens.length >= 3 && knownTeachers.includes(tokens[0]) && knownTeachers.includes(tokens[1])) {
        const rest = tokens.slice(2);
        const room = rest.length >= 2 ? rest[rest.length - 1] : '';
        const subject = room ? rest.slice(0, -1).join(' ') : rest.join(' ');
        return {teacher: `${tokens[0]},${tokens[1]}`, subject, room};
    }

    if (tokens.length >= 2 && knownTeachers.includes(tokens[0])) {
        const rest = tokens.slice(1);
        const room = rest.length >= 2 ? rest[rest.length - 1] : '';
        const subject = room ? rest.slice(0, -1).join(' ') : rest.join(' ');
        return {teacher: tokens[0], subject, room};
    }

    return {teacher: '', subject: text.trim(), room: ''};
}

export function parseScheduleImport(text: string, knownTeachers: string[]): ClassSchedule['cells'] {
    const cells: ClassSchedule['cells'] = {};
    for (const line of text.split('\n')) {
        const columns = line.split('\t');
        const time = columns[0]?.trim() as TimeSlot;
        if (!(timeSlots as readonly string[]).includes(time)) continue;
        for (let i = 0; i < weekdays.length; i++) {
            const cellText = columns[i + 1]?.trim();
            if (!cellText) continue;
            cells[time] = {...cells[time], [weekdays[i]]: parseLesson(cellText, knownTeachers)};
        }
    }
    return cells;
}
