import {splitTeachers, timeSlots, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";

export interface ConflictInfo {
    teacherConflicts: string[];
    roomConflicts: string[];
}

export function getConflicts(schedules: ClassSchedule[], klasse: string, day: Weekday, time: TimeSlot, lesson: Lesson): ConflictInfo {
    const teacherConflicts: string[] = [];
    const roomConflicts: string[] = [];
    const lessonTeachers = splitTeachers(lesson.teacher);

    for (const other of schedules) {
        if (other.klasse === klasse) continue;
        const otherLesson = other.cells[time]?.[day];
        if (!otherLesson) continue;
        const otherTeachers = splitTeachers(otherLesson.teacher);
        if (lessonTeachers.some(t => otherTeachers.includes(t))) {
            teacherConflicts.push(other.klasse);
        }
        if (lesson.room && otherLesson.room === lesson.room) {
            roomConflicts.push(other.klasse);
        }
    }

    return {teacherConflicts, roomConflicts};
}

export function getUnknownTeachers(teacher: string, knownTeachers: string[]): string[] {
    return splitTeachers(teacher).filter(t => !knownTeachers.includes(t));
}

export interface Violation {
    klasse: string;
    day: Weekday;
    time: TimeSlot;
    severity: 'error' | 'warning';
    message: string;
}

export function listViolations(schedules: ClassSchedule[], knownTeachers: string[]): Violation[] {
    const violations: Violation[] = [];
    for (const schedule of schedules) {
        for (const day of weekdays) {
            for (const time of timeSlots) {
                const lesson = schedule.cells[time]?.[day];
                if (!lesson) continue;
                const klasse = schedule.klasse;
                const conflict = getConflicts(schedules, klasse, day, time, lesson);
                for (const other of conflict.teacherConflicts) {
                    violations.push({klasse, day, time, severity: 'error', message: `Underviser optaget i ${other}`});
                }
                for (const other of conflict.roomConflicts) {
                    violations.push({klasse, day, time, severity: 'error', message: `Lokale ${lesson.room} optaget i ${other}`});
                }
                for (const teacher of getUnknownTeachers(lesson.teacher, knownTeachers)) {
                    violations.push({klasse, day, time, severity: 'warning', message: `Ukendt underviser: ${teacher}`});
                }
                if (splitTeachers(lesson.teacher).length === 0) {
                    violations.push({klasse, day, time, severity: 'warning', message: 'Ingen underviser'});
                }
            }
        }
    }
    return violations;
}
