export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export type Weekday = typeof weekdays[number];

export const weekdayLabels: Record<Weekday, string> = {
    Monday: 'Mandag',
    Tuesday: 'Tirsdag',
    Wednesday: 'Onsdag',
    Thursday: 'Torsdag',
    Friday: 'Fredag',
};

export const timeSlots = ['08:15', '09:00', '10:00', '10:45', '11:30', '12:00', '12:45', '13:45', '14:30'] as const;
export type TimeSlot = typeof timeSlots[number];

export const breakSlot: TimeSlot = '11:30';

export interface Lesson {
    teacher: string;
    subject: string;
    room: string;
}

export interface ClassSchedule {
    klasse: string;
    cells: Partial<Record<TimeSlot, Partial<Record<Weekday, Lesson>>>>;
}

export function splitTeachers(teacher: string): string[] {
    return teacher.split(',').map(t => t.trim()).filter(Boolean);
}
