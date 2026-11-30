import {atom} from "jotai";
import type {Row} from "./Row.tsx";
import type {ClassSchedule} from "./Schedule.tsx";


export interface Sheet {
    rows: Row[]
    name: string
    assessors: string[]
    classes: string[]
    blockedDates: { date: string; reason: string }[]
    order: string
    groupBy: string
    columnOrder?: string[]
    columnWidths?: Record<string, number>
    hiddenColumns?: string[]
    rooms: string[]
    schedules: ClassSchedule[]
    notes?: string
    scheduleNotes?: string
}

export const defaultColumnOrder = [
    'examName', 'attendees', 'startDate', 'endDate', 'wiseflowDeadline',
    'klasse', 'ects', 'examType', 'groupSubmission', 'eksternCensur',
    'tilsyn', 'materialeUpload', 'lokale', 'forplejning'
];

export const columnHeaders: Record<string, string> = {
    examName: 'Eksamensnavn',
    attendees: 'Bedømmere',
    startDate: 'Start',
    endDate: 'Slut',
    wiseflowDeadline: 'Wiseflow afleveringsdato',
    klasse: 'Klasse',
    ects: 'ECTS',
    examType: 'Mdt/skr/projekt',
    groupSubmission: 'Group submission',
    eksternCensur: 'Ekstern censur',
    tilsyn: 'Tilsyn',
    materialeUpload: 'Materiale til upload',
    lokale: 'Lokale til eksamen',
    forplejning: 'Bestilles forplejning',
};

export const SheetsAtom = atom<Sheet[]>([]);