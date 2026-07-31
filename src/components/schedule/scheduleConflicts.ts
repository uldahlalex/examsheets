import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";

export interface ConflictInfo {
    teacherConflicts: string[];
    roomConflicts: string[];
}

export function getConflicts(schedules: ClassSchedule[], klasse: string, day: Weekday, time: TimeSlot, lesson: Lesson): ConflictInfo {
    const teacherConflicts: string[] = [];
    const roomConflicts: string[] = [];

    for (const other of schedules) {
        if (other.klasse === klasse) continue;
        const otherLesson = other.cells[time]?.[day];
        if (!otherLesson) continue;
        if (lesson.teacher && otherLesson.teacher === lesson.teacher) {
            teacherConflicts.push(other.klasse);
        }
        if (lesson.room && otherLesson.room === lesson.room) {
            roomConflicts.push(other.klasse);
        }
    }

    return {teacherConflicts, roomConflicts};
}
