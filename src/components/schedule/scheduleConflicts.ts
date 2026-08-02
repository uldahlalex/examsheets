import {splitTeachers} from "../../models/Schedule.tsx";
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
