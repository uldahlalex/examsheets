import {timeSlots, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";
import type {Sheet} from "../../models/SheetsAtom.tsx";

export interface ListDiff {
    added: string[];
    removed: string[];
}

export interface CellDiff {
    klasse: string;
    day: Weekday;
    time: TimeSlot;
    type: 'added' | 'removed' | 'changed';
    before?: Lesson;
    after?: Lesson;
}

export interface SeasonDiff {
    classes: ListDiff;
    teachers: ListDiff;
    rooms: ListDiff;
    cellChanges: CellDiff[];
}

function diffList(before: string[], after: string[]): ListDiff {
    return {
        added: after.filter(x => !before.includes(x)),
        removed: before.filter(x => !after.includes(x)),
    };
}

function diffCells(before: ClassSchedule[], after: ClassSchedule[]): CellDiff[] {
    const diffs: CellDiff[] = [];
    const klasses = new Set([...before.map(s => s.klasse), ...after.map(s => s.klasse)]);
    for (const klasse of klasses) {
        const b = before.find(s => s.klasse === klasse);
        const a = after.find(s => s.klasse === klasse);
        for (const time of timeSlots) {
            for (const day of weekdays) {
                const bl = b?.cells[time]?.[day];
                const al = a?.cells[time]?.[day];
                if (!bl && !al) continue;
                if (bl && !al) {
                    diffs.push({klasse, day, time, type: 'removed', before: bl});
                } else if (!bl && al) {
                    diffs.push({klasse, day, time, type: 'added', after: al});
                } else if (bl && al && (bl.teacher !== al.teacher || bl.subject !== al.subject || bl.room !== al.room)) {
                    diffs.push({klasse, day, time, type: 'changed', before: bl, after: al});
                }
            }
        }
    }
    return diffs;
}

export function diffSeasons(baseline: Sheet, current: Sheet): SeasonDiff {
    return {
        classes: diffList(baseline.classes || [], current.classes || []),
        teachers: diffList(baseline.assessors || [], current.assessors || []),
        rooms: diffList(baseline.rooms || [], current.rooms || []),
        cellChanges: diffCells(baseline.schedules || [], current.schedules || []),
    };
}
